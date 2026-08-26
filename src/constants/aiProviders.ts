/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AISettings, LLMProvider } from '../types';
import { Zap, Brain, Code2, Flame } from 'lucide-react';

export interface ProviderModel {
  id: string;
  label: string;
  /** true = gratuito (aparece primeiro no seletor); false = pago/premium */
  free: boolean;
}

export interface ProviderMeta {
  id: LLMProvider;
  name: string;
  description: string;
  icon: React.ReactNode;
  iconBg: string;
  models: ProviderModel[];
  docsUrl: string;
}

/**
 * Catálogo de provedores e modelos.
 * Modelos gratuitos vêm primeiro (free: true), depois os pagos — o ModelSelector
 * respeita essa ordem e agrupa com badges "Grátis" / "Pago".
 *
 * IMPORTANTE (Groq): os modelos Llama 3.1/3.3 clássicos foram descontinuados
 * de várias contas (404 model_not_found). A lista abaixo reflete modelos que
 * existem de fato na API Groq em 2025 — qwen, gpt-oss e compound.
 */
export const PROVIDERS: ProviderMeta[] = [
  {
    id: 'integrated',
    name: 'Provedor Integrado',
    description: 'Serviço gratuito gerenciado pelo Organiza Hub. Não requer chave API.',
    icon: React.createElement(Zap, { className: 'w-5 h-5 text-amber-400' }),
    iconBg: 'bg-amber-400/10',
    // O provider integrado usa a cascata do sistema (Groq → Gemini) com a chave
    // do servidor. O backend HONRA o parâmetro userModel do front-end mesmo
    // nesse provider (router.ts → groq.ts: userModel || GROQ_DEFAULT_MODEL), então
    // é seguro expor os modelos gratuitos reais aqui. Groq primeiro (primário),
    // Gemini Flash como opção adicional.
    models: [
      { id: '', label: 'Modelo do sistema (automático)', free: true },
      { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', free: true },
      { id: 'groq/compound-mini', label: 'Compound Mini', free: true },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', free: true },
    ],
    docsUrl: '',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Gemini Flash gratuito e modelos Pro.',
    icon: React.createElement(Brain, { className: 'w-5 h-5 text-blue-400' }),
    iconBg: 'bg-blue-400/10',
    models: [
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', free: true },
      { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash', free: true },
      { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro', free: false },
      { id: 'gemini-2.0-flash-exp', label: 'Gemini 2.0 Flash (experimental)', free: false },
    ],
    docsUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    description: 'Inferência ultrarrápida — Qwen, GPT-OSS e Compound.',
    icon: React.createElement(Zap, { className: 'w-5 h-5 text-[#afc6ff]' }),
    iconBg: 'bg-[#afc6ff]/10',
    models: [
      { id: 'qwen/qwen3.8-27b', label: 'Qwen 3.8 27B', free: true },
      { id: 'groq/compound-mini', label: 'Compound Mini', free: true },
      { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B', free: false },
      { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', free: false },
    ],
    docsUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT-4o Mini e GPT-4o.',
    icon: React.createElement(Code2, { className: 'w-5 h-5 text-emerald-400' }),
    iconBg: 'bg-emerald-400/10',
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o Mini', free: false },
      { id: 'gpt-4o', label: 'GPT-4o', free: false },
      { id: 'gpt-4-turbo', label: 'GPT-4 Turbo', free: false },
    ],
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    description: 'Modelos gratuitos via OpenRouter — Inkling, Nemotron, Gemma e mais.',
    icon: React.createElement(Flame, { className: 'w-5 h-5 text-orange-400' }),
    iconBg: 'bg-orange-400/10',
    models: [
      { id: 'thinkingmachines/inkling:free', label: 'Inkling (Thinking Machines)', free: true },
      { id: 'thinkingmachines/inkling-small:free', label: 'Inkling Small (Thinking Machines)', free: true },
      { id: 'nvidia/nemotron-3-ultra-550b-a55b:free', label: 'Nemotron 3 Ultra (NVIDIA)', free: true },
      { id: 'nvidia/nemotron-3.5-lightning:free', label: 'Nemotron 3.5 Lightning (NVIDIA)', free: true },
      { id: 'nvidia/nemotron-3-super-120b-a12b:free', label: 'Nemotron 3 Super (NVIDIA)', free: true },
      { id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', label: 'Nemotron 3 Nano Omni (NVIDIA)', free: true },
      { id: 'stealth/ox-alpha', label: 'Ox Alpha (Stealth)', free: true },
      { id: 'poolside/laguna-s-2.1:free', label: 'Laguna S 2.1 (Poolside)', free: true },
      { id: 'poolside/laguna-xs-2.1:free', label: 'Laguna XS 2.1 (Poolside)', free: true },
      { id: 'cohere/north-mini-code:free', label: 'North Mini Code (Cohere)', free: true },
      { id: 'dots-studio/dots-3-note-preview:free', label: 'Dots3-Note Preview (Dots Studio)', free: true },
      { id: 'z-ai/glm-5.2:free', label: 'GLM 5.2 (Z.ai)', free: true },
      { id: 'minimax/minimax-m3:free', label: 'MiniMax M3', free: true },
      { id: 'google/gemma-4-26b-a4b-it:free', label: 'Gemma 4 26B A4B (Google)', free: true },
      { id: 'liquid/lfm-2.5-2.6b:free', label: 'LFM2.5-2.6B (LiquidAI)', free: true },
    ],
    docsUrl: 'https://openrouter.ai/keys',
  },
];

/**
 * Obtém a chave API salva para um provedor específico.
 */
export function getProviderKey(aiSettings: AISettings, providerId: LLMProvider): string {
  if (providerId === 'integrated') return '';
  return (
    aiSettings.providerKeys?.[providerId] ||
    (aiSettings.provider === providerId ? aiSettings.apiKey || '' : '')
  );
}

/**
 * Verifica se um provedor possui chave API configurada.
 */
export function hasProviderKey(aiSettings: AISettings, providerId: LLMProvider): boolean {
  if (providerId === 'integrated') return true;
  return Boolean(getProviderKey(aiSettings, providerId).trim());
}
