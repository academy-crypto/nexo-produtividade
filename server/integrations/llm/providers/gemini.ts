/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/providers/gemini.ts
 * 
 * Provider Gemini (usa SDK @google/genai, não fetch).
 * Diferente dos outros providers: não é OpenAI-compatible,
 * usa biblioteca oficial do Google.
 * 
 * Move de server.ts sem alterações — código testado em produção.
 */

import { GoogleGenAI } from '@google/genai';
import { ILLMProvider } from './base';

export class GeminiProvider implements ILLMProvider {
  name = 'gemini';

  async generate(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    userModel?: string
  ): Promise<string> {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const response = await ai.models.generateContent({
      model: userModel || 'gemini-1.5-flash',
      contents: prompt,
      config: { systemInstruction: systemPrompt },
    });

    return response.text || '';
  }

  async generateStream(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    onChunk: (chunk: string) => void,
    userModel?: string
  ): Promise<string> {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const stream = await ai.models.generateContentStream({
      model: userModel || 'gemini-1.5-flash',
      contents: prompt,
      config: { systemInstruction: systemPrompt },
    });

    let fullText = '';
    for await (const chunk of stream) {
      const piece = chunk.text || '';
      if (piece) {
        fullText += piece;
        onChunk(piece);
      }
    }

    return fullText;
  }
}
