<?php

declare(strict_types=1);

namespace Tests\Integration\Backend\Settings;

use Illuminate\Support\Facades\DB;

describe('ConsolidateMailRecipientSetting migration', function (): void {
    it('copies the analytics recipient to the global recipient and removes the old key', function (): void {
        DB::table('settings')->insert([
            'key' => 'analytics_email_recipient',
            'value' => 'alerts@example.com',
            'type' => 'string',
        ]);

        $migration = require database_path('migrations/2026_12_04_000001_consolidate_mail_recipient_setting.php');
        $migration->up();

        expect(DB::table('settings')->where('key', 'analytics_email_recipient')->exists())->toBeFalse()
            ->and(DB::table('settings')->where('key', 'mail_recipient_address')->value('value'))->toBe('alerts@example.com');
    });

    it('does nothing when the old key is absent', function (): void {
        $migration = require database_path('migrations/2026_12_04_000001_consolidate_mail_recipient_setting.php');
        $migration->up();

        expect(DB::table('settings')->where('key', 'mail_recipient_address')->exists())->toBeFalse();
    });
});
