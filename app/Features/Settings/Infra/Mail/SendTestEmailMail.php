<?php

declare(strict_types=1);

namespace App\Features\Settings\Infra\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * A non-queued test email sent from the admin Mail tab. The sender identity is
 * the resolved Mail-tab from address/name; delivery errors surface to the
 * caller so the "Send Test Email" action can report the real result.
 */
final class SendTestEmailMail extends Mailable
{
    public function __construct(
        private readonly string $fromAddress,
        private readonly string $fromName,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            from: new Address($this->fromAddress, $this->fromName),
            subject: __('mail.test_email_subject'),
        );
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.test-email');
    }
}
