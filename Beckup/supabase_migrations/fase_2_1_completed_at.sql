-- =============================================================================
-- fase_2_1_completed_at.sql
-- Adiciona a coluna completed_at à tabela tasks e cria o índice correspondente.
-- Permite calcular o total de tarefas efetivamente concluídas num determinado
-- período (ex: semana da revisão) em vez de depender apenas da dueDate (A2).
-- =============================================================================

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS completed_at timestamp with time zone;

-- Índice para otimização de consultas por intervalo de data de conclusão
CREATE INDEX IF NOT EXISTS idx_tasks_user_completed_at
  ON public.tasks (user_id, completed_at);
