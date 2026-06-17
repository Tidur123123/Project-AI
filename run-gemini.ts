// To run this code you need to install the following dependencies:
// npm install @google/genai mime
// npm install -D @types/node

import {
  GoogleGenAI,
} from '@google/genai';

// Helper enum declaration to ensure successful compilation
enum ThinkingLevel {
  HIGH = 'HIGH',
  LOW = 'LOW'
}

async function main() {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    console.error('Please configure your GEMINI_API_KEY in .env.local or your environment variables.');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey,
  });
  
  const tools = [
    {
      googleSearch: {
      }
    },
  ];
  
  const config = {
    thinkingConfig: {
      thinkingLevel: ThinkingLevel.HIGH,
    },
    tools,
  };
  
  // Model specified by the user
  const model = 'gemma-4-31b-it';
  
  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: `Explain IFRS 16 compliance rules for asset depreciation in 2 sentences.`,
        },
      ],
    },
  ];

  console.log('Sending request to Gemini API...');
  
  try {
    const response = await ai.models.generateContentStream({
      model,
      config,
      contents,
    });
    
    for await (const chunk of response) {
      if (chunk.text) {
        process.stdout.write(chunk.text);
      }
    }
    console.log('\nStream finished successfully.');
  } catch (error) {
    console.error('Error generating content:', error);
  }
}

main();
