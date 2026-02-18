import { Kysely } from 'kysely';
import { ColumnDefinitionBuilder } from 'noormme';

export async function up(db: Kysely<any>): Promise<void> {
    await db.schema.createTable('engine_logs')
        .ifNotExists()
        .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
        .addColumn('session_id', 'text', (col: ColumnDefinitionBuilder) => col.references('architects.id').onDelete('cascade').notNull())
        .addColumn('type', 'text', (col: ColumnDefinitionBuilder) => col.notNull()) // status, error, audit
        .addColumn('message', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('metadata', 'text') // JSON blob
        .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
    await db.schema.dropTable('engine_logs').execute();
}
