# M23 - Integracoes externas (LLM + Google)

> Auditoria de codigo (Rodada 2) — auditor senior. Fonte: leitura integral dos arquivos listados
> + evidencias de apoio (server.ts, env.ts, controllers, migrations, types). Nenhum codigo foi alterado.
> Legenda de revalidacao: [RESOLVIDO] / [PERSISTE] / [ALTERADO].

---

## 1. Funcao no produto/sistema

O modulo concentra toda a comunicacao do backend com provedores externos:

- **LLM (IA generativa)**: roteia chamadas de chat, resumo, review, sugerir-tarefa, deteccao de padroes,
  plano de onboarding, digest e semantic search para 4 providers — Groq, OpenAI, Gemini e opencode —
  com cascata de fallback para chaves do sistema quando o usuario nao fornece a propria chave
  (`server/integrations/llm/router.ts:38-99`). O streaming de chat faz SSE e esconde marcadores
  internos `[[...]]` do usuario durante a transmissao (`server/integrations/llm/filters.ts:27-56`;
  `server/controllers/ai.controller.ts:59-107`).
- **Google Calendar**: OAuth2 (refresh_token -> access_token), CRUD de eventos, sync de tasks
  (criar/atualizar/desvincular), importacao de eventos e status de vinculo
  (`server/integrations/google/calendar.ts:24-233`; `server/services/calendar.service.ts:36-362`).
  Dados de vinculo e token vivem em `google_tokens` e `task_calendar_links`, acessiveis apenas via
  service_role (RLS sem policies — `supabase_migrations/fase_8_1_google_tokens.sql:11-21`,
  `fase_8_2_task_calendar_links.sql:17-29`).

Consumidores diretos: `server/services/ai/chat.ts` (streaming), `server/services/ai/semanticSearch.service.ts`,
`server/controllers/ai.controller.ts`, `server/controllers/legacy.controller.ts`,
`server/controllers/digest.controller.ts`, `server/controllers/calendar.controller.ts`.

---

## 2. O que ja existe (evidencia direta, sem opiniao)

### 2.1 LLM — Router (`server/integrations/llm/router.ts`, 182 linhas)
- `callLLM` (nao-streaming): (1) se `userApiKey && userProvider` em {groq, openai, gemini, opencode},
  chama o provider escolhido **sem try/catch** (router.ts:46-71); (2) senao, tenta Groq com
  `env.GROQ_API_KEY` dentro de try/catch (router.ts:74-84); (3) depois Gemini com `env.GEMINI_API_KEY`
  dentro de try/catch (router.ts:86-96); (4) lanca `'No LLM provider available...'` (router.ts:98).
- `callLLMStream`: mesma cascata, mas o caminho de chave do usuario **esta dentro de try/catch**
  (router.ts:125-154) e cai para Groq/Gemini do sistema em caso de falha; ignora
  `userProvider === 'integrated'` (router.ts:125); verifica `groqKey.trim()`/`geminiKey.trim()`
  (router.ts:158, 170). Comentario assume conscientemente que fallback so e seguro antes do
  primeiro chunk (router.ts:105-115).
- **Ordem real de fallback (system): Groq -> Gemini.** OpenAI e opencode **nao participam** da
  cascata do sistema — so via chave do usuario (router.ts:47-70, 127-150).
- Sem retry/backoff em nenhum ponto (grep por `retry|backoff` em `server/` = 0 resultados).

### 2.2 LLM — Providers
- `base.ts`: interface `ILLMProvider` com `name`, `generate`, `generateStream` (52 linhas).
- `groq.ts` (92): POST `https://api.groq.com/openai/v1/chat/completions`, `AbortSignal.timeout(12000)`
  nao-stream / `(30000)` stream, `temperature 0.7`, `max_tokens: 1024`, modelo padrao
  `llama-3.1-8b-instant`; erro: `throw new Error('Groq API error: ${status} ${await response.text()}')`
  (groq.ts:26-49, 59-91).
- `openai.ts` (89): identico, host `api.openai.com`, modelo `gpt-4o-mini` (openai.ts:27, 35).
- `opencode.ts` (96): identico, host `opencode.ai`, headers extras `HTTP-Referer`/`X-Title`
  (opencode.ts:30-47, 65-83).
- `gemini.ts` (68): SDK `@google/genai`, modelo `gemini-2.0-flash`, `config.systemInstruction`;
  **sem timeout, sem maxOutputTokens, sem temperature** (gemini.ts:25-36, 46-67).
- `streaming.ts` (70): `readOpenAICompatibleStream` — decodifica corpo, acumula linha quebrada,
  filtra linhas `data:`, ignora `[DONE]` e linhas malformadas (try/catch vazio, streaming.ts:52-62),
  concatena `choices[0].delta.content`, retorna fullText (streaming.ts:23-69).
- `filters.ts` (57): `createMarkerSafeChunkFilter` — segura o chunk quando o acumulado casa
  `[[(?:SUGERIR_TAREFA|CONCLUIR_TAREFA|REAGENDAR_TAREFA|LIGAR_META|REAGENDAR_LOTE|CONCLUIR_LOTE|CRIAR_REVISÃO|PROPOR_AUTOMACAO|FONTE)\b`
  (filters.ts:33); libera texto anterior ao marcador e retem o resto ate o fim (filters.ts:35-56).
  **Duplicado integral em `server/services/ai/extractors.ts:287-315`** — e essa copia que o chat usa
  (`chat.ts:15` importa de `./extractors`). Nenhum import para `integrations/llm/filters.ts` nem para
  o barrel `integrations/llm/index.ts` foi encontrado (grep em `server/`).

### 2.3 LLM — Controllers / consumo
- `ai.controller.ts`: chat SSE com `event: chunk` / `event: done` / `event: error`
  (ai.controller.ts:59-107); `summarize` devolve `res.status(500).json({ error: message })` com a
  mensagem bruta do erro (ai.controller.ts:138-142); `test-key` devolve `err.message` ao cliente
  (ai.controller.ts:171-173).
- `chat.ts`: `processChatStream` aplica o filtro de marcadores, telemetria em memoria, e sanitiza
  apenas mensagens de erro contendo `429|quota|limit|RESOURCE_EXHAUSTED` e `503|overloaded|UNAVAILABLE`;
  demais erros sao relancados crus (chat.ts:212-225).
- `telemetry.ts`: agregados em memoria por processo (MAX 300), sem persistencia, reset no restart
  (documentado no proprio arquivo, telemetry.ts:38-56).
- Rate limits (`server.ts:45-46, 51, 56-60, 70-74, 95-96`): `aiLimiter` 30 req/10min por IP em
  `/api/ai/` e `/api/gemini/`; `calendarLimiter` 600 req/h por IP nas 5 rotas de calendar;
  `accountDeleteLimiter` 5/h. Todos `express-rate-limit` por IP.

### 2.4 Google Calendar — `server/integrations/google/calendar.ts` (234 linhas)
- `refreshAccessToken`: POST `oauth2.googleapis.com/token` com `grant_type=refresh_token`
  (calendar.ts:24-52). **Sem timeout/abort.** Retorna null em erro (logado com warn).
- `createEvent` / `updateEvent` / `deleteEvent` / `listEvents`: chamadas fetch diretas a
  `www.googleapis.com/calendar/v3/calendars/primary/events` (calendar.ts:61-233). **Nenhuma tem
  timeout/abort/retry.** `updateEvent` distingue 404 (`notFound`) (calendar.ts:124-129);
  `deleteEvent` trata 204/410 como sucesso (calendar.ts:162-164); `listEvents` usa
  `maxResults` (default 500), `singleEvents=true`, `orderBy=startTime`, **sem nextPageToken**
  (calendar.ts:202-207).

### 2.5 Google Calendar — `server/services/calendar.service.ts` (363 linhas)
- `getGoogleAccessToken`: le `refresh_token` de `google_tokens` por `user_id` via service_role e
  renova (calendar.service.ts:36-87). **Renova a cada chamada, sem cache.** Loga userId truncado
  (S6, calendar.service.ts:79).
- `storeGoogleRefreshToken`: upsert em `google_tokens` (calendar.service.ts:96-126). Loga userId
  **completo** (calendar.service.ts:120) — inconsistente com o S6 da linha 79.
- `syncTaskToCalendar`: verifica vinculo em `task_calendar_links` (PK user_id+task_id); se existe,
  update; se 404, apaga vinculo e cria novo; senao cria; por fim upsert do vinculo
  (calendar.service.ts:142-230). **Sem lock/transacao** entre leitura e escrita.
- `unlinkTaskFromCalendar`: apaga evento no Google (se token OK) e apaga o vinculo; se o delete no
  Google falhar, **o vinculo e apagado mesmo assim** (evento orfao permanece) (calendar.service.ts:240-281).
- `importCalendarEvents`: `timeMin` = meia-noite do fuso **do servidor**, `timeMax` = +dias (1-90,
  default 14) (calendar.service.ts:290-330). Retorna [] em qualquer falha.
- `getTaskCalendarStatus`: consulta `task_id IN (...)` sem chunking (calendar.service.ts:339-362).

### 2.6 Seguranca / segredos
- Chaves do sistema em `env.ts` (GROQ_API_KEY, GEMINI_API_KEY, GOOGLE_CLIENT_ID/SECRET)
  (env.ts:23-28); chaves de usuario chegam no body de `/api/ai/*`, `/api/gemini/*`, `/api/digest/today/ai-touch`
  e sao usadas apenas em memoria (header Authorization); nao ha logging do valor da chave
  (grep por log de body/chave nao encontrou). `express.json({ limit: '2mb' })` (server.ts:43).
- `google_tokens` e `task_calendar_links`: RLS habilitado, zero policies — so service_role acessa
  (migrations fase_8_1:17-21, fase_8_2:26-29). Todas as rotas de calendar/IA passam por
  `getAuthenticatedUserId` (calendar.controller.ts:26-27, ai.controller.ts:41-42).

---

## 3. Avaliacao critica (o que / onde / por que importa)

1. **Cascata de fallback incompleta e inconsistente entre streaming e nao-streaming**
   (`router.ts:46-71` vs `router.ts:125-154`). Em `callLLM` (resumo, review, digest, semantic search)
   a falha da chave do usuario **propaga o erro e nunca cai para as chaves do sistema**; em
   `callLLMStream` a mesma falha cai para o sistema. Resultado: o mesmo usuario ve sucesso no chat
   e erro 500 no resumo — comportamento divergente e surpreendente. Alem disso, a cascata real do
   sistema e **Groq -> Gemini apenas** (router.ts:74-96, 157-179): OpenAI e opencode, embora
   instanciados (router.ts:24-26), nao participam do fallback — o comentario do topo
   ("Groq (system) → Gemini (system)") confirma, mas o texto da tarefa sugeria groq->openai->gemini.
   *Item 1 da revalidacao: [ALTERADO] — cascata confirmada como Groq->Gemini; openai/opencode fora;
   divergencia user-key stream vs nao-stream [PERSISTE].*
2. **Gemini sem timeout, sem maxOutputTokens, sem abort** (`gemini.ts:25-36, 46-67`).
   Os 3 providers OpenAI-compatible tem `AbortSignal.timeout` (12s/30s) e `max_tokens: 1024`
   (groq.ts:32, 40, 69, 77; openai.ts:33, 41, 66, 74; opencode.ts:38, 46, 73, 81). O Gemini usa o SDK
   sem nenhuma dessas protecoes: uma chamada pendurada segura a request do servidor sem limite, e
   uma resposta gigante nao e truncada. *Item 4 da revalidacao: [PERSISTE].*
3. **Google Calendar: nenhuma chamada HTTP tem timeout/abort/retry** (`calendar.ts:30-39, 71-78,
   112-122, 151-158, 209-211`). Todas as 5 funcoes usam `fetch` sem `signal`. Se o Google nao
   responder, a request do Express fica presa indefinidamente ate timeout de rede do SO. *Item 6 da
   revalidacao (parcial): erros tratados sim (null/false + warn), retry NAO, abort NAO.*
4. **Sem retry/backoff em nenhum provider LLM nem no Google.** Qualquer 429/5xx de rate limit ou
   indisponibilidade vira erro imediato para o cliente. O chat so traduz 429/503 em mensagem
   amigavel (chat.ts:217-222); nao tenta de novo.
5. **Timezone do import de eventos depende do fuso do servidor** (`calendar.service.ts:308-313`):
   `timeMin` usa `setHours(0,0,0,0)` no fuso local do processo, convertido para UTC no `toISOString()`.
   Usuarios em fuso diferente do servidor veem a "meia-noite" deslocada. Alem disso,
   `listEvents` nao envia `timeZone` (calendar.ts:202-207) e eventos all-day sao criados com
   `{date}` sem timezone explicito (calendar.service.ts:173-178). *Item 5 da revalidacao: [PERSISTE
   parcial] — nao ha manipulacao de timezone; depende do padrao do Google + fuso do servidor.*
6. **Access token renovado a cada operacao, sem cache** (`calendar.service.ts:69-73` chamado de
   `refreshAccessToken` em toda chamada). Um sync de N tasks gera N trocas de token OAuth.
   O acesso e barato, mas desnecessario e amplia janela de falha de rede; e nao ha logica
   "refresha 1x e re-tenta" se um evento receber 401 no meio (o token expirado entre a troca e o uso
   vira falha silenciosa: `createEvent` retorna null, calendar.service.ts:210-212).
7. **Idempotencia do sync: resolvida para o caso de reload, nao para corrida concorrente.**
   A tabela `task_calendar_links` com PK (user_id, task_id) (migration fase_8_2:17-24) elimina a
   duplicacao por estado local perdido (bug documentado na migration). Porem
   `syncTaskToCalendar` faz read-check-create sem lock: duas requisicoes simultaneas para a mesma
   task podem ambas ver "sem vinculo" e criar 2 eventos; o upsert final mantem 1 vinculo e o outro
   evento fica orfao no Google (calendar.service.ts:162-229). *Item 5: [PERSISTE parcial].*
8. **Codigo duplicado e codigo morto no filtro de marcadores.** `filters.ts:27-56` e uma copia
   integral de `extractors.ts:287-315`; o chat usa a copia (`chat.ts:15`), e nada importa
   `integrations/llm/filters.ts` nem o barrel `integrations/llm/index.ts` (grep sem matches).
   Risco: as duas copias divergirem quando um novo marcador for adicionado (e.g., o regex de
   `KNOWN_MARKERS` precisaria ganhar o nome novo nos dois lugares). *Item 2 da revalidacao:
   [ALTERADO] — o filtro existe e funciona (segura marcador conhecido e libera so o que vem antes);
   mas a versao do modulo e redundante, e marcadores com nome desconhecido/errado vazam para o
   streaming ate o `done` (o regex so casa nomes conhecidos, filters.ts:33).*
9. **Erros do provider vazam ao cliente (mensagem bruta).** `summarizeHandler` e handlers legacy
   devolvem `error.message` (ai.controller.ts:139-141; legacy.controller.ts:119, 146, 169, 198);
   `testKeyHandler` devolve `err.message` (ai.controller.ts:171-173); no chat, o SSE `error` envia a
   mensagem original (ai.controller.ts:103-104) — exceto 429/503 que sao sanitizados (chat.ts:217-222).
   Nao vazam chaves (a chave vai so no header Authorization), mas vazam detalhes de quota/conta do
   provider e a classificacao por string-match (`includes('429')`) e fragil.
10. **Sem contabilidade de custo/uso.** `max_tokens: 1024` fixo limita custo (groq/openai/opencode),
    mas nao ha registro de tokens consumidos; a telemetria registra so provider/latencia/ok em
    memoria (telemetry.ts:21-26) e zera no restart (documentado). Gemini nao envia maxOutputTokens.
    Um usuario com chave propria pode gerar custo no provider dele sem nenhum tracking.
11. **Sem paginacao no listEvents** (calendar.ts:202-207): `maxResults=500` fixo e `nextPageToken`
    ignorado — janelas com mais de 500 eventos importam truncadas silenciosamente
    (`importCalendarEvents` retorna [] ou lista parcial indistintamente, calendar.service.ts:315-330).
12. **Falha de desvinculo deixa evento orfao** (calendar.service.ts:256-276): se `deleteEvent` falhar
    (rede/403), o vinculo e apagado mesmo assim e o evento permanece no Google sem referencia local
    — o usuario "desvinculou" mas o evento continua existindo.
13. **Logging inconsistente de userId** (calendar.service.ts:79 truncado vs 120 completo) e
    `storeGoogleRefreshToken` aceita qualquer refreshToken sem validar antes de persistir
    (calendar.controller.ts:31-36; calendar.service.ts:107-113).
14. **`callLLM` nao valida `.trim()` nas chaves do sistema** (router.ts:74, 86) enquanto
    `callLLMStream` valida (router.ts:158, 170): chave com espacos gera erro tratado nao-stream vs
    skip limpo no streaming. Inconsistencia menor.

---

## 4. Comparacao com o padrao do mercado (LLM apps + OAuth2)

| Pratica de mercado | Estado aqui | Evidencia |
|---|---|---|
| Timeout por chamada LLM (fetch/sdk) | Parcial: sim nos 3 OpenAI-compatible (12s/30s); **nao no Gemini** | groq.ts:32,69; openai.ts:33,66; opencode.ts:38,73; gemini.ts:25-36,46-67 |
| Retry com backoff exponencial + jitter em 429/5xx | **Ausente** | grep `retry/backoff` = 0; router.ts:76-96 (so catch+proximo provider) |
| Fallback entre providers com chave do sistema | Presente, mas so Groq->Gemini; OpenAI/opencode fora da cascata | router.ts:74-96, 157-179 |
| Fallback apos falha da chave do usuario | Parcial/inconsistente: stream cai para sistema, nao-stream nao | router.ts:46-71 vs 125-154 |
| Limite de tokens de saida (custo) | Presente (1024) em 3 providers; **ausente no Gemini** | groq.ts:40,77; openai.ts:41,74; opencode.ts:46,81; gemini.ts:30-34 |
| Tracking de custo/tokens | **Ausente**; telemetria so latencia/ok em memoria | telemetry.ts:21-26, 38-56 |
| Erro amigavel ao cliente sem vazar detalhe do provider | Parcial: chat sanitiza 429/503; demais endpoints devolvem mensagem bruta | chat.ts:217-222; ai.controller.ts:139-141, 171-173 |
| OAuth2: refresh token renovado quando access expira | Presente, mas **renova a cada chamada** (sem cache) e sem retry pos-401 | calendar.service.ts:36-87 |
| OAuth2: credencial revogada detectada | Parcial: warn generico, sem endpoint/UX de re-login proativo | calendar.service.ts:75-77 |
| Timezone explicito em datas (timeZone no Google API / fuso do usuario) | **Ausente**: import usa fuso do servidor; all-day sem timeZone | calendar.service.ts:308-313; calendar.ts:173-178, 202-207 |
| Idempotencia de sync (chave natural/guid) | Presente via PK (user_id, task_id); **sem lock** p/ corrida | fase_8_2:17-24; calendar.service.ts:162-229 |
| Rate limit por usuario/IP | Presente por IP (AI 30/10min, Calendar 600/h) | server.ts:45-46, 56-60 |
| Timeout nas chamadas OAuth/Calendar | **Ausente em todas** | calendar.ts:30-39, 71-78, 112-122, 151-158, 209-211 |
| Segredos em cofre/variavel de ambiente | Sim (env.ts); user keys so em memoria; tokens em tabela service-role-only | env.ts:23-28; fase_8_1:17-21 |

Veredito de comparacao: o modulo esta **atras do mercado** em resiliencia (timeout/retry/cache de
token OAuth) e **no padrao** (melhor que o tipico) em seguranca de segredos (service-role-only,
sem log de chaves) e em design do fallback; a idempotencia por tabela dedicada segue a pratica
recomendada (chave natural persistida no mesmo request da escrita).

---

## 5. Funcionalidades ausentes ou fracas

| # | Gap | Classificacao | Porque importa |
|---|-----|---------------|----------------|
| G1 | Retry com backoff (LLM e Google) | Ausente | 429/5xx/erros de rede viram falha imediata para o usuario; sem retry, queda momentanea do provider derruba a experiencia inteira |
| G2 | Timeout/abort no Gemini e em todas as chamadas Google Calendar | Ausente | Request do Express fica pendurada sem limite; recurso preso + UX travada |
| G3 | Cache do access_token OAuth + retry pos-401 | Fraca | Renova token a cada operacao (N trocas por sync); 401 no meio da operacao vira falha silenciosa sem renovar uma vez e re-tentar |
| G4 | Fallback da chave do usuario no callLLM (nao-stream) | Fraca/inconsistente | Mesmo erro de chave: chat cai para sistema, resumo/review dao 500 |
| G5 | Tratamento de timezone (fuso do usuario, timeZone na API) | Fraca | Import de eventos e dia-limite calculado no fuso do servidor; usuario em outro fuso ve fronteiras de dia erradas |
| G6 | Paginacao do listEvents (nextPageToken) | Ausente | >500 eventos na janela sao truncados silenciosamente |
| G7 | Tracking de custo/tokens consumidos | Ausente | Sem nocao de gasto por usuario/provider; decisao de modelo sem dados de tokens |
| G8 | Sanitizacao uniforme de erros do provider ao cliente | Fraca | Mensagens brutas (quota, detalhes de conta) expostas em summarize/test-key/legacy; deteccao por string-match fragil |
| G9 | Guarda de corrida no sync (lock/upsert-on-create) | Fraca | Duas requisicoes simultaneas podem criar evento duplicado no Google |
| G10 | Codigo unico do filtro de marcadores (2 copias; 1 morta) | Fraca (qualidade) | Barrel e filtro do modulo sem consumidor; novo marcador exige editar 2 arquivos identicos |
| G11 | Deteccao de marcador desconhecido/typo no streaming | Fraca | Marcador fora da whitelist vaza visivelmente ao usuario durante o streaming |

---

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar fallback nos dois routers** (`router.ts`): envolver o caminho de chave do usuario do
   `callLLM` no mesmo try/catch do `callLLMStream`, com `console.warn` e queda para system keys.
2. **Adicionar OpenAI (e, se desejado, opencode) a cascata do sistema** com as chaves em `env.ts`
   (`OPENAI_API_KEY`/`OPENCODE_API_KEY` ainda nao existem — env.ts:22-28), seguindo Groq->OpenAI->Gemini.
3. **Timeout no GeminiProvider**: usar `AbortController` + `AbortSignal.timeout(30000)` no
   `httpOptions` do SDK `@google/genai` (gemini.ts:25-28, 46-49) e enviar `maxOutputTokens: 1024`
   no `config` (gemini.ts:30-34) para paridade com os demais.
4. **Retry com backoff** (2-3 tentativas, 500/429/503/timeout): implementar helper unico no router
   ou nos providers; nao retry para 4xx de auth.
5. **Timeout em todas as funcoes de `calendar.ts`**: `AbortSignal.timeout(15000)` em
   `refreshAccessToken`, `createEvent`, `updateEvent`, `deleteEvent`, `listEvents`.
6. **Cache do access_token**: armazenar `access_token + expires_at` em memoria (Map por userId) e
   renovar so quando expirado; em `createEvent/updateEvent/deleteEvent`, se resposta 401, renovar
   1x e re-tentar a mesma operacao antes de retornar erro.
7. **Timezone**: passar `timeZone` (do usuario, se disponivel) no `listEvents` (calendar.ts:202-207)
   e calcular `timeMin/timeMax` em UTC a partir do fuso do usuario (calendar.service.ts:308-313);
   manter all-day com `{date}` e `start.date` sem hora (correto hoje, mas documentar).
8. **Idempotencia com guarda**: usar `upsert ... on conflict` ou `insert ... returning` com
   tratamento de conflito PK + re-consulta em vez de read-check-create (calendar.service.ts:162-229);
   alternativamente lock pessimista por userId na sync.
9. **Erros padronizados**: criar taxonomy (RateLimit/Unavailable/Timeout/Auth) e mapear no chat e
   controllers; nunca devolver `error.message` bruto de provider (ai.controller.ts:139-141, 171-173;
   legacy.controller.ts:119-198).
10. **Telemetria de custo**: registrar `prompt_tokens/completion_tokens` (campos ja retornados pelas
    APIs OpenAI-compatible; tipos em `server/types/llm.ts:13-19` podem ser estendidos) alem de
    latencia/ok.
11. **Paginacao do listEvents**: loop com `nextPageToken` ate esgotar (com teto, ex.: 3 paginas) ou
    reduzir `maxResults` e documentar o truncamento.
12. **Limpar duplicacao**: remover `integrations/llm/filters.ts` e o barrel
    `integrations/llm/index.ts` (sem consumidores) ou fazer `chat.ts` importar do modulo e apagar a
    copia em `extractors.ts`; adicionar teste de streaming para o filtro (comentario do arquivo
    pede testes — filters.ts:12).
13. **Logging consistente**: aplicar o truncamento de userId (S6) em `storeGoogleRefreshToken`
    (calendar.service.ts:120) e nao logar refresh_token.
14. **Unlink com compensacao**: se `deleteEvent` falhar, retornar erro ao cliente e manter o vinculo
    (ou registrar evento orfao para limpeza posterior) em vez de apagar o vinculo (calendar.service.ts:256-276).

---

## 7. Prioridade

| # | Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|----------|------|---------|---------|------------|---------------|
| 1 | Timeout no Gemini e em todas as chamadas Google (R3, R5) | Correcao/resiliencia | Alto | Baixo | **P0** | Request pendurada sem limite = recurso preso e UX travada; correcao de poucas linhas |
| 2 | Retry com backoff (R4) | Resiliência | Alto | Medio | P0 | 429/5xx/queda de rede vira falha imediata hoje; padrao de mercado |
| 3 | Unificar fallback user-key no callLLM (R1) | Correcao de comportamento | Medio | Baixo | P1 | Divergencia stream vs nao-stream e visivel para o usuario final |
| 4 | Cache access_token + retry pos-401 (R6) | Resiliência/OAuth | Medio | Medio | P1 | Reduz trocas de token e recupera 401 transitorio sem falha silenciosa |
| 5 | Timezone do import (R7) | Correcao funcional | Medio | Medio | P1 | Usuarios em fuso != servidor veem fronteiras de dia erradas |
| 6 | Sanitizacao de erros ao cliente (R9) | Seguranca/UX | Medio | Baixo | P1 | Vazamento de detalhes de conta/quota do provider |
| 7 | Guarda de corrida no sync (R8) | Correcao de integridade | Medio | Medio | P2 | Duplicacao exige 2 requisicoes simultaneas; caso raro, mas destrutivo |
| 8 | OpenAI na cascata do sistema (R2) | Feature/resiliencia | Medio | Baixo | P2 | Depende de nova chave em env; aumenta disponibilidade |
| 9 | Paginacao listEvents (R11) | Correcao funcional | Baixo | Baixo | P2 | Truncamento silencioso so em janelas grandes |
| 10 | Telemetria de custo (R10) | Observabilidade | Medio | Medio | P2 | Sem dados de tokens nao ha controle de gasto |
| 11 | Remover duplicacao do filtro (R12) | Qualidade/manut. | Baixo | Baixo | P3 | Risco de drift; sem impacto funcional imediato |
| 12 | maxOutputTokens no Gemini (R3) | Custo/consistencia | Baixo | Baixo | P3 | Sem limite, resposta pode exceder cota |
| 13 | Unlink com compensacao (R14) | Correcao funcional | Baixo | Baixo | P3 | Evento orfao so em falha de rede no momento do unlink |

---

## 8. Veredito do modulo

**Nota: 6.5/10**

Base solida de seguranca (service-role-only, sem log de chaves) e design de idempotencia
(task_calendar_links com PK) — acima da media de apps pequenos — mas a resiliencia esta atras do
mercado: Gemini e todas as chamadas Google sem timeout, zero retry/backoff, fallback de chave do
usuario inconsistente entre streaming e nao-streaming, e OAuth renovando token a cada operacao sem
cache. O modulo funciona em producao para o caso feliz, mas degrada mal sob rate limit, rede
instavel ou fuso diferente do servidor.

---

## Conflitos documentais (subsecao final)

- **Comentario vs codigo — cascata**: router.ts:9-11 e 30-37 descrevem "user key → Groq → Gemini"
  como cascata, mas o codigo so cai para o sistema quando **nao ha** user key; com user key falhando,
  `callLLM` lanca direto (router.ts:46-71). A doc do proprio arquivo diz "CÓDIGO CRÍTICO: a ordem do
  try/catch determina o fallback" (router.ts:12-13) — a ordem atual nao cobre o caso de chave do
  usuario invalida no nao-streaming.
- **Duplicacao funcional — filtro de marcadores**: `integrations/llm/filters.ts:27-56` (escopo deste
  modulo) vs `server/services/ai/extractors.ts:287-315` (copia em uso pelo chat, chat.ts:15). Os dois
  arquivos tem o mesmo comentario e o mesmo regex; sem consumidor para a versao do modulo
  (grep por imports de `integrations/llm` sem matches) — risco de drift e ambiguidade sobre qual e a
  versao "oficial".
- **Rate limit de AI**: `aiLimiter` (30/10min) cobre `/api/ai/*` e `/api/gemini/*` por IP
  (server.ts:45-46) — `/api/digest/today/ai-touch` tambem tem aiLimiter (server.ts:96); o
  `/api/calendar/import-events` usa `calendarLimiter` 600/h, mas o controller devolve 503 quando o
  service role falta (calendar.controller.ts:120-122) enquanto os demais devolvem 501
  (calendar.controller.ts:23, 51, 92, 147) — divergencia de codigo de erro para a mesma condicao.
- **Logging de userId**: calendar.service.ts:79 trunca (`slice(0,8)`, fix S6) mas calendar.service.ts:120
  loga o UUID completo — politica de privacidade aplicada em um ponto e nao no outro.
- **Telemetria**: telemetry.ts:12-14 documenta a limitacao de reset no restart como intencional;
  nenhum outro arquivo contradiz, mas a decisao de "sem auditoria por usuario" conflita com o checklist
  de custo (nao ha como medir gasto por usuario).

---

## Apendice — Revalidacao Rodada 2 (itens solicitados)

1. **Cascata de providers com fallback** — [ALTERADO/PERSISTE]: ordem real Groq->Gemini (system);
   opencode/OpenAI fora da cascata (router.ts:74-96, 157-179). Divergencia user-key: stream cai para
   sistema, nao-stream propaga erro (router.ts:46-71 vs 125-154). [PERSISTE]
2. **filters.ts (marcadores no streaming)** — [ALTERADO]: filtra segurando chunks a partir do primeiro
   marcador conhecido (`KNOWN_MARKERS`, filters.ts:33) e liberando so o pre-texto; o texto retido vai
   processado no `done` (filters.ts:35-56). Copia em uso vive em extractors.ts:287-315; a versao do
   modulo e codigo morto. Marcadores fora da whitelist vazam durante o streaming. [PERSISTE (risco
   de vazamento de marcador desconhecido)]
3. **streaming.ts (SSE)** — [RESOLVIDO]: parse de `data: {...}` OpenAI-compatible, `[DONE]` ignorado,
   linhas malformadas descartadas sem derrubar a stream (streaming.ts:43-63); o controller re-emite
   `event: chunk/done/error` (ai.controller.ts:66-104). Sem heartbeat/keepalive e sem numero de
   sequencia — [PERSISTE] como gap menor.
4. **Gemini sem maxOutputTokens/timeout** — [PERSISTE]: confirmado (gemini.ts:25-36, 46-67).
5. **google/calendar.ts (refresh token, timezone, idempotencia, rate limit)** — [PERSISTE parcial]:
   refresh renovado a cada chamada sem cache (calendar.service.ts:69-73); timezone nao tratada
   (fuso do servidor no import, calendar.service.ts:308-313; sem `timeZone` na API, calendar.ts:202-207);
   idempotencia por PK (user_id, task_id) resolve o bug de reload documentado na migration fase_8_2,
   mas sem lock para corrida (calendar.service.ts:162-229); rate limit presente: calendarLimiter
   600/h/IP em todas as rotas (server.ts:56-60).
6. **Providers: erros tratados? retry? abort?** — [PERSISTE parcial]: erros sim (throw com status +
   body; null/false no Google); retry NAO (0 ocorrencias); abort parcial (AbortSignal.timeout nos 3
   OpenAI-compatible: groq.ts:32,69; openai.ts:33,66; opencode.ts:38,73; ausente no Gemini e em
   todas as chamadas Google).

---

## Checklist final (evidencia)

- **Custo/limites LLM**: `max_tokens: 1024` em groq/openai/opencode (groq.ts:40,77; openai.ts:41,74;
  opencode.ts:46,81); **ausente no Gemini** (gemini.ts:30-34, 51-55); timeout 12s/30s nos 3
  OpenAI-compatible; **sem timeout no Gemini**; payload max `express.json 2mb` (server.ts:43);
  fallback saudavel so no streaming; sem tracking de tokens.
- **Segredos**: chaves do sistema em env.ts (env.ts:23-28); userApiKey via body em memoria, sem log
  do valor; refresh_token em `google_tokens` service-role-only (fase_8_1:17-21). Nenhum vazamento de
  chave em logs encontrado; mensagens de erro de provider vazam ao cliente (detalhes de quota/conta),
  mas nao chaves.
- **OAuth2 Google**: refresh renovado (calendar.ts:24-52) porem a cada chamada; revogacao detectada
  so por warn (calendar.service.ts:75-77); timezone nao tratada; sem timeout/retry.
- **Idempotencia**: PK (user_id, task_id) + vinculo persistido no mesmo request (fase_8_2:17-24;
  calendar.service.ts:214-222) — cobre o bug de reload; corrida concorrente sem lock [gap].
- **Tratamento de erro**: provider errors com status/body nos logs (warn) e mensagem bruta ao cliente
  em summarize/test-key/legacy (ai.controller.ts:139-141, 171-173); chat sanitiza so 429/503.
- **RLS/autorizacao**: google_tokens e task_calendar_links sem policies (service_role apenas);
  `getAuthenticatedUserId` em todas as rotas de calendar/IA.

### Informacao insuficiente
- **Validacao da chave do usuario antes de armazenar/custo**: nao ha codigo provando onde o frontend
  persiste `userApiKey` (localStorage?) nem se alguma telemetria client-side (`activity_log`) registra
  a chave — fora do escopo dos arquivos auditados; recomendado auditoria no client.
- **Renovacao/rotacao de refresh token Google**: nao ha codigo de revogacao/limpeza de
  `google_tokens` quando o usuario desconecta o Google; fluxo de logout nao foi encontrado nos
  arquivos auditados (pode existir fora do modulo).
- **Comportamento de `httpOptions` do SDK @google/genai**: nao foi possivel confirmar sem inspecionar
  a versao do pacote se `AbortSignal` e suportado por `httpOptions`; a melhoria R3 depende dessa
  verificacao (node_modules/@google/genai).
- **Timeouts de rede do SO/host**: ausencia de `AbortSignal` nas chamadas Google pode ser mitigada em
  parte por timeouts de infraestrutura (proxy/load balancer) — nao verificado.
