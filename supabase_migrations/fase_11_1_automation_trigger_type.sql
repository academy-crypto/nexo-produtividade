-- Fase 11.1 — D1 do plano de correção: "Automação continua com um único gatilho".
--
-- Até aqui a única condição de disparo era "tarefa atrasada N dias"
-- (trigger_days comparado contra due_date). Esta migration acrescenta
-- `trigger_type` pra permitir uma segunda condição: tarefa presa em
-- "Em Andamento" há N dias, independente de ter ou não prazo vencido —
-- útil pra pegar tarefas sem dueDate que nunca avançam.
--
-- Default 'overdue' preserva o comportamento de todas as regras já criadas.

ALTER TABLE public.automation_rules
  ADD COLUMN IF NOT EXISTS trigger_type text NOT NULL DEFAULT 'overdue';

-- Restringe aos dois tipos suportados pelo motor (App.tsx).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'automation_rules_trigger_type_check'
  ) THEN
    ALTER TABLE public.automation_rules
      ADD CONSTRAINT automation_rules_trigger_type_check
      CHECK (trigger_type IN ('overdue', 'stale_in_progress'));
  END IF;
END $$;
