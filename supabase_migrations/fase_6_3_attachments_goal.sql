-- =============================================================================
-- fase_6_3_attachments_goal.sql
-- Tabela de Anexos (fase 5.2) com a coluna linked_goal_id (fase 6.3).
-- Esta coluna já existe em produção mas não havia migration formal — E8 fix.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.attachments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  linked_task_id text,
  linked_note_id text,
  linked_goal_id text,          -- fase 6.3: ligação directa a uma meta
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_size bigint,
  mime_type text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT attachments_pkey PRIMARY KEY (id),
  CONSTRAINT attachments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT attachments_linked_task_id_fkey FOREIGN KEY (linked_task_id) REFERENCES public.tasks(id) ON DELETE SET NULL,
  CONSTRAINT attachments_linked_note_id_fkey FOREIGN KEY (linked_note_id) REFERENCES public.notes(id) ON DELETE SET NULL,
  CONSTRAINT attachments_linked_goal_id_fkey FOREIGN KEY (linked_goal_id) REFERENCES public.goals(id) ON DELETE SET NULL
);

ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "attachments_rls" ON public.attachments;
CREATE POLICY "attachments_rls" ON public.attachments
  USING (auth.uid() = user_id);

-- Índice de pesquisa por utilizador
CREATE INDEX IF NOT EXISTS idx_attachments_user ON public.attachments (user_id, created_at);
