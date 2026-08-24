/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/account.repository.ts
 *
 * Account management repository.
 * Handles user account operations (password change, account deletion).
 */

import { supabase } from '../../supabaseClient';

/**
 * Changes the user's password.
 */
export async function changePassword(newPassword: string): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

/**
 * Deletes the user account permanently.
 * The anon key doesn't have permission for this, so this function passes
 * the access_token to the backend (server.ts), which uses the service role key.
 */
export async function deleteAccount(): Promise<{ success: boolean; error?: string }> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  if (!token) {
    return { success: false, error: 'Sessão não encontrada. Faz login de novo e tenta outra vez.' };
  }

  try {
    const res = await fetch('/api/account/delete', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });

    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      return { success: false, error: body?.error || 'Não foi possível excluir a conta.' };
    }

    return { success: true };
  } catch (error) {
    console.error('[account] deleteAccount error:', error);
    return { success: false, error: 'Erro de conexão ao excluir conta.' };
  }
}
