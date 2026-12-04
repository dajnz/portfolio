<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class () extends Migration {
    /**
     * Consolidates the analytics-only recipient into the global mail recipient:
     * `mail_recipient_address` now feeds both feedback notifications and the
     * analytics digest.
     *
     * A missing old row means a fresh install (the seeder seeds the new key) or
     * an already-migrated install, so the migration is a no-op in both cases.
     */
    public function up(): void
    {
        $recipient = DB::table('settings')
            ->where('key', 'analytics_email_recipient')
            ->value('value');

        if ($recipient === null) {
            return;
        }

        DB::table('settings')->updateOrInsert(
            ['key' => 'mail_recipient_address'],
            ['value' => (string) $recipient, 'type' => 'string'],
        );

        DB::table('settings')->where('key', 'analytics_email_recipient')->delete();
    }

    public function down(): void
    {
        $recipient = DB::table('settings')
            ->where('key', 'mail_recipient_address')
            ->value('value');

        if ($recipient === null) {
            return;
        }

        DB::table('settings')->updateOrInsert(
            ['key' => 'analytics_email_recipient'],
            ['value' => (string) $recipient, 'type' => 'string'],
        );

        DB::table('settings')->where('key', 'mail_recipient_address')->delete();
    }
};
