-- Fase 10.2 — E11 do plano de correção.
--
-- habits.history era um array JSONB sem limite: toda marcação de "feito
-- hoje" empurrava mais uma data pro array, e todo save do App.tsx (o mesmo
-- debounce de 1.5s que salva tasks/goals/tudo) reescrevia o array inteiro
-- de cada hábito, por menor que fosse a mudança. Um hábito diário depois de
-- 2 anos de uso carrega ~730 entradas sendo serializadas/desserializadas a
-- cada save, mesmo quando a mudança daquele save nem foi nesse hábito.
--
-- habit_entries dá cada conclusão sua própria linha: consulta indexada por
-- data, cresce como tabela normal (não como um campo que incha), e um save
-- só toca as linhas que de fato mudaram.
--
-- O código passa a ler/escrever daqui. A coluna habits.history NÃO é
-- apagada nesta migration — fica congelada (o app para de gravar nela) até
-- confirmar em produção que o backfill bateu certo; remover é assunto de
-- uma migration futura, mesmo padrão adotado pra user_data (E1).

CREATE TABLE IF NOT EXISTS public.habit_entries (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id text NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  entry_date text NOT NULL, -- 'YYYY-MM-DD', mesmo formato local usado no resto do app (dateUtils.ts)
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT habit_entries_pkey PRIMARY KEY (habit_id, entry_date)
);

CREATE INDEX IF NOT EXISTS idx_habit_entries_user_id ON public.habit_entries (user_id);
CREATE INDEX IF NOT EXISTS idx_habit_entries_habit_date ON public.habit_entries (habit_id, entry_date);

ALTER TABLE public.habit_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "habit_entries_rls" ON public.habit_entries;
CREATE POLICY "habit_entries_rls" ON public.habit_entries
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Backfill: explode cada data já guardada em habits.history numa linha.
-- Idempotente (ON CONFLICT DO NOTHING) — seguro rodar mais de uma vez.
INSERT INTO public.habit_entries (user_id, habit_id, entry_date)
SELECT h.user_id, h.id, entry.value::text
FROM public.habits h,
     LATERAL jsonb_array_elements_text(
       CASE WHEN jsonb_typeof(h.history) = 'array' THEN h.history ELSE '[]'::jsonb END
     ) AS entry(value)
ON CONFLICT (habit_id, entry_date) DO NOTHING;
