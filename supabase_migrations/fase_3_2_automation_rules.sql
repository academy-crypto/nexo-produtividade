-- ============================================================
-- Organiza — Fase 3.2: Motor de Automação
-- ============================================================
-- Roda isto no SQL Editor do Supabase. Cria a tabela `automation_rules`.
-- Cada linha é uma regra gatilho→ação sobre tarefas atrasadas, editável
-- pelo próprio usuário na tela de Automação.
-- ============================================================

create table automation_rules (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  enabled       boolean not null default true,
  trigger_days  integer not null,           -- dias de atraso pra disparar
  action_type   text not null,              -- 'raise_priority' | 'set_status'
  action_value  text,                       -- status alvo, só quando action_type = 'set_status'
  created_at    timestamptz not null default now()
);

create index idx_automation_rules_user_id on automation_rules(user_id);

alter table automation_rules enable row level security;

create policy "automation_rules_select_own" on automation_rules for select using (auth.uid() = user_id);
create policy "automation_rules_insert_own" on automation_rules for insert with check (auth.uid() = user_id);
create policy "automation_rules_update_own" on automation_rules for update using (auth.uid() = user_id);
create policy "automation_rules_delete_own" on automation_rules for delete using (auth.uid() = user_id);
