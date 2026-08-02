-- =============================================================================
-- fase_4_1_subtasks_rls.sql
-- Adiciona user_id à tabela subtasks para completar a cobertura de RLS (E4).
-- =============================================================================

-- 1. Adicionar coluna user_id (nullable primeiro para permitir preenchimento)
ALTER TABLE public.subtasks
  ADD COLUMN IF NOT EXISTS user_id uuid;

-- 2. Preencher retroativamente a partir da task parent
UPDATE public.subtasks s
SET user_id = t.user_id
FROM public.tasks t
WHERE s.task_id = t.id
  AND s.user_id IS NULL;

-- 3. Tornar NOT NULL depois do preenchimento
ALTER TABLE public.subtasks
  ALTER COLUMN user_id SET NOT NULL;

-- 4. Adicionar FK para auth.users com ON DELETE CASCADE
ALTER TABLE public.subtasks
  ADD CONSTRAINT IF NOT EXISTS subtasks_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 5. Habilitar RLS
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;

-- 6. Criar política
DROP POLICY IF EXISTS "subtasks_rls" ON public.subtasks;
CREATE POLICY "subtasks_rls" ON public.subtasks
  USING (auth.uid() = user_id);

-- 7. Índice para acesso por user_id
CREATE INDEX IF NOT EXISTS idx_subtasks_user_id
  ON public.subtasks (user_id);
