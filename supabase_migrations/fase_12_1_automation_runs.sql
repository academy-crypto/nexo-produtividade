-- =============================================================================
-- fase_12_1_automation_runs.sql
-- Tabela dedicada para idempotência real do motor de automação.
--
-- Problema resolvido: antes a guarda de "já apliquei esta regra hoje" dependia
-- de parsing de string no activity_log (details contendo #automation:<ruleId>).
-- Se a gravação do log falhasse (fire-and-forget), ou se o utilizador renomeasse
-- a regra, a guarda parava de reconhecer aplicações passadas e a ação era
-- reaplicada no mesmo dia — potencialmente escalando prioridades repetidamente
-- ou movendo dueDate de forma imprevisível.
--
-- Solução: tabela automation_runs com UNIQUE (rule_id, task_id, run_date).
-- Cada execução diária de uma regra sobre uma tarefa específica é registada
-- atomicamente. Se a inserção falhar por conflito de unicidade, a regra já
-- foi aplicada hoje — o motor ignora e segue. Se a inserção falhar por outro
-- motivo (rede/recurso), a regra NÃO é aplicada (a transação lógica no backend
-- deve ser: inserir na tabela → se ok, aplicar a mutação; se falhar, não
-- aplicar). Isto garante idempotência real, independente de nomes de regras,
-- fire-and-forget do activity_log, ou nomes que contenham caracteres especiais.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.automation_runs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_id uuid NOT NULL REFERENCES public.automation_rules(id) ON DELETE CASCADE,
  task_id text NOT NULL,
  run_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),

  -- Garantia de idempotência: a mesma regra não pode agir sobre a mesma
  -- tarefa mais de uma vez no mesmo dia.
  CONSTRAINT automation_runs_rule_task_date_unique UNIQUE (rule_id, task_id, run_date)
);

-- RLS: o motor roda no backend com service_role (nunca no cliente),
-- então permitimos SELECT e INSERT apenas para usuários autenticados.
ALTER TABLE public.automation_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver suas próprias runs de automação"
  ON public.automation_runs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.automation_rules ar
      WHERE ar.id = automation_runs.rule_id
        AND ar.user_id = auth.uid()
    )
  );

CREATE POLICY "Usuários podem inserir runs de automação via backend"
  ON public.automation_runs FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.automation_rules ar
      WHERE ar.id = automation_runs.rule_id
        AND ar.user_id = auth.uid()
    )
  );

-- Índice para consultas por regra (ex: "quantas vezes esta regra foi aplicada este mês?")
CREATE INDEX IF NOT EXISTS idx_automation_runs_rule_id ON public.automation_runs(rule_id);
CREATE INDEX IF NOT EXISTS idx_automation_runs_task_id ON public.automation_runs(task_id);