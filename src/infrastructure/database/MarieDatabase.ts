import { NOORMME } from 'noormme';
import * as path from 'node:path';
import type { ColumnDefinitionBuilder } from 'noormme';

export interface ArchitectEntity {
    id: string;
    spirit_pressure: number;
    victory_streak: number;
    trajectory: string;
    entropy: number;
    ratchet_locked: number; // SQLite uses 0/1 for booleans
    liturgical_purity: number;
    active_garden: string | null;
    last_pr_url: string | null;
    created_at: string;
}

export interface ObjectiveEntity {
    id: string;
    session_id: string;
    text: string;
    created_at: string;
}

export interface AuditReportEntity {
    id: string;
    session_id: string;
    entropy_score: number;
    violations: string; // JSON string
    created_at: string;
}

export class MarieDatabase {
    private static instance: NOORMME;

    public static async getInstance(): Promise<NOORMME> {
        if (!this.instance) {
            const dbPath = path.join(process.cwd(), '.marie', 'marie_vatican.sqlite');
            
            this.instance = new NOORMME({
                dialect: 'sqlite',
                connection: {
                    database: dbPath,
                    host: 'localhost',
                    port: 0,
                    username: '',
                    password: ''
                },
                logging: {
                    enabled: true,
                    level: 'info'
                }
            });

            await this.instance.initialize();
            await this.ensureSchema();
        }
        return this.instance;
    }

    private static async ensureSchema(): Promise<void> {
        const db = this.instance.getKysely();

        // Create architects table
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

        // Create objectives table
        await db.schema.createTable('objectives')
            .ifNotExists()
            .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
            .addColumn('session_id', 'text', (col: ColumnDefinitionBuilder) => col.references('architects.id').onDelete('cascade').notNull())
            .addColumn('text', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
            .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
            .execute();

        // Create audit_reports table
        await db.schema.createTable('audit_reports')
            .ifNotExists()
            .addColumn('id', 'text', (col: ColumnDefinitionBuilder) => col.primaryKey())
            .addColumn('session_id', 'text', (col: ColumnDefinitionBuilder) => col.references('architects.id').onDelete('cascade').notNull())
            .addColumn('entropy_score', 'real', (col: ColumnDefinitionBuilder) => col.notNull())
            .addColumn('violations', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
            .addColumn('created_at', 'text', (col: ColumnDefinitionBuilder) => col.notNull())
            .execute();

        // Refresh schema so NOORMME is aware of the new tables
        await this.instance.refreshSchema();
    }
}
