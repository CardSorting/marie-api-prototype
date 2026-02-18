import { MarieDatabase } from '../MarieDatabase.js';
import * as crypto from 'node:crypto';

export interface UserEntity {
    id: string;
    email: string;
    api_key: string;
    created_at: string;
}

export class UserRepository {
    public static async register(email: string): Promise<UserEntity> {
        const registry = await MarieDatabase.getGlobalRegistry();
        const repo = registry.getRepository<UserEntity>('users');

        const user: UserEntity = {
            id: crypto.randomUUID(),
            email,
            api_key: `mk_${crypto.randomBytes(24).toString('hex')}`,
            created_at: new Date().toISOString()
        };

        await repo.create(user);
        return user;
    }

    public static async getByEmail(email: string): Promise<UserEntity | null> {
        const registry = await MarieDatabase.getGlobalRegistry();
        const repo = registry.getRepository<UserEntity>('users');
        // NOORMME Proxy findBy
        return await (repo as any).findByEmail(email);
    }

    public static async getByApiKey(apiKey: string): Promise<UserEntity | null> {
        const registry = await MarieDatabase.getGlobalRegistry();
        const repo = registry.getRepository<UserEntity>('users');
        return await (repo as any).findByApiKey(apiKey);
    }
}
