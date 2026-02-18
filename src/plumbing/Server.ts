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
import { ProjectRepository } from '../infrastructure/database/repositories/ProjectRepository.js';
import { UserRepository } from '../infrastructure/database/repositories/UserRepository.js';

const fastify = Fastify({ logger: true });
const engine = new MarieVertexEngine();

// Register Plugins
const setup = async () => {
    await fastify.register(cors, { origin: true });
    await fastify.register(websocket);
};

await setup();

/**
 * RBAC & Auth Middleware
 */
fastify.addHook('preHandler', async (request, reply) => {
    const apiKey = request.headers['x-api-key'] as string;
    if (!apiKey) return; // Allow some public routes if needed, or enforce strictly

    const user = await UserRepository.getByApiKey(apiKey);
    if (!user) {
        return reply.status(401).send({ error: 'Unauthorized: Invalid API Key' });
    }
    (request as any).user = user;
});

// Helper: Get Project ID from Header
const getProjectId = (request: any): string => {
    return (request.headers['x-project-id'] as string) || 'global';
};

// Helper: Persist One Architect
const persistOne = async (id: string, architect: Architect, projectId: string) => {
    await ArchitectRepository.save(id, architect, projectId);
};

// User Management: Register
fastify.post<{ Body: { email: string } }>('/v1/users/register', async (request, reply) => {
    const { email } = request.body;
    const existing = await UserRepository.getByEmail(email);
    if (existing) return reply.status(400).send({ error: 'User already exists' });
    
    const user = await UserRepository.register(email);
    return { status: 'user_created', user };
});

// Project Management: Create Project
fastify.post<{ Body: { name: string } }>('/v1/projects', async (request, reply) => {
    const user = (request as any).user;
    if (!user) return reply.status(401).send({ error: 'Authentication required' });

    const { name } = request.body;
    const project = await ProjectRepository.create(name, user.id);
    return { status: 'project_created', project };
});

// Generic Data Access: Powering User Apps
fastify.get<{ Params: { table: string } }>('/v1/data/:table', async (request, reply) => {
    const { table } = request.params;
    const projectId = getProjectId(request);
    
    // Safety check: Don't allow direct access to sacred tables via this generic endpoint
    const sacredTables = ['architects', 'objectives', 'audit_reports', 'engine_logs', 'projects', 'users'];
    if (sacredTables.includes(table)) return reply.status(403).send({ error: 'Access Denied: Sacred Schema protected' });

    try {
        const repo = await MarieDatabase.getDynamicRepository<any>(projectId, table);
        const data = await repo.findAll();
        return { table, count: data.length, data };
    } catch (err: any) {
        return reply.status(404).send({ error: `Table ${table} not found or inaccessible` });
    }
});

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

// Ritual: Genesis (Dynamic Schema Application)
fastify.post<{ Params: { id: string }, Body: { ddl: string } }>('/v1/sessions/:id/genesis', async (request, reply) => {
    const { id } = request.params;
    const { ddl } = request.body;
    const projectId = getProjectId(request);
    const architect = architects.get(id);
    if (!architect) return reply.status(404).send({ error: 'Architect missing' });

    try {
        await MarieDatabase.applyUserSchema(projectId, ddl);
        const log = architect.performGenesisRitual();
        await persistOne(id, architect, projectId);
        await EngineLogRepository.log(projectId, id, 'GENESIS', 'User Schema Awakened', { ddl });
        return { status: 'genesis_achieved', log };
    } catch (err: any) {
        return reply.status(500).send({ error: 'Genesis Failed', details: err.message });
    }
});

// Domain State Store
const architects = new Map<string, Architect>();

// Routes
fastify.get('/health', async () => {
    return { status: 'AWAKENED', service: 'MarieYOLO API', scope: 'Intimate' };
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
