import { MarieDatabase, ArchitectEntity, ObjectiveEntity } from '../MarieDatabase.js';
import { Architect } from '../../../domain/Architect.js';
import * as crypto from 'node:crypto';

export class ArchitectRepository {
    public static async getAll(): Promise<Map<string, Architect>> {
        const noormme = await MarieDatabase.getInstance();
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

    public static async save(id: string, architect: Architect): Promise<void> {
        const noormme = await MarieDatabase.getInstance();
        const architectsRepo = noormme.getRepository<ArchitectEntity>('architects');
        const objectivesRepo = noormme.getRepository<ObjectiveEntity>('objectives');
        const db = noormme.getKysely();

        const entity = architect.toEntity(id);
        const state = architect.getState();

        // Upsert architect
        const existing = await architectsRepo.findById(id);
        if (existing) {
            await architectsRepo.update(entity);
        } else {
            await architectsRepo.create(entity);
        }

        // Handle objectives
        const existingObjectives = await db.selectFrom('objectives')
            .selectAll()
            .where('session_id', '=', id)
            .execute();
            
        const existingTexts = new Set((existingObjectives as any[]).map((o: any) => o.text));

        for (const text of state.objectiveHistory) {
            if (!existingTexts.has(text)) {
                await objectivesRepo.create({
                    id: crypto.randomUUID(),
                    session_id: id,
                    text,
                    created_at: new Date().toISOString()
                });
            }
        }
    }

    public static async getById(id: string): Promise<Architect | null> {
        const noormme = await MarieDatabase.getInstance();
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
