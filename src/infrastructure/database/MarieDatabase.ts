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
 * MARIE SOVEREIGN LEDGER FACTORY: Manages isolated, high-performance SQLite instances.
 * Implements a "One Project, One Ledger" isolation strategy.
 */
export class MarieDatabase {
    private static instances = new Map<string, NOORMME>();
    private static readonly DB_BASE_DIR = path.join(process.cwd(), '.marie', 'projects');

    /**
     * Retrieves or initializes a unique, isolated database instance for a specific project.
     */
    public static async getProjectInstance(projectId: string): Promise<NOORMME> {
        if (this.instances.has(projectId)) {
            return this.instances.get(projectId)!;
        }

        const projectDir = path.join(this.DB_BASE_DIR, projectId);
        const dbPath = path.join(projectDir, 'ledger.sqlite');
        
        await fs.mkdir(projectDir, { recursive: true });

        const instance = new NOORMME({
            dialect: 'sqlite',
            connection: {
                database: dbPath,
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

        await instance.initialize();
        
        // Apply High-Performance Sovereign PRAGMAs
        await instance.execute('PRAGMA journal_mode = WAL');
        await instance.execute('PRAGMA synchronous = NORMAL');
        await instance.execute('PRAGMA temp_store = MEMORY');
        await instance.execute('PRAGMA mmap_size = 30000000000'); 

        await this.runMigrations(instance);
        this.instances.set(projectId, instance);

        return instance;
    }

    private static async runMigrations(instance: NOORMME): Promise<void> {
        const db = instance.getKysely();
        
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
                console.log(`[Database] [${instance.getKysely().getExecutor().constructor.name}] Sanctified: Migration "${it.migrationName}" executed.`);
            }
        });

        if (error) {
            console.error('[Database] Critical Apostolic Failure:', error);
            throw error;
        }

        await instance.refreshSchema();
    }

    /**
     * Creates an atomic backup of a project's Ledger.
     */
    public static async backup(projectId: string): Promise<string> {
        const instance = await this.getProjectInstance(projectId);
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupDir = path.join(this.DB_BASE_DIR, projectId, 'backups');
        const backupPath = path.join(backupDir, `ledger_${timestamp}.sqlite`);
        
        await fs.mkdir(backupDir, { recursive: true });
        await instance.execute(`VACUUM INTO '${backupPath}'`);
        
        console.log(`[Database] [${projectId}] Holy Relic backed up to: ${backupPath}`);
        return backupPath;
    }

    /**
     * Performs maintenance rituals on a specific project database.
     */
    public static async performMaintenance(projectId: string): Promise<void> {
        const instance = await this.getProjectInstance(projectId);
        console.log(`[Database] [${projectId}] Beginning Compaction Ritual...`);
        await instance.execute('VACUUM');
        await instance.execute('ANALYZE');
        console.log(`[Database] [${projectId}] Compaction Ritual Complete.`);
    }

    /**
     * Shuts down all active connections gracefully.
     */
    public static async shutdown(): Promise<void> {
        console.log('[Database] Sealing all Sovereign Ledgers...');
        for (const [projectId, instance] of this.instances.entries()) {
            try {
                await this.backup(projectId);
                await instance.close();
            } catch (err) {
                console.error(`[Database] Failed to seal ledger for ${projectId}:`, err);
            }
        }
        this.instances.clear();
    }
}

// Global Lifecycle Hooks
process.on('SIGTERM', async () => await MarieDatabase.shutdown());
process.on('SIGINT', async () => await MarieDatabase.shutdown());
