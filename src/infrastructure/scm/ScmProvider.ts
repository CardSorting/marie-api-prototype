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
}

export class GitProvider implements ScmProvider {
    private git(cwd: string): SimpleGit {
        return simpleGit(cwd);
    }

    async status(cwd: string): Promise<string> {
        const status = await this.git(cwd).status();
        return status.isClean() ? "Clean" : "Modified";
    }

    async createBranch(cwd: string, branchName: string): Promise<void> {
        await this.git(cwd).checkoutLocalBranch(branchName);
    }

    async commit(cwd: string, message: string): Promise<string> {
        await this.git(cwd).add('.');
        const result = await this.git(cwd).commit(message);
        return result.commit;
    }

    async push(cwd: string, branchName: string): Promise<void> {
        // In a real environment, we'd setup origin
        // await this.git(cwd).push('origin', branchName);
        console.log(`[ScmProvider] Pushing ${branchName} to origin (Simulated)`);
    }

    async createPR(payload: PRPayload): Promise<string> {
        console.log(`[ScmProvider] Creating PR: ${payload.title} (${payload.head} -> ${payload.base})`);
        return `https://github.com/marie/api/pull/${Math.floor(Math.random() * 1000)}`;
    }

    async manageWorktree(cwd: string, action: 'add' | 'remove', worktreePath?: string, branch?: string): Promise<void> {
        if (action === 'add' && worktreePath && branch) {
            await execAsync(`git worktree add "${worktreePath}" ${branch}`, { cwd });
        } else if (action === 'remove' && worktreePath) {
            await execAsync(`git worktree remove "${worktreePath}"`, { cwd });
        }
    }
}
