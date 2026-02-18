import { GitProvider, ScmProvider } from '../../infrastructure/scm/ScmProvider.js';
import * as path from 'path';
import * as fs from 'fs/promises';

export class ScmRituals {
    private static provider: ScmProvider = new GitProvider();

    public static async spawnWorkingGarden(rootCwd: string, objectiveId: string): Promise<string> {
        const gardenPath = path.join(path.dirname(rootCwd), `garden-${objectiveId.slice(0, 8)}`);
        const branchName = `ascension/${objectiveId.slice(0, 8)}`;

        await this.provider.manageWorktree(rootCwd, 'add', gardenPath, branchName);

        return gardenPath;
    }

    public static async initiateAscensionPR(cwd: string, objective: string): Promise<string> {
        const status = await this.provider.status(cwd);
        if (status === "Clean") return "No changes to ascend.";

        const commitMessage = `ascension: ${objective}\n\n[Sovereign Architectural Intent]`;
        await this.provider.commit(cwd, commitMessage);

        const branch = (await (await import('simple-git')).simpleGit(cwd).branch()).current;
        await this.provider.push(cwd, branch);

        return await this.provider.createPR({
            title: `Ascension: ${objective}`,
            body: `This PR represents a strategic strike for objective: ${objective}`,
            head: branch,
            base: 'main'
        });
    }

    public static async executeMerger(rootCwd: string, gardenPath: string): Promise<void> {
        // 1. Audit check before merge (Sentinel integration would happen here)
        // 2. Remove worktree
        await this.provider.manageWorktree(rootCwd, 'remove', gardenPath);
    }
}
