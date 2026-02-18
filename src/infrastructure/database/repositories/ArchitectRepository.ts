import { MarieDatabase, ArchitectEntity, ObjectiveEntity } from '../MarieDatabase.js';
import { Architect } from '../../../domain/Architect.js';
import * as crypto from 'node:crypto';

export class ArchitectRepository {
    public static async getAll(projectId?: string): Promise<Map<string, Architect>> {
        const noormme = await MarieDatabase.getProjectInstance(projectId || 'global');
        const architectsRepo = noormme.getRepository<ArchitectEntity>('architects');
        const db = noormme.getKysely();

        const entities = await architectsRepo.findAll();
        const allObjectives = await db.selectFrom('objectives').selectAll().execute();

        const result = new Map<string, Architect>();

        for (const entity of entities) {
            const objectives = (allObjectives as any[]).filter((o: any) => o.session_id === entity.id);
            result.set(entity.id, Architect.fromEntity(entity, objectives));
        }

        return result;
    }

    public static async save(id: string, architect: Architect, projectId?: string): Promise<void> {
        const noormme = await MarieDatabase.getProjectInstance(projectId || 'global');
        const db = noormme.getKysely();

        const entity = architect.toEntity(id);
        const state = architect.getState();

        await db.transaction().execute(async (trx) => {
            // 1. Upsert architect
            const existing = await trx.selectFrom('architects')
                .select('id')
                .where('id', '=', id)
                .executeTakeFirst();

            if (existing) {
                await trx.updateTable('architects')
                    .set(entity)
                    .where('id', '=', id)
                    .execute();
            } else {
                await trx.insertInto('architects')
                    .values(entity)
                    .execute();
            }

            // 2. Handle objectives
            const existingObjectives = await trx.selectFrom('objectives')
                .selectAll()
                .where('session_id', '=', id)
                .execute();
                
            const existingTexts = new Set((existingObjectives as any[]).map((o: any) => o.text));

            for (const text of state.objectiveHistory) {
                if (!existingTexts.has(text)) {
                    await trx.insertInto('objectives')
                        .values({
                            id: crypto.randomUUID(),
                            session_id: id,
                            text,
                            created_at: new Date().toISOString()
                        })
                        .execute();
                }
            }
        });
    }

    public static async getById(id: string, projectId?: string): Promise<Architect | null> {
        const noormme = await MarieDatabase.getProjectInstance(projectId || 'global');
        const architectsRepo = noormme.getRepository<ArchitectEntity>('architects');
        const db = noormme.getKysely();

        const entity = await architectsRepo.findById(id);
        if (!entity) return null;

        const objectives = await db.selectFrom('objectives')
            .selectAll()
            .where('session_id', '=', id)
            .execute();
            
        return Architect.fromEntity(entity, objectives);
    }
}
