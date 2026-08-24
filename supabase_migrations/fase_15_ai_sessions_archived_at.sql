-- =============================================================================
-- fase_15_ai_sessions_archived_at.sql
-- Corrige erro 42703: column ai_sessions.archived_at does not exist
--
-- Diagnóstico (Rodada 4, pós-deploy): session.service.ts usa archived_at em
-- listSessionsService (`.is('archived_at', null)`) e updateSessionService
-- (payload.archived_at), mas a tabela ai_sessions foi criada manualmente
-- (SQL Editor) sem essa coluna. Erro real confirmado via PostgREST:
--   select archived_at -> HTTP 400 42703
--   demais colunas (id, user_id, title, mode, provider, model, skill_id,
--   agent_id, last_message_at, created_at, summary) -> HTTP 200
--
-- Solução: ADD COLUMN archived_at timestamptz (não-destrutiva, idempotente).
-- =============================================================================

ALTER TABLE public.ai_sessions
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_ai_sessions_archived_at ON public.ai_sessions(archived_at);

-- Validação final:
-- SELECT column_name FROM information_schema.columns
-- WHERE table_schema='public' AND table_name='ai_sessions' ORDER BY ordinal_position;
