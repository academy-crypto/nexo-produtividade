-- Fase 11.2 — "Notificações (a lacuna nº1)" do plano de correção.
--
-- Antes: preferências de notificação viviam só em localStorage
-- (pref_alerta_tarefas_criticas, pref_sequencia_habitos,
-- pref_lembrete_hidratacao), sem nenhum sistema de envio por trás — eram
-- puramente decorativas. Esta migration cria a base persistente pra um
-- digest diário real por email:
--
-- 1. notification_preferences — uma linha por usuário, editável nas
--    Configurações. RLS igual ao resto do app: cada usuário só lê/escreve
--    a própria linha.
-- 2. notification_log — registo de que tipo de notificação já foi
--    disparada em que data, pra o scheduler do backend nunca mandar o
--    mesmo digest duas vezes (idempotência), mesmo se o processo reiniciar
--    no meio do dia. Só o backend (service role) grava aqui.

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id                 uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email                   text,
  email_enabled           boolean NOT NULL DEFAULT false,
  daily_digest            boolean NOT NULL DEFAULT true,
  streak_risk_alert       boolean NOT NULL DEFAULT true,
  weekly_review_reminder  boolean NOT NULL DEFAULT true,
  updated_at              timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notification_preferences_rls" ON public.notification_preferences;
CREATE POLICY "notification_preferences_rls" ON public.notification_preferences
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.notification_log (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notification_type text NOT NULL, -- 'daily_digest' | 'streak_risk' | 'weekly_review_reminder'
  sent_for_date     date NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notification_log_unique UNIQUE (user_id, notification_type, sent_for_date)
);

CREATE INDEX IF NOT EXISTS idx_notification_log_user_date ON public.notification_log(user_id, sent_for_date);

-- Só o backend (service role) lê/escreve o log de envio — não precisa ficar
-- acessível ao cliente, então RLS fica ligado sem policy nenhuma (nega tudo
-- pra anon/authenticated; service role sempre ignora RLS).
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;
