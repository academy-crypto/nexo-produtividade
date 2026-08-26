/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/providers/openrouter.ts
 *
 * Provider OpenRouter (openrouter.ai) — OpenAI-compatible.
 *
 * IMPORTANTE: OpenRouter (openrouter.ai, agregador de LLMs) é um serviço
 * DIFERENTE do OpenCode (opencode.ai, agente de codificação open source,
 * sem API REST de chat/completions). O antigo provider "opencode" misturava
 * os dois: apontava para opencode.ai (404) mas usava headers e docs do
 * OpenRouter. Este provider é exclusivamente OpenRouter.
 *
 * Endpoint oficial: https://openrouter.ai/api/v1/chat/completions
 * Headers opcionais HTTP-Referer / X-OpenRouter-Title alimentam os rankings
 * públicos do OpenRouter.
 */

import { ILLMProvider } from './base';
import { OpenAICompletionResponse } from '../../../types/llm';
import { readOpenAICompatibleStream } from '../streaming';

// Modelo padrão do OpenRouter. Usa o router automático gratuito
// (openrouter/free) que roteia para o melhor modelo gratuito disponível.
export const OPENROUTER_DEFAULT_MODEL = 'openrouter/free';

export class OpenRouterProvider implements ILLMProvider {
  name = 'openrouter';

  private readonly ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

  private buildHeaders(apiKey: string): Record<string, string> {
    return {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://nexo-produtividade.app',
      'X-OpenRouter-Title': 'NEXO Produtividade',
    };
  }

  async generate(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    userModel?: string
  ): Promise<string> {
    const response = await fetch(this.ENDPOINT, {
      method: 'POST',
      headers: this.buildHeaders(apiKey),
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
      throw new Error(`OpenRouter API error: ${response.status} ${await response.text()}`);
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
      headers: this.buildHeaders(apiKey),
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
      throw new Error(`OpenRouter API error: ${response.status} ${await response.text()}`);
    }

    if (!response.body) {
      throw new Error('OpenRouter API error: resposta sem corpo de stream.');
    }

    return readOpenAICompatibleStream(response.body, onChunk);
  }
}
