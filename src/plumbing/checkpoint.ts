import { CheckpointService } from '../infrastructure/scm/CheckpointService.js';
import * as path from 'path';

const checkpointService = new CheckpointService();
const cwd = process.cwd();

async function run() {
    const args = process.argv.slice(2);
    const command = args[0];

    try {
        switch (command) {
            case 'save':
                const label = args[1] || 'Manual Checkpoint';
                const sha = await checkpointService.createCheckpoint(cwd, label);
                console.log(`✅ Checkpoint created successfully: ${sha}`);
                break;

            case 'list':
                const checkpoints = await checkpointService.listCheckpoints(cwd);
                if (checkpoints.length === 0) {
                    console.log('No checkpoints found.');
                } else {
                    console.log('\n🕰️ Available Checkpoints:');
                    checkpoints.forEach((cp, i) => {
                        console.log(`${i + 1}. [${cp.sha.substring(0, 7)}] ${cp.label} (${new Date(cp.date).toLocaleString()})`);
                    });
                    console.log('');
                }
                break;

            case 'restore':
                const targetSha = args[1];
                if (!targetSha) {
                    console.error('❌ Error: Please provide a commit SHA or index to restore.');
                    process.exit(1);
                }

                let shaToRestore = targetSha;
                // Handle index-based restore
                if (!isNaN(parseInt(targetSha))) {
                    const list = await checkpointService.listCheckpoints(cwd);
                    const index = parseInt(targetSha) - 1;
                    if (list[index]) {
                        shaToRestore = list[index].sha;
                    }
                }

                await checkpointService.restoreCheckpoint(cwd, shaToRestore);
                console.log(`✅ Successfully rolled back to: ${shaToRestore}`);
                break;

            default:
                console.log(`
Usage:
  npm run checkpoint <label>   - Save current state
  npm run checkpoints         - List all checkpoints
  npm run rollback <sha|idx>  - Restore to a previous state
`);
        }
    } catch (error: any) {
        console.error(`❌ Operation failed: ${error.message}`);
        process.exit(1);
    }
}

run();
