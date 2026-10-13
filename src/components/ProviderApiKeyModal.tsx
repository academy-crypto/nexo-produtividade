/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ProviderMeta } from '../constants/aiProviders';
import { Key, ExternalLink, CheckCircle2, AlertCircle, RefreshCw, Check, Save, X } from 'lucide-react';

interface ProviderApiKeyModalProps {
  open: boolean;
  modalProvider: ProviderMeta | undefined;
  keyInput: string;
  setKeyInput: (val: string) => void;
  saved: boolean;
  testing: boolean;
  testResult: { ok: boolean; message: string } | null;
  onClose: () => void;
  onSave: () => void;
  onTest: () => void;
}

export default function ProviderApiKeyModal({
  open,
  modalProvider,
  keyInput,
  setKeyInput,
  saved,
  testing,
  testResult,
  onClose,
  onSave,
  onTest,
}: ProviderApiKeyModalProps) {
  if (!open || !modalProvider || modalProvider.id === 'integrated') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay backdrop-blur-sm">
      <div className="bg-surface border border-strong rounded-2xl w-full max-w-md shadow-2xl">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-default">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${modalProvider.iconBg} flex items-center justify-center`}>
              {modalProvider.icon}
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">{modalProvider.name}</h3>
              <p className="text-xs text-ink-soft">Configurar chave de acesso</p>
            </div>
          </div>
          <button aria-label="Fechar"
            onClick={onClose}
            className="text-ink-soft hover-text-ink p-1.5 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Models available */}
          <div>
            <p className="text-xs font-medium text-ink-soft mb-2">Modelos disponíveis:</p>
            <div className="flex flex-wrap gap-1.5">
              {modalProvider.models.map((m) => (
                <span
                  key={m}
                  className="text-micro font-mono bg-surface-elevated text-ink-muted border border-[color:var(--color-border-strong)]/50 px-2 py-1 rounded-lg"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>

          {/* API Key field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-primary" />
                Chave API
              </label>
              {modalProvider.docsUrl && (
                <a
                  href={modalProvider.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-micro text-primary hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  Obter chave API
                </a>
              )}
            </div>
            <input aria-label="Chave de API"
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={`Cole sua chave ${modalProvider.name}...`}
              className="input w-full font-code"
              autoFocus
            />
          </div>

          {/* Test result */}
          {testResult && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                testResult.ok
                  ? 'bg-success-soft border border-[color:var(--color-success)]/20 text-success'
                  : 'bg-error-soft border border-[color:var(--color-error)]/20 text-error'
              }`}
            >
              {testResult.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {testResult.message}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              onClick={onTest}
              disabled={testing || !keyInput.trim()}
              className="flex items-center gap-1.5 text-xs font-medium text-ink-muted hover-text-ink bg-surface-elevated hover:bg-[var(--color-surface-elevated)] border border-[color:var(--color-border-strong)]/60 px-3 py-2 rounded-xl transition-colors disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              Testar conexão
            </button>
            <button
              onClick={onSave}
              disabled={!keyInput.trim() || saved}
              className={`flex items-center gap-1.5 text-sm font-semibold px-5 py-2 rounded-xl transition-all cursor-pointer ${
                saved
                  ? 'bg-success-soft text-success'
                  : 'bg-primary hover-bg-primary text-on-primary shadow-md shadow-[color:var(--color-info)]/20 disabled:opacity-40'
              }`}
            >
              {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saved ? 'Salvo & Ativado!' : 'Salvar & Ativar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
