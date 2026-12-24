<?php

declare(strict_types=1);

namespace Tests\Integration\Backend\Shared;

use App\Features\Backup\Infra\Mail\NotifyAdminOfMissingBackupKeyMail;
use App\Features\Portfolio\Infra\Mail\NotifyAdminOfFeedbackMail;
use App\Features\Settings\Infra\Mail\SendTestEmailMail;

describe('Admin mail plain-text bodies', function (): void {
    it('renders a plain-text body for the test email', function (): void {
        (new SendTestEmailMail('noreply@example.com', 'Portfolio'))
            ->assertSeeInText('This is a test email sent from the admin Settings page.');
    });

    it('renders a plain-text body for the feedback notification', function (): void {
        (new NotifyAdminOfFeedbackMail(
            'Jane Doe',
            'jane@example.com',
            'A message with enough length for validation.',
        ))
            ->assertSeeInText('New Feedback')
            ->assertSeeInText('Jane Doe');
    });

    it('renders a plain-text body for the missing backup key alert', function (): void {
        (new NotifyAdminOfMissingBackupKeyMail())
            ->assertSeeInText('Scheduled Backup Skipped');
    });
});
