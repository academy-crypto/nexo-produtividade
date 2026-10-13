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
    <div className="bg-surface border border-default rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-soft">
        <User className="w-4 h-4 text-ink-soft" />
        <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
          Perfil do Usuário
        </h3>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="profile-settings-panel-nome-completo" className="text-xs font-semibold text-ink">Nome Completo</label>
          <input id="profile-settings-panel-nome-completo"
            type="text"
            required
            value={localName}
            onChange={(e) => setLocalName(e.target.value)}
            className="input w-full"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="profile-settings-panel-email-de-contato" className="text-xs font-semibold text-ink">Email de Contato</label>
          <input id="profile-settings-panel-email-de-contato"
            type="email"
            required
            value={localEmail}
            onChange={(e) => setLocalEmail(e.target.value)}
            className="input w-full"
          />
        </div>

        {/* Timezone & Week Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-soft">
          <div className="space-y-1">
            <label htmlFor="profile-settings-panel-fuso-horario" className="text-xs font-semibold text-ink">Fuso Horário</label>
            <select id="profile-settings-panel-fuso-horario"
              value={timezone}
              onChange={(e) => {
                setTimezone(e.target.value);
                prefs.setTimezone(e.target.value);
              }}
              className="select w-full"
            >
              <option value="Africa/Luanda">Africa/Luanda (WAT)</option>
              <option value="Africa/Maputo">Africa/Maputo (CAT)</option>
              <option value="Europe/Lisbon">Europe/Lisbon (WET/WEST)</option>
              <option value="America/Sao_Paulo">America/São Paulo (BRT)</option>
              <option value="America/New_York">America/New York (EST/EDT)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
              <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
            </select>
            <p className="text-micro text-ink-soft">Usado pelo envio agendado de emails.</p>
          </div>
          <div className="space-y-1">
            <label htmlFor="profile-settings-panel-inicio-da-semana" className="text-xs font-semibold text-ink">Início da Semana</label>
            <select id="profile-settings-panel-inicio-da-semana"
              value={weekStartsOn}
              onChange={(e) => {
                const val = Number(e.target.value) as 0 | 1;
                setWeekStartsOn(val);
                prefs.setWeekStartsOn(val);
              }}
              className="select w-full"
            >
              <option value={1}>Segunda-feira (ISO)</option>
              <option value={0}>Domingo</option>
            </select>
            <p className="text-micro text-ink-soft">Define a semana no Calendário e Revisão.</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
          <button
            id="save-profile-btn"
            type="submit"
            className="btn btn-sm btn-primary"
          >
            {showSaveFeedback ? (
              <>
                <Check className="w-3.5 h-3.5 text-success" />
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
