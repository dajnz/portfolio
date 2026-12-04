<?php

declare(strict_types=1);

namespace App\Features\Settings\App\UseCases;

use App\Features\Settings\App\Contracts\TestEmailSenderInterface;
use App\Features\Settings\App\Enums\SendTestEmailStatus;
use App\Features\Settings\Domain\Enums\SettingName;
use App\Features\Settings\Domain\RepositoryInterfaces\SettingRepositoryInterface;
use App\Features\Shared\App\Contracts\EncrypterInterface;
use Throwable;

/**
 * The "Send Test Email" action: merges the submitted Mail-tab values over the
 * stored settings (an empty token submission falls back to the stored one, as
 * in the connection probe) and sends a real email through the mail API.
 *
 * Missing endpoint, token or from address means the settings are incomplete —
 * the send is not attempted.
 */
final class SendTestEmailUseCase
{
    public function __construct(
        private readonly SettingRepositoryInterface $repository,
        private readonly TestEmailSenderInterface $sender,
        private readonly EncrypterInterface $encrypter,
    ) {
    }

    /**
     * @param array<string, mixed> $settings
     */
    public function send(string $recipient, array $settings): SendTestEmailStatus
    {
        $endpoint = $this->resolveString($settings, SettingName::MailApiEndpoint);
        $token = $this->resolveToken($settings);
        $fromAddress = $this->resolveString($settings, SettingName::MailFromAddress);

        if ($endpoint === '' || $token === '' || $fromAddress === '') {
            return SendTestEmailStatus::NotConfigured;
        }

        try {
            $this->sender->send(
                $endpoint,
                $token,
                $fromAddress,
                $this->resolveString($settings, SettingName::MailFromName),
                $recipient,
            );
        } catch (Throwable) {
            return SendTestEmailStatus::Failed;
        }

        return SendTestEmailStatus::Ok;
    }

    /**
     * @param array<string, mixed> $settings
     */
    private function resolveString(array $settings, SettingName $name): string
    {
        $submitted = (string) ($settings[$name->value] ?? '');

        if ($submitted !== '') {
            return $submitted;
        }

        return (string) ($this->repository->value($name) ?? '');
    }

    /**
     * @param array<string, mixed> $settings
     */
    private function resolveToken(array $settings): string
    {
        $submitted = (string) ($settings[SettingName::MailApiToken->value] ?? '');

        if ($submitted !== '') {
            return $submitted;
        }

        $raw = (string) ($this->repository->value(SettingName::MailApiToken) ?? '');

        if ($raw === '') {
            return '';
        }

        try {
            return $this->encrypter->decrypt($raw);
        } catch (Throwable) {
            return $raw;
        }
    }
}
