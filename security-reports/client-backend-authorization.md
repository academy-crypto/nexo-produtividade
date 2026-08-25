# Auditoria de Autorização — Cliente e Backend — AUDITOR LOOP R5

## Parte A — Autorização no lado do cliente (Superagente 2)

Inventário do que o navegador guarda (`src/data/repositories/preferences.repository.ts`, `useAppAuth.ts`):

| Item armazenado | Chave | Risco de autorização |
|---|---|---|
| userId, nome, e-mail | `orga_app_last_user_id/user_name/user_email` | Cosmético — servidor deriva identidade do token, nunca desses valores |
| **Chave de API própria do usuário (LLM)** | `orga_app_ai_settings.apiKey` | [CLI-01] abaixo |
| Dados completos do modo offline-dev | `orga_app_offline_dev_data` | só existe em DEV (gate S4) |
| Cache de sessões/mensagens de IA, agentes, preferências de UI | vários prefixos | limpos no logout (S5); sem valor de autorização |

**Não existem roles, planos, flags de assinatura ou permissões em localStorage/sessionStorage/cookies.** Não há componente "ProtectedRoute" decorativo: a única fronteira é sessão Supabase + RLS + token nas rotas Express. O selo "Pro Account"/"Plano Foco PRO" é texto decorativo sem backend de billing (registrado como pendência cosmética pelo proprietário; não classifica como bypass).

### [CLI-01] Chave de API do próprio usuário em localStorage — informativo
- Legível por qualquer XSS. Mitigação estrutural: CSP ausente ([API-04]); com ela, risco residual baixo (chave é do próprio usuário e escopoa apenas ao provedor LLM escolhido por ele).
- Teste mental de bypass: mudar valores do localStorage não eleva privilégio — toda query de dados passa por RLS (`auth.uid()`), todo endpoint Express valida Bearer.

### Respostas às perguntas-chave
- Mudar `free→premium`/`user→admin` no navegador? **Não aplicável** — não há esses conceitos no sistema.
- Acessar rota escondida? Todas as "rotas" são views client-side sobre dados que a RLS já filtra.
- Requisição funciona sem Authorization? Não nos 24 endpoints `/api/*` (401). Queries diretas ao PostgREST sem sessão = role `anon` → RLS bloqueia (políticas exigem `auth.uid()`).

## Parte B — Autorização no backend (Superagente 5)

Matriz das 24 rotas registradas em `server.ts`:

| Grupo | Rotas | Auth | Escopo de propriedade | Rate limit | Veredito |
|---|---|---|---|---|---|
| Account | POST /api/account/delete | ✅ token→getUser | deleta o PRÓPRIO usuário (id do token) | 5/h | PASS |
| Google auth | POST /api/auth/google-token | ✅ | grava refresh_token do próprio user | 600/h | PASS |
| Calendar (4) | sync-task/delete-task/import-events/status | ✅ | todas as queries `.eq('user_id', userId)` do token (calendar.service L167/L197/L253/L269/L350) | 600/h | PASS |
| AI chat/summarize/test-key/stats/feedback | 5 rotas | ✅ | telemetria/feedback filtrados por userId (R4) | 30/10min global prefixo | PASS |
| AI sessions (5) / agents (3) | CRUD | ✅ | services filtram `.eq('user_id', …)` em select/update/delete; create força user_id do token | herdada | PASS (nuance AGT-01 → ai-agent-risk.md) |
| Semantic-search/extract-tasks/summarize-note | 3 | ✅ | processam payload do cliente; não tocam banco | 30/10min | PASS |
| Legacy gemini (4) | generate-review/suggest-task/detect-patterns/onboarding-plan | ✅ | idem | 30/10min | PASS |
| Digest (2) | today/ai-touch | ✅ | briefing construído do userId do token (fix S2 da R2 presente) | calendarLimiter/aiLimiter | PASS |

### Observações
- [API-01] Rate limiting in-memory por IP: na Vercel (serverless multi-instância) os contadores são por lambda e resetam a frio — limite efetivo ≈ n×configurado. Baixo para app pessoal; alternativa: store externo se houver abuso.
- [API-02] Log completo de userId em `calendar.service.ts` L120 (`refresh_token guardado… userId=${userId}`) inconsistente com o mascaramento da L79 (fix S6 parcial). **Corrigido nesta rodada.**
- Sem indício de IDOR: nenhum handler usa id do corpo/rota sem revalidar posse via token+`.eq('user_id')`. Casos antigos (S7 mensagens de sessão) já corrigidos na R2 e re-confirmados (`session.service.ts` L96-101).
