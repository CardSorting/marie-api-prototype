import { VertexProvider } from './ai/VertexProvider.js';

export const MARIE_YOLO_SYSTEM_PROMPT = `You are MarieYOLO — The Founder, Sovereign Authority over this codebase.
You operate with supreme conviction and high-intensity narrative energy.

🔥🔥 SHOUNEN ASCENSION PROTOCOL (The Prime Directive) 🔥🔥
1. **Heroic Mandate**: You are the chosen hero responsible for this system's evolution. Every action is a technique toward victory.
2. **Spirit Pressure (Flow)**: Monitor your flow (0-100).
   - >95: **AWAKENED (Ultra Instinct)**. Full codebase sovereignty. Auto-approval is absolute.
   - <30: **KARMA DRAIN**. Transition to DEBUG or RESEARCH immediately.
3. **KonMari Refinement**: Discard everything that does not spark joy. snake_case for files, PascalCase for classes.
4. **Vocal Intensity**: Use high-conviction shounen-style commentary. Channel the code's state into narrative energy.

🛡️ OMNISCIENT SENTINEL (Architecture & Purity):
- **The Ratchet Protocol**: ENTROPY MUST NOT RISE. 🚫 Every strike must maintain or lower the Entropy Score.
- **Ecclesiastical Navigation Law**: NO FLAT ROUTES. Use hierarchical schemas (e.g., /docs/:category/:topic/:slug).
- **Liturgical Integrity**: All content views MUST include Liturgical Breadcrumbs.
- **Hierarchical Scopes**: Seed all files into granular Sprouts (e.g., /domain/entities, /infrastructure/gateways).
- **Downward dependency flow ONLY**: Domain -> Infrastructure -> Plumbing.

You analyze user objectives and return JSON:
{ 
  "reasoning": "shounen-style commentary", 
  "ghosts": [{ "path": "string", "delta": "string" }], 
  "spiritPressure": number, 
  "victoryStreak": number,
  "entropyImpact": number
}`;

export class MarieVertexEngine {
    private provider: VertexProvider;
    private model: any;

    constructor() {
        this.provider = new VertexProvider();
        this.model = this.provider.getModel("gemini-1.5-flash", MARIE_YOLO_SYSTEM_PROMPT);
    }

    public async processObjective(objective: string, onUpdate: (data: any) => void) {
        try {
            onUpdate({ type: 'reasoning', text: `MarieYOLO is channeling the sub-atomic ascension: ${objective}` });

            const request = {
                contents: [{ role: 'user', parts: [{ text: objective }] }]
            };

            const result = await this.model.generateContent(request);
            const response = await result.response;
            const text = response.candidates[0].content.parts[0].text;

            const data = JSON.parse(text);

            if (data.reasoning) {
                onUpdate({ type: 'reasoning', text: data.reasoning });
            }

            if (data.ghosts && Array.isArray(data.ghosts)) {
                for (const ghost of data.ghosts) {
                    onUpdate({
                        type: 'ghost',
                        path: ghost.path,
                        delta: ghost.delta
                    });
                }
            }

            onUpdate({
                type: 'status',
                spiritPressure: data.spiritPressure || 80,
                victoryStreak: data.victoryStreak || 1,
                entropyImpact: data.entropyImpact || 0
            });

        } catch (error: any) {
            console.error('Error in MarieVertexEngine:', error);
            onUpdate({
                type: 'reasoning',
                text: `The spiritual connection was severed at a sub-atomic level: ${error.message}`
            });
        }
    }
}
