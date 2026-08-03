-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.user_data (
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
CREATE TABLE public.goals (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  target numeric,
  progress numeric DEFAULT 0,
  status text DEFAULT 'active'::text,
  due_date date,
  category text,
  time_frame text,
  milestones jsonb DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT goals_pkey PRIMARY KEY (id),
  CONSTRAINT goals_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.tasks (
  id text NOT NULL,
  user_id uuid NOT NULL,
  goal_id text,
  title text NOT NULL,
  description text,
  category text,
  priority text DEFAULT 'medium'::text,
  status text DEFAULT 'pending'::text,
  due_date timestamp with time zone,
  recurring jsonb,
  recurrence text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT tasks_pkey PRIMARY KEY (id),
  CONSTRAINT tasks_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT tasks_goal_id_fkey FOREIGN KEY (goal_id) REFERENCES public.goals(id)
);
CREATE TABLE public.subtasks (
  id text NOT NULL,
  task_id text NOT NULL,
  title text NOT NULL,
  is_done boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT subtasks_pkey PRIMARY KEY (id),
  CONSTRAINT subtasks_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id)
);
CREATE TABLE public.habits (
  id text NOT NULL,
  user_id uuid NOT NULL,
  name text NOT NULL,
  category text,
  streak integer NOT NULL DEFAULT 0,
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  frequency text DEFAULT 'daily'::text,
  weekly_target integer DEFAULT 5,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT habits_pkey PRIMARY KEY (id),
  CONSTRAINT habits_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.planning (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entry_date date,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT planning_pkey PRIMARY KEY (id),
  CONSTRAINT planning_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.reviews (
  id text NOT NULL,
  user_id uuid NOT NULL,
  period_start date,
  period_end date,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT reviews_pkey PRIMARY KEY (id),
  CONSTRAINT reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.plans (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT plans_pkey PRIMARY KEY (id),
  CONSTRAINT plans_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.notes (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  content text NOT NULL DEFAULT ''::text,
  linked_task_id text,
  linked_goal_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT notes_pkey PRIMARY KEY (id),
  CONSTRAINT notes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT notes_linked_task_id_fkey FOREIGN KEY (linked_task_id) REFERENCES public.tasks(id),
  CONSTRAINT notes_linked_goal_id_fkey FOREIGN KEY (linked_goal_id) REFERENCES public.goals(id)
);
CREATE TABLE public.task_templates (
  id text NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  task_title text NOT NULL,
  task_description text,
  task_category text,
  task_priority text DEFAULT 'medium'::text,
  task_recurrence text DEFAULT 'none'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT task_templates_pkey PRIMARY KEY (id),
  CONSTRAINT task_templates_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.attachments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  linked_task_id text,
  linked_note_id text,
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_size bigint,
  mime_type text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  linked_goal_id text,
  CONSTRAINT attachments_pkey PRIMARY KEY (id),
  CONSTRAINT attachments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT attachments_linked_task_id_fkey FOREIGN KEY (linked_task_id) REFERENCES public.tasks(id),
  CONSTRAINT attachments_linked_note_id_fkey FOREIGN KEY (linked_note_id) REFERENCES public.notes(id),
  CONSTRAINT attachments_linked_goal_id_fkey FOREIGN KEY (linked_goal_id) REFERENCES public.goals(id)
);
CREATE TABLE public.activity_log (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  entity_title text NOT NULL,
  action text NOT NULL,
  details text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT activity_log_pkey PRIMARY KEY (id),
  CONSTRAINT activity_log_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.automation_rules (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  trigger_days integer NOT NULL,
  action_type text NOT NULL,
  action_value text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT automation_rules_pkey PRIMARY KEY (id),
  CONSTRAINT automation_rules_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.google_tokens (
  user_id uuid NOT NULL,
  refresh_token text NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT google_tokens_pkey PRIMARY KEY (user_id),
  CONSTRAINT google_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.task_calendar_links (
  user_id uuid NOT NULL,
  task_id text NOT NULL,
  google_event_id text NOT NULL,
  synced_due_date text NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT task_calendar_links_pkey PRIMARY KEY (user_id, task_id),
  CONSTRAINT task_calendar_links_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);