<?php

declare(strict_types=1);

namespace App\Features\Backup\Infra\Persistence;

use App\Features\Backup\App\Contracts\TableSequenceSynchronizerInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;

use function preg_match;
use function sprintf;

/**
 * Re-synchronizes PostgreSQL sequences through `pg_get_serial_sequence()`
 * and `setval()`. The whitelist guard rejects any identifier that is not
 * a plain lowercase table name — the caller supplies config-driven names
 * only (never user input).
 */
final class LaravelTableSequenceSynchronizer implements TableSequenceSynchronizerInterface
{
    /**
     * @param  list<string>  $tableNames
     */
    public function syncAll(array $tableNames): void
    {
        foreach ($tableNames as $table) {
            if (! is_string($table) || preg_match('/^[a-z_]+$/', $table) !== 1) {
                throw new InvalidArgumentException(
                    sprintf('Refusing to synchronize a non-table identifier [%s].', (string) $table),
                );
            }

            if (! Schema::hasColumn($table, 'id')) {
                continue;
            }

            $sequence = DB::selectOne(
                'SELECT pg_get_serial_sequence(?, ?) AS name',
                [$table, 'id'],
            )?->name;

            if ($sequence === null) {
                continue;
            }

            $maxId = DB::table($table)->max('id');
            $nextValue = $maxId === null
                ? 1
                : ((int) $maxId) + 1;

            DB::selectOne('SELECT setval(?::regclass, ?, false)', [$sequence, $nextValue]);
        }
    }
}
