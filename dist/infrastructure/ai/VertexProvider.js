import { VertexAI } from '@google-cloud/vertexai';
export class VertexProvider {
    vertexAI;
    constructor() {
        this.vertexAI = new VertexAI({
            project: 'dreambees-alchemist',
            location: 'us-central1'
        });
    }
    getModel(modelName, systemInstruction) {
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
