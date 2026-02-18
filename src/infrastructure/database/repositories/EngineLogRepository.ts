import { MarieDatabase, EngineLogEntity } from '../MarieDatabase.js';
import * as crypto from 'node:crypto';

export class EngineLogRepository {
    public static async log(projectId: string, sessionId: string, type: string, message: string, metadata?: any): Promise<void> {
        try {
            const noormme = await MarieDatabase.getProjectInstance(projectId);
            const repo = noormme.getRepository<EngineLogEntity>('engine_logs');

            await repo.create({
                id: crypto.randomUUID(),
                session_id: sessionId,
                type,
                message,
                metadata: metadata ? JSON.stringify(metadata) : null,
                created_at: new Date().toISOString()
            });
        } catch (err) {
            console.error('[EngineLogRepository] Failed to save log:', err);
        }
    }

    public static async getLogs(projectId: string, sessionId: string): Promise<EngineLogEntity[]> {
        const noormme = await MarieDatabase.getProjectInstance(projectId);
        const db = noormme.getKysely();

        const result = await db.selectFrom('engine_logs')
            .selectAll()
            .where('session_id', '=', sessionId)
            .orderBy('created_at', 'asc')
            .execute();
            
        return result as EngineLogEntity[];
    }
}
