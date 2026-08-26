/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/providers/base.ts
 * 
 * Interface base para providers de LLM.
 * Todos os providers (Groq, OpenAI, Gemini, OpenRouter) implementam esta interface.
 */

/**
 * Interface que todos os providers LLM devem implementar.
 * Abstrai as diferenças entre APIs (OpenAI-compatible vs Gemini SDK).
 */
export interface ILLMProvider {
  /** Nome do provider (para telemetria e logs) */
  name: string;

  /**
   * Gera resposta completa (não-streaming).
   * @param prompt - Mensagem do usuário
   * @param systemPrompt - Instruções do sistema
   * @param apiKey - Chave de API
   * @param model - Modelo específico (opcional)
   * @returns Texto completo da resposta
   */
  generate(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    model?: string
  ): Promise<string>;

  /**
   * Gera resposta com streaming (chunks em tempo real).
   * @param prompt - Mensagem do usuário
   * @param systemPrompt - Instruções do sistema
   * @param apiKey - Chave de API
   * @param onChunk - Callback chamado a cada pedaço de texto novo
   * @param model - Modelo específico (opcional)
   * @returns Texto completo acumulado no final
   */
  generateStream(
    prompt: string,
    systemPrompt: string,
    apiKey: string,
    onChunk: (chunk: string) => void,
    model?: string
  ): Promise<string>;
}
