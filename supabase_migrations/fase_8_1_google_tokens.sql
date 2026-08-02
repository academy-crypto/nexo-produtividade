-- Fase 8.1 — Integração Google Calendar
-- Guarda o provider_refresh_token do Google por usuário, pra o backend poder
-- pedir um access_token novo sempre que precisar criar/editar/apagar um
-- evento, sem depender do provider_token de curta duração que o Supabase
-- só entrega no momento do login.
--
-- Tabela só acessível via service_role (nenhuma policy de RLS libera o
-- cliente/anon key) — o refresh token do Google é tão sensível quanto uma
-- senha e nunca deve ser lido pelo frontend.

create table if not exists public.google_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);

alter table public.google_tokens enable row level security;

-- Nenhuma policy criada de propósito: sem policy, só o service_role
-- (que ignora RLS) consegue ler/escrever essa tabela. O anon/authenticated
-- fica bloqueado por padrão.
