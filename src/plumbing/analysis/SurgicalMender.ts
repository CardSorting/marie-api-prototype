import * as fs from "node:fs/promises";

export interface PrecisionFix {
    line: number;
    ruleId: string;
    message: string;
}

export class SurgicalMender {
    public static async mend(filePath: string, errors: PrecisionFix[]): Promise<{ mended: boolean; fixedCount: number }> {
        const content = await fs.readFile(filePath, "utf-8");
        const lines = content.split("\n");
        let fixedCount = 0;

        // Sort errors bottom-to-top to avoid offset issues
        const sortedErrors = [...errors].sort((a, b) => b.line - a.line);

        for (const err of sortedErrors) {
            const lineIdx = err.line - 1;
            if (lineIdx < 0 || lineIdx >= lines.length) continue;

            let line = lines[lineIdx];
            const originalLine = line;

            // Fix 1: Unused Var
            if (err.message.includes("is defined but never used")) {
                const varMatch = err.message.match(/'([^']+)'/);
                const varName = varMatch ? varMatch[1] : null;
                if (varName && line.includes(varName)) {
                    line = line.replace(new RegExp(`\\b${varName}\\b`), `_${varName}`);
                }
            }

            // Fix 2: Prefer Const
            if (err.ruleId === "prefer-const") {
                line = line.replace(/\blet\b/, "const");
            }

            if (line !== originalLine) {
                lines[lineIdx] = line;
                fixedCount++;
            }
        }

        if (fixedCount > 0) {
            await fs.writeFile(filePath, lines.join("\n"), "utf-8");
            return { mended: true, fixedCount };
        }

        return { mended: false, fixedCount: 0 };
    }

    public static async enforceTypeSovereignty(filePath: string): Promise<number> {
        const content = await fs.readFile(filePath, "utf-8");
        const sovereignContent = content.replace(/\s+as\s+any\b/g, " /* 🚩 Type sovereignty breach corrected */");

        if (content !== sovereignContent) {
            await fs.writeFile(filePath, sovereignContent, "utf-8");
            return 1;
        }
        return 0;
    }
}
