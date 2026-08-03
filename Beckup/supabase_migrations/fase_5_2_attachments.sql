-- ============================================================
-- Organiza — Fase 5.2: Anexos e Gestão de Ficheiros
-- ============================================================
-- Roda isto no SQL Editor do Supabase. Cria:
--   1. Tabela `attachments` (metadados do ficheiro)
--   2. Bucket privado `attachments` no Storage
--   3. Políticas RLS na tabela E no Storage (são dois sistemas
--      de permissão separados — a tabela guarda metadados,
--      o Storage guarda os bytes do ficheiro em si)
-- ============================================================

-- ------------------------------------------------------------
-- TABELA: attachments (metadados)
-- ------------------------------------------------------------
create table attachments (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  linked_task_id uuid references tasks(id) on delete cascade,
  linked_note_id uuid references notes(id) on delete cascade,
  file_name      text not null,
  file_path      text not null, -- caminho dentro do bucket, ex: "{user_id}/{uuid}-nome.pdf"
  file_size      bigint,
  mime_type      text,
  created_at     timestamptz not null default now()
);

create index idx_attachments_user_id on attachments(user_id);
create index idx_attachments_task_id on attachments(linked_task_id);
create index idx_attachments_note_id on attachments(linked_note_id);

alter table attachments enable row level security;

create policy "attachments_select_own" on attachments for select using (auth.uid() = user_id);
create policy "attachments_insert_own" on attachments for insert with check (auth.uid() = user_id);
create policy "attachments_update_own" on attachments for update using (auth.uid() = user_id);
create policy "attachments_delete_own" on attachments for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- BUCKET DE STORAGE: attachments (privado)
-- ------------------------------------------------------------
-- Se preferires, cria o bucket manualmente pelo painel do Supabase
-- (Storage → New Bucket → nome "attachments" → Public = OFF).
-- Este insert faz o mesmo via SQL:
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

-- Políticas de Storage: cada utilizador só acede à sua própria pasta.
-- Convenção de path adotada no código: "{user_id}/{uuid}-{nome-do-ficheiro}"
-- Por isso o primeiro segmento do path (foldername) é comparado ao auth.uid().

create policy "attachments_storage_select_own"
on storage.objects for select
using (
  bucket_id = 'attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "attachments_storage_insert_own"
on storage.objects for insert
with check (
  bucket_id = 'attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "attachments_storage_delete_own"
on storage.objects for delete
using (
  bucket_id = 'attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);
