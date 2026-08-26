/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/streaming.ts
 * 
 * Parser de streams SSE no formato OpenAI-compatible.
 * Compartilhado por Groq, OpenAI e OpenRouter (todos usam o mesmo protocolo).
 * 
 * Move de server.ts sem alterações — código crítico de streaming.
 */

import { OpenAIStreamChunk } from '../../types/llm';

/**
 * Lê um corpo de resposta SSE no formato OpenAI-compatible (usado por Groq e
 * OpenAI) e vai chamando `onChunk` a cada pedaço de texto novo. Retorna o
 * texto completo acumulado no final, pra quem chamou não precisar concatenar
 * por fora. Compartilhado pelos dois provedores porque o formato é idêntico.
 */
export async function readOpenAICompatibleStream(
  body: ReadableStream<Uint8Array>,
  onChunk: (chunk: string) => void
): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // O corpo SSE vem em blocos "data: {...}\n\n", mas o TCP não respeita
      // essas fronteiras — um chunk de rede pode cortar uma linha ao meio.
      // Por isso guarda a última linha (possivelmente incompleta) de volta
      // no buffer e só processa as linhas fechadas.
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (!data || data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data) as OpenAIStreamChunk;
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            onChunk(delta);
          }
        } catch {
          // Linha SSE malformada ou fragmento que o split acima não pegou
          // inteiro — ignora e segue; não vale derrubar a stream toda por isso.
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return fullText;
}
