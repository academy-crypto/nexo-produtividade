/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, Check } from 'lucide-react';
import { prefs } from '../../data/repository';

interface ProfileSettingsPanelProps {
  userName: string;
  setUserName: (name: string) => void;
  userEmail: string;
  setUserEmail: (email: string) => void;
}

export default function ProfileSettingsPanel({
  userName,
  setUserName,
  userEmail,
  setUserEmail,
}: ProfileSettingsPanelProps) {
  const [localName, setLocalName] = useState(userName);
  const [localEmail, setLocalEmail] = useState(userEmail);
  const [showSaveFeedback, setShowSaveFeedback] = useState(false);

  const [timezone, setTimezone] = useState(() => prefs.getTimezone());
  const [weekStartsOn, setWeekStartsOn] = useState(() => prefs.getWeekStartsOn());

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setUserName(localName);
    setUserEmail(localEmail);

    setShowSaveFeedback(true);
    setTimeout(() => setShowSaveFeedback(false), 2500);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <User className="w-4 h-4 text-zinc-400" />
        <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
          Perfil do Usuário
        </h3>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Nome Completo</label>
          <input
            type="text"
            required
            value={localName}
            onChange={(e) => setLocalName(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Email de Contato</label>
          <input
            type="email"
            required
            value={localEmail}
            onChange={(e) => setLocalEmail(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
          />
        </div>

        {/* Timezone & Week Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Fuso Horário</label>
            <select
              value={timezone}
              onChange={(e) => {
                setTimezone(e.target.value);
                prefs.setTimezone(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
            >
              <option value="Africa/Luanda">Africa/Luanda (WAT)</option>
              <option value="Africa/Maputo">Africa/Maputo (CAT)</option>
              <option value="Europe/Lisbon">Europe/Lisbon (WET/WEST)</option>
              <option value="America/Sao_Paulo">America/São Paulo (BRT)</option>
              <option value="America/New_York">America/New York (EST/EDT)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
              <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
            </select>
            <p className="text-[11px] text-zinc-400">Usado pelo envio agendado de emails.</p>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Início da Semana</label>
            <select
              value={weekStartsOn}
              onChange={(e) => {
                const val = Number(e.target.value) as 0 | 1;
                setWeekStartsOn(val);
                prefs.setWeekStartsOn(val);
              }}
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
            >
              <option value={1}>Segunda-feira (ISO)</option>
              <option value={0}>Domingo</option>
            </select>
            <p className="text-[11px] text-zinc-400">Define a semana no Calendário e Revisão.</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
          <button
            id="save-profile-btn"
            type="submit"
            className="px-4 py-2 text-white font-semibold rounded-lg text-xs transition-all flex items-center gap-1.5 btn-primary-shine cursor-pointer"
          >
            {showSaveFeedback ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                Perfil Atualizado!
              </>
            ) : (
              'Salvar Perfil'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
