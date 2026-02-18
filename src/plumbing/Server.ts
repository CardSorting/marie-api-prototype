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

const fastify = Fastify({ logger: true });
const engine = new MarieVertexEngine();

// Register Plugins
const setup = async () => {
    await fastify.register(cors, { origin: true });
    await fastify.register(websocket);
};

await setup();

// Helper: Persist One Architect
const persistOne = async (id: string, architect: Architect) => {
    await ArchitectRepository.save(id, architect);
};

// Scm Orchestration: Spare Garden (Worktree)
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/scm/spare', async (request, reply) => {
    const { id } = request.params;
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    try {
        const gardenPath = await ScmRituals.spawnWorkingGarden(process.cwd(), id);
        architect.markGarden(gardenPath);
        await persistOne(id, architect);
        return { status: 'garden_spawned', gardenPath };
    } catch (err: any) {
        return reply.status(500).send({ error: 'Ecclesiastical Breach: Failed to spawn garden', details: err.message });
    }
});

// Scm Orchestration: Sanctify Garden (Mending)
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/scm/sanctify', async (request, reply) => {
    const { id } = request.params;
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    const state = architect.getState();
    if (!state.activeGarden) return reply.status(400).send({ error: 'No active garden to sanctify' });

    try {
        const result = await ScmRituals.sanctifyGarden(state.activeGarden);
        return { status: 'garden_sanctified', ...result };
    } catch (err: any) {
        return reply.status(500).send({ error: 'Sanctification Failed', details: err.message });
    }
});

// Scm Orchestration: Initiate Ascension
fastify.post<{ Params: { id: string }, Body: { objective?: string } }>('/v1/sessions/:id/scm/ascend', async (request, reply) => {
    const { id } = request.params;
    const { objective } = request.body || {};
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    try {
        const targetCwd = architect.getState().activeGarden || process.cwd();
        const prUrl = await ScmRituals.initiateAscensionPR(targetCwd, objective || "System Refinement");
        
        architect.initiateAscension(prUrl);
        await persistOne(id, architect);
        return { status: 'ascension_initiated', prUrl };
    } catch (err: any) {
        const status = err.message.includes('Denied') ? 403 : 500;
        return reply.status(status).send({ error: 'Ascension Failure', details: err.message });
    }
});

// Scm Orchestration: Execute Merger
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/scm/merge', async (request, reply) => {
    const { id } = request.params;
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    const state = architect.getState();
    if (!state.activeGarden) return reply.status(400).send({ error: 'No active garden to merge' });

    try {
        await ScmRituals.executeMerger(process.cwd(), state.activeGarden);
        architect.clearGarden();
        await persistOne(id, architect);
        return { status: 'merger_executed' };
    } catch (err: any) {
        return reply.status(403).send({ error: 'Merger Aborted', details: err.message });
    }
});

// Domain State Store
const architects = new Map<string, Architect>();

// Initial Restore
const restore = async () => {
    try {
        const restored = await ArchitectRepository.getAll();
        for (const [id, architect] of restored) {
            architects.set(id, architect);
        }
        console.log(`[Server] Restored ${architects.size} architects from the Holy Database.`);
    } catch (err) {
        console.warn(`[Server] Failed to restore from database, attempting legacy file...`);
        const state = await ProviderFactory.loadState(process.cwd());
        if (state) {
            for (const [id, architectState] of Object.entries(state)) {
                architects.set(id, new Architect(architectState as any));
            }
            console.log(`[Server] Restored ${architects.size} architects from legacy Apostolic Ledger.`);
        }
    }
};

await restore();

// Types
const ObjectiveSchema = z.object({
    text: z.string(),
    playbookId: z.string().optional(),
});

// Routes
fastify.get('/health', async () => {
    return { status: 'AWAKENED', service: 'MarieYOLO API', scope: 'Intimate' };
});

// Ritual: Garden Pulse
fastify.post('/v1/rituals/pulse', async () => {
    const logs = await Healer.gardenPulse(process.cwd());
    return { status: 'pulsed', logs };
});

// Ritual: Genesis
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/genesis', async (request, reply) => {
    const { id } = request.params;
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    const log = architect.performGenesisRitual();
    console.log(log);

    await persistOne(id, architect);

    // In a prototype, we just return success
    return { status: 'genesis_achieved', log };
});

// Sentinel Audit Endpoint
fastify.get('/v1/sentinel/audit', async () => {
    const report = await Sentinel.audit(process.cwd());
    return report;
});

// Create Session
fastify.post('/v1/sessions', async (request, reply) => {
    const sessionId = crypto.randomUUID();
    const architect = new Architect();
    architects.set(sessionId, architect);

    // Initial audit
    const report = await Sentinel.audit(process.cwd());
    architect.updateState({
        entropy: report.entropyScore,
        liturgicalPurity: report.ecclesiasticalViolations.length > 0 ? 70 : 100
    });

    await persistOne(sessionId, architect);

    return {
        id: sessionId,
        status: 'active',
        ...architect.getState(),
        createdAt: new Date().toISOString(),
    };
});

// Submit Objective
fastify.post<{ Params: { id: string } }>('/v1/sessions/:id/objective', async (request, reply) => {
    const { id } = request.params;
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect not found in the void' });

    const body = ObjectiveSchema.parse(request.body);

    // Technique: Strategic Planning Ritual
    console.log(architect.performStrategicPlanning(body.text));

    // Trigger real engine logic with Sub-Atomic personality
    engine.processObjective(body.text, async (data) => {
        if (data.type === 'status') {
            // Post-execution audit
            const report = await Sentinel.audit(process.cwd());

            architect.updateState({
                spiritPressure: data.spiritPressure,
                victoryStreak: data.victoryStreak,
                entropy: report.entropyScore,
                ratchetLocked: report.ratchetLocked,
                liturgicalPurity: Math.max(0, 100 - (report.ecclesiasticalViolations.length * 10))
            });

            if (report.ratchetLocked) {
                console.log('🚫 RATCHET LOCKED: Entropy rise detected. Ascension halted.');
            }
            await persistOne(id, architect);
        }
        console.log(`[MarieYOLO Update] Session ${id}:`, data);
    });

    return { status: 'technique_executed', architect: architect.getState() };
});

// WebSocket for real-time updates
fastify.register(async (fastify) => {
    fastify.get('/v1/sessions/:id/stream', { websocket: true }, (connection, req) => {
        const { id } = req.params as { id: string };
        const architect = architects.get(id);

        if (!architect) {
            connection.socket.send(JSON.stringify({ error: 'Architect not found' }));
            connection.socket.close();
            return;
        }

        connection.socket.send(JSON.stringify({
            type: 'status',
            text: 'Connected to the Vatican Pulse Stream (Sub-Atomic Scoped)',
            architect: architect.getState()
        }));
    });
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

start();
