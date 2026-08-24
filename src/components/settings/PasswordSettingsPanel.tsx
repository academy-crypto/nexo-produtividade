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
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
        <Lock className="w-4 h-4 text-zinc-400" />
        <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
          Trocar Senha
        </h3>
      </div>

      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
        Se entraste com Google, isto define uma senha extra pra login por email — não muda nada na tua conta Google.
      </p>

      <form onSubmit={handleChangePassword} className="space-y-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Nova Senha</label>
          <div className="relative">
            <input
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full px-3 py-2 pr-9 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 cursor-pointer"
            >
              {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Confirmar Nova Senha</label>
          <input
            type={showNewPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-950 dark:text-white focus:outline-none"
          />
        </div>

        {passwordFeedback && (
          <div
            className={`p-2 rounded-lg text-xs ${
              passwordFeedback.success ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'
            }`}
          >
            {passwordFeedback.msg}
          </div>
        )}

        <button
          type="submit"
          disabled={passwordLoading || !newPassword || !confirmPassword}
          className="w-full px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-semibold rounded-lg text-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {passwordLoading ? 'Atualizando...' : 'Atualizar Senha'}
        </button>
      </form>
    </div>
  );
}
