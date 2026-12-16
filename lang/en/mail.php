<?php

declare(strict_types=1);

/*
|--------------------------------------------------------------------------
| Admin notification mail (architecture.md:172-173)
|--------------------------------------------------------------------------
|
| Queued mailables sent to the admin: the "new feedback" notification
| (NotifyAdminOfFeedbackMail), the analytics report
| (SendAnalyticsReportMail) and the missing backup key alert
| (NotifyAdminOfMissingBackupKeyMail). The mail body is rendered from the
| templates `resources/views/mail/*.blade.php`.
|
*/

return [
    'feedback_subject' => 'New feedback received',
    'feedback_title' => 'New Feedback',
    'feedback_intro' => ':sender_name (:sender_email) sent you a message:',
    'feedback_view_all' => 'View feedback',
    'feedback_footer' => 'You are receiving this because the "Email on Feedback" option is enabled.',
    'analytics_subject' => 'Analytics report — :period',
    'analytics_title' => 'Analytics Report',
    'analytics_total_page_views' => 'Total page views',
    'analytics_unique_visitors' => 'Unique visitors',
    'analytics_feedback_submissions' => 'Feedback submissions',
    'analytics_top_article' => 'Top article',
    'analytics_article' => 'Article',
    'analytics_views' => 'Views',
    'analytics_none' => 'No data available.',
    'backup_key_missing_subject' => 'Scheduled backup skipped — no encryption key',
    'backup_key_missing_title' => 'Scheduled Backup Skipped',
    'backup_key_missing_body' => 'The scheduled backup did not run because no active backup encryption key exists. Generate a backup encryption key to resume scheduled backups.',
    'backup_key_missing_action' => 'Open backups',
    'backup_key_missing_footer' => 'You are receiving this because the scheduled backup run detected no active encryption key.',
    'test_email_subject' => 'Test email from your portfolio',
    'test_email_title' => 'Test Email',
    'test_email_body' => 'This is a test email sent from the admin Settings page. If you received it, your mail settings work.',
    'test_email_footer' => 'You can safely ignore this message.',
];
