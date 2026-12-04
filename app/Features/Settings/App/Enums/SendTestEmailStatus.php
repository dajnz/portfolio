<?php

declare(strict_types=1);

namespace App\Features\Settings\App\Enums;

/**
 * The outcome of sending a test email from the admin Mail tab: delivered to
 * the mail API, not attempted because the settings are incomplete, or the
 * transport rejected the message.
 */
enum SendTestEmailStatus: string
{
    case Ok = 'ok';
    case NotConfigured = 'not_configured';
    case Failed = 'failed';
}
