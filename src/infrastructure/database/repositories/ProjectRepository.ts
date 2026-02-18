import { MarieDatabase } from '../MarieDatabase.js';
import * as crypto from 'node:crypto';

export interface ProjectEntity {
    id: string;
    owner_id: string;
    name: string;
    status: string;
    config: string | null;
    created_at: string;
}

export class ProjectRepository {
    public static async create(name: string, ownerId: string): Promise<ProjectEntity> {
        const registry = await MarieDatabase.getGlobalRegistry();
        const repo = registry.getRepository<ProjectEntity>('projects');

        const project: ProjectEntity = {
            id: crypto.randomUUID(),
            owner_id: ownerId,
            name,
            status: 'active',
            config: null,
            created_at: new Date().toISOString()
        };

        await repo.create(project);
        return project;
    }

    public static async getById(id: string): Promise<ProjectEntity | null> {
        const registry = await MarieDatabase.getGlobalRegistry();
        const repo = registry.getRepository<ProjectEntity>('projects');
        return await repo.findById(id);
    }

    public static async listForUser(userId: string): Promise<ProjectEntity[]> {
        const registry = await MarieDatabase.getGlobalRegistry();
        const db = registry.getKysely();

        const result = await db.selectFrom('projects')
            .selectAll()
            .where('owner_id', '=', userId)
            .execute();
            
        return result as ProjectEntity[];
    }
}
