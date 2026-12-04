<?php

declare(strict_types=1);

namespace App\Features\Portfolio\Infra\Mail;

use App\Features\Portfolio\App\Contracts\FeedbackNotificationMailerInterface;
use App\Features\Shared\Domain\RepositoryInterfaces\SettingsReadRepositoryInterface;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Mail;

/**
 * The framework mail stack behind the app-layer
 * {@see FeedbackNotificationMailerInterface} contract — resolves the admin
 * recipient from the global `mail_recipient_address` setting and falls back to
 * the configured `mail.from.address` when it is empty.
 */
final class LaravelFeedbackNotificationMailer implements FeedbackNotificationMailerInterface
{
    public function __construct(
        private readonly SettingsReadRepositoryInterface $settings,
    ) {
    }

    public function notifyAdmin(string $senderName, string $senderEmail, string $message): void
    {
        $recipient = $this->resolveRecipient();

        if ($recipient === '') {
            return;
        }

        Mail::to($recipient)->send(
            new NotifyAdminOfFeedbackMail($senderName, $senderEmail, $message),
        );
    }

    private function resolveRecipient(): string
    {
        $recipient = (string) $this->settings->value('mail_recipient_address', '');

        if ($recipient !== '') {
            return $recipient;
        }

        return (string) Config::get('mail.from.address');
    }
}
