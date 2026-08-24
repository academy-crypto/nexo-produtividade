-- =============================================================================
-- fase_14_automation_runs_user_id.sql
-- Isolamento multi-tenant do motor de automação (Rodada 4).
--
-- Problema: `automation_runs` não tinha coluna user_id — o motor (service_role,
-- sem sessão HTTP) gravava runs sem dono explícito e o select de idempotência
-- não filtrava por usuário. Correção: ADD COLUMN user_id (não-destrutiva) +
-- índice. NÃO reaplica fase_13 (já aplicada).
-- =============================================================================

ALTER TABLE public.automation_runs
  ADD COLUMN IF NOT EXISTS user_id uuid;

CREATE INDEX IF NOT EXISTS idx_automation_runs_user_id ON public.automation_runs(user_id);