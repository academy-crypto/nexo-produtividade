import React from 'react';
import { AISettings, LLMProvider } from '../types';

interface ModelSelectorProps {
  aiSettings: AISettings;
  onChange: (settings: AISettings) => void;
}

const PROVIDER_MODELS: Record<LLMProvider, { label: string; value: string }[]> = {
  integrated: [{ label: 'Integrado (padrão)', value: '' }],
  groq: [
    { label: 'Llama 3.1 8B (padrão)', value: '' },
    { label: 'Llama 3.1 70B', value: 'llama-3.1-70b-versatile' },
    { label: 'Mixtral 8x7B', value: 'mixtral-8x7b-32768' },
  ],
  openai: [
    { label: 'GPT-4o Mini (padrão)', value: '' },
    { label: 'GPT-4o', value: 'gpt-4o' },
    { label: 'GPT-4 Turbo', value: 'gpt-4-turbo' },
    { label: 'GPT-3.5 Turbo', value: 'gpt-3.5-turbo' },
  ],
  gemini: [
    { label: 'Gemini 1.5 Flash (padrão)', value: '' },
    { label: 'Gemini 1.5 Pro', value: 'gemini-1.5-pro' },
    { label: 'Gemini 2.0 Flash', value: 'gemini-2.0-flash-exp' },
  ],
  opencode: [
    { label: 'Meta Llama 3.1 8B (padrão)', value: '' },
    { label: 'Meta Llama 3.1 8B Instruct', value: 'meta-llama/llama-3.1-8b-instruct:free' },
    { label: 'Meta Llama 3.1 70B Instruct', value: 'meta-llama/llama-3.1-70b-instruct:free' },
    { label: 'Mistral 7B', value: 'mistralai/mistral-7b-instruct:free' },
    { label: 'Qwen 2.5 Coder 7B', value: 'qwen/qwen-2.5-coder-7b-instruct:free' },
  ],
};

export default function ModelSelector({ aiSettings, onChange }: ModelSelectorProps) {
  const models = PROVIDER_MODELS[aiSettings.provider] || PROVIDER_MODELS.integrated;

  return (
    <div className="flex items-center gap-2">
      <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 shrink-0">
        Modelo
      </label>
      <select
        value={aiSettings.model || ''}
        onChange={e => onChange({ ...aiSettings, model: e.target.value || undefined })}
        className="text-[11px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md px-2 py-1 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      >
        {models.map(m => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>
    </div>
  );
}
