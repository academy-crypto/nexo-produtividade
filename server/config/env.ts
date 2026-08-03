/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/config/env.ts
 * 
 * Variáveis de ambiente tipadas e validadas.
 * Centraliza acesso a process.env para facilitar testes e documentação.
 */

export const env = {
  // Server
  get NODE_ENV() { return process.env.NODE_ENV || 'development'; },
  get PORT() { return parseInt(process.env.PORT || '3000', 10); },

  // Supabase
  get VITE_SUPABASE_URL() { return process.env.VITE_SUPABASE_URL || ''; },
  get SUPABASE_SERVICE_ROLE_KEY() { return process.env.SUPABASE_SERVICE_ROLE_KEY || ''; },

  // LLM Providers
  get GROQ_API_KEY() { return process.env.GROQ_API_KEY || ''; },
  get GEMINI_API_KEY() { return process.env.GEMINI_API_KEY || ''; },

  // Google Calendar
  get GOOGLE_CLIENT_ID() { return process.env.GOOGLE_CLIENT_ID || ''; },
  get GOOGLE_CLIENT_SECRET() { return process.env.GOOGLE_CLIENT_SECRET || ''; },

  // Email (Resend)
  get RESEND_API_KEY() { return process.env.RESEND_API_KEY || ''; },
  get RESEND_FROM_EMAIL() { return process.env.RESEND_FROM_EMAIL || 'Organiza <onboarding@resend.dev>'; },

  // Notifications
  get DIGEST_HOUR_UTC() { return parseInt(process.env.DIGEST_HOUR_UTC || '8', 10); },
};

/**
 * Valida se as variáveis críticas estão configuradas.
 * Chama no startup do servidor para falhar rápido se algo faltar.
 */
export function validateEnv(): { ok: boolean; missing: string[] } {
  const required = [
    'VITE_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
  ];

  const missing = required.filter(key => !env[key as keyof typeof env]);

  return {
    ok: missing.length === 0,
    missing,
  };
}
