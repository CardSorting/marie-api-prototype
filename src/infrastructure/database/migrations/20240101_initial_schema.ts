import { Kysely } from 'kysely';
import { ColumnDefinitionBuilder } from 'noormme';

export async function up(db: Kysely<any>): Promise<void> {
    await db.schema.createTable('architects')
        .ifNotExists()
        .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
        .addColumn('spirit_pressure', 'integer', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('victory_streak', 'integer', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('trajectory', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('entropy', 'real', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('ratchet_locked', 'integer', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('liturgical_purity', 'integer', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('active_garden', 'text')
        .addColumn('last_pr_url', 'text')
        .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .execute();

    await db.schema.createTable('objectives')
        .ifNotExists()
        .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
        .addColumn('session_id', 'text', (col: ColumnDefinitionBuilder) => col.references('architects.id').onDelete('cascade').notNull())
        .addColumn('text', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .execute();

    await db.schema.createTable('audit_reports')
        .ifNotExists()
        .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
        .addColumn('session_id', 'text', (col: ColumnDefinitionBuilder) => col.references('architects.id').onDelete('cascade'))
        .addColumn('timestamp', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('entropy_score', 'real', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('entropy_delta', 'real', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('stability', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('ratchet_locked', 'integer', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('zone_violations', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('circular_dependencies', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('duplication', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('ecclesiastical_violations', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('hotspots', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
    await db.schema.dropTable('audit_reports').execute();
    await db.schema.dropTable('objectives').execute();
    await db.schema.dropTable('architects').execute();
}
