/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AISettings, LLMProvider } from '../types';
import {
  Link2, CheckCircle2, Circle, Zap, Calendar, Brain, Code2,
  Flame, Key, Save, Check, RefreshCw, AlertCircle, X, ExternalLink, ChevronRight,
} from 'lucide-react';

interface AssistantConnectionsViewProps {
  aiSettings: AISettings;
  onUpdateAiSettings: (settings: AISettings) => void;
}

interface ProviderMeta {
  id: LLMProvider;
  name: string;
  description: string;
  icon: React.ReactNode;
  iconBg: string;
  models: string[];
  docsUrl: string;
}

const PROVIDERS: ProviderMeta[] = [
  {
    id: 'integrated',
    name: 'Provedor Integrado',
    description: 'Serviço gratuito gerenciado pelo Organiza Hub. Não requer chave API.',
    icon: <Zap className="w-5 h-5 text-amber-400" />,
    iconBg: 'bg-amber-400/10',
    models: ['Modelo do sistema (automático)'],
    docsUrl: '',
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    description: 'Inferência ultrarrápida — Llama 3.1 8B, 70B, Mixtral 8x7B.',
    icon: <Zap className="w-5 h-5 text-[#afc6ff]" />,
    iconBg: 'bg-[#afc6ff]/10',
    models: ['llama-3.1-8b-instant', 'llama-3.1-70b-versatile', 'mixtral-8x7b-32768'],
    docsUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Gemini 1.5 Flash, 1.5 Pro e 2.0 Flash.',
    icon: <Brain className="w-5 h-5 text-blue-400" />,
    iconBg: 'bg-blue-400/10',
    models: ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash'],
    docsUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT-4o, GPT-4o Mini, GPT-4 Turbo e GPT-3.5 Turbo.',
    icon: <Code2 className="w-5 h-5 text-emerald-400" />,
    iconBg: 'bg-emerald-400/10',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'],
    docsUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'opencode',
    name: 'OpenRouter',
    description: 'Acesso a dezenas de modelos open-source.',
    icon: <Flame className="w-5 h-5 text-orange-400" />,
    iconBg: 'bg-orange-400/10',
    models: ['meta-llama/llama-3.1-8b-instruct:free', 'mistralai/mistral-7b-instruct:free'],
    docsUrl: 'https://openrouter.ai/keys',
  },
];

export default function AssistantConnectionsView({
  aiSettings,
  onUpdateAiSettings,
}: AssistantConnectionsViewProps) {
  const [openModal, setOpenModal] = useState<LLMProvider | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const hasKey = (id: LLMProvider) => {
    if (id === 'integrated') return true;
    return Boolean(aiSettings.providerKeys?.[id]?.trim() || (aiSettings.provider === id && aiSettings.apiKey?.trim()));
  };

  const openProviderModal = (id: LLMProvider) => {
    const existing = aiSettings.providerKeys?.[id] || (aiSettings.provider === id ? aiSettings.apiKey : '');
    setKeyInput(existing || '');
    setSaved(false);
    setTestResult(null);
    setOpenModal(id);
  };

  const handleSave = () => {
    if (!openModal) return;
    const updatedKeys = { ...aiSettings.providerKeys, [openModal]: keyInput.trim() };
    onUpdateAiSettings({
      ...aiSettings,
      providerKeys: updatedKeys,
      provider: openModal,
      apiKey: openModal === 'integrated' ? '' : keyInput.trim(),
    });
    setSaved(true);
    setTimeout(() => {
      setOpenModal(null);
      setSaved(false);
    }, 1200);
  };

  const handleSetActive = (id: LLMProvider) => {
    const key = id === 'integrated' ? '' : (aiSettings.providerKeys?.[id] || '');
    onUpdateAiSettings({ ...aiSettings, provider: id, apiKey: key });
  };

  const handleTest = async () => {
    if (!openModal) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/ai/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: openModal, apiKey: keyInput.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        setTestResult({ ok: true, message: data.message || 'Conexão estabelecida com sucesso!' });
      } else {
        setTestResult({ ok: false, message: data.error || 'Chave API inválida ou sem resposta do servidor.' });
      }
    } catch {
      setTestResult({ ok: false, message: 'Servidor offline ou sem conexão com a internet.' });
    } finally {
      setTesting(false);
    }
  };

  const activeProvider = PROVIDERS.find(p => p.id === aiSettings.provider);
  const modal = PROVIDERS.find(p => p.id === openModal);

  return (
    <div className="flex-1 p-6 md:p-8 bg-[#111317] text-[#e2e2e8] overflow-y-auto custom-scrollbar select-none">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-start gap-4 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#282a2e] border border-[#424754]/50 flex items-center justify-center flex-shrink-0">
            <Link2 className="w-5 h-5 text-[#afc6ff]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#e2e2e8]">Conexões & Provedores de IA</h2>
            <p className="text-sm text-[#8c90a0] mt-0.5">
              Clique num provedor para configurar a chave API e ativá-lo como modelo padrão.
            </p>
          </div>
        </div>

        {/* Active provider banner */}
        {activeProvider && (
          <div className="mb-6 p-4 bg-[#528dff]/10 border border-[#528dff]/30 rounded-2xl flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${activeProvider.iconBg} flex items-center justify-center flex-shrink-0`}>
              {activeProvider.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-[#8c90a0]">Provedor Ativo</p>
              <p className="text-sm font-semibold text-[#e2e2e8]">{activeProvider.name}</p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          </div>
        )}

        {/* Provider list */}
        <h3 className="text-xs font-semibold text-[#8c90a0]/60 uppercase tracking-wider mb-3 px-1">
          Modelos LLM Disponíveis
        </h3>
        <div className="space-y-2">
          {PROVIDERS.map(p => {
            const isActive = aiSettings.provider === p.id;
            const configured = hasKey(p.id);

            return (
              <button
                key={p.id}
                onClick={() => p.id === 'integrated' ? handleSetActive('integrated') : openProviderModal(p.id)}
                className={`w-full text-left bg-[#1e2024] border rounded-2xl px-5 py-4 flex items-center gap-4 transition-all cursor-pointer group ${
                  isActive
                    ? 'border-[#528dff] shadow-lg shadow-blue-500/10'
                    : 'border-[#282a2e] hover:border-[#424754]'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl ${p.iconBg} border border-white/5 flex items-center justify-center flex-shrink-0`}>
                  {p.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#e2e2e8] group-hover:text-white transition-colors">
                      {p.name}
                    </span>
                    {isActive && (
                      <span className="text-[10px] font-bold bg-[#528dff]/20 text-[#afc6ff] border border-[#528dff]/40 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        Ativo
                      </span>
                    )}
                    {!isActive && configured && p.id !== 'integrated' && (
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        Configurado
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8c90a0] mt-0.5 truncate">{p.description}</p>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  {p.id === 'integrated' ? (
                    <Circle className={`w-2 h-2 ${isActive ? 'fill-emerald-400 text-emerald-400' : 'fill-[#424754] text-[#424754]'}`} />
                  ) : configured ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Key className="w-4 h-4 text-[#424754] group-hover:text-[#afc6ff] transition-colors" />
                  )}
                  <ChevronRight className="w-4 h-4 text-[#424754] group-hover:text-[#8c90a0] transition-colors" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Integrações pendentes */}
        <div className="mt-8">
          <h3 className="text-xs font-semibold text-[#8c90a0]/60 uppercase tracking-wider mb-3 px-1">
            Integrações
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[{ name: 'Google Calendar', icon: <Calendar className="w-5 h-5 text-rose-400" />, desc: 'Sincronizar prazos e eventos' },
              { name: 'Notion', icon: <Link2 className="w-5 h-5 text-[#afc6ff]" />, desc: 'Importar notas e contexto' }].map(item => (
              <div key={item.name} className="bg-[#1e2024] border border-[#282a2e] rounded-2xl px-5 py-4 flex items-center gap-4 opacity-70">
                <div className="w-10 h-10 rounded-xl bg-[#282a2e] border border-[#424754]/40 flex items-center justify-center flex-shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#e2e2e8]">{item.name}</p>
                  <p className="text-xs text-[#8c90a0] mt-0.5">{item.desc}</p>
                </div>
                <span className="text-[10px] font-bold bg-[#5417be]/30 text-[#d0bcff] border border-[#5417be]/40 px-2 py-1 rounded-full uppercase flex-shrink-0">
                  Sem conexão
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#8c90a0] mt-3 px-1">
            A sincronização com o Google Calendar ainda não está disponível na interface — quando ativada, será possível conectar a conta e sincronizar tarefas com eventos.
          </p>
        </div>
      </div>

      {/* === Modal de API Key === */}
      {openModal && modal && openModal !== 'integrated' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1e2024] border border-[#424754] rounded-2xl w-full max-w-md shadow-2xl">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-[#282a2e]">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${modal.iconBg} flex items-center justify-center`}>
                  {modal.icon}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#e2e2e8]">{modal.name}</h3>
                  <p className="text-xs text-[#8c90a0]">Configurar chave de acesso</p>
                </div>
              </div>
              <button
                onClick={() => setOpenModal(null)}
                className="text-[#8c90a0] hover:text-[#e2e2e8] p-1.5 rounded-lg hover:bg-[#282a2e] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Models available */}
              <div>
                <p className="text-xs font-medium text-[#8c90a0] mb-2">Modelos disponíveis:</p>
                <div className="flex flex-wrap gap-1.5">
                  {modal.models.map(m => (
                    <span key={m} className="text-[10px] font-mono bg-[#282a2e] text-[#c2c6d7] border border-[#424754]/50 px-2 py-1 rounded-lg">
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              {/* API Key field */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#c2c6d7] flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-[#afc6ff]" />
                    Chave API
                  </label>
                  {modal.docsUrl && (
                    <a
                      href={modal.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#afc6ff] hover:underline flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Obter chave API
                    </a>
                  )}
                </div>
                <input
                  type="password"
                  value={keyInput}
                  onChange={e => { setKeyInput(e.target.value); setSaved(false); setTestResult(null); }}
                  placeholder={`Cole sua chave ${modal.name}...`}
                  className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none font-mono transition-colors"
                  autoFocus
                />
              </div>

              {/* Test result */}
              {testResult && (
                <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  testResult.ok
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                }`}>
                  {testResult.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {testResult.message}
                </div>
              )}

              {/* Action buttons */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  onClick={handleTest}
                  disabled={testing || !keyInput.trim()}
                  className="flex items-center gap-1.5 text-xs font-medium text-[#c2c6d7] hover:text-[#e2e2e8] bg-[#282a2e] hover:bg-[#333539] border border-[#424754]/60 px-3 py-2 rounded-xl transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                  Testar conexão
                </button>
                <button
                  onClick={handleSave}
                  disabled={!keyInput.trim() || saved}
                  className={`flex items-center gap-1.5 text-sm font-semibold px-5 py-2 rounded-xl transition-all cursor-pointer ${
                    saved
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#528dff] hover:bg-[#6ba3ff] text-white shadow-md shadow-blue-600/20 disabled:opacity-40'
                  }`}
                >
                  {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {saved ? 'Salvo & Ativado!' : 'Salvar & Ativar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
