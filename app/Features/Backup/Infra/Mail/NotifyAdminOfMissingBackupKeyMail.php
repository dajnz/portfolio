<?php

declare(strict_types=1);

namespace App\Features\Backup\Infra\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Queued admin notification that a scheduled backup was skipped because no
 * active backup encryption key exists.
 */
final class NotifyAdminOfMissingBackupKeyMail extends Mailable implements ShouldQueue
{
    use Queueable;

    use SerializesModels;

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: __('mail.backup_key_missing_subject'),
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'mail.notify-admin-of-missing-backup-key',
        );
    }
}
