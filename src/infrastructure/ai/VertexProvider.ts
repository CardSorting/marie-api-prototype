import { VertexAI } from '@google-cloud/vertexai';

export class VertexProvider {
    private vertexAI: VertexAI;

    constructor() {
        this.vertexAI = new VertexAI({
            project: 'dreambees-alchemist',
            location: 'us-central1'
        });
    }

    public getModel(modelName: string, systemInstruction?: string) {
        return this.vertexAI.getGenerativeModel({
            model: modelName,
            generationConfig: {
                responseMimeType: "application/json"
            },
            systemInstruction: systemInstruction ? {
                role: 'system',
                parts: [{ text: systemInstruction }]
            } : undefined
        });
    }
}
