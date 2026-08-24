-- Fase 13 — parentTaskId (tarefas recorrentes)
-- Correção da perda de vínculo entre instâncias recorrentes e a tarefa original.
-- ADD COLUMN IF NOT EXISTS é não-destrutivo: compatível com registros existentes.
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS parent_task_id text;

CREATE INDEX IF NOT EXISTS idx_tasks_parent_task_id ON public.tasks (parent_task_id);