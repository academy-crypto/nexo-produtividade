# M22 - Services (incl. services/ai)

Auditoria da Rodada 2. Fonte: código real (leitura integral dos arquivos listados + dependências citadas: `server/integrations/llm/router.ts`, `providers/gemini.ts`, `src/data/noteSearch.ts`, `server/config/supabase.ts`, `server/config/env.ts`, `server/types/requests.ts`, `server/types/automation.ts`). Nenhum arquivo foi modificado.

## 1. Funcao no produto/sistema

A camada `server/services` é a camada de lógica de negócio reutilizável entre controllers do backend do Organiza Hub. Subdivide-se em:

- **Conta e sessão**: `account.service.ts` (exclusão de conta + anexos no storage), `session.service.ts` (CRUD de sessões de IA + catálogo de skills), `auth.service.ts` (validação de token e lazy-init do cliente admin — a "fonte da verdade" para autenticação).
- **Agentes de IA**: `agent.service.ts` (CRUD de agentes personalizados em `ai_agents`).
- **Automação**: `automation.service.ts` (motor de regras `overdue` / `stale_in_progress` → `raise_priority` / `set_status` / `reschedule`, com registro em `automation_runs` e log em `activity_log`).
- **Google Calendar**: `calendar.service.ts` (OAuth, refresh token em `google_tokens`, sync task↔evento em `task_calendar_links`, import de eventos).
- **IA (`services/ai/`)**: `chat.ts` (orquestração de streaming + extração de ações), `context.ts` (snapshot do workspace para prompts + RAG lexical), `extractors.ts` (regex de ações estruturadas), `prompts.ts` (system prompts), `semanticSearch.service.ts` (relevância semântica via LLM), `telemetry.ts` (observabilidade em memória), `index.ts` (barrel).

## 2. O que ja existe (evidencia direta, sem opiniao)

- **Autenticação nunca confia no body**: `auth.service.ts:51-71` `getAuthenticatedUserId` extrai o token do header `Authorization` e valida via `supabaseAdmin.auth.getUser(token)`; `account.service.ts:13` idem. Nenhum serviço recebe `userId` do corpo da requisição como fonte de identidade.
- **Lazy-init do cliente admin**: `auth.service.ts:22-41` inicializa `_supabaseAdmin` na primeira chamada (comentário explícito sobre ESM hoisting/dotenv); `config/env.ts:13-36` usa getters lazy (acesso a `process.env` só no momento do acesso). `calendar.service.ts:23-27` lê credenciais Google via `env` centralizado (marcado C5 Rodada 2).
- **Tratamento de falha de rede na validação de sessão**: `auth.service.ts:63-70` captura exceção e devolve `null` → rota responde 401 sem derrubar o processo (comentário sobre Express 4/unhandled rejection).
- **Cascata de fallback de LLM**: `router.ts:38-99`/`116-181` ordem user key → Groq (system) → Gemini (system), com warn por etapa; streaming tem limitação assumida documentada (fallback só antes do primeiro chunk).
- **Limites nos providers HTTP**: `providers/groq.ts:32,40` / `openai.ts:33,41` / `opencode.ts:38,46` — `max_tokens: 1024` e `AbortSignal.timeout(12000)` (não-stream) / `timeout(30000)` (stream). **Exceção**: `providers/gemini.ts:19-67` (SDK `@google/genai`) não define `maxOutputTokens` nem timeout.
- **Regex de extração com validação de enum**: `extractors.ts` — `SUGERIR_TAREFA` (69-102), `CRIAR_REVISÃO` (109-138), 5 ações confirmáveis (153-226), `PROPOR_AUTOMACAO` (234-262) com `VALID_PRIORITIES`, `VALID_CATEGORIES`, `VALID_TRIGGER_TYPES`, `VALID_AUTOMATION_ACTIONS`, `VALID_TASK_STATUSES`; `stripRawActionMarkers` (271-273) e `createMarkerSafeChunkFilter` (287-315) evitam vazar marcação crua no streaming.
- **Enums centralizados**: `utils/validation.ts:14-29` (Set de valores válidos compartilhados). `utils/dates.ts` oferece `weekdayPt`, `daysBetween` (UTC), `describeDueDate`, `addDaysToDateStr` — note que `context.ts:24-44` **reimplementa** `weekdayPt`, `daysBetween` e `describeDueDate` localmente (duplicação, mesmo código).
- **RAG lexical sem custo de API**: `context.ts:167-198` usa `retrieveRelevantNotes` (`src/data/noteSearch.ts:65-91` — tokenização + stopwords, peso título=4/conteúdo=1, "retrieval simples", sem embeddings, provider-agnóstico).
- **Caps por seção no snapshot**: `context.ts` — tarefas pendentes `.slice(0, 15)` (121-124), metas `.slice(0, 10)` (136), hábitos `.slice(0, 10)` (147), notas títulos `.slice(0, 8)` (158), notas relevantes `retrieveRelevantNotes(..., 4)` (170) com conteúdo `.slice(0, 1500)` por nota (175), planos `.slice(0, 8)` (201).
- **Janela deslizante de histórico**: `chat.ts:120-148` — > 8 mensagens → mantém 6 recentes e condensa as anteriores (`slice(0, 150)` por mensagem antiga).
- **Telemetria**: `telemetry.ts:53-96` — `recordTelemetry(provider, latencyMs, ok)` com buffer de 300 (shift), `recordFeedback`, `getTelemetryStats` agregado por provider (contagem, latência média, taxa de sucesso). Registrada em `chat.ts:163` (ok) e `chat.ts:213-214` (falha, com provider do usuário).
- **Mapeamento de erros 429/503**: `chat.ts:216-222` — traduz rate limit / overload em mensagens amigáveis em pt-BR.
- **Filtro de escopo de agente**: `chat.ts:190-196` e `prompts.ts:109-111` — ações fora do `allowedActions` do agente são descartadas.
- **Idempotência de automação por dia**: `automation.service.ts:58-66` — checa `automation_runs` (rule_id+task_id+run_date) antes de aplicar; `agent.service.ts:85-98` `deleteAgentService` documentado como idempotente (D5 Rodada 2).
- **Correções da Rodada 1 confirmadas**: `session.service.ts:93-101` (S7: delete de mensagens agora filtra `user_id`); `calendar.service.ts:78-79` (S6: não loga userId completo — loga `userId.slice(0, 8)`); `calendar.service.ts:21` (C5: credenciais via `env.ts`).

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Gatilho `overdue` do motor de automação está morto (bug funcional grave)** — `automation.service.ts:40-44`. `due_date` vem do Postgres como `timestamptz` (ex.: `2025-01-14T10:00:00+00:00`), mas o código compara com `todayStr` (`YYYY-MM-DD`) como string e depois **concatena**: `new Date(task.due_date + 'T12:00:00')` (linha 42) produz `Invalid Date` (ex.: `"2025-01-14T10:00:00+00:00T12:00:00"`). Logo `daysOverdue = NaN` e `NaN >= rule.trigger_days` é sempre `false` (linha 44) → **nenhuma tarefa atrasada é elegível**; `raise_priority`/`set_status`/`reschedule` com gatilho `overdue` nunca disparam. Impacto: regra mais usada do produto (padrão `trigger_type || 'overdue'`, linha 35) não funciona. **Revalidação Rodada 2 item (1): [PERSISTE]** (a comparação de string continua lá; o concat `'T12:00:00'` está exatamente na linha 42).

2. **Prompt do workspace sem teto total de tamanho (custo + risco de estouro de contexto)** — `context.ts:86-237`. Embora cada seção tenha `.slice()`, o total é a soma não limitada de: 15 tarefas (com título/prioridade/categoria + descrição do prazo), 10 metas, 10 hábitos, 4 notas × 1500 chars de conteúdo cru (`context.ts:175`), planos, planning, revisão. Não há verificação de tamanho acumulado antes de enviar ao provider (`chat.ts:114-115` envia `contextStr` direto para `callLLMStream`). Com workspace grande, o prompt pode exceder a janela de contexto (ex.: modelos Groq/Gemini flash) → erro 400/context length, ou custo elevado. **Revalidação item (2): [PERSISTE] parcialmente** — existem caps por seção (isso é novo/positivo), mas não há cap cumulativo nem contagem de tokens.

3. **Apenas 5 das 7 ações confirmáveis são extraíveis; `create_habit`/`create_note` inexistentes** — `extractors.ts:46-51` define `ConfirmableAction` com 5 variantes: `complete_task`, `reschedule_task`, `link_task_goal`, `reschedule_batch`, `complete_batch`. As regex `CONCLUIR_TAREFA` (188), `REAGENDAR_TAREFA` (199), `LIGAR_META` (212), `REAGENDAR_LOTE` (158), `CONCLUIR_LOTE` (173) cobrem exatamente essas 5. **Não existem regex nem tipos para `create_habit`/`create_note`** (nem no prompt `prompts.ts:69-98`, que só documenta SUGERIR_TAREFA, CRIAR_REVISÃO, CONCLUIR, REAGENDAR, LIGAR, LOTES, PROPOR_AUTOMACAO, FONTE). Se o roadmap prevê 7 ações, 2 estão em dívida técnica. **Revalidação item (3): [PERSISTE]**.

4. **Provider Gemini sem `maxOutputTokens` nem timeout** — `providers/gemini.ts:30-34` (generate) e `51-55` (generateStream) passam apenas `systemInstruction`; sem `maxOutputTokens` e sem `AbortSignal.timeout` (diferente de groq/openai/opencode, que têm `max_tokens: 1024` e timeouts 12s/30s). Uma resposta Gemini longa ou um stream travado pode rodar indefinidamente e sem teto de custo. Impacto: o roteador de fallback trata Gemini como último recurso (`router.ts:86-96,169-179`) — exatamente quando um timeout faria diferença.

5. **Erros engolidos tornam o contrato ambíguo para os controllers** — Padrão recorrente: `listAgentsService` (`agent.service.ts:33-35`) retorna `[]` em erro; `createAgentService` retorna `null` tanto por `!userId || !supabaseAdmin` quanto por falha de insert (`51, 75-77`); `updateSessionService`/`deleteSessionService` retornam `true` mesmo quando o insert/update/delete falhou (`session.service.ts:82-87, 91-105`); `semanticSearch` faz `catch { return []; }` (`semanticSearch.service.ts:60`). Impacto: o frontend não consegue distinguir "não existe" de "falhou" e não exibe erro ao usuário (ex.: sessão que não foi persistida parece salva).

6. **Automação: update de task sem filtro `user_id` + corrida check-then-insert** — `automation.service.ts:99-102` `.update(mutation).eq('id', task.id)` sem `.eq('user_id', userId)` (defense-in-depth ausente; as tasks vieram do próprio usuário, então o vetor prático é baixo, mas a query não está ancorada no dono). Além disso `automation_runs` é inserido **antes** do update (93-95) e sem `user_id`; se o update falhar, o run fica registrado e a tarefa nunca mais é reprocessada; se dois ciclos rodarem em paralelo (ex.: instâncias múltiplas), a checagem `maybeSingle` + insert (58-66) não é atômica sem unique constraint. Impacto: perda silenciosa de automação + possível dupla aplicação.

7. **PII/dados sensíveis vão ao provider LLM sem minimização** — `context.ts:96` envia `userName`; `context.ts:175` envia conteúdo cru de notas (até 1500 chars × 4 = ~6 KB); `prompts.ts:40-42` instrui o modelo a usar o nome e assinar "— NEXO"; `chat.ts:131` compacta mensagens antigas incluindo conteúdo integral truncado. Títulos de tarefas/metas/planos completos também vão (com `id` interno). Nada indica cifragem, sanitização ou consentimento explícito para envio a provedores terceiros (Groq/Gemini/OpenAI/OpenCode). Impacto: LGPD — dados pessoais do usuário transitam por APIs externas sem camada de anonimização; também vazam para logs de provedor.

8. **Telemetria em memória, sem persistência nem dimensão de usuário** — `telemetry.ts:38-56` buffer de 300 registros, `shift()` descarta os mais antigos; reinício zera tudo (limitação assumida e documentada nas linhas 12-14). `getTelemetryStats` agrega por provider apenas. Não há: contagem de tokens, custo estimado, dimensão por usuário/rota, nem exportação para métricas (Prometheus/OTel). Impacto: impossível auditar custo real por usuário ou detectar abuso/degradação pós-restart. **Revalidação item (4): [PERSISTE] — sem dado sensível** (só provider/latência/ok/ts — OK), mas cobertura mínima.

9. **Busca semântica é re-ranqueamento por LLM, não embeddings** — `semanticSearch.service.ts:37-60`: `callLLM` pontua até 30 itens (`MAX_ITEMS = 30`) e devolve 5 (`MAX_RESULTS = 5`, score ≥ 40). É uma chamada LLM por busca (custo e latência), sem índice de embeddings nem pré-filtro lexical; e o JSON parse `result.text.match(/\[[\s\S]*\]/)` (52) é frágil se o modelo embrulhar em markdown. Enquanto isso o RAG do chat (`context.ts`) é lexical. **Revalidação item (5): [RESOLVIDO quanto à dúvida]** — embeddings NÃO são usados; a consulta é por "relevância via LLM" (não por palavra-chave), confirmando o risco de custo.

10. **Duplicação de cliente admin e de helpers de data** — `config/supabase.ts:57` exporta `supabaseAdmin` como const de módulo (avaliada no import), enquanto `auth.service.ts:22-41` mantém um segundo lazy-init próprio; `calendar.service.ts:13` importa `getSupabaseAdmin` de `./auth.service`, mas account/agent/automation/session importam de `../config/supabase`. Resultado: duas instâncias possíveis do cliente service_role e dois caminhos de inicialização (o módulo de `config/supabase.ts` depende de `env.ts` getters lazy — funciona, mas o comentário em `auth.service.ts:17-21` mostra que a equipe já sofreu com ordem de init). Helpers: `context.ts:24-44` reimplementa `weekdayPt/daysBetween/describeDueDate` que já existem em `utils/dates.ts` (49-60) — duplicação de lógica de data (fonte clássica de divergência).

11. **Contrato com controllers/frontend inconsistente** — `agent.service.ts` usa `systemPrompt`/`allowedActions` (camelCase) e converte para snake_case no insert (58-59); `session.service.ts:45` gera id `'sess_' + Math.random().toString(36).substring(2, 9)` — **colisão possível** (sem retry, sem `crypto.randomUUID`, sem tratar erro de unique no insert que é engolido na linha 62-64) e `user_id: 'anonymous'` quando não autenticado (48) — sessões anônimas são gravadas como dono `'anonymous'`. `types/requests.ts` exige `mode`/`provider`/`model` soltos sem validação (qualquer string aceita em `createSessionService`).

12. **`importCalendarEvents` sem validação forte de entrada no serviço** — `calendar.service.ts:290-329`: `days` é limitado a 1-90 (306), mas `days` pode ser `NaN`/negativo/string vindo do controller sem tipagem runtime; `Math.min(90, Math.max(1, NaN))` → `NaN` → `timeMax.setDate(...NaN)` gera data inválida silenciosamente. O resto dos serviços também assume entrada já validada pelo controller (nenhuma validação de entrada no próprio service).

## 4. Comparacao com o padrao do mercado (OWASP, 12-Factor, praticas de LLM apps: prompt limits, PII, fallback)

- **OWASP LLM Top 10 — LLM01 Prompt Injection / LLM02 Sensitive Information Disclosure**: o snapshot injeta conteúdo do usuário (notas, títulos) diretamente no prompt (`context.ts:175`) sem delimitação forte além de rótulos de texto; qualquer nota com instruções pode virar injeção no contexto do chat. A minimização de PII (item 3.7) fica abaixo do padrão de apps LLM maduros (redação de nomes/emails/conteúdo, consentimento, data-retention).
- **OWASP LLM09 / custo — Overreliance + Denial of Wallet**: `semanticSearch` faz chamada LLM por request (item 3.9) e o prompt total não tem teto (item 3.2); sem rate limit observado na camada de serviço, um usuário pode gerar custo ilimitado em chaves do sistema (fallback Groq/Gemini com chaves do servidor, `router.ts:74-96`). O `max_tokens` só existe nos providers HTTP (1024) e **não** no Gemini.
- **12-Factor — Config**: correto na direção (`env.ts` centralizado com getters lazy, validação em `validateEnv`, credenciais fora do código). Porém a duplicação de init do admin (item 3.10) viola o princípio de "um único caminho de configuração".
- **12-Factor — Logs**: telemetria em memória (item 3.8) é inferior a logs estruturados/exportáveis; perde-se histórico em cada deploy (stateless de processo, não de store externo).
- **Idempotência (12-Factor/API design)**: `automation_runs` não tem unique constraint assumido no código; o padrão check-then-insert (item 3.6) não é seguro sob concorrência — o padrão de mercado é upsert/unique + retry.
- **Fallback de cascata**: implementado e documentado (`router.ts`), com limitação de streaming assumida conscientemente — **isso está à frente** de muitos apps caseiros. O gap é a falta de uniformidade de limites entre providers (Gemini sem timeout, item 3.4).
- **Observabilidade de LLM**: falta contagem de tokens/custo por chamada (padrão em apps LLM de produção); `telemetry.ts` registra só latência/ok/provider.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Gatilho `overdue` da automação nunca dispara (concat de data + NaN) | Errado (bug) | A regra padrão do produto não funciona; usuários com regras overdue acham que a automação está ativa |
| Prompt de IA sem teto total de tamanho/tokens | Incompleto | Estouro de contexto do provider, erro 400 ou custo imprevisível em workspaces grandes |
| `create_habit`/`create_note` não implementados (5 de 7 ações confirmáveis) | Atras-do-mercado | Roadmap de copiloto incompleto; IA não consegue criar hábito/nota diretamente |
| Provider Gemini sem `maxOutputTokens`/timeout | Incompleto | Resposta infinita/stream travado sem limite de custo no último provedor do fallback |
| Erros engolidos (`[]`/`null`/`true` em falha) | Errado (design) | Controllers/frontend não distinguem falha de vazio; UX de erro inexistente |
| Update de task e insert de run sem ancoragem `user_id` + corrida sem unique | Errado | Violação de defesa em profundidade; perda silenciosa de aplicação de regra sob concorrência |
| RAG lexical + reranker LLM, sem embeddings/índice vetorial | Atras-do-mercado | Qualidade de recuperação limitada a palavra-chave; custo por chamada no semanticSearch |
| Telemetria em memória sem tokens/custo/persistência | Incompleto | Sem auditoria de custo por usuário, sem histórico após restart |
| PII (nome, conteúdo de notas) enviada ao provider sem minimização/consentimento | Errado (LGPD) | Risco regulatório e de vazamento em logs de terceiros |
| Validação de entrada ausente nos services (modo/provider/model/days) | Incompleto | Entrada arbitrária do controller vira dado inválido silencioso (ex.: `NaN` em dias) |
| Duplicação de init do Supabase admin e de helpers de data | Atras-do-mercado | Dois caminhos de init, risco de ordem de import; divergência futura de lógica de datas |
| Id de sessão `Math.random()` (colisão possível, sem retry) | Incompleto | Colisão de PK derruba insert que é engolido; sessão criada "fantasma" |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Corrigir o gatilho `overdue`** (`automation.service.ts:40-44`): parsear `task.due_date` com `new Date(task.due_date)` (ou `addDaysToDateStr`/`daysBetween` de `utils/dates.ts`) e comparar datas, nunca strings concatenadas; adicionar teste de regressão com `due_date` timestamptz.
2. **Adicionar teto total de tokens ao snapshot** (`context.ts`): medir o tamanho acumulado (ex.: `Buffer.byteLength` ou estimativa de tokens) antes de montar o prompt e truncar por seção (notas primeiro, depois tarefas) quando ultrapassar um limite configurável (ex.: 8-12k chars); idealmente expor contagem no `buildWorkspaceSnapshot`.
3. **Uniformizar limites nos providers** (`providers/gemini.ts`): adicionar `maxOutputTokens` (ex.: 1024, coerente com os demais) e `AbortSignal.timeout`/timeout do SDK em `generate` e `generateStream`; expor `maxTokens?`/`timeoutMs?` como parâmetro opcional em `callLLM`/`callLLMStream` para os services controlarem por caso de uso.
4. **Implementar `create_habit`/`create_note`** (`extractors.ts` + `prompts.ts`): adicionar tipos `create_habit`/`create_note` ao union `ConfirmableAction`, regex `[[CRIAR_HABITO ...]]`/`[[CRIAR_NOTA ...]]`, validação de enums e documentação no system prompt, além do tratamento no handler do frontend.
5. **Parar de engolir erros**: retornar resultados discriminados (`{ ok: boolean; error?: string }` ou lançar exceções tipadas) em `listAgentsService`/`createAgentService`/`session.service`/`semanticSearch`; manter `[]`/`null` apenas para "não existe".
6. **Ancorar mutações no dono + idempotência real**: `.update(mutation).eq('id', task.id).eq('user_id', userId)` em `automation.service.ts:99-102`; incluir `user_id` no insert de `automation_runs`; garantir unique constraint em `(rule_id, task_id, run_date)` (ou usar upsert) para eliminar a corrida check-then-insert; inserir o run somente após o update bem-sucedido (ou registrar falha para retry).
7. **Minimizar PII no prompt**: opção de "modo privado" por sessão; redigir nome (usar primeiro nome apenas), truncar conteúdo de notas (ex.: 500 chars) e evitar enviar `id`s internos; documentar o fluxo de dados a provedores e a base legal (LGPD).
8. **Elevar a telemetria**: persistir em tabela ou exportar métricas; registrar `model`, `maxTokens` (se parametrizado), estimativa de tokens de entrada/saída e custo; manter apenas agregados (sem conteúdo de prompt) — o formato atual já é seguro (sem PII).
9. **Unificar init do admin e helpers de data**: usar apenas `getSupabaseAdmin()` (lazy, de `auth.service.ts` ou `config/supabase.ts`) e remover o export `supabaseAdmin` de módulo; substituir as cópias locais de `weekdayPt/daysBetween/describeDueDate` em `context.ts` pelo import de `utils/dates.ts`.
10. **Gerar id de sessão com `crypto.randomUUID()`** (`session.service.ts:45`) e tratar erro de unique no insert (não retornar sucesso quando o insert falhou); validar `mode`/`provider`/`model` contra enums em `validation.ts`.
11. **Blindar `importCalendarEvents`**: validar `Number.isFinite(days)` antes de calcular `timeMin/timeMax`; mover validação de entrada para os services (defesa em profundidade além do controller).

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Corrigir gatilho `overdue` (item 6.1) | Bugfix | Alto (regra principal inoperante) | Baixo | P0 | Funcionalidade central quebrada; correção pontual com teste |
| Anchoring `user_id` + unique em `automation_runs` (6.6) | Segurança/Confiabilidade | Alto (isolamento + idempotência) | Baixo | P0 | Evita escrita fora do escopo do dono e dupla aplicação |
| Teto total de tokens no snapshot (6.2) | Custo/Estabilidade | Alto (estouro de contexto) | Médio | P1 | Protege custo e disponibilidade em workspaces grandes |
| `maxOutputTokens`+timeout no Gemini (6.3) | Custo/Estabilidade | Médio | Baixo | P1 | Último provedor do fallback sem limite; risco de hang/custo |
| Erros engolidos → resultado discriminado (6.5) | Confiabilidade/UX | Médio | Médio | P1 | Contrato ambíguo com controllers afeta toda a camada |
| Implementar `create_habit`/`create_note` (6.4) | Funcionalidade | Médio (roadmap) | Médio | P2 | Completa o copiloto de 7 ações |
| Minimizar PII no prompt (6.7) | Compliance (LGPD) | Alto (regulatório) | Médio | P1 | Dados pessoais para provedores externos sem minimização |
| Telemetria persistente com tokens/custo (6.8) | Observabilidade | Médio | Médio | P2 | Decisão de modelo/limites sem dados após restart |
| Unificar init admin + helpers de data (6.9) | Manutenibilidade | Médio | Baixo | P2 | Remove duplicação e risco de ordem de import |
| `crypto.randomUUID()` + validação de sessão (6.10) | Confiabilidade | Baixo-Médio | Baixo | P2 | Colisão rara, mas insert engolido esconde falha |
| Validar entrada nos services / `days` (6.11) | Confiabilidade | Baixo | Baixo | P3 | Defesa em profundidade |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5.5 / 10**

O módulo de services tem bases sólidas — autenticação que nunca confia no body, cascata de fallback documentada, enums centralizados e defesas de streaming bem pensadas — mas carrega um bug funcional grave no coração do produto (gatilho `overdue` da automação morto), erros engolidos que corrompem o contrato com os controllers, ausência de teto de custo/tamanho nos prompts e de limites no provider Gemini, e um fluxo de PII para provedores externos sem minimização; é uma camada funcionalmente viva, porém insegura e cara de operar nos pontos onde mais importa.

### Conflitos documentais (subsecao final)

- **`types/automation.ts:24` (`ActionType = 'raise_priority' | 'set_status' | 'reschedule'`)** vs **`extractors.ts:22` (`VALID_AUTOMATION_ACTIONS = ['raise_priority', 'set_status']`)** vs **`utils/validation.ts:29` (`VALID_AUTOMATION_ACTIONS = ['raise_priority', 'set_status', 'reschedule']`)**: o motor de automação suporta `reschedule` (código em `automation.service.ts:81-89`), mas o extractor de `PROPOR_AUTOMACAO` rejeita `reschedule` — IA nunca pode propor regra de reagendamento, enquanto `validation.ts` o aceita. Fonte única de enums não está sendo usada (o `VALID_AUTOMATION_ACTIONS` de `validation.ts` não é importado por `extractors.ts`, que define o seu próprio).
- **`chat.ts:54-59` (`ConfirmableActionResult` com 5 variantes)** e **`extractors.ts:46-51` (`ConfirmableAction` com 5 variantes)**: consistentes entre si, mas o prompt em `prompts.ts` e o roadmap mencionam ações além dessas 5 (ex.: criar hábito/nota) sem implementação — ver item 3.3.
- **`context.ts:24-44`** reimplementa `weekdayPt/daysBetween/describeDueDate` idênticos a **`utils/dates.ts:26-60`**: duas versões do mesmo helper (risco de divergência futura); `context.ts` não importa `utils/dates.ts`.
- **Duas fontes de cliente admin**: `config/supabase.ts:57` (`supabaseAdmin` const de módulo) vs `auth.service.ts:22-41`/`86-88` (`getSupabaseAdmin` lazy) — os dois coexistem e são usados por serviços diferentes (item 3.10).
- **Documentação vs código em `automation.service.ts:35`**: `trigger_type || 'overdue'` assume que regras sem trigger_type são overdue; `types/automation.ts` não marca o campo como opcional — contrato de dados ambíguo.
- **`src/data/noteSearch.ts:16` e `context.ts:174`** documentam o RAG como "sem custo de API / provider-agnóstico", mas **`semanticSearch.service.ts`** introduz um segundo caminho de busca com custo de LLM por chamada — o "sem custo" vale só para o chat, não para a busca semântica (potencial confusão de leitura).

---

*Notas de revalidação Rodada 2: (1) gatilho overdue → [PERSISTE]; (2) prompt building → [PERSISTE parcial] (caps por seção existem, teto total não); (3) extractors 7 ações → [PERSISTE] (5 de 7; create_habit/create_note sem regex); (4) telemetry → [PERSISTE] (sem PII — seguro; cobertura mínima); (5) semanticSearch → [RESOLVIDO a dúvida] embeddings não são usados, é reranking via LLM.*
