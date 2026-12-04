<?php

declare(strict_types=1);

namespace App\Features\Settings\App\Contracts;

/**
 * Sends a test email through the 3rd-party mail API with explicit credentials —
 * the "Send Test Email" button. An abstraction over the framework mail stack so
 * the app layer never names it; the framework-backed implementation lives on
 * the infra layer.
 */
interface TestEmailSenderInterface
{
    public function send(
        string $endpoint,
        string $token,
        string $fromAddress,
        string $fromName,
        string $recipient,
    ): void;
}
