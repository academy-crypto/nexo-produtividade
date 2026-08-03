/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/types/llm.ts
 * 
 * Tipos relacionados a providers de LLM.
 */

// OpenAI-compatible response shape (usado por Groq e OpenAI)
export interface OpenAICompletionResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// Shape de cada evento SSE que Groq/OpenAI mandam quando stream: true
export interface OpenAIStreamChunk {
  choices: Array<{
    delta: {
      content?: string;
    };
  }>;
}

// Resultado de uma chamada LLM (streaming ou não)
export interface LLMResult {
  text: string;
  provider: string;
}

// Resultado de uma chamada LLM streaming
export interface LLMStreamResult {
  fullText: string;
  provider: string;
}
