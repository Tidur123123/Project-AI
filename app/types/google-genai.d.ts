declare module '@google/genai' {
  export class GoogleGenAI {
    constructor(config: { apiKey: string | undefined });
    models: {
      generateContent(params: {
        model: string;
        contents: Array<{
          role: string;
          parts: Array<{ text: string }>;
        }>;
        config?: any;
      }): Promise<{ text: string }>;
      generateContentStream(params: {
        model: string;
        contents: Array<{
          role: string;
          parts: Array<{ text: string }>;
        }>;
        config?: any;
      }): Promise<AsyncIterable<{ text?: string }>>;
    };
  }
}
