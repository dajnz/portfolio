<?php

declare(strict_types=1);

namespace App\Features\Settings\Infra\Mail;

use App\Features\Settings\App\Contracts\TestEmailSenderInterface;
use Illuminate\Support\Facades\Mail;

/**
 * The framework mail stack behind the app-layer
 * {@see TestEmailSenderInterface} contract. A transient `api` mailer is built
 * per call from the submitted endpoint/token, so the test never mutates the
 * configured mailers or the default mailer.
 */
final class LaravelTestEmailSender implements TestEmailSenderInterface
{
    public function send(
        string $endpoint,
        string $token,
        string $fromAddress,
        string $fromName,
        string $recipient,
    ): void {
        Mail::build([
            'name' => 'settings-test',
            'transport' => 'api',
            'endpoint' => $endpoint,
            'token' => $token,
        ])->to($recipient)->send(new SendTestEmailMail($fromAddress, $fromName));
    }
}
