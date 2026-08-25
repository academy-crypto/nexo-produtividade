# Governança e Shadow Builders — AUDITOR LOOP R5 (Superagentes 10 + 7 parcial)

## Inventário de aplicações/sistemas do proprietário (visível deste repositório)

| App/Recurso | Proprietário | Finalidade | Dados | Ambiente | URL | Status/Risco |
|---|---|---|---|---|---|---|
| Organiza Hub (este repo) | academy-crypto (`academialucitec@gmail.com`) | Produtividade pessoal com IA | Tarefas/metas/hábitos/notas/anexos privados do usuário; refresh tokens Google; e-mail para digest | Vercel (produção) + dev local | via Vercel (domínio exato não documentado no repo) — DESCONHECIDO | Ativo; risco baixo-médio |
| Projeto Supabase `fqzfizavmrduzsmhyjsj` | mesmo proprietário | Backend do app acima | idem | Supabase cloud | supabase.co | Ativo; **sem staging** (SBOX-01) |
| Repo GitHub `academy-crypto/nexo-produtividade` | academy-crypto | Código-fonte | — | GitHub (**privado**, confirmado pelo proprietário) | github.com | OK |
| Conta Google OAuth client `1005190125075-…` | academy-crypto | Login+Calendar | tokens do usuário | Google Cloud | — | Sem data de revisão |

Não há indício neste workspace de outros apps shadow, integrações CRM/ERP/BI, nem domínios públicos esquecidos (única referência pública: arquivo de verificação do Google Search Console servido no domínio do app).

## Achados

### [GOV-01] Aplicação sem inventário formal/classificação de dados — informativo
Este relatório serve como primeira entrada de inventário. Classificação sugerida: dados pessoais (tarefas, notas, hábitos, anexos, conteúdo de chat com IA) = **interno-privado**; refresh token Google = **segredo**; telemetria em memória = operacional.

### [GOV-02] Tabelas criadas fora de migrations (schema drift) — médio
`ai_sessions`, `ai_session_messages`, `ai_agents` nasceram no SQL Editor (fase_15 L7-8 confirma para ai_sessions). Consequência: RLS não versionada ([RLS-01]) e impossibilidade de reconstruir o banco a partir do repo. Correção: aplicar fase_16 e adotar regra "tabela nova ⇒ migration no repo".

### [GOV-03] Sem processo formal de desligamento/backup documentado — informativo
Supabase faz backups automáticos conforme plano; não há teste de restauração documentado. A exclusão de conta apaga storage+auth user e depende de FK CASCADE para as demais linhas (presente em todas as tabelas auditadas ✓ — `ON DELETE CASCADE` referenciando auth.users), mas `ai_sessions/ai_agents` (tabelas manuais) precisam da mesma checagem no banco vivo — incluída na validação pós-fase_16.

## Exposição de API (Superagente 7 — complemento)

- Respostas: controllers retornam apenas campos necessários; nenhum stack trace vai ao cliente (errorHandler central); erros de provider repassam mensagem do provedor (sem chave).
- CORS: não configurado explicitamente → same-origin pela prática (SPA servida pelo mesmo Express/Vercel). API não usa cookies de sessão (Bearer header), o que neutraliza CSRF nos endpoints `/api/*`. Queries de dados do navegador vão direto ao PostgREST (CORS do Supabase, por design).
- Cache: SSE com `Cache-Control: no-cache`; demais /api/* agora com `Cache-Control: no-store` (**corrigido nesta rodada**).
- Uploads: bucket privado + path por usuário + policies por foldername (PASS); signed URL de 60 min.
- Webhooks: o produto não recebe webhooks externos (nada a assinar).
- Headers de segurança: **[API-04] ausentes** (sem CSP/X-Frame-Options/X-Content-Type-Options/Referrer-Policy) — **corrigido nesta rodada** com baseline seguro em `server.ts`.

## Auditoria complementar (arquivos restantes, R5)

- [API-05] `semanticSearch.service.ts` sem limite de tamanho de query/snippets → **corrigido**: caps query 500 / título 200 / snippet 1000 chars (abuso de custo via chave integrada neutralizado).
- [API-06] `integrations/google/calendar.ts`: eventId interpolado cru no path (update/delete) e nenhum timeout nas 5 chamadas → **corrigido**: `encodeURIComponent(eventId)` + `AbortSignal.timeout(10s)` em todas.
- [INFO] Conteúdo do workspace (notas até 1500 chars, tarefas, planejamento) vai verbatim ao provedor LLM escolhido (`context.ts`) — design do produto; documentar ao usuário como pendência de transparência (minimização de dados).
- [INFO] Erros de provider embutem corpo upstream na message (`openai/opencode`) — sem chave exposta (Authorization header); chat.ts sanitiza casos conhecidos.
- [INFO] `useCalendarSync.ts` apaga eventos no Google quando tarefa some do estado local — um carregamento vazio transitório causaria deleção em massa; sugerido guard "não deletar com lista recém-vazia" (mudança comportamental — decisão do proprietário).
