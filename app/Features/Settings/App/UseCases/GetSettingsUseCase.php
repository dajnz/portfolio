<?php

declare(strict_types=1);

namespace App\Features\Settings\App\UseCases;

use App\Features\Settings\Domain\Enums\SettingName;
use App\Features\Settings\Domain\RepositoryInterfaces\SettingRepositoryInterface;

/**
 * Flat `key => typed value` map of every setting row, shared to the
 * Settings page, with the `mail_api_token` secret masked. Also reports
 * whether a token is stored, so the UI can show a "token saved" hint
 * without exposing the secret.
 */
final class GetSettingsUseCase
{
    public function __construct(
        private readonly SettingRepositoryInterface $repository,
    ) {
    }

    /** @return array<string, mixed> */
    public function all(): array
    {
        $settings = [];

        foreach ($this->repository->findAll() as $setting) {
            $settings[$setting->toName()] = $setting->toName() === SettingName::MailApiToken->value
                ? ''
                : $setting->value();
        }

        return $settings;
    }

    public function isMailApiTokenConfigured(): bool
    {
        $value = $this->repository->value(SettingName::MailApiToken);

        return is_string($value) && $value !== '';
    }
}
