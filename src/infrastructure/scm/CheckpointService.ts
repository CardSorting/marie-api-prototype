import { GitProvider, ProviderFactory, ScmProvider } from './ScmProvider.js';
import * as path from 'path';

export interface Checkpoint {
    sha: string;
    date: string;
    message: string;
    label?: string;
}

export class CheckpointService {
    private scm: ScmProvider;
    private readonly CHECKPOINT_PREFIX = 'CP-';

    constructor(scm?: ScmProvider) {
        this.scm = scm || ProviderFactory.getProvider('git');
    }

    async createCheckpoint(cwd: string, label: string): Promise<string> {
        const timestamp = new Date().toISOString();
        const message = `${this.CHECKPOINT_PREFIX} [${label}] ${timestamp}`;
        console.log(`[CheckpointService] Initiating checkpoint: ${label}`);
        return await this.scm.commit(cwd, message);
    }

    async listCheckpoints(cwd: string): Promise<Checkpoint[]> {
        const logs = await this.scm.getLog(cwd, 50);
        return logs
            .filter(log => log.message.startsWith(this.CHECKPOINT_PREFIX))
            .map(log => ({
                sha: log.hash,
                date: log.date,
                message: log.message,
                label: this.extractLabel(log.message)
            }));
    }

    async restoreCheckpoint(cwd: string, sha: string): Promise<void> {
        console.log(`[CheckpointService] Restoring checkpoint: ${sha}`);
        await this.scm.rollback(cwd, sha);
    }

    private extractLabel(message: string): string {
        const match = message.match(/\[(.*?)\]/);
        return match ? match[1] : 'Unknown';
    }
}
