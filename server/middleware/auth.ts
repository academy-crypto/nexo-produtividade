/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/middleware/auth.ts
 * 
 * Validação de sessão Supabase via header Authorization.
 * Usado por endpoints que exigem autenticação (Calendar, exclusão de conta, etc).
 */

import { Request } from 'express';
import { supabaseAdmin } from '../config/supabase';

/**
 * Valida o access_token da sessão Supabase vindo no header Authorization
 * e devolve o userId dono da sessão.
 * 
 * Retorna null se:
 * - Token ausente ou malformado
 * - Token inválido/expirado
 * - Supabase admin não configurado
 * - Erro de rede ao validar (Supabase inalcançável)
 * 
 * Nunca confia num userId vindo do corpo da requisição — sempre valida o token.
 */
export async function getAuthenticatedUserId(req: Request): Promise<string | null> {
  if (!supabaseAdmin) {
    return null;
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length)
    : null;

  if (!token) {
    return null;
  }

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return null;
    }
    return data.user.id;
  } catch (e) {
    // Supabase inalcançável (timeout de rede/DNS/firewall): em vez de deixar
    // a rejeição subir como unhandled rejection, devolve null — a rota
    // responde 401 sem quebrar o servidor.
    console.warn('[auth] Falha ao validar sessão (Supabase inalcançável?):', e);
    return null;
  }
}
