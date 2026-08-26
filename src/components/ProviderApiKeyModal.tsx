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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[#1e2024] border border-[#424754] rounded-2xl w-full max-w-md shadow-2xl">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-[#282a2e]">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${modalProvider.iconBg} flex items-center justify-center`}>
              {modalProvider.icon}
            </div>
            <div>
              <h3 className="text-base font-bold text-[#e2e2e8]">{modalProvider.name}</h3>
              <p className="text-xs text-[#8c90a0]">Configurar chave de acesso</p>
            </div>
          </div>
          <button
            onClick={onClose}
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
              {modalProvider.models.map((m) => (
                <span
                  key={m.id}
                  className={`text-[11px] font-mono bg-[#282a2e] text-[#c2c6d7] border px-2 py-1 rounded-lg ${
                    m.free
                      ? 'border-emerald-500/40 text-emerald-400'
                      : 'border-[#424754]/50'
                  }`}
                >
                  {m.label}
                  {m.free ? ' · grátis' : ' · pago'}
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
              {modalProvider.docsUrl && (
                <a
                  href={modalProvider.docsUrl}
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
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={`Cole sua chave ${modalProvider.name}...`}
              className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none font-mono transition-colors"
              autoFocus
            />
          </div>

          {/* Test result */}
          {testResult && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                testResult.ok
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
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
              className="flex items-center gap-1.5 text-xs font-medium text-[#c2c6d7] hover:text-[#e2e2e8] bg-[#282a2e] hover:bg-[#333539] border border-[#424754]/60 px-3 py-2 rounded-xl transition-colors disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
              Testar conexão
            </button>
            <button
              onClick={onSave}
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
  );
}
