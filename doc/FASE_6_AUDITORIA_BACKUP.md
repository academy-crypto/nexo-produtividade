# FASE 6 — AUDITORIA CONTRA BACKUP

**Data:** 2026-08-03  
**Fonte:** `C:\Dev\Produtividade\Beckup\src\data\repository.ts` (1,646 linhas)

---

## 🔍 FUNÇÕES ENCONTRADAS NO BACKUP

### ✅ Funções JÁ MIGRADAS (16 funções)

1. ✅ `lsGet` → preferences.repository.ts
2. ✅ `lsSet` → preferences.repository.ts
3. ✅ `fetchUserData` → core.repository.ts
4. ✅ `initUserData` → core.repository.ts
5. ✅ `saveUserData` → core.repository.ts
6. ✅ `fetchAttachments` → attachments.repository.ts
7. ✅ `uploadAttachment` → attachments.repository.ts
8. ✅ `deleteAttachmentFile` → attachments.repository.ts
9. ✅ `unlinkAttachment` → attachments.repository.ts
10. ✅ `getAttachmentSignedUrl` → attachments.repository.ts
11. ✅ `fetchActivityLog` → activity.repository.ts
12. ✅ `logActivity` → activity.repository.ts
13. ✅ `fetchAutomationRules` → automations.repository.ts
14. ✅ `createAutomationRule` → automations.repository.ts
15. ✅ `updateAutomationRuleEnabled` → automations.repository.ts
16. ✅ `deleteAutomationRule` → automations.repository.ts
17. ✅ `recordAutomationRun` → automations.repository.ts
18. ✅ `hasAutomationRunToday` → automations.repository.ts
19. ✅ `fetchAutomationRuns` → automations.repository.ts
20. ✅ `fetchNotificationPreferences` → automations.repository.ts
21. ✅ `saveNotificationPreferences` → automations.repository.ts
22. ✅ `fetchRecentPlanningEntries` → core.repository.ts

---

### ❌ FUNÇÕES NÃO MIGRADAS (16 funções + 3 constantes)

#### Grupo 1: Account Management (2 funções)
1. ❌ `changePassword(newPassword: string)` — Line 1122
2. ❌ `deleteAccount()` — Line 1135

**Localização no backup:** Lines 1122-1150  
**Status:** Stubs criados mas com assinatura errada  
**Ação:** Ler implementação real e migrar

---

#### Grupo 2: Google Calendar Integration (5 funções + 2 interfaces)
3. ❌ `saveGoogleRefreshToken(accessToken, refreshToken)` — Line 1171
4. ❌ `syncTaskToGoogleCalendar(task: {...})` — Line 1201
5. ❌ `deleteTaskFromGoogleCalendar(taskId: string)` — Line 1240
6. ❌ `fetchCalendarSyncStatus(taskIds: string[])` — Line 1270
7. ❌ `fetchGoogleCalendarEvents(days = 14)` — Line 1305
8. ❌ `interface CalendarLinkStatus` — Line 1258
9. ❌ `interface GoogleCalendarEvent` — Line 1291

**Localização no backup:** Lines 1171-1320  
**Status:** Stubs criados mas não implementados  
**Ação:** Ler implementações reais e migrar para calendar.repository.ts

---

#### Grupo 3: AI Conversations (2 funções)
10. ❌ `fetchAIConversation(userId: string)` — Line 1326
11. ❌ `saveAIConversation(userId: string, messages: any[])` — Line 1343

**Localização no backup:** Lines 1326-1355  
**Status:** Não migrado  
**Ação:** Migrar para ai-conversations.repository.ts

---

#### Grupo 4: Preferences Object & Skills (2 constantes)
12. ❌ `export const prefs = {...}` — Line 1363
13. ❌ `export const NATIVE_SKILLS: AISkill[]` — Line 1449
14. ❌ `export const PRESET_AGENTS: AIAgent[]` — Line 1507

**Localização no backup:** Lines 1363-1540  
**Status:** prefs parcialmente implementado, NATIVE_SKILLS stub vazio  
**Ação:** Completar prefs object + migrar NATIVE_SKILLS e PRESET_AGENTS

---

#### Grupo 5: AI Sessions (4 funções)
15. ❌ `fetchAISessions(userId: string)` — Line 1546
16. ❌ `createAISession(userId, title, model?)` — Line 1579
17. ❌ `updateAISession(sessionId, updates)` — Line 1618
18. ❌ `deleteAISession(sessionId, userId)` — Line 1640

**Localização no backup:** Lines 1546-1648  
**Status:** Não migrado  
**Ação:** Migrar para ai-sessions.repository.ts

---

#### Grupo 6: AI Session Messages (2 funções)
19. ❌ `fetchAISessionMessages(sessionId: string)` — Line 1651
20. ❌ `saveAISessionMessage(message: AISessionMessage)` — Line 1679

**Localização no backup:** Lines 1651-1698  
**Status:** Não migrado  
**Ação:** Migrar para ai-sessions.repository.ts

---

#### Grupo 7: AI Agents (3 funções)
21. ❌ `fetchAIAgents(userId: string)` — Line 1701
22. ❌ `createAIAgent(userId, agentData)` — Line 1739
23. ❌ `deleteAIAgent(agentId, userId)` — Line 1776

**Localização no backup:** Lines 1701-1783  
**Status:** Não migrado  
**Ação:** Migrar para ai-agents.repository.ts

---

#### Grupo 8: AI Activity Log (2 funções)
24. ❌ `fetchAIActivityLog(userId: string)` — Line 1785
25. ❌ `logAIActivity(...)` — Line 1814

**Localização no backup:** Lines 1785-1830+  
**Status:** Não migrado  
**Ação:** Migrar para ai-activity.repository.ts

---

## 📊 ESTATÍSTICAS

| Categoria | Migradas | Não Migradas | Total | % Completo |
|-----------|----------|--------------|-------|------------|
| **Core** | 3 | 0 | 3 | 100% ✅ |
| **Preferences** | 2 | 1 (prefs completo) | 3 | 67% 🚧 |
| **Activity** | 2 | 0 | 2 | 100% ✅ |
| **Attachments** | 5 | 0 | 5 | 100% ✅ |
| **Automations** | 8 | 0 | 8 | 100% ✅ |
| **Account** | 0 | 2 | 2 | 0% ❌ |
| **Calendar** | 0 | 5 | 5 | 0% ❌ |
| **AI Conversations** | 0 | 2 | 2 | 0% ❌ |
| **AI Sessions** | 0 | 6 | 6 | 0% ❌ |
| **AI Agents** | 0 | 3 | 3 | 0% ❌ |
| **AI Activity** | 0 | 2 | 2 | 0% ❌ |
| **Skills/Constants** | 0 | 2 | 2 | 0% ❌ |
| **TOTAL** | **20** | **23** | **43** | **47%** |

---

## 🎯 FUNÇÕES CRÍTICAS FALTANDO

### Alta Prioridade (usadas no código)
1. **prefs object** — Parcialmente implementado (faltam alguns métodos)
2. **changePassword** — Stub incorreto
3. **deleteAccount** — Stub incorreto
4. **NATIVE_SKILLS** — Array vazio (deveria ter skills reais)
5. **Calendar functions** — Todas stubbed (implementações reais existem!)

### Média Prioridade (podem ser usadas)
6. **AI Sessions** — 6 funções (workspace page pode usar)
7. **AI Agents** — 3 funções (workspace page pode usar)
8. **AI Conversations** — 2 funções (chat pode usar)

### Baixa Prioridade (não usadas atualmente?)
9. **AI Activity Log** — 2 funções
10. **PRESET_AGENTS** — Constante

---

## 📝 PLANO DE AÇÃO

### Prioridade 1: Completar Stubs com Implementações Reais

#### 1.1 Account Management
**Ficheiro:** `account.repository.ts` (novo)
- Migrar `changePassword()` real (line 1122)
- Migrar `deleteAccount()` real (line 1135)
- **Tempo estimado:** 10 min

#### 1.2 Google Calendar
**Ficheiro:** Substituir `calendar-stubs.repository.ts` por `calendar.repository.ts`
- Migrar `saveGoogleRefreshToken()` (line 1171)
- Migrar `syncTaskToGoogleCalendar()` (line 1201)
- Migrar `deleteTaskFromGoogleCalendar()` (line 1240)
- Migrar `fetchCalendarSyncStatus()` (line 1270)
- Migrar `fetchGoogleCalendarEvents()` (line 1305)
- Migrar interfaces `CalendarLinkStatus` e `GoogleCalendarEvent`
- **Tempo estimado:** 20 min

#### 1.3 Preferences Object Completo
**Ficheiro:** `preferences.repository.ts` (atualizar)
- Comparar prefs atual vs backup (line 1363)
- Adicionar métodos faltando
- **Tempo estimado:** 10 min

#### 1.4 NATIVE_SKILLS
**Ficheiro:** `ai-skills.repository.ts` (novo) ou constants
- Migrar array NATIVE_SKILLS (line 1449)
- Migrar array PRESET_AGENTS (line 1507)
- **Tempo estimado:** 5 min

---

### Prioridade 2: Criar Repositórios AI (se usados)

#### 2.1 AI Sessions
**Ficheiro:** `ai-sessions.repository.ts` (novo)
- 6 funções (fetch, create, update, delete, fetchMessages, saveMessage)
- **Tempo estimado:** 15 min

#### 2.2 AI Agents
**Ficheiro:** `ai-agents.repository.ts` (novo)
- 3 funções (fetch, create, delete)
- **Tempo estimado:** 10 min

#### 2.3 AI Conversations
**Ficheiro:** `ai-conversations.repository.ts` (novo)
- 2 funções (fetch, save)
- **Tempo estimado:** 5 min

#### 2.4 AI Activity
**Ficheiro:** `ai-activity.repository.ts` (novo)
- 2 funções (fetch, log)
- **Tempo estimado:** 5 min

---

## 🚀 ROADMAP DE CORREÇÃO

### Fase 6.1 — Completar Implementações Críticas (~45 min)
1. ✅ Ler implementations do backup
2. ⏳ Criar `account.repository.ts` com changePassword/deleteAccount reais
3. ⏳ Substituir stubs por implementações reais em calendar
4. ⏳ Completar prefs object
5. ⏳ Migrar NATIVE_SKILLS e PRESET_AGENTS

### Fase 6.2 — Repositórios AI (~35 min)
6. ⏳ Criar `ai-sessions.repository.ts`
7. ⏳ Criar `ai-agents.repository.ts`
8. ⏳ Criar `ai-conversations.repository.ts`
9. ⏳ Criar `ai-activity.repository.ts`

### Fase 6.3 — Atualizar Barrel (~5 min)
10. ⏳ Atualizar exports em repository.ts
11. ⏳ Remover stubs obsoletos

### Fase 6.4 — Validação Final (~15 min)
12. ⏳ Compilação TypeScript (0 erros)
13. ⏳ Smoke test no browser
14. ⏳ Documentação final

**Tempo total estimado:** ~100 minutos (1h40min)

---

## 🎯 COMPARAÇÃO: ATUAL VS BACKUP

| Aspecto | Atual | Backup | Cobertura |
|---------|-------|--------|-----------|
| **Linhas totais** | ~1,515 | 1,646 | 92% |
| **Funções exportadas** | 20 | 43 | 47% |
| **Repositórios criados** | 7 | — | — |
| **Stubs** | 8 | 0 | — |
| **Implementações reais** | 20 | 43 | 47% |

---

## ✅ PRÓXIMA AÇÃO

**Opção 1 (Recomendada):** Completar Fase 6.1 (~45 min)
- Migrar implementations reais de Account + Calendar
- Completar prefs object
- Migrar NATIVE_SKILLS

**Opção 2:** Criar apenas repositórios AI essenciais
- Se AI Workspace está sendo usado

**Opção 3:** Prosseguir para Fase 7 (Cleanup)
- Deixar funções AI para depois se não forem críticas

**Recomendação:** Fazer Fase 6.1 primeiro (Account + Calendar são usados!)

---

**Última atualização:** 2026-08-03  
**Status:** Auditoria completa — 23 funções faltando identificadas
