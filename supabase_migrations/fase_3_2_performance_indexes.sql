-- =============================================================================
-- fase_3_2_performance_indexes.sql
-- Adiciona índices de pesquisa a tabelas do sistema e limitação de registos.
-- Endurecimento de schema e performance (E12, E13).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Índices para Tasks (E12)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_tasks_user_due_status
  ON public.tasks (user_id, due_date, status);

CREATE INDEX IF NOT EXISTS idx_tasks_user_created
  ON public.tasks (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Índices para Activity Log (E12, E13)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_activity_log_user_created
  ON public.activity_log (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Trigger para retenção automática de activity_log (manter 200 mais recentes por user) (E13)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.clean_old_activity_logs()
RETURNS trigger AS $$
BEGIN
  DELETE FROM public.activity_log
  WHERE id IN (
    SELECT id FROM public.activity_log
    WHERE user_id = NEW.user_id
    ORDER BY created_at DESC
    OFFSET 200
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_clean_old_activity_logs ON public.activity_log;
CREATE TRIGGER trg_clean_old_activity_logs
  AFTER INSERT ON public.activity_log
  FOR EACH ROW
  EXECUTE FUNCTION public.clean_old_activity_logs();
