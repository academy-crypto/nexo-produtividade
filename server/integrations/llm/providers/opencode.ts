/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/providers/opencode.ts
 * 
 * Provider opencode (OpenAI-compatible + headers extras).
 * A API é OpenAI-compatible, então a chamada é idêntica à do Groq/OpenAI
 * exceto pelo host e pelos dois headers extras (HTTP-Referer / X-Title)
 * que a opencode pede para elegibilidade nos modelos gratuitos.
 * 
 * Move de server.ts sem alterações — código testado em produção.
 */

import { ILLMProvider } from './base';
import { OpenAICompletionResponse } from '../../../types/llm';
import { readOpenAICompatibleStream } from '../streaming';

export class OpencodeProvider implements ILLMProvider {
  name = 'opencode';

  async generate(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    userModel?: string
  ): Promise<string> {
    const response = await fetch('https://opencode.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nexo-produtividade.app',
        'X-Title': 'NEXO Produtividade',
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: userModel || 'meta-llama/llama-3.1-8b-instruct:free',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      throw new Error(`opencode API error: ${response.status} ${await response.text()}`);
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
    const response = await fetch('https://opencode.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nexo-produtividade.app',
        'X-Title': 'NEXO Produtividade',
      },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: userModel || 'meta-llama/llama-3.1-8b-instruct:free',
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
      throw new Error(`opencode API error: ${response.status} ${await response.text()}`);
    }

    if (!response.body) {
      throw new Error('opencode API error: resposta sem corpo de stream.');
    }

    return readOpenAICompatibleStream(response.body, onChunk);
  }
}
