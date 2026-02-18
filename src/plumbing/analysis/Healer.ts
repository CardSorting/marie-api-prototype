import { SurgicalMender, PrecisionFix } from './SurgicalMender.js';
import { Sentinel } from './Sentinel.js';
import * as fs from "node:fs/promises";
import * as path from "node:path";

export class Healer {
    public static async gardenPulse(workspaceDir: string): Promise<string[]> {
        const logs: string[] = ["RITUAL BEGIN: Garden Pulse initiated. Scanning for Low-Spirit entropy..."];

        const files = await this.getAllFiles(workspaceDir);
        let totalFixed = 0;

        for (const file of files) {
            const content = await fs.readFile(file, "utf-8");
            const fixes: PrecisionFix[] = [];

            // 1. Surgical Mending (Simulated Lint issues)
            if (content.includes("let ") && !content.includes(" = ")) {
                // Should probably be const if not reassigned (simplified check)
            }

            // 2. Type Sovereignty
            const sovereignFixCount = await SurgicalMender.enforceTypeSovereignty(file);
            if (sovereignFixCount > 0) {
                logs.push(`✅ [Type Sovereignty] Restored purity to ${path.basename(file)}.`);
                totalFixed += sovereignFixCount;
            }

            // 3. Unused Vars (Simulation)
            if (content.match(/\bconst\s+temp\b/)) {
                const mended = await SurgicalMender.mend(file, [{
                    line: content.split('\n').findIndex(l => l.includes('const _temp')) + 1,
                    ruleId: 'unused-var',
                    message: "Variable 'temp' is defined but never used"
                }]);
                if (mended.mended) {
                    logs.push(`✅ [Ghost Mending] Hidden unused var in ${path.basename(file)}.`);
                    totalFixed += mended.fixedCount;
                }
            }
        }

        logs.push(`RITUAL COMPLETE: ${totalFixed} sub-atomic leaks sealed. Garden is harmonious.`);
        return logs;
    }

    private static async getAllFiles(dir: string): Promise<string[]> {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        const files = await Promise.all(entries.map((entry) => {
            const res = path.resolve(dir, entry.name);
            if (res.includes("node_modules") || res.includes(".git")) return [];
            return entry.isDirectory() ? this.getAllFiles(res) : res;
        }));
        return files.flat().filter(f => /\.(ts|tsx)$/.test(f as string));
    }
}
