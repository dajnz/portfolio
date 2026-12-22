<?php

declare(strict_types=1);

namespace App\Features\Backup\App\Contracts;

/**
 * The restore's sequence re-synchronization: advances the owned id
 * sequence of every restored table past its highest restored id — the
 * import preserves explicit IDs after `RESTART IDENTITY` reset the
 * sequences to their start values.
 */
interface TableSequenceSynchronizerInterface
{
    /**
     * @param  list<string>  $tableNames
     */
    public function syncAll(array $tableNames): void;
}
