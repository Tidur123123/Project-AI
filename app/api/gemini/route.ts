import { NextResponse } from 'next/server';

enum ThinkingLevel {
  HIGH = 'HIGH',
  LOW = 'LOW'
}

export async function POST(req: Request) {
  try {
    const { prompt, model: requestedModel } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
      return NextResponse.json(
        { error: 'Gemini API Key is not set. Please configure GEMINI_API_KEY in your .env.local file.' },
        { status: 400 }
      );
    }

    const modelName = requestedModel || 'gemma-4-31b-it';

    try {
      // Dynamic import to prevent bundler errors if package is missing
      const { GoogleGenAI } = await import('@google/genai');
      
      const ai = new GoogleGenAI({ apiKey });
      const tools = [
        {
          googleSearch: {}
        }
      ];
      
      const config = {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
        tools,
      };

      const response = await ai.models.generateContent({
        model: modelName,
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }]
          }
        ],
        config
      });

      return NextResponse.json({ text: response.text });

    } catch (libraryError) {
      console.warn('Falling back to direct HTTP API due to library or model mismatch:', libraryError);
      
      // Resilient fallback using fetch API directly to Gemini
      // Note: We use gemini-2.5-flash as the fallback model for high speed and reliability if gemma-4-31b-it has issues
      const finalModel = modelName === 'gemma-4-31b-it' ? 'gemini-2.5-flash' : modelName;
      
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${finalModel}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: prompt }]
              }
            ],
            // Google Search Grounding is supported on gemini-2.5 models
            tools: [
              {
                googleSearch: {}
              }
            ]
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response text generated.';
      
      return NextResponse.json({ text });
    }
  } catch (error: any) {
    console.error('Error in Gemini API route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate content' },
      { status: 500 }
    );
  }
}
