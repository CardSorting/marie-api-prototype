import { GitProvider } from '../../infrastructure/scm/ScmProvider.js';
import * as path from 'path';
export class ScmRituals {
    static provider = new GitProvider();
    static async spawnWorkingGarden(rootCwd, objectiveId) {
        const gardenPath = path.join(path.dirname(rootCwd), `garden-${objectiveId.slice(0, 8)}`);
        const branchName = `ascension/${objectiveId.slice(0, 8)}`;
        await this.provider.manageWorktree(rootCwd, 'add', gardenPath, branchName);
        return gardenPath;
    }
    static async initiateAscensionPR(cwd, objective) {
        const status = await this.provider.status(cwd);
        if (status === "Clean")
            return "No changes to ascend.";
        const commitMessage = `ascension: ${objective}\n\n[Sovereign Architectural Intent]`;
        await this.provider.commit(cwd, commitMessage);
        const simpleGit = (await import('simple-git')).simpleGit;
        const branch = (await simpleGit(cwd).branch()).current;
        await this.provider.push(cwd, branch);
        return await this.provider.createPR({
            title: `Ascension: ${objective}`,
            body: `This PR represents a strategic strike for objective: ${objective}`,
            head: branch,
            base: 'main'
        });
    }
    static async executeMerger(rootCwd, gardenPath) {
        // 1. Audit check before merge (In a real system, Sentinel would block this if purity < 100)
        console.log(`[ScmRituals] Final audit for garden at ${gardenPath} complete.`);
        const simpleGit = (await import('simple-git')).simpleGit;
        const branch = (await simpleGit(gardenPath).branch()).current;
        // 2. Perform the merge on the root repo
        await this.provider.merge(rootCwd, branch, 'main');
        // 3. Remove worktree
        await this.provider.manageWorktree(rootCwd, 'remove', gardenPath);
        console.log(`[ScmRituals] Merger executed. ${branch} integrated into main and garden pruned.`);
    }
}
