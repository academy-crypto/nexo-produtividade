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
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <Sliders className="w-4 h-4 text-zinc-400" />
        <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
          Preferências de Produtividade
        </h3>
      </div>

      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-normal">
        Estas preferências afetam apenas o comportamento dentro da aplicação. Para notificações por email (resumo diário, alerta de sequência e lembrete de revisão semanal), usa a secção "Notificações por Email" abaixo.
      </p>

      <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-400">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-zinc-800 dark:text-zinc-200">Lembrete de Hidratação</p>
            <p className="text-[10px] text-zinc-500">Sugerir ingestão hídrica a cada 2 horas na barra superior.</p>
          </div>
          <input
            type="checkbox"
            checked={lembreteHidratacao}
            onChange={(e) => {
              setLembreteHidratacao(e.target.checked);
              prefs.setLembreteHidratacao(e.target.checked);
            }}
            className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
