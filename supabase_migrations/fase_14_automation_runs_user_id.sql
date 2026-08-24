-- =============================================================================
-- fase_14_automation_runs_user_id.sql  (REESCRITA — autossuficiente)
-- Isolamento multi-tenant do motor de automação (Rodada 4).
--
-- POR QUE ESTA VERSÃO CRIA A TABELA:
--   O erro "relation public.automation_runs does not exist" (42P01) mostrou que
--   a migration fase_12_1 (que cria automation_runs) NUNCA foi aplicada neste
--   banco. Sem a tabela, o motor de automação falha silenciosamente
--   (select/insert com erro → `continue` → mutações nunca aplicadas).
--
--   Este script é idempotente e cobre os dois cenários:
--     a) tabela não existe → cria com schema completo (fase_12_1) + user_id;
--     b) tabela já existe  → apenas adiciona a coluna user_id + índices.
--   Pode ser executado quantas vezes for necessário, em qualquer ordem.
--
-- NÃO é destrutivo: CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS /
-- CREATE INDEX IF NOT EXISTS / políticas criadas só se ausentes.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1) Cria a tabela se ainda não existir (schema idêntico ao da fase_12_1,
--    mais a coluna user_id introduzida pela Rodada 4).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.automation_runs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_id uuid NOT NULL REFERENCES public.automation_rules(id) ON DELETE CASCADE,
  task_id text NOT NULL,
  run_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid,

  -- Garantia de idempotência: a mesma regra não pode agir sobre a mesma
  -- tarefa mais de uma vez no mesmo dia.
  CONSTRAINT automation_runs_rule_task_date_unique UNIQUE (rule_id, task_id, run_date)
);

-- ---------------------------------------------------------------------------
-- 2) Garante a coluna user_id mesmo se a tabela já existir (cenário b).
-- ---------------------------------------------------------------------------
ALTER TABLE public.automation_runs
  ADD COLUMN IF NOT EXISTS user_id uuid;

-- ---------------------------------------------------------------------------
-- 3) Índices (idempotentes).
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_automation_runs_rule_id ON public.automation_runs(rule_id);
CREATE INDEX IF NOT EXISTS idx_automation_runs_task_id ON public.automation_runs(task_id);
CREATE INDEX IF NOT EXISTS idx_automation_runs_user_id ON public.automation_runs(user_id);

-- ---------------------------------------------------------------------------
-- 4) RLS + políticas (criadas apenas se ausentes — DO block idempotente).
--    O motor roda no backend com service_role; SELECT/INSERT para o usuário
--    dono da regra (via JOIN em automation_rules, como na fase_12_1).
-- ---------------------------------------------------------------------------
ALTER TABLE public.automation_runs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'automation_runs'
      AND policyname = 'Usuários podem ver suas próprias runs de automação'
  ) THEN
    EXECUTE format(
      'CREATE POLICY "Usuários podem ver suas próprias runs de automação" ' ||
      'ON public.automation_runs FOR SELECT USING (' ||
      '  EXISTS (SELECT 1 FROM public.automation_rules ar ' ||
      '          WHERE ar.id = automation_runs.rule_id ' ||
      '            AND ar.user_id = auth.uid())' ||
      ')'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'automation_runs'
      AND policyname = 'Usuários podem inserir runs de automação via backend'
  ) THEN
    EXECUTE format(
      'CREATE POLICY "Usuários podem inserir runs de automação via backend" ' ||
      'ON public.automation_runs FOR INSERT WITH CHECK (' ||
      '  EXISTS (SELECT 1 FROM public.automation_rules ar ' ||
      '          WHERE ar.id = automation_runs.rule_id ' ||
      '            AND ar.user_id = auth.uid())' ||
      ')'
    );
  END IF;
END $$;

-- Validação final (deve retornar a coluna user_id):
-- SELECT column_name FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'automation_runs' ORDER BY ordinal_position;
