<?php

declare(strict_types=1);

namespace Tests\Integration\Backend\Shared;

use Illuminate\Support\Facades\DB;
use RuntimeException;

describe('failed_jobs table', function (): void {
    it('records failed jobs through the configured uuid provider', function (): void {
        $uuid = '7cbe8542-7a4a-4e1d-8c2b-c6ce77195186';

        app('queue.failer')->log(
            'redis',
            'default',
            json_encode(['uuid' => $uuid], JSON_THROW_ON_ERROR),
            new RuntimeException('Mail API rejected the message'),
        );

        $row = DB::table('failed_jobs')->where('uuid', $uuid)->first();

        expect($row)->not->toBeNull()
            ->and($row->connection)->toBe('redis')
            ->and($row->queue)->toBe('default')
            ->and($row->exception)->toContain('Mail API rejected the message');
    });
});
