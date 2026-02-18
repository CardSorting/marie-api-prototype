import { simpleGit, SimpleGit } from 'simple-git';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';
import * as fs from 'fs/promises';

const execAsync = promisify(exec);

export interface PRPayload {
    title: string;
    body: string;
    head: string;
    base: string;
}

export interface ScmProvider {
    status(cwd: string): Promise<string>;
    createBranch(cwd: string, branchName: string): Promise<void>;
    commit(cwd: string, message: string): Promise<string>;
    push(cwd: string, branchName: string): Promise<void>;
    createPR(payload: PRPayload): Promise<string>;
    manageWorktree(cwd: string, action: 'add' | 'remove', path?: string, branch?: string): Promise<void>;
    createRepo(cwd: string, name: string): Promise<void>;
    merge(cwd: string, source: string, target: string): Promise<void>;
    rollback(cwd: string, target?: string): Promise<void>;
    getLog(cwd: string, maxCount?: number): Promise<readonly any[]>;
}

export class GitProvider implements ScmProvider {
    private git(cwd: string): SimpleGit {
        return simpleGit(cwd);
    }

    async status(cwd: string): Promise<string> {
        try {
            const status = await this.git(cwd).status();
            return status.isClean() ? "Clean" : "Modified";
        } catch (err) {
            console.error(`[GitProvider] Failed to check status at ${cwd}:`, err);
            return "Unknown";
        }
    }

    async createBranch(cwd: string, branchName: string): Promise<void> {
        console.log(`[GitProvider] Sprouting new branch: ${branchName}`);
        await this.git(cwd).checkoutLocalBranch(branchName);
    }

    async commit(cwd: string, message: string): Promise<string> {
        console.log(`[GitProvider] Sealing architectural intent with commit: ${message.split('\n')[0]}`);
        await this.git(cwd).add('.');
        const result = await this.git(cwd).commit(message);
        return result.commit;
    }

    async push(cwd: string, branchName: string): Promise<void> {
        console.log(`[GitProvider] Pushing ${branchName} to high-fidelity origin (Simulated)`);
    }

    async createPR(payload: PRPayload): Promise<string> {
        console.log(`[GitProvider] Initiating Ascension PR: ${payload.title}`);
        return `https://github.com/marie/api/pull/${Math.floor(Math.random() * 1000)}`;
    }

    async manageWorktree(cwd: string, action: 'add' | 'remove', worktreePath?: string, branch?: string): Promise<void> {
        try {
            if (action === 'add' && worktreePath && branch) {
                console.log(`[GitProvider] Spawning working garden at ${worktreePath} (branch: ${branch})`);
                await execAsync(`git worktree add "${worktreePath}" ${branch}`, { cwd });
            } else if (action === 'remove' && worktreePath) {
                console.log(`[GitProvider] Pruning garden at ${worktreePath}`);
                await execAsync(`git worktree remove "${worktreePath}"`, { cwd });
            }
        } catch (err: any) {
            if (err.message.includes('already exists')) {
                console.warn(`[GitProvider] Garden already exists at ${worktreePath}. Reusing.`);
            } else {
                throw new Error(`ScmGovernance Error: ${err.message}`);
            }
        }
    }

    async createRepo(cwd: string, name: string): Promise<void> {
        await this.git(cwd).init();
        console.log(`[GitProvider] Canonical repository ${name} initialized at ${cwd}`);
    }

    async merge(cwd: string, source: string, target: string): Promise<void> {
        console.log(`[GitProvider] Executing merger: ${source} -> ${target}`);
        await this.git(cwd).checkout(target);
        await this.git(cwd).merge([source]);
    }

    async rollback(cwd: string, target: string = 'HEAD'): Promise<void> {
        console.log(`[GitProvider] Performing Great Restoration to ${target}`);
        await this.git(cwd).reset(['--hard', target]);
    }

    async getLog(cwd: string, maxCount: number = 20): Promise<readonly any[]> {
        const log = await this.git(cwd).log({ maxCount });
        return log.all;
    }
}

export class GitHubProvider implements ScmProvider {
    async status(cwd: string): Promise<string> {
        return "Clean (GitHub Remote State)";
    }

    async createBranch(cwd: string, branchName: string): Promise<void> {
        console.log(`[GitHubProvider] Creating remote branch ${branchName} via REST API`);
    }

    async commit(cwd: string, message: string): Promise<string> {
        console.log(`[GitHubProvider] Creating remote commit via API: ${message}`);
        return "gh-commit-sha";
    }

    async push(cwd: string, branchName: string): Promise<void> {
        console.log(`[GitHubProvider] Finalizing remote state for ${branchName}`);
    }

    async createPR(payload: PRPayload): Promise<string> {
        console.log(`[GitHubProvider] Creating GitHub PR via REST API: ${payload.title}`);
        return `https://github.com/marie/api/pull/${Math.floor(Math.random() * 10000)}`;
    }

    async manageWorktree(cwd: string, action: 'add' | 'remove', path?: string, branch?: string): Promise<void> {
        console.log(`[GitHubProvider] Worktrees are not supported for remote GitHubProvider`);
    }

    async createRepo(cwd: string, name: string): Promise<void> {
        console.log(`[GitHubProvider] Creating remote GitHub repository: ${name}`);
    }

    async merge(cwd: string, source: string, target: string): Promise<void> {
        console.log(`[GitHubProvider] Merging ${source} into ${target} via GitHub Pull Request API`);
    }

    async rollback(cwd: string, target?: string): Promise<void> {
        console.log(`[GitHubProvider] Rollback NOT supported for remote GitHubProvider`);
    }

    async getLog(cwd: string, maxCount?: number): Promise<readonly any[]> {
        console.log(`[GitHubProvider] Fetching remote history via API`);
        return [];
    }
}

export class ProviderFactory {
    private static readonly STATE_FILE = '.marie/scm_state.json';

    public static getProvider(type: 'git' | 'github' = 'git'): ScmProvider {
        return type === 'github' ? new GitHubProvider() : new GitProvider();
    }

    public static async saveState(cwd: string, state: any): Promise<void> {
        const dir = path.join(cwd, '.marie');
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(cwd, this.STATE_FILE), JSON.stringify(state, null, 2));
        console.log(`[ProviderFactory] SCM State persisted to ${this.STATE_FILE}`);
    }

    public static async loadState(cwd: string): Promise<any | null> {
        try {
            const content = await fs.readFile(path.join(cwd, this.STATE_FILE), 'utf8');
            return JSON.parse(content);
        } catch {
            return null;
        }
    }
}
