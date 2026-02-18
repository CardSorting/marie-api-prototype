import { MarieDatabase, AuditReportEntity } from '../MarieDatabase.js';
import { SentinelReport } from '../../../plumbing/analysis/Sentinel.js';
import * as crypto from 'node:crypto';

export class AuditRepository {
    public static async save(report: SentinelReport, projectId: string, sessionId?: string): Promise<void> {
        const noormme = await MarieDatabase.getProjectInstance(projectId);
        const repo = noormme.getRepository<AuditReportEntity>('audit_reports');

        await repo.create({
            id: crypto.randomUUID(),
            session_id: sessionId || 'global',
            timestamp: report.timestamp,
            entropy_score: report.entropyScore,
            entropy_delta: report.entropyDelta,
            stability: report.stability,
            ratchet_locked: report.ratchetLocked ? 1 : 0,
            zone_violations: JSON.stringify(report.zoneViolations),
            circular_dependencies: JSON.stringify(report.circularDependencies),
            duplication: JSON.stringify(report.duplication),
            ecclesiastical_violations: JSON.stringify(report.ecclesiasticalViolations),
            hotspots: JSON.stringify(report.hotspots),
            created_at: new Date().toISOString()
        });
    }

    public static async getLatest(projectId: string, sessionId?: string): Promise<AuditReportEntity | null> {
        const noormme = await MarieDatabase.getProjectInstance(projectId);
        const db = noormme.getKysely();

        let query = db.selectFrom('audit_reports')
            .selectAll()
            .orderBy('timestamp', 'desc')
            .limit(1);

        if (sessionId) {
            query = query.where('session_id', '=', sessionId);
        }

        const result = await query.executeTakeFirst();
        return (result as AuditReportEntity) || null;
    }
}
