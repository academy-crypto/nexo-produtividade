/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { changePassword } from '../../data/repository';

export default function PasswordSettingsPanel() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordFeedback({ success: false, msg: 'A senha precisa ter pelo menos 6 caracteres.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ success: false, msg: 'As senhas não coincidem.' });
      return;
    }

    setPasswordLoading(true);
    const result = await changePassword(newPassword);
    setPasswordLoading(false);

    if (result.success) {
      setPasswordFeedback({ success: true, msg: 'Senha atualizada com sucesso!' });
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setPasswordFeedback({ success: false, msg: result.error || 'Não foi possível atualizar a senha.' });
    }
    setTimeout(() => setPasswordFeedback(null), 4000);
  };

  return (
    <div className="bg-surface border border-default rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-soft">
        <Lock className="w-4 h-4 text-ink-soft" />
        <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
          Trocar Senha
        </h3>
      </div>

      <p className="text-micro text-ink-muted">
        Se entraste com Google, isto define uma senha extra pra login por email — não muda nada na tua conta Google.
      </p>

      <form onSubmit={handleChangePassword} className="space-y-3">
        <div className="space-y-1">
          <label htmlFor="password-settings-panel-nova-senha" className="text-xs font-semibold text-ink">Nova Senha</label>
          <div className="relative">
            <input id="password-settings-panel-nova-senha"
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="input w-full"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-soft hover-text-ink-muted cursor-pointer"
            >
              {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="password-settings-panel-confirmar-nova-senha" className="text-xs font-semibold text-ink">Confirmar Nova Senha</label>
          <input id="password-settings-panel-confirmar-nova-senha"
            type={showNewPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="input w-full"
          />
        </div>

        {passwordFeedback && (
          <div
            className={`p-2 rounded-lg text-xs ${
              passwordFeedback.success ? 'bg-success-soft text-success' : 'bg-error-soft text-error'
            }`}
          >
            {passwordFeedback.msg}
          </div>
        )}

        <button
          type="submit"
          disabled={passwordLoading || !newPassword || !confirmPassword}
          className="btn btn-md btn-primary w-full"
        >
          {passwordLoading ? 'Atualizando...' : 'Atualizar Senha'}
        </button>
      </form>
    </div>
  );
}
