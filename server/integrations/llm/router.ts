/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/integrations/llm/router.ts
 * 
 * Router de LLM com cascata de fallback.
 * Tenta providers em ordem: user key → Groq (system) → Gemini (system).
 * 
 * CÓDIGO CRÍTICO: a ordem do try/catch determina o fallback.
 * Move de server.ts sem alterações — cascata testada em produção.
 */

import { GroqProvider } from './providers/groq';
import { OpenAIProvider } from './providers/openai';
import { GeminiProvider } from './providers/gemini';
import { OpenRouterProvider } from './providers/openrouter';
import { env } from '../../config/env';
import { LLMResult, LLMStreamResult } from '../../types/llm';

const groqProvider = new GroqProvider();
const openaiProvider = new OpenAIProvider();
const geminiProvider = new GeminiProvider();
const openrouterProvider = new OpenRouterProvider();

/**
 * Roteador de LLM (não-streaming).
 * Tenta providers em cascata: user key primeiro, depois system keys.
 * 
 * Ordem de fallback:
 * 1. Se user forneceu apiKey + provider → tenta esse
 * 2. Senão, tenta Groq (system key)
 * 3. Se Groq falhar, tenta Gemini (system key)
 * 4. Se tudo falhar, lança erro
 */
export async function callLLM(
  prompt: string,
  systemPrompt: string,
  userApiKey?: string,
  userProvider?: string,
  userModel?: string
): Promise<LLMResult> {
  // 1. User key tem prioridade (se fornecida)
  if (userApiKey && userProvider) {
    if (userProvider === 'groq') {
      return {
        text: await groqProvider.generate(prompt, systemPrompt, userApiKey, userModel),
        provider: 'groq',
      };
    }
    if (userProvider === 'openai') {
      return {
        text: await openaiProvider.generate(prompt, systemPrompt, userApiKey, userModel),
        provider: 'openai',
      };
    }
    if (userProvider === 'gemini') {
      return {
        text: await geminiProvider.generate(prompt, systemPrompt, userApiKey, userModel),
        provider: 'gemini',
      };
    }
    if (userProvider === 'openrouter') {
      return {
        text: await openrouterProvider.generate(prompt, systemPrompt, userApiKey, userModel),
        provider: 'openrouter',
      };
    }
  }

  // 2. Fallback: system keys (Groq → Gemini)
  const groqKey = env.GROQ_API_KEY;
  if (groqKey) {
    try {
      return {
        text: await groqProvider.generate(prompt, systemPrompt, groqKey, userModel),
        provider: 'groq',
      };
    } catch (e) {
      console.warn('[LLM Router] Groq failed, falling back to Gemini:', e);
    }
  }

  const geminiKey = env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      return {
        text: await geminiProvider.generate(prompt, systemPrompt, geminiKey, userModel),
        provider: 'gemini',
      };
    } catch (e) {
      console.warn('[LLM Router] Gemini failed:', e);
    }
  }

  throw new Error('No LLM provider available. Please configure an API key in Settings.');
}

/**
 * Roteador de LLM (streaming).
 * Mesma cascata do callLLM, mas empurra cada pedaço de texto para onChunk.
 * 
 * LIMITAÇÃO ASSUMIDA CONSCIENTEMENTE: o fallback entre provedores (Groq →
 * Gemini) só é seguro ANTES do primeiro chunk ser emitido. Cada função
 * generateStream valida `response.ok` e existência do corpo antes de começar
 * a ler o stream, então uma falha de autenticação/rede na abertura da conexão
 * ainda cai no catch e tenta o próximo provedor normalmente. Mas se a conexão
 * abrir e cair no meio da transmissão, já mandamos texto para o usuário —
 * nesse caso não dá para "desfazer" o que já apareceu na tela trocando de
 * provedor no meio, então o erro é propagado para cima e a stream termina com
 * um evento de erro. Essa é uma diferença de comportamento real em relação ao
 * callLLM não-streaming (que sempre consegue tentar o próximo provedor até o fim).
 */
export async function callLLMStream(
  prompt: string,
  systemPrompt: string,
  onChunk: (chunk: string) => void,
  userApiKey?: string,
  userProvider?: string,
  userModel?: string
): Promise<LLMStreamResult> {
  // 1. User key tem prioridade (se fornecida e não for 'integrated')
  if (userApiKey && userProvider && userProvider !== 'integrated') {
    try {
      if (userProvider === 'groq') {
        return {
          fullText: await groqProvider.generateStream(prompt, systemPrompt, userApiKey, onChunk, userModel),
          provider: 'groq',
        };
      }
      if (userProvider === 'openai') {
        return {
          fullText: await openaiProvider.generateStream(prompt, systemPrompt, userApiKey, onChunk, userModel),
          provider: 'openai',
        };
      }
      if (userProvider === 'gemini') {
        return {
          fullText: await geminiProvider.generateStream(prompt, systemPrompt, userApiKey, onChunk, userModel),
          provider: 'gemini',
        };
      }
      if (userProvider === 'openrouter') {
        return {
          fullText: await openrouterProvider.generateStream(prompt, systemPrompt, userApiKey, onChunk, userModel),
          provider: 'openrouter',
        };
      }
    } catch (err) {
      console.warn(`[LLM Router] Provedor do utilizador (${userProvider}) falhou, a tentar provedor do sistema...`, err);
    }
  }

  // 2. Fallback: system keys (Groq → Gemini)
  const groqKey = env.GROQ_API_KEY;
  if (groqKey && groqKey.trim()) {
    try {
      return {
        fullText: await groqProvider.generateStream(prompt, systemPrompt, groqKey, onChunk, userModel),
        provider: 'groq',
      };
    } catch (e) {
      console.warn('[LLM Router] Groq do sistema falhou, a tentar Gemini:', e);
    }
  }

  const geminiKey = env.GEMINI_API_KEY;
  if (geminiKey && geminiKey.trim()) {
    try {
      return {
        fullText: await geminiProvider.generateStream(prompt, systemPrompt, geminiKey, onChunk, userModel),
        provider: 'gemini',
      };
    } catch (e) {
      console.warn('[LLM Router] Gemini do sistema falhou:', e);
    }
  }

  throw new Error('Nenhum provedor de IA disponível ou sem conexão com a internet. Por favor, configure uma chave API válida em Conexões.');
}
