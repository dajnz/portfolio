<?php

declare(strict_types=1);

namespace App\Features\Settings\Infra\Controllers;

use App\Features\Settings\App\Enums\SendTestEmailStatus;
use App\Features\Settings\App\UseCases\GetSettingsUseCase;
use App\Features\Settings\App\UseCases\SendTestEmailUseCase;
use App\Features\Settings\App\UseCases\TestMailUseCase;
use App\Features\Settings\App\UseCases\UpdateFeatureFlagsUseCase;
use App\Features\Settings\App\UseCases\UpdateSettingsUseCase;
use App\Features\Settings\Infra\Requests\SendTestEmailRequest;
use App\Features\Settings\Infra\Requests\TestMailRequest;
use App\Features\Settings\Infra\Requests\UpdateFeatureFlagsRequest;
use App\Features\Settings\Infra\Requests\UpdateSettingsRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Redirect;
use Illuminate\Support\Facades\Response as ResponseFacade;
use Inertia\Response;
use Inertia\ResponseFactory;

final class SettingsController
{
    public function __construct(
        private readonly GetSettingsUseCase $getSettingsCase,
        private readonly UpdateSettingsUseCase $updateSettingsCase,
        private readonly UpdateFeatureFlagsUseCase $updateFeatureFlagsCase,
        private readonly TestMailUseCase $testMailCase,
        private readonly SendTestEmailUseCase $sendTestEmailCase,
    ) {
    }

    public function index(ResponseFactory $inertia): Response
    {
        return $inertia->render('Settings/Admin/Pages/SettingsPage', [
            'settings' => $this->getSettingsCase->all(),
            'mail_api_token_configured' => $this->getSettingsCase->isMailApiTokenConfigured(),
        ]);
    }

    public function update(UpdateSettingsRequest $request): RedirectResponse
    {
        $this->updateSettingsCase->update($request->input('settings', []));

        return Redirect::back();
    }

    public function updateFeatureFlags(UpdateFeatureFlagsRequest $request): JsonResponse
    {
        $flags = $request->input('flags', []);

        $this->updateFeatureFlagsCase->update($flags);

        return ResponseFacade::json(['data' => ['flags' => $flags]]);
    }

    public function testMail(TestMailRequest $request): JsonResponse
    {
        $result = $this->testMailCase->test($request->input('settings', []));

        return ResponseFacade::json(['data' => $result]);
    }

    public function sendTestEmail(SendTestEmailRequest $request): JsonResponse
    {
        $result = $this->sendTestEmailCase->send(
            (string) $request->input('email'),
            (array) $request->input('settings', []),
        );

        $data = [
            'ok' => $result->status === SendTestEmailStatus::Ok,
            'status' => $result->status->value,
        ];

        if ($result->message !== null) {
            $data['message'] = $result->message;
        }

        return ResponseFacade::json(['data' => $data]);
    }
}
