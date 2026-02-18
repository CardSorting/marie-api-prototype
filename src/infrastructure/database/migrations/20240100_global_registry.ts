import { Kysely } from 'kysely';
import { ColumnDefinitionBuilder } from 'noormme';

export async function up(db: Kysely<any>): Promise<void> {
    // Project Registry
    await db.schema.createTable('projects')
        .ifNotExists()
        .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
        .addColumn('owner_id', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('name', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .addColumn('status', 'text', (col: ColumnDefinitionBuilder) => col.notNull().defaultTo('active'))
        .addColumn('config', 'text') // JSON blob for tenant-specific settings
        .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .execute();

    // User Registry
    await db.schema.createTable('users')
        .ifNotExists()
        .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
        .addColumn('email', 'text', (col: ColumnDefinitionBuilder) => col.notNull().unique())
        .addColumn('api_key', 'text', (col: ColumnDefinitionBuilder) => col.notNull().unique())
        .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
        .execute();

    // Project Permissions (RBAC)
    await db.schema.createTable('project_members')
        .ifNotExists()
        .addColumn('project_id', 'text', (col: ColumnDefinitionBuilder) => col.references('projects.id').onDelete('cascade').notNull())
        .addColumn('user_id', 'text', (col: ColumnDefinitionBuilder) => col.references('users.id').onDelete('cascade').notNull())
        .addColumn('role', 'text', (col: ColumnDefinitionBuilder) => col.notNull()) // owner, architect, viewer
        .addPrimaryKeyConstraint('pk_project_member', ['project_id', 'user_id'])
        .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
    await db.schema.dropTable('project_members').execute();
    await db.schema.dropTable('users').execute();
    await db.schema.dropTable('projects').execute();
}
