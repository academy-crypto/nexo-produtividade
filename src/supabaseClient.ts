import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing Supabase environment variables. App will not be able to connect to the database.');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');

/**
 * S1 (auditoria Rodada 2): devolve o header Authorization com o access_token
 * da sessão atual, ou {} quando não há sessão. Usado pelos endpoints que
 * exigem auth (ex.: /api/gemini/* e /api/digest/*) para impedir que qualquer
 * IP queime tokens LLM sem identidade.
 */
export async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
  } catch {
    return {};
  }
}
