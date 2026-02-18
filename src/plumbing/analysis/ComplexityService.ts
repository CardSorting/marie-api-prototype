import * as fs from "node:fs/promises";

export interface ComplexityMetrics {
    cyclomaticComplexity: number;
    loc: number;
    clutterLevel: "Clean" | "Sparking" | "Tangled" | "Toxic";
    suggestions: string[];
}

export class ComplexityService {
    public static async analyze(filePath: string): Promise<ComplexityMetrics> {
        try {
            const content = await fs.readFile(filePath, "utf-8");
            const lines = content.split("\n");
            const loc = lines.length;

            const controlFlowMatch = content.match(
                /\b(if|else if|for|while|case|catch|&&|\|\||!=|==|!==|===)\b/g,
            );
            const complexity = (controlFlowMatch?.length || 0) + 1;

            let clutterLevel: ComplexityMetrics["clutterLevel"] = "Clean";
            const suggestions: string[] = [];

            if (complexity > 20 || loc > 300) {
                clutterLevel = "Toxic";
                suggestions.push("Module is critically cluttered. Decompose into Sprouts.");
            } else if (complexity > 10 || loc > 150) {
                clutterLevel = "Tangled";
                suggestions.push("Logic is tangling. Refactor (Bloom) recommended.");
            } else if (complexity > 5) {
                clutterLevel = "Sparking";
                suggestions.push("Code is healthy. Monitor control flow depth.");
            }

            return { cyclomaticComplexity: complexity, loc, clutterLevel, suggestions };
        } catch (error) {
            throw new Error(`Failed to analyze complexity for ${filePath}: ${error}`);
        }
    }
}
