import * as path from "node:path";
import * as fs from "node:fs/promises";
import * as crypto from "node:crypto";
import { ComplexityService } from "./ComplexityService.js";
/**
 * MARIE SENTINEL (FULL SOVEREIGNTY): The Vatican Guardian.
 * Enforces architectural purity, the Ratchet Protocol, and Ecclesiastical Navigation Law.
 */
export class Sentinel {
    static ZONES = {
        DOMAIN: "domain",
        INFRASTRUCTURE: "infrastructure",
        PLUMBING: "plumbing",
    };
    static STATE_FILE = ".marie/sentinel_state.json";
    static async audit(workingDir) {
        const allFiles = await this.getAllFiles(workingDir);
        const state = await this.loadState(workingDir);
        const zoneViolations = [];
        const circularDependencies = [];
        const duplication = [];
        const ecclesiasticalViolations = [];
        const toxicFiles = [];
        const dependencyGraph = new Map();
        const semanticHashMap = new Map(); // Hash -> RelativePath
        const newHashes = {};
        for (const file of allFiles) {
            const content = await fs.readFile(file, "utf8");
            const relativePath = path.relative(workingDir, file);
            // 1. Semantic Duplication
            const hash = this.computeSemanticHash(content);
            newHashes[relativePath] = hash;
            if (semanticHashMap.has(hash)) {
                const original = semanticHashMap.get(hash);
                if (original !== relativePath) {
                    duplication.push(`[Semantic Duplicate] ${relativePath} matches ${original}`);
                }
            }
            else {
                semanticHashMap.set(hash, relativePath);
            }
            // 2. Dependency Extraction
            const rawImports = this.extractImports(content);
            const resolvedImports = (await Promise.all(rawImports.map(i => this.resolveImport(i, file, workingDir)))).filter(Boolean);
            dependencyGraph.set(relativePath, resolvedImports);
            // 3. Zone & Ecclesiastical Audit (The Law)
            await this.auditFile(file, workingDir, content, resolvedImports, zoneViolations, ecclesiasticalViolations, toxicFiles);
        }
        // 4. Cycle Detection
        circularDependencies.push(...this.detectCycles(dependencyGraph));
        // 5. Entropy Calculation (The Ratchet)
        const entropyScore = zoneViolations.length * 10 +
            ecclesiasticalViolations.length * 15 +
            circularDependencies.length * 20 +
            duplication.length * 5 +
            toxicFiles.length * 8 +
            allFiles.length * 0.5; // Base mass
        const entropyDelta = entropyScore - state.lastEntropy;
        const stability = this.getStability(entropyScore);
        const ratchetLocked = entropyDelta > 0;
        const report = {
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
        // 6. Persistence
        await this.saveState(workingDir, {
            lastEntropy: entropyScore,
            history: [...state.history, { date: report.timestamp, entropy: entropyScore }].slice(-20),
            fileHashes: newHashes
        });
        await this.writeLog(workingDir, report);
        return report;
    }
    static async auditFile(file, workingDir, content, resolvedImports, zoneViolations, ecclesiasticalViolations, toxicFiles) {
        const relativePath = path.relative(workingDir, file);
        const zone = this.getZone(relativePath);
        if (!zone)
            return;
        // A. Zone Verification
        for (const dep of resolvedImports) {
            const depZone = this.getZone(dep);
            if (!depZone)
                continue;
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
    static computeSemanticHash(content) {
        const normalized = content
            .replace(/\/\/.*$/gm, "")
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/\s+/g, "")
            .trim();
        return crypto.createHash("sha256").update(normalized).digest("hex");
    }
    static extractImports(content) {
        const matches = content.matchAll(/from\s+['"](.*?)['"]/g);
        return Array.from(matches).map(m => m[1]);
    }
    static async resolveImport(imp, sourceFile, workingDir) {
        if (!imp.startsWith('.'))
            return null;
        const resolved = path.resolve(path.dirname(sourceFile), imp);
        const candidates = [resolved, resolved + '.ts', resolved + '.tsx', path.join(resolved, 'index.ts')];
        for (const c of candidates) {
            try {
                const s = await fs.stat(c);
                if (s.isFile())
                    return path.relative(workingDir, c);
            }
            catch { }
        }
        return null;
    }
    static detectCycles(graph) {
        const cycles = [];
        const visited = new Set();
        const stack = new Set();
        const dfs = (node, path) => {
            visited.add(node);
            stack.add(node);
            for (const neighbor of graph.get(node) || []) {
                if (stack.has(neighbor)) {
                    cycles.push(`🔄 ${path.join(" -> ")} -> ${neighbor}`);
                }
                else if (!visited.has(neighbor)) {
                    dfs(neighbor, [...path, neighbor]);
                }
            }
            stack.delete(node);
        };
        for (const node of graph.keys()) {
            if (!visited.has(node))
                dfs(node, [node]);
        }
        return cycles;
    }
    static generateMermaidGraph(graph, violations) {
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
    static getZone(filePath) {
        if (filePath.includes('domain/'))
            return this.ZONES.DOMAIN;
        if (filePath.includes('infrastructure/'))
            return this.ZONES.INFRASTRUCTURE;
        if (filePath.includes('plumbing/'))
            return this.ZONES.PLUMBING;
        return null;
    }
    static getStability(score) {
        if (score > 150)
            return "Toxic";
        if (score > 100)
            return "Fragile";
        if (score > 50)
            return "Fluid";
        return "Stable";
    }
    static async loadState(workingDir) {
        try {
            const content = await fs.readFile(path.join(workingDir, this.STATE_FILE), 'utf8');
            return JSON.parse(content);
        }
        catch {
            return { lastEntropy: 0, history: [], fileHashes: {} };
        }
    }
    static async saveState(workingDir, state) {
        const dir = path.join(workingDir, ".marie");
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(workingDir, this.STATE_FILE), JSON.stringify(state, null, 2));
    }
    static async writeLog(workingDir, report) {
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
    static async getAllFiles(dir) {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        const files = await Promise.all(entries.map((entry) => {
            const res = path.resolve(dir, entry.name);
            if (res.includes("node_modules") || res.includes(".git") || res.includes(".marie") || res.includes("dist"))
                return [];
            return entry.isDirectory() ? this.getAllFiles(res) : res;
        }));
        return files.flat().filter(f => /\.(ts|tsx)$/.test(f));
    }
}
