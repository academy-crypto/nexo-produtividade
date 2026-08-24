-- Fase 10.1 — corrige bug crítico (item 0 do plano de correção):
-- repository.ts já lê/grava h.goal_id em habits (linhas 192 e 391) e
-- HabitsView.tsx já tem o seletor de meta no formulário, mas a coluna
-- nunca foi criada em fase_0_core_schema.sql. Sem isso, vincular um
-- hábito a uma meta falha ou é ignorado silenciosamente pelo Supabase.

ALTER TABLE public.habits ADD COLUMN IF NOT EXISTS goal_id text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'habits_goal_id_fkey'
  ) THEN
    ALTER TABLE public.habits
      ADD CONSTRAINT habits_goal_id_fkey
      FOREIGN KEY (goal_id) REFERENCES public.goals(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_habits_goal_id ON public.habits (goal_id) WHERE goal_id IS NOT NULL;
