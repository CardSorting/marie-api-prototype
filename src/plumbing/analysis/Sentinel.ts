import * as path from "node:path";
import * as fs from "node:fs/promises";
import * as crypto from "node:crypto";
import { ComplexityService } from "./ComplexityService.js";
import { AuditRepository } from "../../infrastructure/database/repositories/AuditRepository.js";

export interface SentinelReport {
    timestamp: string;
    zoneViolations: string[];
    circularDependencies: string[];
    duplication: string[];
    entropyScore: number;
    entropyDelta: number;
    stability: "Stable" | "Fluid" | "Fragile" | "Toxic";
    hotspots: string[];
    ecclesiasticalViolations: string[];
    graphDefinition: string;
    ratchetLocked: boolean;
    passed: boolean;
}

interface SentinelState {
    lastEntropy: number;
    history: { date: string; entropy: number }[];
    fileHashes: Record<string, string>; // Path -> hash
}

/**
 * MARIE SENTINEL (FULL SOVEREIGNTY): The Vatican Guardian.
 * Enforces architectural purity, the Ratchet Protocol, and Ecclesiastical Navigation Law.
 */
export class Sentinel {
    private static readonly ZONES = {
        DOMAIN: "domain",
        INFRASTRUCTURE: "infrastructure",
        PLUMBING: "plumbing",
    };

    private static readonly STATE_FILE = ".marie/sentinel_state.json";

    public static async audit(workingDir: string, projectId: string, sessionId?: string): Promise<SentinelReport> {
        const allFiles = await this.getAllFiles(workingDir);
        const state = await this.loadState(workingDir);

        const zoneViolations: string[] = [];
        const circularDependencies: string[] = [];
        const duplication: string[] = [];
        const ecclesiasticalViolations: string[] = [];
        const toxicFiles: string[] = [];

        const dependencyGraph = new Map<string, string[]>();
        const semanticHashMap = new Map<string, string>(); // Hash -> RelativePath
        const newHashes: Record<string, string> = {};

        for (const file of allFiles) {
            const content = await fs.readFile(file, "utf8");
            const relativePath = path.relative(workingDir, file);

            // 1. Semantic Duplication
            const hash = this.computeSemanticHash(content);
            newHashes[relativePath] = hash;

            if (semanticHashMap.has(hash)) {
                const original = semanticHashMap.get(hash)!;
                if (original !== relativePath) {
                    duplication.push(`[Semantic Duplicate] ${relativePath} matches ${original}`);
                }
            } else {
                semanticHashMap.set(hash, relativePath);
            }

            // 2. Dependency Extraction
            const rawImports = this.extractImports(content);
            const resolvedImports = (await Promise.all(
                rawImports.map(i => this.resolveImport(i, file, workingDir))
            )).filter(Boolean) as string[];

            dependencyGraph.set(relativePath, resolvedImports);

            // 3. Zone & Ecclesiastical Audit (The Law)
            await this.auditFile(
                file,
                workingDir,
                content,
                resolvedImports,
                zoneViolations,
                ecclesiasticalViolations,
                toxicFiles
            );
        }

        // 4. Cycle Detection
        circularDependencies.push(...this.detectCycles(dependencyGraph));

        // 5. Entropy Calculation (The Ratchet)
        const entropyScore =
            zoneViolations.length * 10 +
            ecclesiasticalViolations.length * 15 +
            circularDependencies.length * 20 +
            duplication.length * 5 +
            toxicFiles.length * 8 +
            allFiles.length * 0.5; // Base mass

        const entropyDelta = entropyScore - state.lastEntropy;

        const stability = this.getStability(entropyScore);
        const ratchetLocked = entropyDelta > 0;

        const report: SentinelReport = {
            timestamp: new Date().toISOString(),
            zoneViolations,
            circularDependencies,
            duplication,
            entropyScore: Math.round(entropyScore),
            entropyDelta: Math.round(entropyDelta),
            stability,
            hotspots: toxicFiles.slice(0, 5),
            ecclesiasticalViolations,
            graphDefinition: this.generateMermaidGraph(dependencyGraph, zoneViolations),
            ratchetLocked,
            passed: entropyDelta <= 0 && stability !== "Toxic"
        };

        // 6. Persistence (Legacy + Database)
        await this.saveState(workingDir, {
            lastEntropy: entropyScore,
            history: [...state.history, { date: report.timestamp, entropy: entropyScore }].slice(-20),
            fileHashes: newHashes
        });

        await this.writeLog(workingDir, report);
        
        // ⛪ Persist to Holy Database
        try {
            await AuditRepository.save(report, projectId, sessionId);
        } catch (dbErr) {
            console.error('[Sentinel] Failed to persist audit to database:', dbErr);
        }

        return report;
    }

    private static async auditFile(
        file: string,
        workingDir: string,
        content: string,
        resolvedImports: string[],
        zoneViolations: string[],
        ecclesiasticalViolations: string[],
        toxicFiles: string[]
    ) {
        const relativePath = path.relative(workingDir, file);
        const zone = this.getZone(relativePath);
        if (!zone) return;

        // A. Zone Verification
        for (const dep of resolvedImports) {
            const depZone = this.getZone(dep);
            if (!depZone) continue;

            // Law: Domain is pure
            if (zone === this.ZONES.DOMAIN && depZone !== this.ZONES.DOMAIN) {
                zoneViolations.push(`[Purity Breach] ${relativePath} -> ${dep} (Domain must be pure)`);
            }
            // Law: Downward flow only
            if (zone === this.ZONES.INFRASTRUCTURE && depZone === this.ZONES.PLUMBING) {
                zoneViolations.push(`[Architecture Leak] ${relativePath} -> ${dep} (Infra cannot use Plumbing)`);
            }
        }

        // B. Hierarchical Seeding (Ecclesiastical)
        if (zone === this.ZONES.DOMAIN && path.dirname(relativePath) === "src/domain" && path.basename(file) !== 'Architect.ts') {
            ecclesiasticalViolations.push(`[Hierarchical Drift] ${relativePath} is loose. Seed it within a Sprout.`);
        }

        // C. Navigation Laws (Ecclesiastical)
        if (relativePath.endsWith('.tsx') || relativePath.endsWith('.ts')) {
            if (/path=['"]\/(blog|docs|legal)\/:slug['"]/.test(content)) {
                ecclesiasticalViolations.push(`[Ecclesiastical Violation] ${relativePath} uses flat routes.`);
            }
            if (content.includes('ArticleView') && !content.includes('Breadcrumbs')) {
                ecclesiasticalViolations.push(`[Liturgical Violation] ${relativePath} missing mandatory Breadcrumbs.`);
            }
        }

        // D. Complexity Heatmap
        const metrics = await ComplexityService.analyze(file);
        if (metrics.clutterLevel === 'Toxic') {
            toxicFiles.push(relativePath);
        }
    }

    private static computeSemanticHash(content: string): string {
        const normalized = content
            .replace(/\/\/.*$/gm, "")
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/\s+/g, "")
            .trim();
        return crypto.createHash("sha256").update(normalized).digest("hex");
    }

    private static extractImports(content: string): string[] {
        const matches = content.matchAll(/from\s+['"](.*?)['"]/g);
        return Array.from(matches).map(m => m[1]);
    }

    private static async resolveImport(imp: string, sourceFile: string, workingDir: string): Promise<string | null> {
        if (!imp.startsWith('.')) return null;
        const resolved = path.resolve(path.dirname(sourceFile), imp);
        const candidates = [resolved, resolved + '.ts', resolved + '.tsx', path.join(resolved, 'index.ts')];
        for (const c of candidates) {
            try {
                const s = await fs.stat(c);
                if (s.isFile()) return path.relative(workingDir, c);
            } catch { }
        }
        return null;
    }

    private static detectCycles(graph: Map<string, string[]>): string[] {
        const cycles: string[] = [];
        const visited = new Set<string>();
        const stack = new Set<string>();

        const dfs = (node: string, path: string[]) => {
            visited.add(node);
            stack.add(node);
            for (const neighbor of graph.get(node) || []) {
                if (stack.has(neighbor)) {
                    cycles.push(`🔄 ${path.join(" -> ")} -> ${neighbor}`);
                } else if (!visited.has(neighbor)) {
                    dfs(neighbor, [...path, neighbor]);
                }
            }
            stack.delete(node);
        };

        for (const node of graph.keys()) {
            if (!visited.has(node)) dfs(node, [node]);
        }
        return cycles;
    }

    private static generateMermaidGraph(graph: Map<string, string[]>, violations: string[]): string {
        let mermaid = "graph TD;\n";
        for (const [node, deps] of graph.entries()) {
            const id = node.replace(/[^a-z]/gi, '_');
            const label = path.basename(node);
            for (const dep of deps) {
                const depId = dep.replace(/[^a-z]/gi, '_');
                mermaid += `  ${id}[${label}] --> ${depId}[${path.basename(dep)}];\n`;
            }
        }
        return mermaid;
    }

    private static getZone(filePath: string): string | null {
        if (filePath.includes('domain/')) return this.ZONES.DOMAIN;
        if (filePath.includes('infrastructure/')) return this.ZONES.INFRASTRUCTURE;
        if (filePath.includes('plumbing/')) return this.ZONES.PLUMBING;
        return null;
    }

    private static getStability(score: number): SentinelReport["stability"] {
        if (score > 150) return "Toxic";
        if (score > 100) return "Fragile";
        if (score > 50) return "Fluid";
        return "Stable";
    }

    private static async loadState(workingDir: string): Promise<SentinelState> {
        try {
            const content = await fs.readFile(path.join(workingDir, this.STATE_FILE), 'utf8');
            return JSON.parse(content);
        } catch {
            return { lastEntropy: 0, history: [], fileHashes: {} };
        }
    }

    private static async saveState(workingDir: string, state: SentinelState) {
        const dir = path.join(workingDir, ".marie");
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(workingDir, this.STATE_FILE), JSON.stringify(state, null, 2));
    }

    private static async writeLog(workingDir: string, report: SentinelReport) {
        const content = `# 🛡️ Sentinel Log: ${report.timestamp}
**Stability**: ${report.stability} | **Entropy**: ${report.entropyScore} (${report.entropyDelta}) | **Ratchet**: ${report.ratchetLocked ? "🚫 LOCKED" : "✅ OPEN"}

## Violations
- **Zone**: ${report.zoneViolations.length}
- **Ecclesiastical**: ${report.ecclesiasticalViolations.length}
- **Cycles**: ${report.circularDependencies.length}
- **Duplication**: ${report.duplication.length}

## Hotspots
${report.hotspots.map(h => `- 🔥 ${h}`).join('\n')}

## Graph
\`\`\`mermaid
${report.graphDefinition}
\`\`\`
`;
        await fs.writeFile(path.join(workingDir, "SENTINEL.md"), content);
    }

    private static async getAllFiles(dir: string): Promise<string[]> {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        const files = await Promise.all(entries.map((entry) => {
            const res = path.resolve(dir, entry.name);
            if (res.includes("node_modules") || res.includes(".git") || res.includes(".marie") || res.includes("dist")) return [];
            return entry.isDirectory() ? this.getAllFiles(res) : res;
        }));
        return files.flat().filter(f => /\.(ts|tsx)$/.test(f as string));
    }
}
