<?php

declare(strict_types=1);

namespace App\Features\Backup\App\Contracts;

/**
 * Notifies the admin that a scheduled backup was skipped because no active
 * encryption key exists. An abstraction over the mail stack so the app layer
 * never builds a mailable or names the mailer; the framework-backed
 * implementation lives on the infra layer.
 */
interface MissingBackupKeyMailerInterface
{
    public function notifyAdmin(): void;
}
