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

// Modelo padrão do OpenRouter. Usa o router automático gratuito
// (openrouter/free) que roteia para o melhor modelo gratuito disponível.
// Os modelos antigos (meta-llama/llama-3.1-8b-instruct:free, etc.) foram
// descontinuados — verificar com API pública get /api/v1/models.
export const OPENROUTER_DEFAULT_MODEL = 'openrouter/free';

export class OpencodeProvider implements ILLMProvider {
  name = 'opencode';

  // Endpoint oficial do OpenRouter (o antigo opencode.ai retorna 404).
  private readonly ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

  async generate(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    userModel?: string
  ): Promise<string> {
    const response = await fetch(this.ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nexo-produtividade.app',
        'X-Title': 'NEXO Produtividade',
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: userModel || OPENROUTER_DEFAULT_MODEL,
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
    const response = await fetch(this.ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://nexo-produtividade.app',
        'X-Title': 'NEXO Produtividade',
      },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: userModel || OPENROUTER_DEFAULT_MODEL,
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
