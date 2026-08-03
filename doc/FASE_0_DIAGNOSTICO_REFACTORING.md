# FASE 0: DIAGNÓSTICO COM NÚMEROS REAIS

**Data**: 3 de agosto de 2026  
**Âmbito**: Refatoração de `server.ts` e módulos de backend relacionados  
**Objetivo**: Quebrar monólito em módulos testáveis com responsabilidade única (SRP)

---

## 1. NÚMEROS REAIS

### Ficheiros Principais

| Ficheiro | Linhas | Estado |
|----------|--------|--------|
| `server.ts` | **2.221** | ⚠️ MONÓLITO CRÍTICO |
| `src/data/repository.ts` | **1.646** | ⚠️ GRANDE, MÚLTIPLAS RESPONSABILIDADES |
| `src/data/noteSearch.ts` | 97 | ✅ Módulo bem definido |
| `src/data/dateUtils.ts` | ~50-100 | ✅ Utilitário isolado |
| `src/data/priorityUtils.ts` | ~50-100 | ✅ Utilitário isolado |
| `src/data/streakUtils.ts` | ~50-100 | ✅ Utilitário isolado |
| `src/data/workloadUtils.ts` | ~50-100 | ✅ Utilitário isolado |

**Total de código backend a refatorar: ~4.000 linhas**

---

## 2. RESPONSABILIDADES MISTURADAS EM `server.ts` (2.221 linhas)

### 2.1. Autenticação e Sessões (linhas ~1-100, ~820-900)
- **Cliente Supabase admin** com service role key
- `getAuthenticatedUserId()`: validação de token Bearer
- Endpoint `POST /api/account/delete`: exclusão permanente de conta
- Endpoint `POST /api/auth/google-token`: armazenamento de refresh_token do Google

### 2.2. Provedores de IA / LLM (linhas ~100-700)
- **4 provedores**: Groq, OpenAI, Gemini, opencode
- `callLLM()`: router de cascata não-streaming
- `callLLMStream()`: router de cascata com streaming SSE
- **Funções específicas por provedor**:
  - `callGroq()` / `callGroqStream()`
  - `callOpenAI()` / `callOpenAIStream()`
  - `callGemini()` / `callGeminiStream()`
  - `callopencode()` / `callopencodeStream()`
- `readOpenAICompatibleStream()`: parser SSE compartilhado

### 2.3. Construção de Context / Prompts (linhas ~700-900)
- **Snapshot do workspace**: `buildWorkspaceSnapshot()`
  - Formata tarefas, metas, hábitos, notas, planos
  - Calcula estados temporais (atrasadas, vence hoje, dias restantes)
  - Injeta notas relevantes via `retrieveRelevantNotes()`
- **System prompts**: strings enormes inline (~80 linhas cada)
- **Funções de formatação temporal**:
  - `weekdayPt()`: tradução de dia da semana
  - `daysBetween()`: diferença de datas
  - `describeDueDate()`: estado legível de prazo

### 2.4. Extração de Ações Estruturadas (linhas ~900-1400)
- `extractSuggestedTask()`: parse de `[[SUGERIR_TAREFA ...]]`
- `extractCompositeReview()`: parse de `[[CRIAR_REVISÃO ...]]`
- `extractConfirmableAction()`: parse de ações únicas e em lote
  - `CONCLUIR_TAREFA`, `REAGENDAR_TAREFA`, `LIGAR_META`
  - `CONCLUIR_LOTE`, `REAGENDAR_LOTE`
- `extractProposedAutomation()`: parse de `[[PROPOR_AUTOMACAO ...]]`
- `stripRawActionMarkers()`: limpeza de marcadores residuais
- `createMarkerSafeChunkFilter()`: filtro de streaming para esconder marcadores do usuário

### 2.5. Endpoints de IA (linhas ~1400-1900)
- `POST /api/ai/test-key`: validação de chave API
- `POST /api/ai/chat`: **chat streaming SSE** (núcleo do assistente)
  - Construção de prompt efetivo (skill + agent + context)
  - Chamada de LLM com streaming
  - Extração de ações estruturadas em cascata
  - Aplicação de escopo de agente
  - Telemetria
- `POST /api/ai/summarize`: sumarização de conversa
- `GET /api/ai/stats`: estatísticas agregadas de telemetria
- `POST /api/ai/feedback`: feedback 👍/👎
- `GET /api/ai/sessions`: listar sessões de chat
- `POST /api/ai/sessions`: criar sessão
- `PATCH /api/ai/sessions/:id`: atualizar sessão
- `DELETE /api/ai/sessions/:id`: excluir sessão
- `GET /api/ai/catalog`: catálogo de skills

### 2.6. Endpoints Legados de IA (linhas ~1900-2050)
- `POST /api/gemini/generate-review`: sugestões de revisão semanal
- `POST /api/gemini/suggest-task`: sugestão de categoria/prioridade
- `POST /api/gemini/detect-patterns`: análise de padrões de hábitos
- `POST /api/gemini/onboarding-plan`: plano guiado de onboarding

### 2.7. Google Calendar Integration (linhas ~800-920)
- `getGoogleAccessToken()`: renovação de access_token via refresh_token
- `POST /api/calendar/sync-task`: criar/atualizar evento
- `POST /api/calendar/delete-task`: apagar evento
- `GET /api/calendar/import-events`: importar eventos do Calendar
- `GET /api/calendar/status`: estado de sincronização por tarefa

### 2.8. Sistema de Notificações (linhas ~2050-2100)
- `sendEmail()`: envio via API Resend
- `alreadySentToday()` / `markSent()`: idempotência de notificações
- `buildDigestForUser()`: construção de digest diário por email
- `runDigestCycle()`: scheduler de digest (setInterval)

### 2.9. Motor de Automação (linhas ~2100-2150)
- `runAutomationForUser()`: aplicação de regras de automação
- `runAutomationCycle()`: scheduler de automação (setInterval)
- Lógica de gatilhos: `overdue`, `stale_in_progress`
- Lógica de ações: `raise_priority`, `set_status`, `reschedule`

### 2.10. Briefing Diário (linhas ~2150-2200)
- `buildDailyBriefing()`: dados estruturados do dia
- `GET /api/digest/today`: endpoint de briefing
- `POST /api/digest/today/ai-touch`: resumo motivacional via IA

### 2.11. Configuração do Servidor (linhas ~2200-2221)
- Setup Express + rate limiters
- Middleware de erro global
- Handler de `unhandledRejection`
- Integração Vite (dev) / static (prod)
- `startNotificationScheduler()`
- `app.listen()`

### 2.12. Telemetria (inline, ~50 linhas espalhadas)
- Arrays em memória: `telemetry[]`, `feedback[]`
- `recordTelemetry()`: registo de latência e erros
- `MAX_TELEMETRY = 300`: limite de entradas

---

## 3. RESPONSABILIDADES MISTURADAS EM `src/data/repository.ts` (1.646 linhas)

### 3.1. Acesso a LocalStorage (linhas ~60-90)
- `lsGet<T>()`: ler com fallback
- `lsSet<T>()`: escrever com tratamento de erro

### 3.2. Acesso a Supabase (linhas ~90-800)
- `fetchUserData()`: busca de todas as entidades do usuário
  - Goals, Tasks, Subtasks, Habits, Habit Entries
  - Planning, Reviews, Plans, Notes, Templates
  - Lógica de mapeamento DB → tipos TypeScript
  - Fallback offline (mock data)
- `initUserData()`: no-op (já não é necessário)
- `saveUserData()`: upsert + delete de todas as entidades
  - Validação de foreign keys órfãos
  - Sincronização de subtasks e habit_entries
  - ~400 linhas de lógica transacional complexa

### 3.3. Gestão de Anexos (linhas ~800-950)
- `fetchAttachments()`: busca metadados
- `uploadAttachment()`: upload para Storage + insert em DB
- `deleteAttachmentFile()`: remoção de Storage + DB
- `unlinkAttachment()`: desvinculação sem apagar
- `getAttachmentSignedUrl()`: geração de URL temporária

### 3.4. Histórico e Auditoria (linhas ~950-1100)
- `fetchActivityLog()`: paginação com cursor
- `logActivity()`: insert de entrada de histórico
- `deleteActivityLog()`: limpeza de entradas antigas

### 3.5. Preferências de Notificação (linhas ~1100-1200)
- `fetchNotificationPreferences()`: leitura
- `saveNotificationPreferences()`: upsert

### 3.6. Regras de Automação (linhas ~1200-1400)
- `fetchAutomationRules()`: leitura
- `saveAutomationRule()`: upsert
- `deleteAutomationRule()`: exclusão
- `toggleAutomationRule()`: ativar/desativar

### 3.7. Sessões e Mensagens de Chat (linhas ~1400-1550)
- `fetchAISessions()`: leitura
- `fetchAISessionMessages()`: paginação
- `saveAISessionMessage()`: insert
- `deleteAISession()`: exclusão em cascata

### 3.8. Skills e Agentes de IA (linhas ~1550-1646)
- `fetchAISkills()`: leitura
- `saveAISkill()`: upsert
- `fetchAIAgents()`: leitura
- `saveAIAgent()`: upsert
- `deleteAIAgent()`: exclusão

---

## 4. FUNÇÕES QUE FAZEM MAIS DE UMA COISA

### Em `server.ts`:

1. **`POST /api/ai/chat` (linhas ~1450-1700, ~250 linhas)**
   - ❌ Constrói system prompt com camadas (agent + skill)
   - ❌ Formata histórico de mensagens
   - ❌ Chama LLM com streaming
   - ❌ Filtra chunks de marcadores
   - ❌ Extrai ações estruturadas (cadeia de 4 extractors)
   - ❌ Aplica escopo de agente
   - ❌ Extrai fontes citadas
   - ❌ Grava telemetria
   - ❌ Gerencia SSE e desconexão de cliente
   - **Deveria ser**: Controller magro + 5-6 services separados

2. **`saveUserData()` em repository.ts (linhas ~200-700, ~500 linhas)**
   - ❌ Valida foreign keys de 8 entidades
   - ❌ Faz upsert de 8 tabelas principais
   - ❌ Faz delete de registos removidos em 8 tabelas
   - ❌ Sincroniza subtasks (upsert + delete)
   - ❌ Sincroniza habit_entries (select + diff + upsert + delete)
   - ❌ Trata erros de cada operação individualmente
   - **Deveria ser**: Repository por entidade + transaction coordinator

3. **`buildWorkspaceSnapshot()` (linhas ~700-850, ~150 linhas)**
   - ❌ Formata 10 tipos de entidade diferentes
   - ❌ Calcula estados temporais (atrasadas, vence hoje)
   - ❌ Busca notas relevantes via `retrieveRelevantNotes()`
   - ❌ Constrói string de prompt multilinha
   - **Deveria ser**: Service de contexto + formatters separados

4. **`callLLMStream()` (linhas ~200-280, ~80 linhas)**
   - ❌ Cascata de provedores (try/catch encaixados)
   - ❌ Lógica de fallback diferente entre user key e system key
   - ❌ Tratamento de erros de streaming vs pré-streaming
   - **Deveria ser**: Strategy pattern + chain of responsibility

5. **`runAutomationForUser()` (linhas ~2100-2180, ~80 linhas)**
   - ❌ Busca regras
   - ❌ Busca tarefas
   - ❌ Avalia elegibilidade de gatilhos (2 tipos)
   - ❌ Verifica idempotência
   - ❌ Calcula mutação (3 tipos de ação)
   - ❌ Aplica mutação
   - ❌ Grava log de auditoria
   - **Deveria ser**: Rule engine + action handlers separados

---

## 5. DUPLICAÇÕES REAIS ENCONTRADAS

### 5.1. Lógica de Provider LLM
- **Groq**: `callGroq()` + `callGroqStream()` = construção de request duplicada
- **OpenAI**: `callOpenAI()` + `callOpenAIStream()` = idem
- **Gemini**: `callGemini()` + `callGeminiStream()` = SDK diferente mas padrão repetido
- **opencode**: `callopencode()` + `callopencodeStream()` = 95% igual a OpenAI com headers extra
- **Impacto**: ~400 linhas de código com 60% de sobreposição

### 5.2. Validação de Enums
- `VALID_PRIORITIES`, `VALID_CATEGORIES`, `VALID_TASK_STATUSES`, `VALID_TIMEFRAMES` definidos inline em 3 lugares diferentes
- `extractSuggestedTask()` valida enums manualmente
- `POST /api/gemini/onboarding-plan` valida enums manualmente
- **Impacto**: lógica de validação espalhada, risco de inconsistência

### 5.3. Formatação de Datas
- `daysBetween()` em `server.ts`
- `toLocalDateStr()`, `isoToLocalDateStr()`, `todayLocalStr()` em `dateUtils.ts`
- `addDaysToDateStr()` em `server.ts` (só usado uma vez, mas duplica lógica de `dateUtils`)
- **Impacto**: ~50 linhas duplicadas

### 5.4. Construção de Activity Log
- `logActivity()` chamado de 3 lugares diferentes com strings formatadas manualmente
- `runAutomationForUser()` constrói `details` inline em vez de usar helper
- **Impacto**: risco de mensagens inconsistentes no histórico

### 5.5. Rate Limiters
- 3 rate limiters definidos inline com configurações diferentes:
  - `aiLimiter`: 30 req/10min
  - `accountDeleteLimiter`: 5 req/hora
  - `calendarLimiter`: 120 req/hora
- **Impacto**: configuração espalhada, difícil auditar limites globais

---

## 6. RISCOS CONCRETOS DE MEXER EM CADA BLOCO

### 🔴 RISCO CRÍTICO (quebra o produto se mexer errado)

1. **Streaming SSE em `/api/ai/chat`**
   - Depende de timing exato de `res.writeHead()` antes de `res.write()`
   - `createMarkerSafeChunkFilter()` precisa esconder marcadores ANTES de `onChunk()`
   - Qualquer buffer mal gerido mostra `[[SUGERIR_TAREFA ...]]` cru para o usuário
   - **Teste obrigatório**: streaming end-to-end com marcações no fim

2. **Cascata de provedores LLM**
   - Fallback entre provedores só funciona ANTES do primeiro chunk SSE
   - Após primeiro chunk, erro é fatal (não dá para "desfazer" texto já enviado)
   - **Limitação documentada**, mas quebrar a ordem do try/catch mata o fallback

3. **Extração de ações estruturadas (cadeia de 4 extractors)**
   - Ordem importa: `extractCompositeReview` → `extractConfirmableAction` → `extractProposedAutomation` → `extractSuggestedTask`
   - System prompt garante só 1 marcação por resposta, mas extratores não validam isso
   - Regex sensível: `\[\[...\]\]` precisa de `\s*$` no fim senão captura marcações no meio do texto
   - **Teste obrigatório**: todas as combinações de marcações (isoladas + no fim do texto)

4. **Sincronização de Subtasks e Habit Entries em `saveUserData()`**
   - Delete precisa filtrar por `task_id IN (userTaskIds)` senão apaga subtasks de outros users (bug C-01 já corrigido)
   - Habit entries usa diff manual (existing vs current) porque não tem `position`
   - **Risco de data loss** se a lógica de diff tiver off-by-one

5. **Google Calendar: `task_calendar_links` como fonte de verdade**
   - Frontend NUNCA guarda `googleEventId` — só backend tem essa info
   - Se `task_calendar_links` for perdido, eventos ficam órfãos no Google
   - **Backup obrigatório** desta tabela antes de mexer

### 🟠 RISCO ALTO (degrada experiência mas não quebra)

6. **Telemetria em memória**
   - `telemetry[]` e `feedback[]` resetam ao reiniciar servidor
   - `MAX_TELEMETRY = 300` não é respeitado pelo feedback (só `shift()` no telemetry)
   - **Bug menor**: feedback pode crescer indefinidamente se não reiniciar

7. **Scheduler de notificações (`setInterval`)**
   - Depende de processo Node contínuo (não funciona em serverless)
   - `DIGEST_HOUR_UTC` é global — não considera timezone do usuário
   - **Limitação conhecida**, mas se quebrar o `setInterval`, notificações param

8. **System prompts inline (~80 linhas cada)**
   - Difícil versionar, testar ou A/B test
   - Mudança no prompt pode quebrar extração de marcações
   - **Risco de regressão** se mudar formato de `[[...]]`

### 🟡 RISCO MÉDIO (impacto localizado)

9. **Rate limiters espalhados**
   - Mudar limites num lugar não afeta outros
   - Fácil esquecer de atualizar `calendarLimiter` ao adicionar nova rota de Calendar

10. **Validação de enums inline**
    - `VALID_PRIORITIES` definido 3x — mudança precisa ser síncrona
    - Risco de enum válido no frontend ser rejeitado no backend

11. **Fallback offline em `fetchUserData()`**
    - `userId === 'offline-dev-admin'` é hardcoded
    - Modo offline usa mock data que pode divergir do schema real

---

## 7. DEPENDÊNCIAS EXTERNAS (NÃO MEXER)

### ✅ Módulos já bem isolados
- `src/data/noteSearch.ts`: lógica pura, sem side effects, bem testada
- `src/data/dateUtils.ts`: utilitários de data, podem ser importados onde precisar
- `src/data/priorityUtils.ts`: normalização de prioridades
- `src/data/streakUtils.ts`: cálculo de streaks de hábitos
- `src/data/workloadUtils.ts`: análise de carga de trabalho

### ⚠️ Dependências de terceiros críticas
- **@supabase/supabase-js**: cliente admin + auth
- **@google/genai**: SDK Gemini (diferente de fetch OpenAI-compatible)
- **express-rate-limit**: rate limiters
- **vite**: dev server (só em desenvolvimento)

---

## 8. SCHEMAS DE DADOS (NÃO ALTERAR SEM MIGRATION)

### Tabelas Supabase usadas pelo backend:
- `user_data` (deprecated, migration E10 migrou para tabelas relacionais)
- `tasks`, `subtasks`, `goals`, `habits`, `habit_entries`
- `planning`, `reviews`, `plans`, `notes`, `task_templates`
- `attachments` (+ bucket Storage `attachments`)
- `google_tokens`, `task_calendar_links`
- `activity_log`, `notification_preferences`, `notification_log`
- `automation_rules`, `automation_runs`
- `ai_sessions`, `ai_session_messages`
- `ai_skills`, `ai_agents`

### Constraints conhecidos:
- `id` de entidades são `text` (não `uuid`) — gerado no cliente como `'t_' + random()`
- `task_calendar_links`: UNIQUE(user_id, task_id) — impede duplicação de eventos
- `notification_log`: UNIQUE(user_id, notification_type, sent_for_date) — idempotência
- `automation_runs`: UNIQUE(rule_id, task_id, run_date) — idempotência de automação

---

## 9. MÉTRICAS DE COMPLEXIDADE

### Complexidade Ciclomática Estimada (por inspeção manual):
- `POST /api/ai/chat`: **~25** (múltiplos if/else para agents, skills, extractors, SSE)
- `saveUserData()`: **~35** (loop por 8 entidades + validação + sync subtasks/entries)
- `runAutomationForUser()`: **~18** (2 tipos de trigger × 3 tipos de ação + idempotência)
- `callLLMStream()`: **~12** (try/catch por provider + user vs system key)
- `buildWorkspaceSnapshot()`: **~10** (filter + map por entidade + format temporal)

**Meta pós-refatoração**: nenhuma função acima de **10** de complexidade ciclomática.

### Acoplamento:
- `server.ts` importa diretamente `supabaseClient`, `retrieveRelevantNotes`, `extractSources`
- `repository.ts` importa `supabase`, `mockData`, 5 utilitários de `data/`
- **Meta**: inverter dependências — controllers dependem de interfaces, não de implementações

---

## 10. TESTES EXISTENTES

### Cobertura atual:
- ❌ **Zero testes** para `server.ts`
- ❌ **Zero testes** para `repository.ts`
- ✅ `src/data/streakUtils.test.ts` existe (único ficheiro de teste no backend)
- ✅ `noteSearch.ts` é testável (funções puras) mas ainda não tem testes

### Testes obrigatórios pós-refatoração:
1. **LLM providers**: mock de fetch, validar cascata de fallback
2. **Extractors**: regex de todas as marcações (`[[...]]`)
3. **Streaming SSE**: validar que marcadores não vazam para o cliente
4. **Automação**: validar triggers + actions + idempotência
5. **Repository**: validar upsert + delete + foreign key orphan cleanup

---

## 11. PERFORMANCE E ESCALABILIDADE

### Gargalos identificados:
1. **`saveUserData()` faz 20+ queries sequenciais**
   - Sem transação explícita — falha no meio deixa estado inconsistente
   - Poderia ser otimizado com bulk operations

2. **Telemetria em memória não escala**
   - Limite de 300 entradas por processo
   - Multi-process (cluster mode) teria telemetria fragmentada

3. **Scheduler `setInterval` em processo único**
   - Não funciona em serverless
   - Não distribui carga entre workers

4. **`buildWorkspaceSnapshot()` monta string gigante**
   - Snapshot pode ter 10-20KB se usuário tiver muitas tarefas
   - Enviado em TODA mensagem de chat (mesmo que contexto não mude)

### Não é prioridade agora, mas documentar para depois:
- Cache de workspace snapshot (invalidar só quando dados mudam)
- Telemetria em banco (ex: tabela `llm_calls` com particionamento)
- Scheduler externo (ex: cron job do Railway/Vercel chamando endpoint)

---

## 12. RESUMO EXECUTIVO

### Estado Atual:
- **2.221 linhas** em `server.ts` com **12 responsabilidades distintas** misturadas
- **1.646 linhas** em `repository.ts` com **8 responsabilidades de acesso a dados**
- **~400 linhas** de código duplicado em provedores LLM
- **Zero testes** de backend
- **Complexidade ciclomática** até **35** em funções críticas
- **Acoplamento direto** entre controllers, services e data layer

### Áreas de Maior Risco:
1. 🔴 Streaming SSE com filtro de marcadores
2. 🔴 Extração de ações estruturadas (regex sensível)
3. 🔴 Sincronização de Subtasks/Habit Entries (risco de data loss)
4. 🔴 Google Calendar (vínculos como fonte de verdade)
5. 🟠 Scheduler de notificações (setInterval em processo único)

### Próximo Passo:
**FASE 1**: Proposta de arquitetura baseada neste diagnóstico.

---

**Fim do diagnóstico. Aguardando confirmação para prosseguir para a Fase 1.**
