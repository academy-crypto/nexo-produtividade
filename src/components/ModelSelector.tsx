import React from 'react';
import { AISettings, LLMProvider } from '../types';
import { PROVIDERS } from '../constants/aiProviders';

interface ModelSelectorProps {
  aiSettings: AISettings;
  onChange: (settings: AISettings) => void;
}

/**
 * Seletor de modelo por provedor.
 * - Usa o catálogo central (src/constants/aiProviders.ts) como fonte única.
 * - Ordena os modelos GRATUITOS primeiro, depois os pagos, com badge.
 * - A opção em branco ("padrão") usa o modelo default do servidor.
 */
export default function ModelSelector({ aiSettings, onChange }: ModelSelectorProps) {
  const meta = PROVIDERS.find(p => p.id === aiSettings.provider) || PROVIDERS[0];

  // Exclui o modelo default (id: '') dos optgroups — ele já aparece como
  // primeira opção "Padrão (...)"; não pode ser listado duas vezes.
  const selectable = meta.models.filter(m => m.id !== '');
  const freeModels = selectable.filter(m => m.free);
  const paidModels = selectable.filter(m => !m.free);

  const renderOptions = (models: typeof meta.models, showBadge: boolean) =>
    models.map(m => (
      <option key={`${m.id}-${m.label}`} value={m.id}>
        {m.label}
        {showBadge ? ' (Pago)' : ''}
      </option>
    ));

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
        <option value="">Padrão ({meta.models.find(m => m.free)?.label || 'automático'})</option>
        {freeModels.length > 0 && (
          <optgroup label="— Gratuitos —">
            {renderOptions(freeModels, false)}
          </optgroup>
        )}
        {paidModels.length > 0 && (
          <optgroup label="— Pagos —">
            {renderOptions(paidModels, true)}
          </optgroup>
        )}
      </select>
    </div>
  );
}
