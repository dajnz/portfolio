<?php

declare(strict_types=1);

namespace App\Features\Backup\Infra\Mail;

use App\Features\Backup\App\Contracts\MissingBackupKeyMailerInterface;
use App\Features\Settings\Domain\Enums\SettingName;
use App\Features\Shared\Domain\RepositoryInterfaces\SettingsReadRepositoryInterface;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Mail;

/**
 * The framework mail stack behind the app-layer
 * {@see MissingBackupKeyMailerInterface} contract — resolves the admin
 * recipient from the global `mail_recipient_address` setting and falls back to
 * the configured `mail.from.address` when it is empty.
 */
final class LaravelMissingBackupKeyMailer implements MissingBackupKeyMailerInterface
{
    public function __construct(
        private readonly SettingsReadRepositoryInterface $settings,
    ) {
    }

    public function notifyAdmin(): void
    {
        $recipient = $this->resolveRecipient();

        if ($recipient === '') {
            return;
        }

        Mail::to($recipient)->send(new NotifyAdminOfMissingBackupKeyMail());
    }

    private function resolveRecipient(): string
    {
        $recipient = (string) $this->settings->value(SettingName::MailRecipientAddress->value, '');

        if ($recipient !== '') {
            return $recipient;
        }

        return (string) Config::get('mail.from.address');
    }
}
