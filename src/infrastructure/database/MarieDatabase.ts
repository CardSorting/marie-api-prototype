import { NOORMME } from 'noormme';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import { Migrator } from 'kysely';

// Import migrations directly for the internal provider
import * as initialSchema from './migrations/20240101_initial_schema.js';
import * as engineLogs from './migrations/20240102_engine_logs.js';

export interface ArchitectEntity {
    id: string;
    spirit_pressure: number;
    victory_streak: number;
    trajectory: string;
    entropy: number;
    ratchet_locked: number;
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
    timestamp: string;
    entropy_score: number;
    entropy_delta: number;
    stability: string;
    ratchet_locked: number;
    zone_violations: string;
    circular_dependencies: string;
    duplication: string;
    ecclesiastical_violations: string;
    hotspots: string;
    created_at: string;
}

export interface EngineLogEntity {
    id: string;
    session_id: string;
    type: string;
    message: string;
    metadata: string | null;
    created_at: string;
}

/**
 * MARIE SOVEREIGN LEDGER: A high-performance, single-file SQLite architecture.
 * Optimized for local sovereignty, atomic persistence, and zero-latency retrieval.
 */
export class MarieDatabase {
    private static instance: NOORMME;
    private static initialized = false;
    private static readonly DB_DIR = path.join(process.cwd(), '.marie');
    private static readonly DB_NAME = 'marie_vatican.sqlite';
    private static readonly DB_PATH = path.join(MarieDatabase.DB_DIR, MarieDatabase.DB_NAME);

    public static async getInstance(): Promise<NOORMME> {
        if (!this.instance) {
            await fs.mkdir(this.DB_DIR, { recursive: true });

            this.instance = new NOORMME({
                dialect: 'sqlite',
                connection: {
                    database: this.DB_PATH,
                    host: 'localhost',
                    port: 0,
                    username: '',
                    password: ''
                },
                automation: {
                    enableAutoOptimization: true,
                },
                logging: {
                    enabled: process.env.NODE_ENV !== 'production',
                    level: 'info'
                }
            });

            await this.instance.initialize();
            
            // Apply Sovereign PRAGMAs for performance
            const db = this.instance.getKysely();
            await this.instance.execute('PRAGMA journal_mode = WAL');
            await this.instance.execute('PRAGMA synchronous = NORMAL');
            await this.instance.execute('PRAGMA temp_store = MEMORY');
            await this.instance.execute('PRAGMA mmap_size = 30000000000'); // 30GB Memory Map if possible

            await this.runMigrations();
            this.initialized = true;

            // Handle Graceful Shutdown
            process.on('SIGTERM', async () => await this.shutdown());
            process.on('SIGINT', async () => await this.shutdown());
        }
        return this.instance;
    }

    private static async runMigrations(): Promise<void> {
        const db = this.instance.getKysely();
        
        const migrator = new Migrator({
            db,
            provider: {
                getMigrations: async () => ({
                    '20240101_initial_schema': initialSchema,
                    '20240102_engine_logs': engineLogs,
                })
            }
        });

        const { error, results } = await migrator.migrateToLatest();

        results?.forEach((it) => {
            if (it.status === 'Success') {
                console.log(`[Database] Sanctified: Migration "${it.migrationName}" executed.`);
            } else if (it.status === 'Error') {
                console.error(`[Database] Desecration: Failed migration "${it.migrationName}".`);
            }
        });

        if (error) {
            console.error('[Database] Critical Apostolic Failure:', error);
            process.exit(1);
        }

        await this.instance.refreshSchema();
    }

    /**
     * Creates an atomic backup of the Sovereign Ledger.
     */
    public static async backup(): Promise<string> {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(this.DB_DIR, `backups/marie_vatican_${timestamp}.sqlite`);
        
        await fs.mkdir(path.dirname(backupPath), { recursive: true });
        
        // Use SQLite's safe vacuum-into for atomic backups
        await this.instance.execute(`VACUUM INTO '${backupPath}'`);
        
        console.log(`[Database] Holy Relic backed up to: ${backupPath}`);
        return backupPath;
    }

    /**
     * Performs maintenance rituals to optimize storage and integrity.
     */
    public static async performMaintenance(): Promise<void> {
        console.log('[Database] Beginning Compaction Ritual...');
        await this.instance.execute('VACUUM');
        await this.instance.execute('ANALYZE');
        console.log('[Database] Compaction Ritual Complete.');
    }

    public static async shutdown(): Promise<void> {
        if (this.instance && this.initialized) {
            console.log('[Database] Sealing the Sovereign Ledger...');
            await this.backup(); // Final backup on shutdown
            await this.instance.close();
            this.initialized = false;
        }
    }
}
