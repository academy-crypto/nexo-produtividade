-- ============================================================
-- Organiza — Fase 3.1: Histórico e Auditoria
-- ============================================================
-- Roda isto no SQL Editor do Supabase. Cria a tabela `activity_log`,
-- genérica pra qualquer entidade (task, goal, habit, note, plan).
-- Append-only por natureza: o app só faz insert e select, nunca
-- update. Delete é permitido pro próprio usuário (ex.: reset de
-- dados nas Configurações), mas o fluxo normal não apaga entradas.
-- ============================================================

create table activity_log (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  entity_type   text not null, -- 'task' | 'goal' | 'habit' | 'note' | 'plan'
  entity_id     text not null, -- id da entidade no momento da ação (pode já não existir mais, se apagada)
  entity_title  text not null, -- snapshot do título, pra continuar legível mesmo se a entidade for apagada depois
  action        text not null, -- 'created' | 'completed' | 'status_changed' | 'deleted'
  details       text,          -- opcional: ex. "todo → in_progress"
  created_at    timestamptz not null default now()
);

create index idx_activity_log_user_id on activity_log(user_id);
create index idx_activity_log_created_at on activity_log(user_id, created_at desc);

alter table activity_log enable row level security;

create policy "activity_log_select_own" on activity_log for select using (auth.uid() = user_id);
create policy "activity_log_insert_own" on activity_log for insert with check (auth.uid() = user_id);
create policy "activity_log_delete_own" on activity_log for delete using (auth.uid() = user_id);
