/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LLMProvider } from '../types';

export interface TestKeyResponse {
  ok: boolean;
  message?: string;
  error?: string;
}

/**
 * Envia uma requisição para testar a validade da chave API de um provedor LLM.
 */
export async function testAIProviderKey(provider: LLMProvider, apiKey: string): Promise<TestKeyResponse> {
  try {
    const res = await fetch('/api/ai/test-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, apiKey }),
    });

    const data = await res.json();
    if (data.ok) {
      return { ok: true, message: data.message || 'Conexão estabelecida com sucesso!' };
    }
    return { ok: false, error: data.error || 'Chave API inválida ou sem resposta do servidor.' };
  } catch {
    return { ok: false, error: 'Servidor offline ou sem conexão com a internet.' };
  }
}
