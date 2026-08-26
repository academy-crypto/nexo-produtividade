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
    models: [{ id: '', label: 'Modelo do sistema (automático)', free: true }],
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
    id: 'opencode',
    name: 'OpenRouter',
    description: 'Acesso a dezenas de modelos open-source (muitos gratuitos).',
    icon: React.createElement(Flame, { className: 'w-5 h-5 text-orange-400' }),
    iconBg: 'bg-orange-400/10',
    models: [
      { id: 'meta-llama/llama-3.1-8b-instruct:free', label: 'Llama 3.1 8B Instruct (free)', free: true },
      { id: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B Instruct (free)', free: true },
      { id: 'qwen/qwen-2.5-coder-7b-instruct:free', label: 'Qwen 2.5 Coder 7B (free)', free: true },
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
