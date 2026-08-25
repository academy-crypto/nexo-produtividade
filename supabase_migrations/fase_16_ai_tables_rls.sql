-- =============================================================================
-- fase_16_ai_tables_rls.sql
-- AUDITOR LOOP R5 [RLS-01]: cobertura de RLS para as tabelas de IA que foram
-- criadas manualmente no SQL Editor (fora do versionamento de migrations).
--
-- POR QUÊ: nenhuma migration cria ai_sessions / ai_session_messages / ai_agents
-- (fase_15 L7-8 confirma a criação manual). Se RLS estiver desligado nelas,
-- qualquer usuário autenticado lê/escreve sessões e agentes de outros usuários
-- diretamente via PostgREST (privilégios default de anon/authenticated).
--
-- SEGURANÇA DA EXECUÇÃO:
--   * Idempotente e NÃO-destrutiva: ENABLE RLS é convergente; políticas só são
--     criadas se não existirem (DO block); nenhuma coluna/linha é alterada.
--   * O backend usa service_role (ignora RLS) com .eq('user_id') explícito em
--     todas as queries — habilitar RLS NÃO muda o comportamento do servidor.
--   * Pode ser executada múltiplas vezes, em qualquer ordem relativa às fases
--     anteriores.
--
-- Validação pós-aplicação:
--   SELECT relname, relrowsecurity FROM pg_class
--    WHERE relname IN ('ai_sessions','ai_session_messages','ai_agents');
--   → todas devem retornar true.
-- =============================================================================

ALTER TABLE public.ai_sessions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_session_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_agents          ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  -- ── ai_sessions ──────────────────────────────────────────────────────────
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ai_sessions'
      AND policyname = 'ai_sessions_own'
  ) THEN
    EXECUTE format(
      'CREATE POLICY "ai_sessions_own" ON public.ai_sessions FOR ALL ' ||
      'USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)'
    );
  END IF;

  -- ── ai_session_messages ─────────────────────────────────────────────────
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ai_session_messages'
      AND policyname = 'ai_session_messages_own'
  ) THEN
    EXECUTE format(
      'CREATE POLICY "ai_session_messages_own" ON public.ai_session_messages FOR ALL ' ||
      'USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)'
    );
  END IF;

  -- ── ai_agents ───────────────────────────────────────────────────────────
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'ai_agents'
      AND policyname = 'ai_agents_own'
  ) THEN
    EXECUTE format(
      'CREATE POLICY "ai_agents_own" ON public.ai_agents FOR ALL ' ||
      'USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)'
    );
  END IF;
END $$;

-- Nota: se alguma dessas tabelas tiver sido criada com nome de coluna de dono
-- diferente de "user_id", o CREATE POLICY falhará com erro claro (42703) —
-- nesse caso NÃO force: registrar o schema real (\d <tabela>) e ajustar aqui.
