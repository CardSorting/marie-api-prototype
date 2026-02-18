import { ProviderFactory, ScmProvider } from '../../infrastructure/scm/ScmProvider.js';
import { Sentinel } from '../../plumbing/analysis/Sentinel.js';
import * as path from 'path';
import * as fs from 'fs/promises';

export class ScmRituals {
    private static provider: ScmProvider = ProviderFactory.getProvider('git');

    public static async spawnWorkingGarden(rootCwd: string, objectiveId: string): Promise<string> {
        const gardenPath = path.join(path.dirname(rootCwd), `garden-${objectiveId.slice(0, 8)}`);
        const branchName = `ascension/${objectiveId.slice(0, 8)}`;

        await this.provider.manageWorktree(rootCwd, 'add', gardenPath, branchName);

        return gardenPath;
    }

    public static async initiateAscensionPR(cwd: string, objective: string): Promise<string> {
        // 1. Pre-Ascension Audit
        const report = await Sentinel.audit(cwd);
        if (report.ratchetLocked) {
            throw new Error(`Ascension Denied: Entropy rise detected (${report.entropyDelta}). Restore liturgical purity first.`);
        }

        const status = await this.provider.status(cwd);
        if (status === "Clean") return "No changes to ascend.";

        const commitMessage = `ascension: ${objective}\n\n[Sovereign Architectural Intent]\nEntropy: ${report.entropyScore}\nStability: ${report.stability}`;
        await this.provider.commit(cwd, commitMessage);

        const simpleGit = (await import('simple-git')).simpleGit;
        const branch = (await simpleGit(cwd).branch()).current;
        await this.provider.push(cwd, branch);

        return await this.provider.createPR({
            title: `Ascension: ${objective}`,
            body: `## Sovereign Ascension Report\n**Objective**: ${objective}\n**Stability**: ${report.stability}\n**Entropy**: ${report.entropyScore}\n\nThis PR represents a strategic strike for architectural perfection.`,
            head: branch,
            base: 'main'
        });
    }

    public static async executeMerger(rootCwd: string, gardenPath: string): Promise<void> {
        // 1. Canonical Audit
        console.log(`[ScmRituals] Finalizing Canonical Audit for garden at ${gardenPath}...`);
        const report = await Sentinel.audit(gardenPath);
        
        if (report.entropyScore > 100 || report.stability === 'Toxic') {
            throw new Error(`Merger Aborted: Garden stability is ${report.stability}. Prune and refine before integration.`);
        }

        const simpleGit = (await import('simple-git')).simpleGit;
        const branch = (await simpleGit(gardenPath).branch()).current;

        // 2. Perform the merge on the root repo
        await this.provider.merge(rootCwd, branch, 'main');

        // 3. Remove worktree
        await this.provider.manageWorktree(rootCwd, 'remove', gardenPath);
        
        console.log(`[ScmRituals] Merger executed. ${branch} integrated into main and garden pruned.`);
    }
}
