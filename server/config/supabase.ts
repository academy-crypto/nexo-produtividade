/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/config/supabase.ts
 * 
 * Cliente Supabase com service role key.
 * SÓ para operações que o cliente (anon key) não pode fazer,
 * como excluir conta de usuário, ler google_tokens, etc.
 * 
 * NUNCA expor essa chave para o frontend.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import WebSocket from 'ws';
import { env } from './env';

let supabaseAdminInstance: SupabaseClient | null = null;

/**
 * Singleton do cliente Supabase admin.
 * Retorna null se as credenciais não estiverem configuradas.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (supabaseAdminInstance) {
    return supabaseAdminInstance;
  }

  const { VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = env;

  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.warn('[supabase] SERVICE_ROLE_KEY não configurada — operações admin indisponíveis.');
    return null;
  }

  supabaseAdminInstance = createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    realtime: {
      // @ts-ignore - WebSocket é compatível mas TypeScript reclama
      transport: WebSocket,
    },
  });

  return supabaseAdminInstance;
}

/**
 * Cliente Supabase admin (inicializado tardiamente).
 * Não use diretamente na fase de importação dos módulos.
 * Use apenas dentro de funções que são chamadas após o servidor iniciar.
 */
export const supabaseAdmin = getSupabaseAdmin();
