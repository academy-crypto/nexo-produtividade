/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Check } from 'lucide-react';
import { NotificationPreferences } from '../../types';

interface EmailNotificationsPanelProps {
  notificationPrefs: NotificationPreferences;
  onSaveNotificationPrefs: (prefs: NotificationPreferences) => void;
}

export default function EmailNotificationsPanel({
  notificationPrefs,
  onSaveNotificationPrefs,
}: EmailNotificationsPanelProps) {
  const [notifEmail, setNotifEmail] = useState(notificationPrefs.email);
  const [notifEmailEnabled, setNotifEmailEnabled] = useState(notificationPrefs.emailEnabled);
  const [notifDailyDigest, setNotifDailyDigest] = useState(notificationPrefs.dailyDigest);
  const [notifStreakRisk, setNotifStreakRisk] = useState(notificationPrefs.streakRiskAlert);
  const [notifWeeklyReminder, setNotifWeeklyReminder] = useState(notificationPrefs.weeklyReviewReminder);
  const [notifSaveFeedback, setNotifSaveFeedback] = useState(false);

  const handleSaveNotifPrefs = () => {
    onSaveNotificationPrefs({
      email: notifEmail.trim(),
      emailEnabled: notifEmailEnabled,
      dailyDigest: notifDailyDigest,
      streakRiskAlert: notifStreakRisk,
      weeklyReviewReminder: notifWeeklyReminder,
    });
    setNotifSaveFeedback(true);
    setTimeout(() => setNotifSaveFeedback(false), 2500);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <Mail className="w-4 h-4 text-zinc-400" />
        <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
          Notificações por Email
        </h3>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide mb-1 block">
            Email para envio
          </label>
          <input
            type="email"
            value={notifEmail}
            onChange={(e) => setNotifEmail(e.target.value)}
            placeholder="seu@email.com"
            className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Ativar envio por email</p>
            <p className="text-[11px] text-zinc-500">Precisa de um email válido acima. Sem isto, nenhum email é enviado.</p>
          </div>
          <input
            type="checkbox"
            checked={notifEmailEnabled}
            onChange={(e) => setNotifEmailEnabled(e.target.checked)}
            className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div>
            <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Resumo diário</p>
            <p className="text-[11px] text-zinc-500">Tarefas de hoje, atrasadas e sequências de hábito em risco.</p>
          </div>
          <input
            type="checkbox"
            checked={notifDailyDigest}
            onChange={(e) => setNotifDailyDigest(e.target.checked)}
            className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div>
            <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Alerta de sequência em risco</p>
            <p className="text-[11px] text-zinc-500">Avisa quando um hábito diário com sequência ativa ainda não foi feito hoje.</p>
          </div>
          <input
            type="checkbox"
            checked={notifStreakRisk}
            onChange={(e) => setNotifStreakRisk(e.target.checked)}
            className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div>
            <p className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">Lembrete de revisão semanal</p>
            <p className="text-[11px] text-zinc-500">Um empurrãozinho pra não esquecer a revisão da semana.</p>
          </div>
          <input
            type="checkbox"
            checked={notifWeeklyReminder}
            onChange={(e) => setNotifWeeklyReminder(e.target.checked)}
            className="rounded border-zinc-300 focus:ring-zinc-950 text-zinc-950 shrink-0 cursor-pointer"
          />
        </div>

        <button
          onClick={handleSaveNotifPrefs}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          {notifSaveFeedback ? <Check className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5" />}
          {notifSaveFeedback ? 'Salvo!' : 'Salvar Preferências de Notificação'}
        </button>
      </div>
    </div>
  );
}
