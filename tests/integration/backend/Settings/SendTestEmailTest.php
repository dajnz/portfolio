<?php

declare(strict_types=1);

namespace Tests\Integration\Backend\Settings;

use App\Features\Settings\App\UseCases\UpdateSettingsUseCase;
use Illuminate\Support\Facades\Http;
use Symfony\Component\Mime\Address;
use Tests\Support\Traits\InteractsWithAdmin;

uses(InteractsWithAdmin::class);

describe('SendTestEmail', function (): void {
    beforeEach(function (): void {
        $this->seed(\Database\Seeders\SettingsSeeder::class);
        $this->loginAsAdmin($this->createAdmin());
    });

    it('sends a test email through the mail API with the submitted settings', function (): void {
        Http::fake([
            'https://api.example.com/v1/mail' => Http::response('', 200),
        ]);

        $this->postJson('/admin/settings/send-test-email', [
            'email' => 'target@example.com',
            'settings' => [
                'mail_api_endpoint' => 'https://api.example.com/v1/mail',
                'mail_api_token' => 'form-token',
                'mail_from_address' => 'noreply@example.com',
                'mail_from_name' => 'Portfolio',
            ],
        ])->assertOk()
            ->assertJson(['data' => ['ok' => true, 'status' => 'ok']]);

        Http::assertSent(function ($request): bool {
            $payload = $request->data();

            return $request->url() === 'https://api.example.com/v1/mail'
                && $request->hasHeader('Authorization', 'Bearer form-token')
                && $payload['to'] === ['target@example.com']
                && $payload['from'] === (new Address('noreply@example.com', 'Portfolio'))->toString()
                && $payload['subject'] === 'Test email from your portfolio'
                && str_contains((string) $payload['html'], 'This is a test email');
        });
    });

    it('falls back to the stored token and endpoint when the form values are empty', function (): void {
        app(UpdateSettingsUseCase::class)->update([
            'mail_api_endpoint' => 'https://api.example.com/v1/mail',
            'mail_api_token' => 'stored-token',
        ]);

        Http::fake([
            'https://api.example.com/v1/mail' => Http::response('', 200),
        ]);

        $this->postJson('/admin/settings/send-test-email', [
            'email' => 'target@example.com',
            'settings' => [
                'mail_api_endpoint' => '',
                'mail_api_token' => '',
            ],
        ])->assertOk()
            ->assertJson(['data' => ['ok' => true, 'status' => 'ok']]);

        Http::assertSent(
            fn ($request): bool => $request->hasHeader('Authorization', 'Bearer stored-token'),
        );
    });

    it('does not send when the mail settings are incomplete', function (): void {
        Http::fake();

        $this->postJson('/admin/settings/send-test-email', [
            'email' => 'target@example.com',
            'settings' => [
                'mail_api_endpoint' => '',
                'mail_api_token' => '',
            ],
        ])->assertOk()
            ->assertJson(['data' => ['ok' => false, 'status' => 'not_configured']]);

        Http::assertNothingSent();
    });

    it('reports a failed delivery when the mail API rejects the message', function (): void {
        Http::fake([
            'https://api.example.com/v1/mail' => Http::response('', 500),
        ]);

        $this->postJson('/admin/settings/send-test-email', [
            'email' => 'target@example.com',
            'settings' => [
                'mail_api_endpoint' => 'https://api.example.com/v1/mail',
                'mail_api_token' => 'form-token',
                'mail_from_address' => 'noreply@example.com',
            ],
        ])->assertOk()
            ->assertJson(['data' => ['ok' => false, 'status' => 'failed']]);
    });

    it('rejects an invalid target email', function (): void {
        $this->postJson('/admin/settings/send-test-email', [
            'email' => 'not-an-email',
            'settings' => ['mail_api_endpoint' => 'https://api.example.com/v1/mail'],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    });

    it('rejects non-mail settings keys', function (): void {
        $this->postJson('/admin/settings/send-test-email', [
            'email' => 'target@example.com',
            'settings' => ['items_per_page' => 24],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('settings.items_per_page');
    });

    it('requires the settings payload', function (): void {
        $this->postJson('/admin/settings/send-test-email', [
            'email' => 'target@example.com',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('settings');
    });
});
