/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/providers/openai.ts
 * 
 * Provider OpenAI (OpenAI-compatible).
 * 95% idêntico ao Groq, só muda URL e modelo padrão.
 * Move de server.ts sem alterações — código testado em produção.
 */

import { ILLMProvider } from './base';
import { OpenAICompletionResponse } from '../../../types/llm';
import { readOpenAICompatibleStream } from '../streaming';

export class OpenAIProvider implements ILLMProvider {
  name = 'openai';

  async generate(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    userModel?: string
  ): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: userModel || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
    }

    const data = await response.json() as OpenAICompletionResponse;
    return data.choices[0].message.content;
  }

  async generateStream(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    onChunk: (chunk: string) => void,
    userModel?: string
  ): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: userModel || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1024,
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
    }

    if (!response.body) {
      throw new Error('OpenAI API error: resposta sem corpo de stream.');
    }

    return readOpenAICompatibleStream(response.body, onChunk);
  }
}
