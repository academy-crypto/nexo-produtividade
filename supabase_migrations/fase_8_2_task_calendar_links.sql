-- Fase 8.2 — Correção da race condition no sync do Calendar.
--
-- Problema encontrado em produção: o googleEventId de cada task vivia só no
-- snapshot JSON salvo via saveUserData (debounce de 1.5s), separado do
-- debounce do próprio sync do Calendar. Um reload de página entre os dois
-- debounces perdia o vínculo local, e a task era resincronizada do zero —
-- criando um evento duplicado no Google Calendar (e, se a task fosse
-- apagada nesse intervalo, o evento antigo nunca era removido, porque o
-- guard de exclusão dependia desse mesmo dado perdido).
--
-- Correção: o vínculo task↔evento passa a viver numa tabela própria,
-- escrita pelo backend no mesmo request que fala com a Google Calendar API.
-- Não depende mais do ciclo de save do app nem de estado local do React —
-- mesmo padrão usado pra corrigir o bug do motor de automação (fase 3.1):
-- guard persistido de imediato, não guard em memória sujeito a debounce.

create table if not exists public.task_calendar_links (
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null,
  google_event_id text not null,
  synced_due_date text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

alter table public.task_calendar_links enable row level security;

-- Nenhuma policy criada de propósito: só o service_role (usado no server.ts)
-- consegue ler/escrever aqui. Mesmo padrão de google_tokens.
