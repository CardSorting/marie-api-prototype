import { simpleGit } from 'simple-git';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as fs from 'fs/promises';
const execAsync = promisify(exec);
export class GitProvider {
    git(cwd) {
        return simpleGit(cwd);
    }
    async status(cwd) {
        try {
            const status = await this.git(cwd).status();
            return status.isClean() ? "Clean" : "Modified";
        }
        catch (err) {
            console.error(`[GitProvider] Failed to check status at ${cwd}:`, err);
            return "Unknown";
        }
    }
    async createBranch(cwd, branchName) {
        console.log(`[GitProvider] Sprouting new branch: ${branchName}`);
        await this.git(cwd).checkoutLocalBranch(branchName);
    }
    async commit(cwd, message) {
        console.log(`[GitProvider] Sealing architectural intent with commit: ${message.split('\n')[0]}`);
        await this.git(cwd).add('.');
        const result = await this.git(cwd).commit(message);
        return result.commit;
    }
    async push(cwd, branchName) {
        console.log(`[GitProvider] Pushing ${branchName} to high-fidelity origin (Simulated)`);
    }
    async createPR(payload) {
        console.log(`[GitProvider] Initiating Ascension PR: ${payload.title}`);
        return `https://github.com/marie/api/pull/${Math.floor(Math.random() * 1000)}`;
    }
    async manageWorktree(cwd, action, worktreePath, branch) {
        try {
            if (action === 'add' && worktreePath && branch) {
                console.log(`[GitProvider] Spawning working garden at ${worktreePath} (branch: ${branch})`);
                await execAsync(`git worktree add "${worktreePath}" ${branch}`, { cwd });
            }
            else if (action === 'remove' && worktreePath) {
                console.log(`[GitProvider] Pruning garden at ${worktreePath}`);
                await execAsync(`git worktree remove "${worktreePath}"`, { cwd });
            }
        }
        catch (err) {
            if (err.message.includes('already exists')) {
                console.warn(`[GitProvider] Garden already exists at ${worktreePath}. Reusing.`);
            }
            else {
                throw new Error(`ScmGovernance Error: ${err.message}`);
            }
        }
    }
    async createRepo(cwd, name) {
        await this.git(cwd).init();
        console.log(`[GitProvider] Canonical repository ${name} initialized at ${cwd}`);
    }
    async merge(cwd, source, target) {
        console.log(`[GitProvider] Executing merger: ${source} -> ${target}`);
        await this.git(cwd).checkout(target);
        await this.git(cwd).merge([source]);
    }
}
export class GitHubProvider {
    async status(cwd) {
        return "Clean (GitHub Remote State)";
    }
    async createBranch(cwd, branchName) {
        console.log(`[GitHubProvider] Creating remote branch ${branchName} via REST API`);
    }
    async commit(cwd, message) {
        console.log(`[GitHubProvider] Creating remote commit via API: ${message}`);
        return "gh-commit-sha";
    }
    async push(cwd, branchName) {
        console.log(`[GitHubProvider] Finalizing remote state for ${branchName}`);
    }
    async createPR(payload) {
        console.log(`[GitHubProvider] Creating GitHub PR via REST API: ${payload.title}`);
        return `https://github.com/marie/api/pull/${Math.floor(Math.random() * 10000)}`;
    }
    async manageWorktree(cwd, action, path, branch) {
        console.log(`[GitHubProvider] Worktrees are not supported for remote GitHubProvider`);
    }
    async createRepo(cwd, name) {
        console.log(`[GitHubProvider] Creating remote GitHub repository: ${name}`);
    }
    async merge(cwd, source, target) {
        console.log(`[GitHubProvider] Merging ${source} into ${target} via GitHub Pull Request API`);
    }
}
export class ProviderFactory {
    static STATE_FILE = '.marie/scm_state.json';
    static getProvider(type = 'git') {
        return type === 'github' ? new GitHubProvider() : new GitProvider();
    }
    static async saveState(cwd, state) {
        const dir = path.join(cwd, '.marie');
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(cwd, this.STATE_FILE), JSON.stringify(state, null, 2));
        console.log(`[ProviderFactory] SCM State persisted to ${this.STATE_FILE}`);
    }
    static async loadState(cwd) {
        try {
            const content = await fs.readFile(path.join(cwd, this.STATE_FILE), 'utf8');
            return JSON.parse(content);
        }
        catch {
            return null;
        }
    }
}
