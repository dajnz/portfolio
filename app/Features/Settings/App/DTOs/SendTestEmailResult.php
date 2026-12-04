<?php

declare(strict_types=1);

namespace App\Features\Settings\App\DTOs;

use App\Features\Settings\App\Enums\SendTestEmailStatus;

/**
 * The outcome of the "Send Test Email" action and an optional human-readable
 * failure reason (the provider's error detail when available).
 */
final readonly class SendTestEmailResult
{
    public function __construct(
        public SendTestEmailStatus $status,
        public ?string $message = null,
    ) {
    }
}
