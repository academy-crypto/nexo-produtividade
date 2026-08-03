/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AISettings, LLMProvider } from '../types';
import { Zap, Brain, Code2, Flame } from 'lucide-react';

export interface ProviderMeta {
  id: LLMProvider;
  name: string;
  description: string;
  icon: React.ReactNode;
  iconBg: string;
  models: string[];
  docsUrl: string;
}

export const PROVIDERS: ProviderMeta[] = [
  {
    id: 'integrated',
    name: 'Provedor Integrado',
    description: 'Serviço gratuito gerenciado pelo Organiza Hub. Não requer chave API.',
    icon: React.createElement(Zap, { className: "w-5 h-5 text-amber-400" }),
    iconBg: 'bg-amber-400/10',
    models: ['Modelo do sistema (automático)'],
    docsUrl: '',
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    description: 'Inferência ultrarrápida — Llama 3.1 8B, 70B, Mixtral 8x7B.',
    icon: React.createElement(Zap, { className: "w-5 h-5 text-[#afc6ff]" }),
    iconBg: 'bg-[#afc6ff]/10',
    models: ['llama-3.1-8b-instant', 'llama-3.1-70b-versatile', 'mixtral-8x7b-32768'],
    docsUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Gemini 1.5 Flash, 1.5 Pro e 2.0 Flash.',
    icon: React.createElement(Brain, { className: "w-5 h-5 text-blue-400" }),
    iconBg: 'bg-blue-400/10',
    models: ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash'],
    docsUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT-4o, GPT-4o Mini, GPT-4 Turbo e GPT-3.5 Turbo.',
    icon: React.createElement(Code2, { className: "w-5 h-5 text-emerald-400" }),
    iconBg: 'bg-emerald-400/10',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'],
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'opencode',
    name: 'OpenRouter',
    description: 'Acesso a dezenas de modelos open-source.',
    icon: React.createElement(Flame, { className: "w-5 h-5 text-orange-400" }),
    iconBg: 'bg-orange-400/10',
    models: ['meta-llama/llama-3.1-8b-instruct:free', 'mistralai/mistral-7b-instruct:free'],
    docsUrl: 'https://openrouter.ai/keys',
  },
];

/**
 * Obtém a chave API salva para um provedor específico (suportando mapa multi-chave e fallback para chave ativa).
 */
export function getProviderKey(aiSettings: AISettings, providerId: LLMProvider): string {
  if (providerId === 'integrated') return '';
  return aiSettings.providerKeys?.[providerId] || (aiSettings.provider === providerId ? aiSettings.apiKey || '' : '');
}

/**
 * Verifica se um provedor possui chave API configurada.
 */
export function hasProviderKey(aiSettings: AISettings, providerId: LLMProvider): boolean {
  if (providerId === 'integrated') return true;
  return Boolean(getProviderKey(aiSettings, providerId).trim());
}
