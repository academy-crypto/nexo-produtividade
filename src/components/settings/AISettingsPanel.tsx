/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Bot, Key, Eye, EyeOff, Check } from 'lucide-react';
import { AISettings, LLMProvider } from '../../types';
import ModelSelector from '../ModelSelector';

interface AISettingsPanelProps {
  aiSettings: AISettings;
  setAiSettings: (s: AISettings) => void;
}

export default function AISettingsPanel({ aiSettings, setAiSettings }: AISettingsPanelProps) {
  const [localAiProvider, setLocalAiProvider] = useState<LLMProvider>(aiSettings.provider);
  const [localAiKey, setLocalAiKey] = useState(
    aiSettings.apiKey || aiSettings.providerKeys?.[aiSettings.provider] || ''
  );
  const [localAiModel, setLocalAiModel] = useState<string | undefined>(aiSettings.model);
  const [showApiKey, setShowApiKey] = useState(false);
  const [aiSaveFeedback, setAiSaveFeedback] = useState(false);

  const handleSaveAISettings = () => {
    // IA-09: preserva providerKeys existentes e espelha a chave digitada no provedor ativo
    setAiSettings({
      ...aiSettings,
      provider: localAiProvider,
      apiKey: localAiKey,
      model: localAiModel,
      providerKeys: {
        ...aiSettings.providerKeys,
        [localAiProvider]: localAiKey.trim(),
      },
    });
    setAiSaveFeedback(true);
    setTimeout(() => setAiSaveFeedback(false), 2000);
  };

  return (
    <div className="bg-surface border border-default rounded-xl shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-soft">
        <div className="w-8 h-8 rounded-lg bg-primary-softer flex items-center justify-center shrink-0">
          <Bot className="w-4 h-4 text-primary" />
        </div>
        <h2 className="text-sm font-bold text-ink-strong">Inteligência Artificial</h2>
      </div>

      <div className="p-5 space-y-5">
        <div>
          <label className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-3">
            Provedor de IA
          </label>
          <div className="space-y-2">
            {[
              { value: 'integrated', label: 'IA Integrada (Gratuita)', desc: 'Usa LLMs gratuitas gerenciadas pelo sistema. Zero configuração.' },
              { value: 'groq', label: 'Groq (Llama 3)', desc: 'Ultra rápido. Free tier generoso. Requer sua chave Groq.' },
              { value: 'openai', label: 'OpenAI (GPT-4o mini)', desc: 'Alta qualidade. Requer sua chave OpenAI.' },
              { value: 'gemini', label: 'Google Gemini', desc: 'Alternativa poderosa. Requer sua chave Gemini.' },
              { value: 'opencode', label: 'opencode.ai (Gratuito)', desc: 'LLMs gratuitos estáveis. Requer sua chave opencode.' },
            ].map((opt) => (
              <label
                key={opt.value}
                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  localAiProvider === opt.value
                    ? 'border-primary bg-primary-softer'
                    : 'border-default hover-bg-sunken'
                }`}
              >
                <input
                  type="radio"
                  name="ai-provider"
                  value={opt.value}
                  checked={localAiProvider === opt.value}
                  onChange={() => {
                    setLocalAiProvider(opt.value as LLMProvider);
                    setLocalAiModel(undefined);
                    // IA-09: carrega a chave já salva para o provedor escolhido
                    setLocalAiKey(aiSettings.providerKeys?.[opt.value as LLMProvider] ?? '');
                  }}
                  className="radio"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-strong">{opt.label}</p>
                  <p className="text-xs text-ink-muted mt-0.5">{opt.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {localAiProvider !== 'integrated' && (
          <div>
            <label htmlFor="aisettings-panel-sua-chave-de-api" className="block text-xs font-semibold text-ink-muted uppercase tracking-wider mb-2">
              <Key className="inline w-3 h-3 mr-1" />
              Sua Chave de API
            </label>
            <div className="relative">
              <input id="aisettings-panel-sua-chave-de-api"
                type={showApiKey ? 'text' : 'password'}
                value={localAiKey}
                onChange={(e) => setLocalAiKey(e.target.value)}
                placeholder={`Cole aqui sua chave do ${localAiProvider}...`}
                className="input w-full font-code"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-soft hover-text-ink-muted p-1 cursor-pointer"
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-micro text-ink-soft mt-1">
              Sua chave fica salva localmente e é enviada apenas para o provedor escolhido.
            </p>
          </div>
        )}

        {localAiProvider !== 'integrated' && (
          <div>
            <ModelSelector
              aiSettings={{ provider: localAiProvider, apiKey: localAiKey, model: localAiModel }}
              onChange={(s) => setLocalAiModel(s.model)}
            />
          </div>
        )}

        <button
          onClick={handleSaveAISettings}
          className="btn btn-md btn-primary"
        >
          {aiSaveFeedback ? <Check className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
          {aiSaveFeedback ? 'Salvo!' : 'Salvar Configuração de IA'}
        </button>
      </div>
    </div>
  );
}
