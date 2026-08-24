## M26 — Tipos e contratos (server/types/* vs src/types.ts)

### 1. Função no produto/sistema
Camada de contrato entre frontend e backend: define quais dados cada endpoint espera receber e devolve, e quais entidades o frontend manipula. O alinhamento (ou desalinhamento) entre os dois conjuntos de tipos determina se o app compila, se roda sem erros de runtime, e se os dados persistem corretamente.

### 2. O que já existe
Evidência direta (`src/types.ts` 480 linhas, `server/types/requests.ts` 157, `llm.ts` 40, `automation.ts` 24, `index.ts` 14):
- **Frontend:** `ActiveTab` (12+ valores: dashboard, tasks, kanban, planning, goals, habits, notes, calendar, history, automation, settings, plans, ai_hub, attachments); `Task` (25 campos, 5 opcionais); `Goal` (15 campos, 7 opcionais); `Habit` (17 campos, 5 opcionais); `DailyPlanning`/`Plan`/`WeeklyReview`/`Note`/`Attachment`/`AutomationRule`/`NotificationPrefs`; `ChatMessage` (10+ campos); `ConfirmableAIAction` (7 tipos); `LLMProvider` ('integrated'|'openai'|'groq'|'gemini'|'opencode'); `AIAgent` (12 campos); `AIActivityItem`; `ActivityEntityType`/`ActivityAction`; `ReferencedEntity`.
- **Backend (server/types):** `ChatMessage` (role + content); `ChatContext` (bounded fields por entidade); `AIChatRequestBody`/`AISummarizeRequestBody`/`AITestKeyRequestBody`/`AIFeedbackRequestBody`/`AISemanticSearchRequestBody`/`AIExtractTasksRequestBody`/`AISummarizeNoteRequestBody`; `CreateSessionRequestBody`/`UpdateSessionRequestBody`; `CreateAgentRequestBody`; `OpenAICompletionResponse`/`OpenAIStreamChunk`/`LLMResult`/`LLMStreamResult`; `AutomationRuleRow` (snake_case, 8 campos); `TriggerType`/`ActionType`.
- **Barrel** `server/types/index.ts` exporta requests, llm, automation.

### 3. Avaliação crítica
1. **[CRÍTICO] Feedback de mensagem quebrado: frontend e backend falam idiomas diferentes.** O frontend `rateMessage` (useAIChat.ts:524-531) envia `{messageId, rating}` para `POST /api/ai/feedback`. O backend `feedbackHandler` (ai.controller.ts:214-229) espera `{provider, rating}` e valida `provider` como obrigatório — **400 Bad Request sempre, qualquer feedback do usuário gera erro no console**. O tipo `AIFeedbackRequestBody` (server/types/requests.ts:108-112) declara `{messageId, rating, conversationId}` — mas é **órfão**: o controller usa seu próprio `FeedbackRequestBody` inline (`{provider, rating}`). O tipo declarado no barrel não serve a ninguém; o tipo real do controller é anônimo e incompatível com o frontend.
2. **[CRÍTICO] 11+ campos do frontend não existem em nenhuma migration** (confirmado em M25): `Task.dueTime`, `Task.estimateMinutes`, `Task.planId`, `Task.parentTaskId`; `Habit.bestStreak`, `Habit.habitStatus`, `Habit.targetPerDay`, `Habit.unit`, `Habit.restDays`, `Habit.checkins`; `Goal.progressMode`, `Goal.currentValue`, `Goal.targetValue`, `Goal.unit`; `Note.category`, `Note.tags`, `Note.pinned`, `Note.archived`, `Note.isDeleted`, `Note.deletedAt`; `Plan.startDate`, `Plan.targetDate`, `Plan.milestones`; `TaskTemplate.subtasks`. O tipo promete, o banco não aceita, o repositório não alerta.
3. **`AutomationRule` (frontend) vs `AutomationRuleRow` (backend):** frontend usa camelCase (id, name, enabled, triggerType, triggerDays, actionType, actionValue); backend/DB usa snake_case (user_id, trigger_type, trigger_days, action_type, action_value). O repositório do frontend mapeia a conversão, mas o controller `automation.service.ts` (backend) opera com os nomes do DB diretamente. O tipo `AutomationRuleRow` do backend não é compartilhado com o frontend — há drift potencial se um campo for renomeado de um lado só.
4. **`ChatMessage` frontend vs backend:** frontend tem 10+ campos (id, role, content, createdAt, origin, pending, error, provider, model, toolAction, isStreaming, rating); backend `server/types/requests.ts` define `ChatMessage {role, content}` — apenas 2 campos. A diferença é aceitável (backend recebe só o necessário), mas o LRD 3.3 documenta o contrato com 4 campos (inline, desatualizado).
5. **`statsHandler` expõe feedback global sem userId.** `GET /api/ai/stats` (ai.controller.ts:186-200) devolve contagens de up/down **de todos os usuários** a qualquer autenticado — telemetria cross-tenant.
6. **`AIFeedbackRequestBody` declarado e nunca usado** (server/types/requests.ts:108-112) — código morto. O barrel exporta, mas o controller define seu próprio tipo inline.
7. **`ActiveTab` inclui `'plans'` e `'ai_hub'` que não têm entrada na navegação** (Sidebar não expõe, mas AppRouter renderiza). `'attachments'` tem entrada na navegação? A Sidebar não tem item Anexos (M01 achou: sidebar sem item attachments). Beco sem saída parcial.
8. **`LLMProvider` inclui `'opencode'`** — provider implementado no servidor (providers/opencode.ts) mas não documentado em lugar nenhum (PRD/LRD não o mencionam; é uma adição recente).

### 4. Comparação com o padrão do mercado/engenharia
- **Padrão:** contratos compartilhados (monorepo `shared/types` ou `@organiza/types`). Aqui são dois conjuntos independentes que evoluem separadamente — o drift é inevitável e confirmado em 3 pontos (feedback, fields, automation rows).
- **Práticas de API REST:** validação de entrada por schema (zod/ajv) — aqui não há (M21).
- **Bom:** os tipos de request do server são separados e bem nomeados (AIChatRequestBody etc.); o barrel de tipos do servidor facilita imports.

### 5. Funcionalidades ausentes ou fracas
| Gap | Classificação | Porque importa |
|---|---|---|
| Contrato feedback quebrado | Lacuna crítica | Feedback do usuário sempre 400 |
| Pacote de tipos compartilhado | Melhoria relevante | Drift inevitável entre cópias |
| Schema de validação (zod/ajv) | Melhoria relevante | Sem validação server-side |
| Telemetria cross-tenant (stats) | Lacuna crítica | Privacidade |

### 6. Melhorias recomendadas
1. **Corrigir feedback:** alinhar frontend e backend para o mesmo payload (recomendado: `{messageId, rating}`) e rejeitar o uso do tipo inline do controller; ou remover o endpoint se não houver consumidor funcional.
2. **Extrair tipos compartilhados** para um diretório `shared/types/` que ambos os lados importem — começando pelos contratos de request/response das APIs (ChatMessage, AIChatRequestBody, etc.).
3. **Adicionar validação de schema** (zod) nos endpoints de escrita — validar shape do payload antes de tocar no banco/LLM.
4. **Adicionar userId filter ao statsHandler** (ou remover o endpoint até ter feature de admin).
5. **Remover o `AIFeedbackRequestBody`** órfão se não for usar; ou implementá-lo no controller.
6. **Documentar `'opencode'`** (PRD/LRD) ou removê-lo se for experimental.

### 7. Prioridade
| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Corrigir feedback | Bug | Alto | Mínimo (2 tipos, 1 validação) | **Crítica** | Funcionalidade quebrada + erro no console |
| Types compartilhados | Arquitetura | Alto | Médio | **Alta** | Drift é fonte de bugs |
| Stats filter userId | Privacidade | Médio | Mínimo | **Alta** | Dados de todos expostos |
| Zod/ajv validation | Segurança | Alto | Alto | **Média** | Dependência externa |

### 8. Veredito do módulo
**Nota: 5,0/10.** Os tipos são razoavelmente organizados e o barrel do server é limpo, mas o contrato de feedback está quebrado (frontend e backend em payloads diferentes — 400 sempre), 11+ campos do frontend não têm coluna e o statsHandler vaza dados cross-tenant. O que compila não é o que roda.

### Conflitos documentais
- `AIFeedbackRequestBody` (server/types/requests.ts) declarado, nunca usado; o controller usa tipo inline `{provider, rating}` — contradição entre o barrel e a implementação.
- LRD 3.3 documenta `ChatMessage` com 4 campos (id, role, content, createdAt) — o real tem 10+; o frontend já envia e o backend recebe payloads com campos não documentados.
- `AutomationRuleRow` (server/types/automation.ts) não tem correspondente no frontend (o frontend define `AutomationRule` em types.ts com camelCase e sem `user_id`/FKs) — drift de fato, não de tipo.