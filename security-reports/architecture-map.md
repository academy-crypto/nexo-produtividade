# Mapa de Arquitetura — AUDITOR LOOP R5

## Componentes

```
[Browser SPA] React 19 + Vite (src/)
  ├─ supabaseClient.ts ──(anon key + sessão)──► Supabase PostgREST/Storage/Auth
  │     ▲ RLS = fronteira primária p/ dados do usuário
  ├─ data/repositories/* ──(Bearer token)──► [Express API]
  └─ useAIChat / hooks de dados

[Express API] server.ts (local: app.listen; Vercel: api/server.js importa `app`)
  ├─ controllers: ai, legacy, calendar, account, digest
  ├─ middleware/auth.ts → getAuthenticatedUserId (valida JWT no Auth do Supabase)
  ├─ services: session, agent, automation, scheduler, notification, calendar, account
  ├─ integrations: llm/router (Groq→Gemini fallback, chaves system em env), google/calendar
  └─ config/supabase.ts (service_role — bypassa RLS, uso interno apenas)
       │
       └──► Supabase (service_role): tasks/goals/habits/planning/reviews/plans/notes/
            task_templates/subtasks/activity_log/automation_rules/automation_runs/
            ai_sessions/ai_session_messages/ai_agents/google_tokens/task_calendar_links/
            notification_preferences/notification_log/storage bucket 'attachments'

[Scheduler autônomo] setInterval 30min (sem HTTP/sessão): runAutomationCycle + runDigestCycle
[Externos] Groq API, Gemini API, Google Calendar API, Resend (email)
```

## Fluxos-chave

- **Autenticação**: Supabase Auth (email/senha + Google OAuth). SPA guarda access_token em memória/localStorage do SDK; Express valida cada request via `auth.getUser(token)`; userId nunca vem do corpo.
- **Autorização**: duas camadas — RLS own-row para acesso direto do browser; `.eq('user_id', userId-do-token)` para todo acesso service_role no backend. Scheduler roda por design sem sessão, iterando usuários.
- **Dados sensíveis**: chat IA e notas atravessam o navegador (contexto enviado ao backend para o LLM); anexos ficam em bucket privado com path `{userId}/…`; refresh token Google só em tabela deny-all.
- **Fronteiras de confiança**: (1) navegador↔PostgREST: RLS; (2) navegador↔Express: Bearer; (3) Express↔Supabase/LLM: service_role/chaves de sistema; (4) LLM nunca executa ações — marcadores extraídos viram propostas confirmadas pelo usuário.
- **Pontos de execução de agentes**: produto = extração confirmável (`extractors.ts`); desenvolvimento = loops na máquina local sob sandbox workspace-write.

## Ambientes
- Dev local (`.env` com as chaves reais), produção Vercel+Supabase. Sem staging (ver sandbox-audit.md SBOX-01).
- Deploy: push no GitHub → Vercel build (`vite build` + esbuild `dist/server.cjs`). Branch de produção = main; históricos local/remoto desconectados (R4) — pushes conservadores.
