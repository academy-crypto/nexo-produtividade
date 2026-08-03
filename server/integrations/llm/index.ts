/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/index.ts
 * 
 * Fachada do módulo LLM: exporta apenas a API pública.
 * O resto (providers, streaming, filters) são detalhes de implementação.
 */

// Router é a API pública principal
export { callLLM, callLLMStream } from './router';

// Filtro de marcadores usado no chat controller
export { createMarkerSafeChunkFilter } from './filters';

// Re-exporta tipos para conveniência
export type { LLMResult, LLMStreamResult } from '../../types/llm';
