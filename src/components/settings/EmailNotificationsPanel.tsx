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
    <div className="bg-surface border border-default rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-soft">
        <Mail className="w-4 h-4 text-ink-soft" />
        <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
          Notificações por Email
        </h3>
      </div>

      <div className="space-y-3">
        <div>
          <label htmlFor="email-notifications-panel-email-para-envio" className="text-micro font-semibold text-ink-muted uppercase tracking-wide mb-1 block">
            Email para envio
          </label>
          <input id="email-notifications-panel-email-para-envio"
            type="email"
            value={notifEmail}
            onChange={(e) => setNotifEmail(e.target.value)}
            placeholder="seu@email.com"
            className="input w-full"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold text-xs text-ink">Ativar envio por email</p>
            <p className="text-micro text-ink-muted">Precisa de um email válido acima. Sem isto, nenhum email é enviado.</p>
          </div>
          <input aria-label="Ativar envio por email"
            type="checkbox"
            checked={notifEmailEnabled}
            onChange={(e) => setNotifEmailEnabled(e.target.checked)}
            className="checkbox"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-soft">
          <div>
            <p className="font-semibold text-xs text-ink">Resumo diário</p>
            <p className="text-micro text-ink-muted">Tarefas de hoje, atrasadas e sequências de hábito em risco.</p>
          </div>
          <input aria-label="Resumo diário"
            type="checkbox"
            checked={notifDailyDigest}
            onChange={(e) => setNotifDailyDigest(e.target.checked)}
            className="checkbox"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-soft">
          <div>
            <p className="font-semibold text-xs text-ink">Alerta de sequência em risco</p>
            <p className="text-micro text-ink-muted">Avisa quando um hábito diário com sequência ativa ainda não foi feito hoje.</p>
          </div>
          <input aria-label="Alerta de sequência em risco"
            type="checkbox"
            checked={notifStreakRisk}
            onChange={(e) => setNotifStreakRisk(e.target.checked)}
            className="checkbox"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-soft">
          <div>
            <p className="font-semibold text-xs text-ink">Lembrete de revisão semanal</p>
            <p className="text-micro text-ink-muted">Um empurrãozinho pra não esquecer a revisão da semana.</p>
          </div>
          <input aria-label="Lembrete de revisão semanal"
            type="checkbox"
            checked={notifWeeklyReminder}
            onChange={(e) => setNotifWeeklyReminder(e.target.checked)}
            className="checkbox"
          />
        </div>

        <button
          onClick={handleSaveNotifPrefs}
          className="btn btn-sm btn-primary"
        >
          {notifSaveFeedback ? <Check className="w-3.5 h-3.5" /> : <Mail className="w-3.5 h-3.5" />}
          {notifSaveFeedback ? 'Salvo!' : 'Salvar Preferências de Notificação'}
        </button>
      </div>
    </div>
  );
}
