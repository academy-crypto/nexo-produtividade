/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseAdmin } from '../config/supabase';

export async function deleteAccountService(token: string): Promise<{ success: boolean; error?: string; status?: number }> {
  if (!supabaseAdmin) {
    return { success: false, status: 501, error: 'Exclusão de conta não configurada no servidor.' };
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return { success: false, status: 401, error: 'Sessão inválida ou expirada. Faz login de novo e tenta outra vez.' };
  }

  const userId = userData.user.id;

  // Remove os arquivos do usuário no bucket de anexos
  const { data: files, error: listError } = await supabaseAdmin.storage
    .from('attachments')
    .list(userId);

  if (listError) {
    console.warn('[account/delete] Falha ao listar anexos do usuário:', listError);
  } else if (files && files.length > 0) {
    const paths = files.map(f => `${userId}/${f.name}`);
    const { error: removeError } = await supabaseAdmin.storage.from('attachments').remove(paths);
    if (removeError) {
      console.warn('[account/delete] Falha ao remover anexos do usuário:', removeError);
    }
  }

  const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (deleteError) {
    console.error('[account/delete] Falha ao excluir usuário:', deleteError);
    return { success: false, status: 500, error: 'Não foi possível excluir a conta. Tenta novamente em instantes.' };
  }

  return { success: true };
}
