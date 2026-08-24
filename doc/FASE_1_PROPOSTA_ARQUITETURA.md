# FASE 1: PROPOSTA DE ARQUITETURA

**Data**: 3 de agosto de 2026  
**Baseado em**: Diagnóstico real da Fase 0 (2.221 linhas em server.ts, 1.646 em repository.ts)

---

## 1. ESTRUTURA DE PASTAS PROPOSTA

```
server/
├── index.ts                    # Entry point (orquestra tudo, ~50 linhas)
├── app.ts                      # Express app config (~100 linhas)
├── config/
│   ├── index.ts               # Exports consolidados
│   ├── env.ts                 # Variáveis de ambiente tipadas
│   ├── supabase.ts            # Cliente Supabase admin
│   └── rateLimits.ts          # Todos os rate limiters
├── middleware/
│   ├── errorHandler.ts        # Middleware de erro global
│   ├── auth.ts                # getAuthenticatedUserId
│   └── apiGuard.ts            # 404 para /api/* não resolvido
├── types/
│   ├── index.ts               # Exports consolidados
│   ├── requests.ts            # Bodies de request (ChatRequestBody, etc)
│   ├── llm.ts                 # Tipos de providers LLM
│   └── automation.ts          # Tipos de automação
├── utils/
│   ├── validation.ts          # Validação de enums (VALID_PRIORITIES, etc)
│   └── dates.ts               # addDaysToDateStr + helpers (move de server.ts)
├── integrations/
│   ├── llm/
│   │   ├── index.ts           # LLMService (fachada principal)
│   │   ├── router.ts          # callLLM, callLLMStream (cascata)
│   │   ├── providers/
│   │   │   ├── base.ts        # Interface ILLMProvider
│   │   │   ├── groq.ts        # GroqProvider (streaming + não-streaming)
│   │   │   ├── openai.ts      # OpenAIProvider
│   │   │   ├── gemini.ts      # GeminiProvider
│   │   │   └── opencode.ts    # OpencodeProvider
│   │   ├── streaming.ts       # readOpenAICompatibleStream
│   │   └── filters.ts         # createMarkerSafeChunkFilter
│   ├── calendar/
│   │   ├── index.ts           # CalendarService (fachada)
│   │   ├── auth.ts            # getGoogleAccessToken
│   │   └── api.ts             # Chamadas à Google Calendar API
│   ├── email/
│   │   └── resend.ts          # sendEmail via Resend API
│   └── supabase/
│       └── admin.ts           # Operações que exigem service role
├── services/
│   ├── ai/
│   │   ├── index.ts           # AIService (fachada principal)
│   │   ├── context.ts         # buildWorkspaceSnapshot
│   │   ├── prompts.ts         # System prompts como constants
│   │   ├── extractors/
│   │   │   ├── index.ts       # runExtractionChain (orquestra)
│   │   │   ├── task.ts        # extractSuggestedTask
│   │   │   ├── review.ts      # extractCompositeReview
│   │   │   ├── action.ts      # extractConfirmableAction
│   │   │   ├── automation.ts  # extractProposedAutomation
│   │   │   ├── sources.ts     # extractSources (move de noteSearch)
│   │   │   └── markers.ts     # stripRawActionMarkers
│   │   ├── chat.ts            # ChatService (lógica de chat)
│   │   ├── legacy.ts          # Endpoints legados (review, suggest, etc)
│   │   └── telemetry.ts       # Telemetria em memória
│   ├── automation/
│   │   ├── index.ts           # AutomationService (fachada)
│   │   ├── engine.ts          # runAutomationForUser
│   │   ├── triggers.ts        # Lógica de triggers (overdue, stale)
│   │   ├── actions.ts         # Lógica de actions (raise_priority, etc)
│   │   └── scheduler.ts       # runAutomationCycle
│   ├── notifications/
│   │   ├── index.ts           # NotificationService (fachada)
│   │   ├── digest.ts          # buildDigestForUser
│   │   ├── briefing.ts        # buildDailyBriefing
│   │   ├── idempotency.ts     # alreadySentToday, markSent
│   │   └── scheduler.ts       # runDigestCycle, startNotificationScheduler
├── repositories/
│   ├── base.ts                # Interface base + error handling
│   ├── tasks.ts               # TaskRepository (CRUD + subtasks)
│   ├── goals.ts               # GoalRepository
│   ├── habits.ts              # HabitRepository (+ habit_entries)
│   ├── planning.ts            # PlanningRepository
│   ├── reviews.ts             # ReviewRepository
│   ├── plans.ts               # PlanRepository
│   ├── notes.ts               # NoteRepository
│   ├── templates.ts           # TemplateRepository
│   ├── attachments.ts         # AttachmentRepository (Storage + DB)
│   ├── activity.ts            # ActivityLogRepository
│   ├── notifications.ts       # NotificationPreferencesRepository
│   ├── automation.ts          # AutomationRulesRepository
│   ├── aiSessions.ts          # AISessionRepository
│   ├── aiSkills.ts            # AISkillRepository
│   ├── aiAgents.ts            # AIAgentRepository
│   └── coordinator.ts         # saveUserData (orquestra todos os repos)
├── routes/
│   ├── index.ts               # Exports consolidados
│   ├── account.ts             # DELETE /api/account/delete
│   ├── auth.ts                # POST /api/auth/google-token
│   ├── calendar.ts            # Rotas Google Calendar (sync, delete, import, status)
│   ├── ai.ts                  # Rotas principais de IA (chat, summarize, stats)
│   ├── aiSessions.ts          # CRUD de sessões
│   ├── aiCatalog.ts           # GET /api/ai/catalog
│   ├── aiLegacy.ts            # Endpoints legados (generate-review, suggest-task, etc)
│   └── digest.ts              # Rotas de briefing diário
└── controllers/
    ├── accountController.ts   # Lógica de exclusão de conta
    ├── authController.ts      # Lógica de auth Google
    ├── calendarController.ts  # Lógica de sincronização Calendar
    ├── aiChatController.ts    # Lógica de chat (streaming SSE)
    ├── aiLegacyController.ts  # Lógica dos endpoints legados
    └── digestController.ts    # Lógica de briefing
```

---

## 2. DECISÕES DE ARQUITETURA (JUSTIFICADAS)

### 2.1. Por que esta estrutura?

**Camadas claras**:
```
Routes → Controllers → Services → Repositories → Database
         ↓            ↓           ↓
         ← Middleware ← Types    ← Integrations
```

**Justificativas**:

1. **`routes/` fino**: só Express routing, sem lógica
   - Antes: 250 linhas de lógica inline no `app.post('/api/ai/chat', ...)`
   - Depois: `router.post('/chat', aiChatController.handleChat)`

2. **`controllers/` magro**: orquestra services, monta resposta HTTP
   - Antes: controller + service + extração tudo misturado
   - Depois: controller chama `ChatService.processMessage()`, trata SSE, devolve resposta

3. **`services/` com lógica de negócio**: isolado de HTTP e DB
   - Antes: `buildWorkspaceSnapshot()` vivia em server.ts
   - Depois: `AIContextService.buildSnapshot()` testável sem Express

4. **`repositories/` por entidade**: CRUD isolado por tabela
   - Antes: `saveUserData()` com 500 linhas fazendo tudo
   - Depois: `TaskRepository.upsert()`, `GoalRepository.upsert()`, coordenador chama todos

5. **`integrations/` para código externo**: sem lógica de negócio
   - Antes: `callGroq()` misturado com cascata de fallback
   - Depois: `GroqProvider.generate()` implementa interface, `LLMRouter` orquestra

---

## 3. MAPEAMENTO FICHEIRO ANTIGO → NOVO

### 3.1. De `server.ts` (2.221 linhas) para:

| Bloco Original (linhas) | Responsabilidade | Novo Ficheiro | Linhas Estimadas |
|-------------------------|------------------|---------------|------------------|
| 1-30 | Imports e cliente Supabase | `server/config/supabase.ts` | 20 |
| 30-100 | Tipos de request/response | `server/types/requests.ts` + `server/types/llm.ts` | 80 |
| 100-200 | `callLLM` + `callLLMStream` | `server/integrations/llm/router.ts` | 100 |
| 200-500 | Providers individuais (Groq, OpenAI, etc) | `server/integrations/llm/providers/*.ts` | 300 (4 × 75) |
| 500-600 | `readOpenAICompatibleStream` | `server/integrations/llm/streaming.ts` | 50 |
| 600-700 | Helpers de data (daysBetween, etc) | `server/utils/dates.ts` | 50 |
| 700-900 | `buildWorkspaceSnapshot` | `server/services/ai/context.ts` | 150 |
| 900-1400 | Extractors de ações | `server/services/ai/extractors/*.ts` | 400 (6 × 65) |
| 1400-1450 | Telemetria | `server/services/ai/telemetry.ts` | 50 |
| 1450-1700 | `POST /api/ai/chat` (handler) | `server/controllers/aiChatController.ts` | 150 |
|  |  | `server/routes/ai.ts` | 20 |
| 1700-1750 | Endpoints de stats/feedback | `server/controllers/aiChatController.ts` | 30 |
| 1750-1900 | CRUD de sessões | `server/controllers/aiSessionsController.ts` | 100 |
|  |  | `server/routes/aiSessions.ts` | 20 |
| 1900-1950 | Catálogo de skills | `server/controllers/aiCatalogController.ts` | 30 |
|  |  | `server/routes/aiCatalog.ts` | 10 |
| 1950-2050 | Endpoints legados (gemini/*) | `server/controllers/aiLegacyController.ts` | 150 |
|  |  | `server/routes/aiLegacy.ts` | 30 |
| 800-920 | Google Calendar | `server/integrations/calendar/*.ts` | 120 |
|  |  | `server/controllers/calendarController.ts` | 100 |
|  |  | `server/routes/calendar.ts` | 30 |
| 2050-2100 | Notificações (email) | `server/integrations/email/resend.ts` | 30 |
|  |  | `server/services/notifications/*.ts` | 150 |
| 2100-2180 | Motor de automação | `server/services/automation/*.ts` | 200 |
| 2180-2220 | Briefing diário | `server/services/notifications/briefing.ts` | 80 |
|  |  | `server/controllers/digestController.ts` | 60 |
|  |  | `server/routes/digest.ts` | 20 |
| 50-80 (espalhado) | Rate limiters | `server/config/rateLimits.ts` | 40 |
| 20-40 (espalhado) | Validação de enums | `server/utils/validation.ts` | 30 |
| 2200-2221 | Express setup + start | `server/app.ts` + `server/index.ts` | 100 + 50 |
| 30-50 (espalhado) | Middleware de erro | `server/middleware/errorHandler.ts` | 40 |
| 800-850 (espalhado) | Auth helper | `server/middleware/auth.ts` | 40 |
| 70-90 (final) | Exclusão de conta | `server/controllers/accountController.ts` | 60 |
|  |  | `server/routes/account.ts` | 15 |

**Redução**: 2.221 linhas → **~2.500 linhas** (distribuídas em **~50 ficheiros**)
**Ganho**: Complexidade ciclomática máxima **de 35 para <10**, testabilidade, SRP

### 3.2. De `src/data/repository.ts` (1.646 linhas) para:

| Bloco Original (linhas) | Responsabilidade | Novo Ficheiro | Linhas Estimadas |
|-------------------------|------------------|---------------|------------------|
| 60-90 | LocalStorage helpers | `server/repositories/base.ts` | 30 |
| 90-200 | fetchUserData (coordenação) | `server/repositories/coordinator.ts` | 100 |
| 200-700 | saveUserData (coordenação) | `server/repositories/coordinator.ts` | 150 |
| Dentro de fetch/save | Goals CRUD | `server/repositories/goals.ts` | 80 |
| Dentro de fetch/save | Tasks + Subtasks CRUD | `server/repositories/tasks.ts` | 150 |
| Dentro de fetch/save | Habits + Entries CRUD | `server/repositories/habits.ts` | 120 |
| Dentro de fetch/save | Planning CRUD | `server/repositories/planning.ts` | 60 |
| Dentro de fetch/save | Reviews CRUD | `server/repositories/reviews.ts` | 70 |
| Dentro de fetch/save | Plans CRUD | `server/repositories/plans.ts` | 70 |
| Dentro de fetch/save | Notes CRUD | `server/repositories/notes.ts` | 70 |
| Dentro de fetch/save | Templates CRUD | `server/repositories/templates.ts` | 60 |
| 800-950 | Attachments (Storage + DB) | `server/repositories/attachments.ts` | 120 |
| 950-1100 | Activity Log | `server/repositories/activity.ts` | 100 |
| 1100-1200 | Notification Preferences | `server/repositories/notifications.ts` | 80 |
| 1200-1400 | Automation Rules | `server/repositories/automation.ts` | 120 |
| 1400-1550 | AI Sessions + Messages | `server/repositories/aiSessions.ts` | 100 |
| 1550-1646 | AI Skills + Agents | `server/repositories/aiSkills.ts` + `aiAgents.ts` | 80 |

**Redução**: 1.646 linhas → **~1.600 linhas** (distribuídas em **~16 ficheiros**)
**Ganho**: Repository por entidade (SRP), fácil mockar para testes

---

## 4. DETALHAMENTO POR DOMÍNIO

### 4.1. INTEGRATIONS / LLM

**Ficheiros**:
- `server/integrations/llm/index.ts` (fachada)
- `server/integrations/llm/router.ts` (cascata)
- `server/integrations/llm/providers/base.ts` (interface)
- `server/integrations/llm/providers/{groq,openai,gemini,opencode}.ts`
- `server/integrations/llm/streaming.ts`
- `server/integrations/llm/filters.ts`

**Interface principal** (`base.ts`):
```typescript
export interface ILLMProvider {
  name: string;
  generate(prompt: string, systemPrompt: string, model?: string): Promise<string>;
  generateStream(
    prompt: string,
    systemPrompt: string,
    onChunk: (chunk: string) => void,
    model?: string
  ): Promise<string>;
}
```

**Responsabilidades**:
- `router.ts`: implementa `callLLM()` e `callLLMStream()` com cascata de providers
- Cada provider (`groq.ts`, etc): implementa `ILLMProvider`, isola API calls
- `streaming.ts`: `readOpenAICompatibleStream()` compartilhado
- `filters.ts`: `createMarkerSafeChunkFilter()` para esconder `[[...]]` no streaming

**Dependências**:
- `@google/genai` (só em `gemini.ts`)
- `fetch` nativo (outros providers)
- Zero dependências de Express ou Supabase

**O que pode quebrar**:
- Ordem do try/catch na cascata (teste obrigatório: fallback funciona)
- Regex de detecção de marcadores em `filters.ts` (teste com todas as marcações)

**Testes obrigatórios**:
- Mock de `fetch` para cada provider
- Validar fallback Groq → Gemini se Groq falhar
- Validar que `createMarkerSafeChunkFilter` esconde `[[SUGERIR_TAREFA ...]]`

### 4.2. SERVICES / AI

**Ficheiros**:
- `server/services/ai/index.ts` (fachada `AIService`)
- `server/services/ai/context.ts` (`buildWorkspaceSnapshot`)
- `server/services/ai/prompts.ts` (system prompts como constants)
- `server/services/ai/extractors/` (6 extractors)
- `server/services/ai/chat.ts` (`ChatService`)
- `server/services/ai/legacy.ts` (lógica dos endpoints legados)
- `server/services/ai/telemetry.ts` (telemetria em memória)

**Responsabilidades por ficheiro**:

**`context.ts`**: monta snapshot do workspace
```typescript
export function buildWorkspaceSnapshot(
  context: ChatContext,
  query?: string
): string;
```
- Move `buildWorkspaceSnapshot()` de server.ts
- Move helpers `weekdayPt()`, `daysBetween()`, `describeDueDate()`
- Chama `retrieveRelevantNotes()` de `noteSearch.ts` (já existe)

**`extractors/index.ts`**: orquestra cadeia de extração
```typescript
export function runExtractionChain(rawText: string): {
  cleanText: string;
  suggestedTask?: SuggestedTask;
  compositeAction?: CompositeAction;
  confirmableAction?: ConfirmableAction;
  proposedAutomation?: ProposedAutomation;
  sources?: ChatSource[];
};
```
- Chama os 5 extractors na ordem correta
- Garante só 1 ação por resposta (priority chain)

**`chat.ts`**: lógica de processamento de mensagem
```typescript
export class ChatService {
  async processMessage(params: ChatParams): Promise<ChatResult>;
  async processMessageStream(
    params: ChatParams,
    onChunk: (chunk: string) => void
  ): Promise<ChatResult>;
}
```
- Constrói prompt efetivo (base + agent + skill)
- Chama `LLMRouter.generateStream()`
- Chama `runExtractionChain()`
- Aplica escopo de agente
- Grava telemetria

**Dependências**:
- `integrations/llm` (via interface, não implementação)
- `utils/validation` (VALID_PRIORITIES, etc)
- Zero dependências de Express

**O que pode quebrar**:
- Ordem de extractors (teste: todas as marcações)
- Regex sensível (teste: marcações no meio do texto vs no fim)
- Escopo de agente (teste: ação fora do `allowedActions` é descartada)

### 4.3. INTEGRATIONS / CALENDAR

**Ficheiros**:
- `server/integrations/calendar/index.ts` (fachada `CalendarService`)
- `server/integrations/calendar/auth.ts` (`getGoogleAccessToken`)
- `server/integrations/calendar/api.ts` (chamadas à Google Calendar API)

**Responsabilidades**:

**`auth.ts`**:
```typescript
export async function getGoogleAccessToken(userId: string): Promise<string | null>;
```
- Move `getGoogleAccessToken()` de server.ts
- Lê `google_tokens` via Supabase admin
- Renova access_token via `https://oauth2.googleapis.com/token`

**`api.ts`**:
```typescript
export async function createOrUpdateEvent(
  accessToken: string,
  eventId: string | null,
  eventData: GoogleEventData
): Promise<{ id: string }>;

export async function deleteEvent(
  accessToken: string,
  eventId: string
): Promise<void>;

export async function listEvents(
  accessToken: string,
  timeMin: string,
  timeMax: string
): Promise<GoogleEvent[]>;
```
- Isola todas as chamadas `fetch` à Google Calendar API
- Trata 404 (evento já foi apagado manualmente) como sucesso
- Não tem lógica de vínculos (`task_calendar_links`) — isso fica no controller

**`index.ts`** (fachada):
```typescript
export class CalendarService {
  async syncTask(userId: string, taskData: TaskSyncData): Promise<string>;
  async deleteTask(userId: string, taskId: string): Promise<void>;
  async importEvents(userId: string, days: number): Promise<GoogleEvent[]>;
  async getTaskSyncStatus(userId: string, taskIds: string[]): Promise<SyncStatus[]>;
}
```

**Dependências**:
- `config/env` (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)
- `config/supabase` (para ler/escrever `google_tokens` e `task_calendar_links`)
- Zero dependências de Express

**O que pode quebrar**:
- `task_calendar_links` é a fonte de verdade — perder esta tabela = eventos órfãos
- 404 em PATCH precisa cair para POST (evento apagado manualmente no Google)

**Testes obrigatórios**:
- Mock de `fetch` para Google Calendar API
- Validar que 404 em PATCH → retry como POST
- Validar idempotência (task já sincronizada → PATCH, não POST duplicado)

### 4.4. SERVICES / AUTOMATION

**Ficheiros**:
- `server/services/automation/index.ts` (fachada `AutomationService`)
- `server/services/automation/engine.ts` (`runAutomationForUser`)
- `server/services/automation/triggers.ts` (lógica de triggers)
- `server/services/automation/actions.ts` (lógica de actions)
- `server/services/automation/scheduler.ts` (`runAutomationCycle`)

**Responsabilidades por ficheiro**:

**`triggers.ts`**:
```typescript
export function evaluateTrigger(
  rule: AutomationRule,
  task: Task,
  todayStr: string
): boolean;
```
- Isola lógica de `overdue` e `stale_in_progress`
- Sem acesso a DB — recebe task como parâmetro

**`actions.ts`**:
```typescript
export function calculateMutation(
  rule: AutomationRule,
  task: Task,
  todayStr: string
): { mutation: Partial<Task>; logDetails: string } | null;
```
- Isola lógica de `raise_priority`, `set_status`, `reschedule`
- Retorna mutação ou `null` se não aplicável
- Sem acesso a DB — recebe task como parâmetro

**`engine.ts`**:
```typescript
export async function runAutomationForUser(
  userId: string,
  todayStr: string
): Promise<{ applied: number; details: string[] }>;
```
- Orquestra: busca regras + tasks, avalia triggers, calcula mutations, aplica
- Usa `repositories/automation` para ler regras
- Usa `repositories/tasks` para ler/escrever tasks
- Usa `repositories/activity` para logar mudanças
- Verifica idempotência via `automation_runs`

**`scheduler.ts`**:
```typescript
export function startAutomationScheduler(): void;
export async function runAutomationCycle(): Promise<void>;
```
- `setInterval` chama `runAutomationCycle()` a cada 30min
- `runAutomationCycle()` verifica `DIGEST_HOUR_UTC` e processa todos os users

**Dependências**:
- `repositories/automation`, `repositories/tasks`, `repositories/activity`
- `config/env` (DIGEST_HOUR_UTC)
- Zero dependências de Express

**O que pode quebrar**:
- Idempotência via `automation_runs` (UNIQUE rule_id, task_id, run_date)
- Scheduler só funciona em processo contínuo (não serverless)

**Testes obrigatórios**:
- Validar cada trigger em isolamento
- Validar cada action em isolamento
- Validar idempotência (mesma regra + task + data → só aplica 1x)

### 4.5. SERVICES / NOTIFICATIONS

**Ficheiros**:
- `server/services/notifications/index.ts` (fachada `NotificationService`)
- `server/services/notifications/digest.ts` (`buildDigestForUser`)
- `server/services/notifications/briefing.ts` (`buildDailyBriefing`)
- `server/services/notifications/idempotency.ts` (`alreadySentToday`, `markSent`)
- `server/services/notifications/scheduler.ts` (`runDigestCycle`, `startNotificationScheduler`)

**Responsabilidades**:

**`digest.ts`**:
```typescript
export async function buildDigestForUser(
  userId: string,
  todayStr: string
): Promise<{ subject: string; html: string } | null>;
```
- Busca tarefas de hoje/atrasadas + hábitos em risco
- Formata HTML do email
- Retorna `null` se não houver nada relevante (não manda email vazio)

**`briefing.ts`**:
```typescript
export async function buildDailyBriefing(
  userId: string,
  todayStr: string
): Promise<DailyBriefingData | null>;
```
- Mesma lógica do digest, mas retorna dados estruturados (com `id` de tasks/habits)
- Para uso no `DailyBriefingCard` (ações confirmáveis)

**`idempotency.ts`**:
```typescript
export async function alreadySentToday(
  userId: string,
  notificationType: string,
  todayStr: string
): Promise<boolean>;

export async function markSent(
  userId: string,
  notificationType: string,
  todayStr: string
): Promise<void>;
```
- Verifica/grava em `notification_log` (UNIQUE user+tipo+data)

**`scheduler.ts`**:
```typescript
export function startNotificationScheduler(): void;
export async function runDigestCycle(): Promise<void>;
```
- `setInterval` chama `runDigestCycle()` a cada 30min
- Chama `buildDigestForUser()` + `sendEmail()` + `markSent()` para cada user

**Dependências**:
- `integrations/email/resend` (envio de email)
- `repositories/notifications` (preferências)
- `repositories/tasks`, `repositories/habits` (dados do digest)
- `config/env` (DIGEST_HOUR_UTC, RESEND_API_KEY)

**O que pode quebrar**:
- Idempotência via `notification_log` (UNIQUE)
- Scheduler só funciona em processo contínuo
- `DIGEST_HOUR_UTC` é global (não considera timezone do user)

**Testes obrigatórios**:
- Mock de `sendEmail` (validar que não envia se já foi enviado hoje)
- Validar que digest vazio retorna `null`

### 4.6. REPOSITORIES

**Padrão geral** (todos os repositories seguem):

```typescript
// server/repositories/base.ts
export interface IRepository<T> {
  findById(userId: string, id: string): Promise<T | null>;
  findAll(userId: string): Promise<T[]>;
  upsert(userId: string, data: T): Promise<T>;
  delete(userId: string, id: string): Promise<void>;
}

export class BaseRepository<T> implements IRepository<T> {
  constructor(protected tableName: string) {}
  // Implementação comum de error handling
}
```

**Repositories específicos**:

1. **`tasks.ts`**: `TaskRepository extends BaseRepository<Task>`
   - `upsertWithSubtasks()`: upsert task + sync subtasks
   - `deleteWithSubtasks()`: delete task + cascade subtasks

2. **`habits.ts`**: `HabitRepository extends BaseRepository<Habit>`
   - `upsertWithEntries()`: upsert habit + sync `habit_entries`
   - Lógica de diff manual (existing vs current entries)

3. **`attachments.ts`**: `AttachmentRepository`
   - `upload()`: upload para Storage + insert em DB
   - `delete()`: remove de Storage + DB
   - `getSignedUrl()`: gera URL temporária

4. **`coordinator.ts`**: `RepositoryCoordinator`
   - `fetchUserData()`: chama `findAll()` de todos os repos
   - `saveUserData()`: chama `upsert()` de todos os repos + valida foreign keys
   - Substitui as funções gigantes de `repository.ts`

**Dependências**:
- `config/supabase` (cliente admin)
- Zero dependências de Express ou Services

**O que pode quebrar**:
- Foreign keys órfãos (goalId inválido em task) — validação no coordinator
- Subtasks: delete precisa filtrar por `task_id IN (userTaskIds)` (bug C-01)
- Habit entries: diff manual pode ter off-by-one

**Testes obrigatórios**:
- Mock de Supabase para cada repository
- Validar que `saveUserData()` não deixa foreign keys órfãos
- Validar que delete de task → cascade de subtasks

### 4.7. CONTROLLERS

**Padrão geral**: controllers recebem `req`/`res` do Express, chamam services, devolvem JSON ou SSE.

**Exemplo**: `aiChatController.ts`

```typescript
export class AIChatController {
  constructor(
    private chatService: ChatService,
    private llmService: LLMService
  ) {}

  async handleChat(req: Request, res: Response): Promise<void> {
    const { messages, context, userApiKey, userProvider, userModel, agent, skillSystemPrompt } = req.body;

    // Setup SSE headers
    res.writeHead(200, { 'Content-Type': 'text/event-stream', ... });

    // Handler de desconexão
    let clientDisconnected = false;
    req.on('close', () => { clientDisconnected = true; });

    const sendEvent = (event: string, data: unknown) => {
      if (!clientDisconnected) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const result = await this.chatService.processMessageStream(
        { messages, context, userApiKey, userProvider, userModel, agent, skillSystemPrompt },
        (chunk) => sendEvent('chunk', { text: chunk })
      );

      sendEvent('done', result);
    } catch (error) {
      sendEvent('error', { error: error.message });
    } finally {
      res.end();
    }
  }

  async handleTestKey(req: Request, res: Response): Promise<void> {
    const { apiKey, provider } = req.body;
    try {
      await this.llmService.testConnection(apiKey, provider);
      res.json({ ok: true });
    } catch (error) {
      res.json({ ok: false, error: error.message });
    }
  }
}
```

**Responsabilidades**:
- Parsing de `req.body` (com validação básica)
- Setup de SSE headers e event sender
- Chamada ao service apropriado
- Montagem de resposta JSON ou SSE
- **NUNCA** lógica de negócio (isso é no service)

**Dependências**:
- Services (injetados via construtor)
- `express.Request`, `express.Response`
- Zero acesso direto a DB ou integrações

**Testes obrigatórios**:
- Mock de services
- Validar que SSE headers vão antes de `res.write()`
- Validar que desconexão de cliente não causa ECONNRESET

### 4.8. ROUTES

**Padrão geral**: rotas finas, só Express routing.

**Exemplo**: `server/routes/ai.ts`

```typescript
import { Router } from 'express';
import { aiChatController } from '../controllers';
import { aiLimiter } from '../config/rateLimits';

const router = Router();

router.post('/chat', aiChatController.handleChat);
router.post('/test-key', aiChatController.handleTestKey);
router.post('/summarize', aiChatController.handleSummarize);
router.get('/stats', aiChatController.handleStats);
router.post('/feedback', aiChatController.handleFeedback);

// Aplica rate limiter a todas as rotas deste router
router.use(aiLimiter);

export default router;
```

**Em `server/app.ts`**:
```typescript
import aiRoutes from './routes/ai';
import calendarRoutes from './routes/calendar';
import accountRoutes from './routes/account';
// ...

app.use('/api/ai', aiRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/account', accountRoutes);
```

**Responsabilidades**:
- Mapear paths para controllers
- Aplicar middlewares específicos (rate limiters, auth)
- **NUNCA** lógica inline

**Testes**: integração (supertest) — validar que routes mapeiam corretamente

---

## 5. SEQUÊNCIA DE IMPLEMENTAÇÃO (FASES 2-6)

### FASE 2: Config, Middleware, Types, Utils

**Por quê primeiro?** Zero lógica de negócio, usados por todo o resto.

**Ficheiros a criar**:
- `server/config/{env,supabase,rateLimits}.ts`
- `server/middleware/{errorHandler,auth,apiGuard}.ts`
- `server/types/{requests,llm,automation}.ts`
- `server/utils/{validation,dates}.ts`

**Origem**:
- Move trechos de `server.ts` (imports, tipos inline, helpers)
- Zero mudança de lógica, só organização

**Risco**: 🟢 BAIXO — nada muda de comportamento
**Testes**: tipos compilam (`npx tsc --noEmit`)

---

### FASE 3: Integrations / LLM + Services / AI

**Por quê agora?** Bloco mais crítico (streaming SSE, extractors), faz sozinho.

**Ficheiros a criar**:
- `server/integrations/llm/{index,router,providers/base,providers/groq,providers/openai,providers/gemini,providers/opencode,streaming,filters}.ts`
- `server/services/ai/{index,context,prompts,chat,extractors/*,telemetry,legacy}.ts`

**Origem**:
- Move `callLLM`, `callLLMStream`, providers de `server.ts`
- Move `buildWorkspaceSnapshot`, extractors de `server.ts`
- Move endpoints legados (`/api/gemini/*`) de `server.ts`

**Risco**: 🔴 CRÍTICO
- Streaming SSE precisa preservar timing exato
- Extractors precisam manter regex e ordem
- Cascata de providers precisa manter fallback

**Validação obrigatória**:
1. Criar `server/tests/llm.test.ts`:
   - Mock de `fetch` para cada provider
   - Validar fallback Groq → Gemini
2. Criar `server/tests/extractors.test.ts`:
   - Testar todas as marcações `[[...]]`
   - Validar que marcações no meio do texto não são extraídas
3. Criar `server/tests/streaming.test.ts`:
   - Mock de `onChunk`
   - Validar que `createMarkerSafeChunkFilter` esconde marcadores

**Critério de sucesso**:
- `npx tsc --noEmit` passa
- Todos os testes passam
- Chat continua funcionando (teste manual: enviar mensagem, ver resposta streaming)

---

### FASE 4: Integrations / Calendar + Routes/Controllers

**Por quê agora?** Depende de config (Fase 2), isolado dos outros blocos.

**Ficheiros a criar**:
- `server/integrations/calendar/{index,auth,api}.ts`
- `server/controllers/calendarController.ts`
- `server/routes/calendar.ts`

**Origem**:
- Move `getGoogleAccessToken` e endpoints `/api/calendar/*` de `server.ts`

**Risco**: 🟠 ALTO
- `task_calendar_links` como fonte de verdade
- 404 em PATCH precisa retry como POST

**Validação obrigatória**:
1. Criar `server/tests/calendar.test.ts`:
   - Mock de `fetch` para Google Calendar API
   - Validar 404 em PATCH → POST
   - Validar idempotência

**Critério de sucesso**:
- Sincronização de task continua funcionando (teste manual)
- Status badge mostra "sincronizado" corretamente

### FASE 5: Services / Automation + Notifications

**Por quê agora?** Depende de repositories (Fase 6), mas pode preparar lógica.

**Ficheiros a criar**:
- `server/services/automation/{index,engine,triggers,actions,scheduler}.ts`
- `server/services/notifications/{index,digest,briefing,idempotency,scheduler}.ts`
- `server/integrations/email/resend.ts`
- `server/controllers/digestController.ts`
- `server/routes/digest.ts`

**Origem**:
- Move lógica de automação de `server.ts`
- Move lógica de notificações de `server.ts`

**Risco**: 🟠 ALTO
- Idempotência via `automation_runs` e `notification_log`
- Schedulers dependem de processo contínuo

**Validação obrigatória**:
1. Criar `server/tests/automation.test.ts`:
   - Mock de repositories
   - Validar triggers em isolamento
   - Validar actions em isolamento
   - Validar idempotência
2. Criar `server/tests/notifications.test.ts`:
   - Mock de `sendEmail`
   - Validar que não envia duplicate

**Critério de sucesso**:
- Automação continua rodando (verificar logs: "X mutações aplicadas")
- Digest continua sendo enviado (verificar `notification_log`)

---

### FASE 6: Repositories (quebra de repository.ts)

**Por quê por último?** Depende de tudo estar funcionando antes de mexer em dados.

**Ficheiros a criar**:
- `server/repositories/{base,coordinator,tasks,goals,habits,planning,reviews,plans,notes,templates,attachments,activity,notifications,automation,aiSessions,aiSkills,aiAgents}.ts`

**Origem**:
- Quebra `src/data/repository.ts` (1.646 linhas) em 16 repositórios

**Risco**: 🔴 CRÍTICO
- Foreign keys órfãos podem causar data loss
- Subtasks e habit_entries têm lógica de sync complexa

**Validação obrigatória**:
1. **Backup** de `src/data/repository.ts` original
2. Criar `server/tests/repositories/*.test.ts`:
   - Mock de Supabase para cada repository
   - Validar CRUD básico
   - Validar foreign key validation no coordinator
3. **Teste de regressão completo**:
   - Criar task → verificar aparece no app
   - Criar subtask → verificar persiste
   - Criar habit → marcar entrada → verificar streak atualiza
   - Apagar goal → verificar tasks desvinculam (não ficam órfãs)

**Critério de sucesso**:
- Todos os endpoints continuam funcionando
- Zero data loss em produção
- `npx tsc --noEmit` passa

---

## 6. INVERSÃO DE DEPENDÊNCIAS (DEPENDENCY INJECTION)

### Estado Atual (RUIM):
```typescript
// server.ts
import { supabase } from './config/supabase';

app.post('/api/ai/chat', async (req, res) => {
  // Lógica inline com acesso direto a supabase
  const { data } = await supabase.from('tasks').select('*');
  // ...
});
```

**Problemas**:
- Impossível mockar Supabase para testes
- Controller acoplado a implementação específica (Supabase)
- Não dá para trocar de DB sem reescrever controllers

### Estado Desejado (BOM):
```typescript
// server/controllers/aiChatController.ts
export class AIChatController {
  constructor(
    private chatService: IChatService,
    private taskRepository: ITaskRepository
  ) {}

  async handleChat(req: Request, res: Response): Promise<void> {
    const tasks = await this.taskRepository.findAll(userId);
    const result = await this.chatService.processMessage({ tasks, ... });
    res.json(result);
  }
}

// server/app.ts (composition root)
import { SupabaseTaskRepository } from './repositories/tasks';
import { ChatService } from './services/ai/chat';
import { AIChatController } from './controllers/aiChatController';

const taskRepository = new SupabaseTaskRepository(supabaseAdmin);
const chatService = new ChatService(llmService, contextService);
const aiChatController = new AIChatController(chatService, taskRepository);

app.post('/api/ai/chat', (req, res) => aiChatController.handleChat(req, res));
```

**Ganhos**:
- Controllers testáveis com mocks
- Fácil trocar de DB (criar `PostgresTaskRepository` implementando `ITaskRepository`)
- Single Responsibility: controller só orquestra, não sabe de Supabase

---

## 7. CONTRATOS PÚBLICOS (NÃO MUDAM)

### Endpoints que precisam preservar comportamento EXATO:

#### 7.1. `POST /api/ai/chat` (SSE)

**Request**:
```typescript
{
  messages: ChatMessage[];
  context?: ChatContext;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
  summarizedContext?: string;
  skillSystemPrompt?: string;
  agent?: { id: string; name: string; systemPrompt?: string; allowedActions?: string[] };
}
```

**Response** (SSE):
```
event: chunk
data: {"text":"pedaço de texto"}

event: done
data: {"reply":"texto limpo","suggestedTask":{...},"provider":"groq"}

event: error
data: {"error":"mensagem de erro"}
```

**NÃO PODE MUDAR**:
- Headers SSE (`Content-Type: text/event-stream`)
- Formato de eventos (`event: chunk\ndata: {...}\n\n`)
- Campos do objeto `done` (frontend depende deles)
- Timing: `res.writeHead()` antes de qualquer `res.write()`

#### 7.2. `POST /api/calendar/sync-task`

**Request**:
```typescript
{ taskId: string; title: string; description?: string; dueDate: string; }
```

**Response**:
```typescript
{ googleEventId: string; }
```

**NÃO PODE MUDAR**:
- Comportamento: cria evento novo OU atualiza existente (baseado em `task_calendar_links`)
- Tratamento de 404 em PATCH → retry como POST

#### 7.3. Todos os endpoints de CRUD de sessões, skills, agents

**NÃO PODE MUDAR**:
- Formato JSON de request/response
- Status codes (200, 401, 500, etc)

---

## 8. MÉTRICAS DE SUCESSO

### Antes da refatoração:
- **2.221 linhas** em `server.ts`
- **1.646 linhas** em `repository.ts`
- **Complexidade ciclomática**: até **35**
- **Testes**: **0** (zero)
- **Acoplamento**: direto entre todos os blocos

### Depois da refatoração:
- **~50 ficheiros** de **20-150 linhas** cada
- **Complexidade ciclomática**: máximo **10**
- **Cobertura de testes**: mínimo **70%** (crítico: 90%+)
- **Acoplamento**: via interfaces, testável com mocks

### Critérios de aceitação:
1. ✅ `npx tsc --noEmit` passa sem erros
2. ✅ Todos os endpoints continuam funcionando (teste manual)
3. ✅ Streaming SSE não mostra marcadores `[[...]]` (teste manual)
4. ✅ Cascata de providers funciona (testar com Groq offline)
5. ✅ Automação continua rodando (verificar logs)
6. ✅ Digest continua sendo enviado (verificar `notification_log`)
7. ✅ Calendar sync continua funcionando (teste manual)
8. ✅ Zero data loss (backup + comparação antes/depois)

---

## 9. RISCOS E MITIGAÇÕES

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| Streaming SSE quebra (marcadores vazam) | 🟠 Média | 🔴 Crítico | Testes específicos de `createMarkerSafeChunkFilter`, validação manual antes de deploy |
| Cascata de providers para de fazer fallback | 🟠 Média | 🔴 Crítico | Testes com mocks, validar ordem do try/catch |
| Foreign keys órfãos causam data loss | 🟡 Baixa | 🔴 Crítico | Backup antes da Fase 6, validação no `RepositoryCoordinator`, testes de regressão |
| Extractors quebram regex | 🟡 Baixa | 🟠 Alto | Suite de testes com todas as marcações, validação manual |
| Calendar sync duplica eventos | 🟡 Baixa | 🟠 Alto | Testes de idempotência, validar que `task_calendar_links` é consultado |
| Automação aplica mutação 2x no mesmo dia | 🟡 Baixa | 🟠 Alto | Testes de idempotência via `automation_runs` |
| Digest envia email duplicado | 🟡 Baixa | 🟡 Médio | Testes de idempotência via `notification_log` |
| Performance degrada com 50 ficheiros | 🟢 Muito Baixa | 🟡 Médio | Node.js faz caching de `require()`, sem impacto real |
| Refatoração toma mais tempo que o estimado | 🟠 Média | 🟡 Médio | Implementar por fases, cada fase entrega valor isolado |

---

## 10. PLANO DE ROLLBACK

### Se algo quebrar em produção:

1. **Fase 2-3 (Config, LLM, AI)**: 
   - Rollback: `git revert` + redeploy
   - Impacto: chat para de funcionar

2. **Fase 4 (Calendar)**:
   - Rollback: `git revert` + redeploy
   - Impacto: sincronização com Calendar para

3. **Fase 5 (Automation, Notifications)**:
   - Rollback: `git revert` + redeploy
   - Impacto: automação e digest param

4. **Fase 6 (Repositories)**:
   - Rollback: **NÃO** fazer `git revert` cegamente
   - **Procedimento seguro**:
     1. Verificar se há data loss (comparar com backup)
     2. Se houver: restaurar backup de `tasks`, `goals`, etc
     3. Depois: `git revert` + redeploy
   - Impacto: risco de data loss se não tiver backup

**Conclusão**: Fase 6 é a mais crítica, fazer em horário de baixo tráfego com backup completo.

---

## 11. CRONOGRAMA ESTIMADO

**Premissa**: 1 pessoa a tempo inteiro, 8h/dia de trabalho focado.

| Fase | Descrição | Duração | Risco |
|------|-----------|---------|-------|
| **Fase 2** | Config, Middleware, Types, Utils | 1 dia | 🟢 |
| **Fase 3** | Integrations/LLM + Services/AI | 3-4 dias | 🔴 |
| **Fase 4** | Calendar + Routes/Controllers | 1-2 dias | 🟠 |
| **Fase 5** | Automation + Notifications | 2 dias | 🟠 |
| **Fase 6** | Repositories (quebra repository.ts) | 3 dias | 🔴 |
| **Buffer** | Testes de regressão, fixes, docs | 1-2 dias | - |
| **TOTAL** | - | **11-14 dias úteis** | - |

**Observação**: estimativa conservadora. Se já tiver experiência com refactoring de backend TypeScript, pode ser 20-30% mais rápido.

---

## 12. CHECKLIST DE CADA FASE

### ✅ Fase completa quando:

- [ ] `npx tsc --noEmit` passa sem erros
- [ ] Testes unitários passam (quando aplicável)
- [ ] Endpoints afetados continuam funcionando (teste manual)
- [ ] Sem regressões visíveis (UI continua igual)
- [ ] Código commitado + push para branch `refactor/fase-X`
- [ ] PR criado com descrição do que mudou
- [ ] Confirmação explícita: "Fase X completa, posso seguir para Fase Y?"

**Nunca avanço para a próxima fase sem confirmação**.

---

## 13. RESUMO EXECUTIVO

### Proposta:
Quebrar `server.ts` (2.221 linhas) e `repository.ts` (1.646 linhas) em **~50 ficheiros organizados** por responsabilidade única:

```
server/
├── config/          # Env vars, Supabase, rate limiters
├── middleware/      # Error handling, auth
├── types/           # Request/response types
├── utils/           # Validation, dates
├── integrations/    # LLM providers, Calendar, Email
├── services/        # AI, Automation, Notifications (lógica de negócio)
├── repositories/    # CRUD por entidade (acesso a dados)
├── controllers/     # Orquestração HTTP
└── routes/          # Express routing
```

### Ganhos:
- **Complexidade**: de 35 para <10 por função
- **Testabilidade**: 0% → 70%+ de cobertura
- **Manutenibilidade**: mudança isolada por domínio
- **Onboarding**: novo dev entende estrutura em 1h, não 1 semana

### Riscos mitigados:
- Backup antes de mexer em dados
- Testes de regressão em cada fase
- Rollback plan documentado

### Próximo passo:
**Confirmação**: "ok, começar Fase 2" → criar ficheiros de config/middleware/types/utils.

---

**Fim da Fase 1. Aguardando confirmação para iniciar Fase 2.**
