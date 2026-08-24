-- =============================================================================
-- fase_0_core_schema.sql
-- Migration formal do schema base do Organiza Hub.
-- Transposto de doc/sql.md (schema real de produção) para uso em ambientes
-- novos (staging, dev local, CI). Executar antes de qualquer outra migration.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tabela legada JSONB — mantida com nome original mas marcada como deprecated.
-- Não contém dados activos: o código já usa exclusivamente as tabelas relacionais.
-- Renomear para _deprecated_user_data após confirmação de desuso (E1).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_data (
  user_id uuid NOT NULL,
  tasks jsonb DEFAULT '[]'::jsonb,
  goals jsonb DEFAULT '[]'::jsonb,
  habits jsonb DEFAULT '[]'::jsonb,
  planning jsonb DEFAULT '{}'::jsonb,
  reviews jsonb DEFAULT '[]'::jsonb,
  plans jsonb DEFAULT '[]'::jsonb,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_data_pkey PRIMARY KEY (user_id),
  CONSTRAINT user_data_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- S3 (auditoria Rodada 2): a tabela legada ficou sem RLS, expondo os dados
-- JSONB de todos os usuários a qualquer usuário autenticado via anon key.
-- Habilita RLS e restringe à própria linha (mesmo padrão das demais tabelas).
ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_data_rls" ON public.user_data;
CREATE POLICY "user_data_rls" ON public.user_data
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Goals
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.goals (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  target numeric,
  progress numeric DEFAULT 0,
  status text DEFAULT 'active',
  due_date date,
  category text,
  time_frame text,
  milestones jsonb DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT goals_pkey PRIMARY KEY (id),
  CONSTRAINT goals_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "goals_rls" ON public.goals;
CREATE POLICY "goals_rls" ON public.goals
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasks (
  id text NOT NULL,
  user_id uuid NOT NULL,
  goal_id text,
  title text NOT NULL,
  description text,
  category text,
  priority text DEFAULT 'medium',
  status text DEFAULT 'pending',
  due_date timestamp with time zone,
  recurring jsonb,           -- deprecated: usar recurrence (text) abaixo (E9)
  recurrence text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT tasks_pkey PRIMARY KEY (id),
  CONSTRAINT tasks_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT tasks_goal_id_fkey FOREIGN KEY (goal_id) REFERENCES public.goals(id) ON DELETE SET NULL
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tasks_rls" ON public.tasks;
CREATE POLICY "tasks_rls" ON public.tasks
  USING (auth.uid() = user_id);

-- Índices de desempenho (E12)
CREATE INDEX IF NOT EXISTS idx_tasks_user_due ON public.tasks (user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_user_created ON public.tasks (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Subtasks
-- NOTA E4: user_id em falta — adicionado aqui como correcção proactiva.
-- Permite RLS directa sem depender do FK para tasks.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subtasks (
  id text NOT NULL,
  task_id text NOT NULL,
  user_id uuid,              -- E4 fix: adicionado para RLS directa
  title text NOT NULL,
  is_done boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT subtasks_pkey PRIMARY KEY (id),
  CONSTRAINT subtasks_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE
);

ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "subtasks_rls" ON public.subtasks;
CREATE POLICY "subtasks_rls" ON public.subtasks
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = task_id AND t.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Habits
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.habits (
  id text NOT NULL,
  user_id uuid NOT NULL,
  name text NOT NULL,
  category text,
  streak integer NOT NULL DEFAULT 0,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,  -- E11: candidato a tabela habit_entries futura
  frequency text DEFAULT 'daily',
  weekly_target integer DEFAULT 5,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT habits_pkey PRIMARY KEY (id),
  CONSTRAINT habits_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "habits_rls" ON public.habits;
CREATE POLICY "habits_rls" ON public.habits
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Planning (diário)
-- E2 fix: UNIQUE constraint adicionado — impede duplicação de planeamentos
-- por (user_id, entry_date). Complementa a remoção do DELETE em repository.ts.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.planning (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entry_date date,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT planning_pkey PRIMARY KEY (id),
  CONSTRAINT planning_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT planning_user_date_unique UNIQUE (user_id, entry_date)
);

ALTER TABLE public.planning ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "planning_rls" ON public.planning;
CREATE POLICY "planning_rls" ON public.planning
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Reviews (semanal)
-- E2 fix: UNIQUE constraint em (user_id, period_start, period_end).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id text NOT NULL,
  user_id uuid NOT NULL,
  period_start date,
  period_end date,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT reviews_pkey PRIMARY KEY (id),
  CONSTRAINT reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT reviews_user_period_unique UNIQUE (user_id, period_start, period_end)
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reviews_rls" ON public.reviews;
CREATE POLICY "reviews_rls" ON public.reviews
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Plans (planos de longo prazo)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plans (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT plans_pkey PRIMARY KEY (id),
  CONSTRAINT plans_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "plans_rls" ON public.plans;
CREATE POLICY "plans_rls" ON public.plans
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notes (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  linked_task_id text,
  linked_goal_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT notes_pkey PRIMARY KEY (id),
  CONSTRAINT notes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  CONSTRAINT notes_linked_task_id_fkey FOREIGN KEY (linked_task_id) REFERENCES public.tasks(id) ON DELETE SET NULL,
  CONSTRAINT notes_linked_goal_id_fkey FOREIGN KEY (linked_goal_id) REFERENCES public.goals(id) ON DELETE SET NULL
);

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notes_rls" ON public.notes;
CREATE POLICY "notes_rls" ON public.notes
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Task Templates
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.task_templates (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  task_title text NOT NULL,
  task_description text,
  task_category text,
  task_priority text DEFAULT 'medium',
  task_recurrence text DEFAULT 'none',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT task_templates_pkey PRIMARY KEY (id),
  CONSTRAINT task_templates_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.task_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "task_templates_rls" ON public.task_templates;
CREATE POLICY "task_templates_rls" ON public.task_templates
  USING (auth.uid() = user_id);
