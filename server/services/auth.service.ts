/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/auth.service.ts
 * 
 * Serviços de autenticação e validação de sessão.
 * Reutilizável em múltiplos controllers.
 */

import { Request } from 'express';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Lazy-init do cliente Supabase admin (service_role).
 * NÃO inicializa no top-level — o ESM resolve e avalia os imports antes de
 * dotenv.config() rodar. Com lazy-init, as variáveis de ambiente (.env) já
 * estarão disponíveis na primeira chamada real (dentro de um handler).
 */
let _supabaseAdmin: SupabaseClient | null | undefined = undefined;

function initSupabaseAdmin(): SupabaseClient | null {
  if (_supabaseAdmin !== undefined) return _supabaseAdmin;

  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.warn('[auth] SUPABASE_SERVICE_ROLE_KEY ou URL não configurada — operações admin indisponíveis.');
    _supabaseAdmin = null;
    return null;
  }

  _supabaseAdmin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return _supabaseAdmin;
}

/**
 * Valida o access_token da sessão Supabase vindo no header Authorization e
 * devolve o userId dono da sessão. Mesmo padrão do endpoint de exclusão de
 * conta — nunca confia num userId vindo do corpo da requisição.
 * 
 * @param req - Express request object
 * @returns userId se autenticado, null caso contrário
 */
export async function getAuthenticatedUserId(req: Request): Promise<string | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;
  if (!token) return null;

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return null;
    return data.user.id;
  } catch (e) {
    // Supabase inalcançável (timeout de rede/DNS/firewall): em vez de deixar a
    // rejeição subir como unhandled rejection num handler async do Express 4
    // (que interrompe o processo e espalha stack traces), devolve null — a
    // rota responde 401 sem quebrar o servidor.
    console.warn('[auth] Falha ao validar sessão (Supabase inalcançável?):', e);
    return null;
  }
}

/**
 * Verifica se Supabase Admin está configurado.
 */
export function isSupabaseAdminAvailable(): boolean {
  return initSupabaseAdmin() !== null;
}

/**
 * Retorna a instância do Supabase Admin Client.
 * INICIALIZAÇÃO TARDIA (lazy): o cliente só é criado na primeira chamada,
 * garantindo que dotenv.config() já populou process.env.
 * ATENÇÃO: Apenas usar em serviços que precisam de service_role.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  return initSupabaseAdmin();
}
