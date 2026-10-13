/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sliders } from 'lucide-react';
import { prefs } from '../../data/repository';

export default function ProductivityPrefsPanel() {
  const [lembreteHidratacao, setLembreteHidratacao] = useState(() => prefs.getLembreteHidratacao());

  return (
    <div className="bg-surface border border-default rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-soft">
        <Sliders className="w-4 h-4 text-ink-soft" />
        <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
          Preferências de Produtividade
        </h3>
      </div>

      <p className="text-micro text-ink-muted leading-normal">
        Estas preferências afetam apenas o comportamento dentro da aplicação. Para notificações por email (resumo diário, alerta de sequência e lembrete de revisão semanal), usa a secção "Notificações por Email" abaixo.
      </p>

      <div className="space-y-3 text-xs text-ink-muted">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-ink">Lembrete de Hidratação</p>
            <p className="text-micro text-ink-muted">Sugerir ingestão hídrica a cada 2 horas na barra superior.</p>
          </div>
          <input aria-label="Lembrete de hidratação"
            type="checkbox"
            checked={lembreteHidratacao}
            onChange={(e) => {
              setLembreteHidratacao(e.target.checked);
              prefs.setLembreteHidratacao(e.target.checked);
            }}
            className="checkbox"
          />
        </div>
      </div>
    </div>
  );
}
