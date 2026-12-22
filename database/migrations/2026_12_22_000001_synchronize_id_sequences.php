<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class () extends Migration {
    /**
     * Repairs databases whose backup restore reset the id sequences with
     * `RESTART IDENTITY` and then re-imported rows with explicit IDs,
     * leaving every restored sequence behind its table's contents. Only
     * sequences whose next value would collide with an existing row are
     * advanced — healthy sequences (including ones ahead of `MAX(id)`
     * because of deleted rows) are left untouched.
     */
    public function up(): void
    {
        DB::statement(<<<'SQL'
            DO $$
            DECLARE
                table_row record;
                sequence_name text;
                max_id bigint;
                sequence_last_value bigint;
                sequence_is_called boolean;
                next_id bigint;
            BEGIN
                FOR table_row IN
                    SELECT c.table_name
                    FROM information_schema.columns c
                    JOIN pg_tables t
                      ON t.schemaname = c.table_schema
                     AND t.tablename = c.table_name
                    WHERE c.table_schema = current_schema()
                      AND c.column_name = 'id'
                    ORDER BY c.table_name
                LOOP
                    sequence_name := pg_get_serial_sequence(
                        format('%I.%I', current_schema(), table_row.table_name),
                        'id'
                    );

                    IF sequence_name IS NULL THEN
                        CONTINUE;
                    END IF;

                    EXECUTE format(
                        'LOCK TABLE %I.%I IN SHARE ROW EXCLUSIVE MODE',
                        current_schema(),
                        table_row.table_name
                    );

                    EXECUTE format(
                        'SELECT MAX(id) FROM %I.%I',
                        current_schema(),
                        table_row.table_name
                    ) INTO max_id;

                    IF max_id IS NULL THEN
                        CONTINUE;
                    END IF;

                    EXECUTE format(
                        'SELECT last_value, is_called FROM %s',
                        sequence_name
                    ) INTO sequence_last_value, sequence_is_called;

                    next_id := CASE
                        WHEN sequence_is_called THEN sequence_last_value + 1
                        ELSE sequence_last_value
                    END;

                    IF next_id <= max_id THEN
                        PERFORM setval(sequence_name::regclass, max_id + 1, false);
                    END IF;
                END LOOP;
            END $$;
            SQL);
    }

    public function down(): void
    {
    }
};
