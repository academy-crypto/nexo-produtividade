/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/providers/groq.ts
 * 
 * Provider Groq (OpenAI-compatible).
 * Move de server.ts sem alterações — código testado em produção.
 */

import { ILLMProvider } from './base';
import { OpenAICompletionResponse } from '../../../types/llm';
import { readOpenAICompatibleStream } from '../streaming';

// Modelo padrão do provedor Groq. ATENÇÃO: os modelos Llama 3.1/3.3 clássicos
// foram descontinuados/removidos de várias contas Groq (404 model_not_found).
// Os modelos atualmente disponíveis incluem qwen/qwen3.8-27b, openai/gpt-oss-*,
// groq/compound(-mini), allam-2-7b. Manter atualizado com a conta real em uso.
export const GROQ_DEFAULT_MODEL = 'qwen/qwen3.8-27b';

export class GroqProvider implements ILLMProvider {
  name = 'groq';

  async generate(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    userModel?: string
  ): Promise<string> {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model: userModel || GROQ_DEFAULT_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status} ${await response.text()}`);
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
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      // Timeout maior que o das chamadas não-streaming: ali os 12s cobriam a
      // resposta inteira, aqui só precisam cobrir até o primeiro byte custar a
      // chegar — mas deixamos folga porque respostas longas de chat demoram
      // mais que os JSONs curtos dos outros três endpoints.
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: userModel || GROQ_DEFAULT_MODEL,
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
      throw new Error(`Groq API error: ${response.status} ${await response.text()}`);
    }

    if (!response.body) {
      throw new Error('Groq API error: resposta sem corpo de stream.');
    }

    return readOpenAICompatibleStream(response.body, onChunk);
  }
}
