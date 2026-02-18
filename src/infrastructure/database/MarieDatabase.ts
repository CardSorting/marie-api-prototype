import { NOORMME } from 'noormme';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import { Migrator } from 'kysely';

// Import migrations
import * as globalRegistry from './migrations/20240100_global_registry.js';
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

interface InstanceWrapper {
    noormme: NOORMME;
    lastAccessed: number;
}

/**
 * MARIE SOVEREIGN INFRASTRUCTURE: Multi-tenant database orchestration.
 * Manages a Global Registry and isolated project-specific SQLite environments.
 */
export class MarieDatabase {
    private static instances = new Map<string, InstanceWrapper>();
    private static globalInstance: NOORMME | null = null;
    
    private static readonly BASE_DIR = path.join(process.cwd(), '.marie');
    private static readonly REGISTRY_PATH = path.join(MarieDatabase.BASE_DIR, 'global_registry.sqlite');
    private static readonly PROJECTS_DIR = path.join(MarieDatabase.BASE_DIR, 'projects');
    
    private static readonly MAX_OPEN_PROJECTS = 50; // LRU threshold to prevent file descriptor leakage

    /**
     * Retrieves the Global Registry instance (Tenant & User metadata).
     */
    public static async getGlobalRegistry(): Promise<NOORMME> {
        if (this.globalInstance) return this.globalInstance;

        await fs.mkdir(this.BASE_DIR, { recursive: true });
        this.globalInstance = new NOORMME({
            dialect: 'sqlite',
            connection: { database: this.REGISTRY_PATH, host: 'localhost', port: 0, username: '', password: '' },
            automation: { enableAutoOptimization: true }
        });

        await this.globalInstance.initialize();
        await this.runMigrations(this.globalInstance, { '20240100_global_registry': globalRegistry });
        return this.globalInstance;
    }

    /**
     * Retrieves an isolated, high-performance database instance for a specific user project.
     * Automatically applies LRU eviction if too many projects are open.
     */
    public static async getProjectInstance(projectId: string): Promise<NOORMME> {
        const now = Date.now();
        const existing = this.instances.get(projectId);
        
        if (existing) {
            existing.lastAccessed = now;
            return existing.noormme;
        }

        // LRU Eviction: Close oldest instance if over threshold
        if (this.instances.size >= this.MAX_OPEN_PROJECTS) {
            const entries = Array.from(this.instances.entries());
            if (entries.length > 0) {
                const oldest = entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed)[0];
                console.log(`[Database] LRU Eviction: Closing idle ledger for project ${oldest[0]}`);
                await oldest[1].noormme.close();
                this.instances.delete(oldest[0]);
            }
        }

        const projectDir = path.join(this.PROJECTS_DIR, projectId);
        const dbPath = path.join(projectDir, 'ledger.sqlite');
        await fs.mkdir(projectDir, { recursive: true });

        const instance = new NOORMME({
            dialect: 'sqlite',
            connection: { database: dbPath, host: 'localhost', port: 0, username: '', password: '' },
            automation: { enableAutoOptimization: true },
            logging: { enabled: process.env.NODE_ENV !== 'production', level: 'info' }
        });

        await instance.initialize();
        
        // Optimize for multi-user concurrency and user app performance
        await instance.execute('PRAGMA journal_mode = WAL');
        await instance.execute('PRAGMA synchronous = NORMAL');
        await instance.execute('PRAGMA busy_timeout = 5000'); // Wait 5s for locks
        await instance.execute('PRAGMA cache_size = -20000'); // 20MB cache
        await instance.execute('PRAGMA mmap_size = 268435456'); // 256MB memory map
        await instance.execute('PRAGMA temp_store = MEMORY');

        // Run System Migrations (The Sacred Schema)
        await this.runMigrations(instance, {
            '20240101_initial_schema': initialSchema,
            '20240102_engine_logs': engineLogs
        });

        this.instances.set(projectId, { noormme: instance, lastAccessed: now });
        return instance;
    }

    /**
     * Gets a generic repository for any table in a project (Sacred or Profane).
     * Useful for user applications to interact with their custom schema.
     */
    public static async getDynamicRepository<T>(projectId: string, tableName: string) {
        const instance = await this.getProjectInstance(projectId);
        return instance.getRepository<T>(tableName);
    }

    private static async runMigrations(instance: NOORMME, migrations: Record<string, any>): Promise<void> {
        const migrator = new Migrator({
            db: instance.getKysely(),
            provider: { getMigrations: async () => migrations }
        });

        const { error, results } = await migrator.migrateToLatest();
        
        results?.forEach((it) => {
            if (it.status === 'Success') {
                console.log(`[Database] Migration "${it.migrationName}" sanctified.`);
            }
        });

        if (error) {
            console.error('[Database] Critical Apostolic Failure:', error);
            throw error;
        }

        await instance.refreshSchema();
    }

    /**
     * Facilitates the "Genesis Ritual" for a user application.
     * Executes raw DDL provided by the Architect to build the user's custom tables.
     */
    public static async applyUserSchema(projectId: string, ddl: string): Promise<void> {
        const instance = await this.getProjectInstance(projectId);
        console.log(`[Database] [${projectId}] Executing Genesis Ritual (User Schema DDL)...`);
        
        await instance.execute(ddl);
        await instance.refreshSchema();
        console.log(`[Database] [${projectId}] Genesis Ritual Complete. User tables awakened.`);
    }

    public static async backup(projectId: string): Promise<string> {
        const instance = await this.getProjectInstance(projectId);
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(this.PROJECTS_DIR, projectId, 'backups', `ledger_${timestamp}.sqlite`);
        await fs.mkdir(path.dirname(backupPath), { recursive: true });
        await instance.execute(`VACUUM INTO '${backupPath}'`);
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

    public static async shutdown(): Promise<void> {
        console.log('[Database] Sealing all multi-tenant connections...');
        if (this.globalInstance) await this.globalInstance.close();
        for (const [projectId, wrapper] of this.instances.entries()) {
            await wrapper.noormme.close();
        }
        this.instances.clear();
    }
}

// Global Lifecycle Hooks
process.on('SIGTERM', async () => await MarieDatabase.shutdown());
process.on('SIGINT', async () => await MarieDatabase.shutdown());
