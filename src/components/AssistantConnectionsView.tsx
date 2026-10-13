/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AISettings, LLMProvider } from '../types';
import { testAIProviderKey } from '../services/aiProviderService';
import { PROVIDERS, getProviderKey, hasProviderKey } from '../constants/aiProviders';
import ProviderApiKeyModal from './ProviderApiKeyModal';
import {
  Link2, CheckCircle2, Circle, Calendar, Key, ChevronRight,
} from 'lucide-react';

interface AssistantConnectionsViewProps {
  aiSettings: AISettings;
  onUpdateAiSettings: (settings: AISettings) => void;
}

export default function AssistantConnectionsView({
  aiSettings,
  onUpdateAiSettings,
}: AssistantConnectionsViewProps) {
  const [openModal, setOpenModal] = useState<LLMProvider | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const openProviderModal = (id: LLMProvider) => {
    const existing = getProviderKey(aiSettings, id);
    setKeyInput(existing);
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
    const key = getProviderKey(aiSettings, id);
    onUpdateAiSettings({ ...aiSettings, provider: id, apiKey: key });
  };

  const handleTest = async () => {
    if (!openModal) return;
    setTesting(true);
    setTestResult(null);
    const result = await testAIProviderKey(openModal, keyInput.trim());
    if (result.ok) {
      setTestResult({ ok: true, message: result.message || 'Conexão estabelecida com sucesso!' });
    } else {
      setTestResult({ ok: false, message: result.error || 'Chave API inválida ou sem resposta do servidor.' });
    }
    setTesting(false);
  };

  const activeProvider = PROVIDERS.find((p) => p.id === aiSettings.provider);
  const modalProvider = PROVIDERS.find((p) => p.id === openModal);

  return (
    <div className="flex-1 p-6 md:p-8 bg-surface-sunken text-ink-strong overflow-y-auto custom-scrollbar select-none">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-start gap-4 mb-8">
          <div className="w-10 h-10 rounded-xl bg-surface-sunken border border-default flex items-center justify-center flex-shrink-0">
            <Link2 className="w-5 h-5 text-info" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-ink-strong">Conexões & Provedores de IA</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              Clique num provedor para configurar a chave API e ativá-lo como modelo padrão.
            </p>
          </div>
        </div>

        {/* Active provider banner */}
        {activeProvider && (
          <div className="mb-6 p-4 bg-info-soft border border-[color:var(--color-info)]/30 rounded-2xl flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${activeProvider.iconBg} flex items-center justify-center flex-shrink-0`}>
              {activeProvider.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-ink-muted">Provedor Ativo</p>
              <p className="text-sm font-semibold text-ink-strong">{activeProvider.name}</p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
          </div>
        )}

        {/* Provider list */}
        <h3 className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-3 px-1">
          Modelos LLM Disponíveis
        </h3>
        <div className="space-y-2">
          {PROVIDERS.map((p) => {
            const isActive = aiSettings.provider === p.id;
            const configured = hasProviderKey(aiSettings, p.id);

            return (
              <button
                key={p.id}
                onClick={() => (p.id === 'integrated' ? handleSetActive('integrated') : openProviderModal(p.id))}
                className={`w-full text-left bg-surface border rounded-2xl px-5 py-4 flex items-center gap-4 transition-all cursor-pointer group ${
                  isActive
                    ? 'border-info shadow-lg shadow-[color:var(--color-info)]/10'
                    : 'border-default hover-border-strong'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl ${p.iconBg} border border-soft flex items-center justify-center flex-shrink-0`}>
                  {p.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink-strong group-hover-text-ink transition-colors">
                      {p.name}
                    </span>
                    {isActive && (
                      <span className="badge badge-info uppercase">
                        Ativo
                      </span>
                    )}
                    {!isActive && configured && p.id !== 'integrated' && (
                      <span className="badge badge-success uppercase">
                        Configurado
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5 truncate">{p.description}</p>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  {p.id === 'integrated' ? (
                    <Circle className={`w-2 h-2 ${isActive ? 'fill-[var(--color-success)] text-success' : 'fill-[var(--color-ink-soft)] text-ink-soft'}`} />
                  ) : configured ? (
                    <CheckCircle2 className="w-4 h-4 text-success" />
                  ) : (
                    <Key className="w-4 h-4 text-ink-soft group-hover:text-[color:var(--color-info-ink)] transition-colors" />
                  )}
                  <ChevronRight className="w-4 h-4 text-ink-soft group-hover:text-[color:var(--color-ink-muted)] transition-colors" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Integrações pendentes */}
        <div className="mt-8">
          <h3 className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-3 px-1">
            Integrações
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { name: 'Google Calendar', icon: <Calendar className="w-5 h-5 text-error" />, desc: 'Sincronizar prazos e eventos' },
              { name: 'Notion', icon: <Link2 className="w-5 h-5 text-info" />, desc: 'Importar notas e contexto' },
            ].map((item) => (
              <div key={item.name} className="bg-surface border border-default rounded-2xl px-5 py-4 flex items-center gap-4 opacity-70">
                <div className="w-10 h-10 rounded-xl bg-surface-sunken border border-default flex items-center justify-center flex-shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink-strong">{item.name}</p>
                  <p className="text-xs text-ink-muted mt-0.5">{item.desc}</p>
                </div>
                <span className="badge badge-primary uppercase flex-shrink-0">
                  Sem conexão
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-muted mt-3 px-1">
            A sincronização com o Google Calendar ainda não está disponível na interface — quando ativada, será possível conectar a conta e sincronizar tarefas com eventos.
          </p>
        </div>
      </div>

      {/* Modal de API Key */}
      <ProviderApiKeyModal
        open={Boolean(openModal && openModal !== 'integrated')}
        modalProvider={modalProvider}
        keyInput={keyInput}
        setKeyInput={(val) => {
          setKeyInput(val);
          setSaved(false);
          setTestResult(null);
        }}
        saved={saved}
        testing={testing}
        testResult={testResult}
        onClose={() => setOpenModal(null)}
        onSave={handleSave}
        onTest={handleTest}
      />
    </div>
  );
}
