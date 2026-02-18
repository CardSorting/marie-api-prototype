import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { MarieVertexEngine } from '../infrastructure/MarieVertexEngine.js';
import { Architect } from '../domain/Architect.js';
import { z } from 'zod';
import * as crypto from 'node:crypto';
import { Sentinel } from './analysis/Sentinel.js';
import * as path from 'node:path';
import { Healer } from './analysis/Healer.js';
import { ScmRituals } from '../domain/rituals/ScmRituals.js';
import { ProviderFactory } from '../infrastructure/scm/ScmProvider.js';
import { ArchitectRepository } from '../infrastructure/database/repositories/ArchitectRepository.js';
import { EngineLogRepository } from '../infrastructure/database/repositories/EngineLogRepository.js';
import { MarieDatabase } from '../infrastructure/database/MarieDatabase.js';

const fastify = Fastify({ logger: true });
const engine = new MarieVertexEngine();

// Register Plugins
const setup = async () => {
    await fastify.register(cors, { origin: true });
    await fastify.register(websocket);
};

await setup();

// Helper: Get Project ID from Header
const getProjectId = (request: any): string => {
    return (request.headers['x-project-id'] as string) || 'global';
};

// Helper: Persist One Architect
const persistOne = async (id: string, architect: Architect, projectId: string) => {
    await ArchitectRepository.save(id, architect, projectId);
};

// Scm Orchestration: Spare Garden (Worktree)
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/scm/spare', async (request, reply) => {
    const { id } = request.params;
    const projectId = getProjectId(request);
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    try {
        const gardenPath = await ScmRituals.spawnWorkingGarden(process.cwd(), id);
        architect.markGarden(gardenPath);
        await persistOne(id, architect, projectId);
        await EngineLogRepository.log(projectId, id, 'SCM', `Spawned garden at ${gardenPath}`);
        return { status: 'garden_spawned', gardenPath };
    } catch (err: any) {
        return reply.status(500).send({ error: 'Ecclesiastical Breach: Failed to spawn garden', details: err.message });
    }
});

// Scm Orchestration: Sanctify Garden (Mending)
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/scm/sanctify', async (request, reply) => {
    const { id } = request.params;
    const projectId = getProjectId(request);
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    const state = architect.getState();
    if (!state.activeGarden) return reply.status(400).send({ error: 'No active garden to sanctify' });

    try {
        const result = await ScmRituals.sanctifyGarden(state.activeGarden, projectId, id);
        await EngineLogRepository.log(projectId, id, 'SCM', `Sanctified garden: ${state.activeGarden}`, result);
        return { status: 'garden_sanctified', ...result };
    } catch (err: any) {
        return reply.status(500).send({ error: 'Sanctification Failed', details: err.message });
    }
});

// Scm Orchestration: Initiate Ascension
fastify.post<{ Params: { id: string }, Body: { objective?: string } }>('/v1/sessions/:id/scm/ascend', async (request, reply) => {
    const { id } = request.params;
    const projectId = getProjectId(request);
    const { objective } = request.body || {};
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    try {
        const targetCwd = architect.getState().activeGarden || process.cwd();
        const prUrl = await ScmRituals.initiateAscensionPR(targetCwd, objective || "System Refinement", projectId, id);
        
        architect.initiateAscension(prUrl);
        await persistOne(id, architect, projectId);
        await EngineLogRepository.log(projectId, id, 'SCM', `Ascension PR created: ${prUrl}`);
        return { status: 'ascension_initiated', prUrl };
    } catch (err: any) {
        const status = err.message.includes('Denied') ? 403 : 500;
        return reply.status(status).send({ error: 'Ascension Failure', details: err.message });
    }
});

// Ritual: Compaction (Database Maintenance)
fastify.post('/v1/rituals/compact', async (request, reply) => {
    const projectId = getProjectId(request);
    try {
        await MarieDatabase.performMaintenance(projectId);
        const backupPath = await MarieDatabase.backup(projectId);
        return { status: 'compacted_and_sanctified', backup: backupPath, projectId };
    } catch (err: any) {
        return reply.status(500).send({ error: 'Ritual Aborted', details: err.message });
    }
});

// Domain State Store
const architects = new Map<string, Architect>();

// Initial Restore
const restore = async () => {
    try {
        const restored = await ArchitectRepository.getAll('global');
        for (const [id, architect] of restored) {
            architects.set(id, architect);
        }
        console.log(`[Server] Restored ${architects.size} architects from the Global Ledger.`);
    } catch (err) {
        console.warn(`[Server] Failed to restore from database.`);
    }
};

await restore();

// Routes
fastify.get('/health', async () => {
    return { status: 'AWAKENED', service: 'MarieYOLO API', scope: 'Intimate' };
});

// Audit History for Session
fastify.get<{ Params: { id: string } }>('/v1/sessions/:id/audit-history', async (request, reply) => {
    const { id } = request.params;
    const projectId = getProjectId(request);
    const noormme = await MarieDatabase.getProjectInstance(projectId);
    const db = noormme.getKysely();

    const history = await db.selectFrom('audit_reports')
        .selectAll()
        .where('session_id', '=', id)
        .orderBy('timestamp', 'desc')
        .execute();

    return history.map((h: any) => ({
        ...h,
        zone_violations: JSON.parse(h.zone_violations),
        circular_dependencies: JSON.parse(h.circular_dependencies),
        duplication: JSON.parse(h.duplication),
        ecclesiastical_violations: JSON.parse(h.ecclesiastical_violations),
        hotspots: JSON.parse(h.hotspots),
    }));
});

// Activity Logs for Session
fastify.get<{ Params: { id: string } }>('/v1/sessions/:id/logs', async (request, reply) => {
    const { id } = request.params;
    const projectId = getProjectId(request);
    const logs = await EngineLogRepository.getLogs(projectId, id);
    return logs.map(l => ({
        ...l,
        metadata: l.metadata ? JSON.parse(l.metadata) : null
    }));
});

// Create Session
fastify.post('/v1/sessions', async (request, reply) => {
    const sessionId = crypto.randomUUID();
    const projectId = getProjectId(request);
    const architect = new Architect();
    architects.set(sessionId, architect);

    const report = await Sentinel.audit(process.cwd(), projectId, sessionId);
    architect.updateState({
        entropy: report.entropyScore,
        liturgicalPurity: report.ecclesiasticalViolations.length > 0 ? 70 : 100
    });

    await persistOne(sessionId, architect, projectId);
    await EngineLogRepository.log(projectId, sessionId, 'SESSION', 'Apostolic Session Initialized');

    return {
        id: sessionId,
        projectId,
        status: 'active',
        ...architect.getState(),
        createdAt: new Date().toISOString(),
    };
});

// Submit Objective
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/objective', async (request, reply) => {
    const { id } = request.params;
    const projectId = getProjectId(request);
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect not found' });

    const body = ObjectiveSchema.parse(request.body);
    await EngineLogRepository.log(projectId, id, 'OBJECTIVE', `New objective received: ${body.text}`);

    engine.processObjective(body.text, async (data) => {
        if (data.type === 'status') {
            const report = await Sentinel.audit(process.cwd(), projectId, id);

            architect.updateState({
                spiritPressure: data.spiritPressure,
                victoryStreak: data.victoryStreak,
                entropy: report.entropyScore,
                ratchetLocked: report.ratchetLocked,
                liturgicalPurity: Math.max(0, 100 - (report.ecclesiasticalViolations.length * 10))
            });

            await persistOne(id, architect, projectId);
            await EngineLogRepository.log(projectId, id, 'ENGINE_UPDATE', `Pressure: ${data.spiritPressure}`, data);
        }
    });

    return { status: 'technique_executed', architect: architect.getState() };
});

// Start Server
const start = async () => {
    try {
        await fastify.listen({ port: 3001, host: '0.0.0.0' });
        console.log('MarieYOLO API listening on http://localhost:3001');
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

const ObjectiveSchema = z.object({
    text: z.string(),
});

start();
