# FASE 6 — PROPOSTA: MODULARIZAÇÃO DE REPOSITORIES

**Data:** 2026-08-03  
**Status:** 📋 PROPOSTA (aguardando aprovação)

---

## 🎯 OBJETIVO DA FASE 6

Extrair o monólito `src/data/repository.ts` (1,646 linhas) em **repositórios modulares por domínio**, seguindo o princípio de Responsabilidade Única (SRP).

**Alvo:** Backend (`server.ts` já modularizado nas Fases 3-5)  
**Escopo:** Frontend data layer (`src/data/repository.ts`)

---

## 📊 ANÁLISE DO FICHEIRO ATUAL

### Estrutura de `src/data/repository.ts`

```typescript
// 1,646 linhas divididas em:

// ═══ Core Functions (main) ═══
fetchUserData()         // ~300 linhas - Busca TUDO do Supabase
saveUserData()          // ~600 linhas - Salva TUDO no Supabase
initUserData()          // ~10 linhas - Inicialização vazia

// ═══ Attachments (Fase 5.2) ═══
fetchAttachments()      // ~20 linhas
uploadAttachment()      // ~60 linhas
deleteAttachmentFile()  // ~20 linhas
unlinkAttachment()      // ~15 linhas
getAttachmentSignedUrl() // ~15 linhas

// ═══ Activity Log (Fase 3.1) ═══
fetchActivityLog()      // ~40 linhas
logActivity()           // ~30 linhas

// ═══ AI Sessions (Módulo IA) ═══
fetchAISessions()       // ~30 linhas
createAISession()       // ~25 linhas
updateAISession()       // ~20 linhas
deleteAISession()       // ~15 linhas
addAIMessage()          // ~25 linhas
updateAIMessage()       // ~15 linhas

// ═══ AI Skills/Agents (Módulo IA) ═══
fetchAISkills()         // ~20 linhas
createAISkill()         // ~20 linhas
updateAISkill()         // ~15 linhas
deleteAISkill()         // ~10 linhas
fetchAIAgents()         // ~20 linhas
createAIAgent()         // ~20 linhas
updateAIAgent()         // ~15 linhas
deleteAIAgent()         // ~10 linhas

// ═══ AI Activity (Módulo IA) ═══
fetchAIActivity()       // ~25 linhas
logAIActivity()         // ~20 linhas

// ═══ Automations (Fase 4.3) ═══
fetchAutomations()      // ~20 linhas
saveAutomation()        // ~25 linhas
deleteAutomation()      // ~15 linhas
fetchNotificationPrefs()// ~15 linhas
saveNotificationPrefs() // ~20 linhas

// ═══ LocalStorage helpers ═══
lsGet(), lsSet()        // ~20 linhas
getAISettings(), setAISettings() // ~15 linhas
```

**Domínios identificados:**
1. **Core** (tasks, goals, habits, planning, reviews, plans, notes, templates)
2. **Attachments** (anexos e Storage)
3. **Activity** (histórico/auditoria)
4. **AI** (sessions, messages, skills, agents, activity)
5. **Automations** (regras + notificações)
6. **Preferences** (localStorage UI settings)

---

## 🏗️ ARQUITETURA PROPOSTA

### Estrutura de Diretórios

```
src/data/
├── repositories/
│   ├── base.repository.ts          (~80 linhas)  — Interface + helpers
│   ├── core.repository.ts          (~900 linhas) — Tasks/Goals/Habits/etc
│   ├── attachments.repository.ts   (~150 linhas) — Anexos + Storage
│   ├── activity.repository.ts      (~80 linhas)  — Activity log
│   ├── ai.repository.ts            (~200 linhas) — Sessions/Messages
│   ├── ai-skills.repository.ts     (~100 linhas) — Skills + Agents
│   ├── automations.repository.ts   (~100 linhas) — Automations + Prefs
│   └── preferences.repository.ts   (~50 linhas)  — LocalStorage helpers
│
├── repository.ts                   (~50 linhas)  — Barrel exports (compatibilidade)
├── mockData.ts                     (unchanged)
├── priorityUtils.ts                (unchanged)
└── dateUtils.ts                    (unchanged)
```

**Total estimado:** ~1,710 linhas em 8 ficheiros (vs 1,646 no monólito)

**Nota:** Aumento de ~60 linhas devido a:
- Imports duplicados em cada repositório
- Interfaces e tipos reutilizados
- Separação clara justifica overhead

---

## 📦 DETALHAMENTO DOS REPOSITÓRIOS

### 1. `base.repository.ts` (~80 linhas)

**Responsabilidade:** Interface base + helpers compartilhados

```typescript
// Interface comum para todos os repositories
export interface IRepository {
  // Métodos base se necessário
}

// Helper para tratamento de erros consistente
export function handleRepositoryError(
  error: any,
  operation: string
): void {
  console.error(`[repository] ${operation} error:`, error);
  throw new Error(`${operation} failed: ${error.message}`);
}

// Helper para validação de userId
export function validateUserId(userId: string): void {
  if (!userId || userId === 'offline-dev-admin') {
    throw new Error('Invalid user ID');
  }
}

// Re-export de helpers existentes
export { lsGet, lsSet } from '../utils/localStorage';
```

---

### 2. `core.repository.ts` (~900 linhas)

**Responsabilidade:** CRUD de entidades principais (tasks, goals, habits, planning, reviews, plans, notes, templates)

```typescript
import { supabase } from '../../supabaseClient';
import type { 
  Task, Goal, Habit, DailyPlanning, 
  WeeklyReview, Plan, Note, TaskTemplate, 
  UserAppData 
} from '../../types';

/**
 * Busca todos os dados principais do utilizador (modo anterior).
 * Mantido para compatibilidade; em produção real, quebraria em
 * fetchTasks(), fetchGoals(), etc. (queries sob demanda).
 */
export async function fetchUserData(
  userId: string
): Promise<UserAppData | null> {
  // Lógica atual (linhas 103-330 de repository.ts)
  // ...
}

/** Salva todos os dados principais (sync completo). */
export async function saveUserData(
  userId: string,
  data: UserAppData
): Promise<void> {
  // Lógica atual (linhas 348-700 de repository.ts)
  // ...
}

/** No-op para compatibilidade (relational tables). */
export async function initUserData(userId: string): Promise<void> {
  return Promise.resolve();
}

// ═══ Futuras melhorias (não nesta fase) ═══
// export async function fetchTasks(userId: string): Promise<Task[]>
// export async function saveTask(userId: string, task: Task): Promise<void>
// export async function deleteTask(userId: string, taskId: string): Promise<void>
// ... (queries granulares por entidade)
```

**Conteúdo:**
- `fetchUserData()` — Lines 103-330 do original
- `saveUserData()` — Lines 348-700 do original
- `initUserData()` — Line 345 do original
- Mappers de dados (Goals, Tasks, Habits, Planning, Reviews, Plans, Notes, Templates)

---

### 3. `attachments.repository.ts` (~150 linhas)

**Responsabilidade:** Gestão de anexos e Storage (Fase 5.2)

```typescript
import { supabase } from '../../supabaseClient';
import type { Attachment } from '../../types';

const ATTACHMENTS_BUCKET = 'attachments';

/** Busca todos os anexos do utilizador. */
export async function fetchAttachments(
  userId: string
): Promise<Attachment[]> {
  // Lines 715-740 do original
}

/** Upload de ficheiro + metadados. */
export async function uploadAttachment(
  userId: string,
  file: File,
  linked: { taskId?: string; noteId?: string; goalId?: string }
): Promise<Attachment | null> {
  // Lines 749-810 do original
}

/** Remove ficheiro do Storage + metadados. */
export async function deleteAttachmentFile(
  attachment: Attachment
): Promise<boolean> {
  // Lines 813-825 do original
}

/** Desvincula anexo sem apagar ficheiro. */
export async function unlinkAttachment(
  attachmentId: string
): Promise<boolean> {
  // Lines 832-843 do original
}

/** Gera URL assinada temporária (60 min). */
export async function getAttachmentSignedUrl(
  filePath: string
): Promise<string | null> {
  // Lines 846-857 do original
}
```

---

### 4. `activity.repository.ts` (~80 linhas)

**Responsabilidade:** Activity log / histórico de auditoria (Fase 3.1)

```typescript
import { supabase } from '../../supabaseClient';
import type { 
  ActivityLogEntry, 
  ActivityEntityType, 
  ActivityAction 
} from '../../types';

/**
 * Busca últimas entradas do histórico (paginação).
 * `cursor` = createdAt da última entrada carregada.
 */
export async function fetchActivityLog(
  userId: string,
  limit: number = 50,
  cursor?: string
): Promise<ActivityLogEntry[]> {
  // Lines 878-920 do original
}

/** Regista uma nova ação no histórico. */
export async function logActivity(
  userId: string,
  entityType: ActivityEntityType,
  action: ActivityAction,
  entityId: string,
  entityTitle: string,
  metadata?: Record<string, any>
): Promise<void> {
  // Lines 930-955 do original
}
```

---

### 5. `ai.repository.ts` (~200 linhas)

**Responsabilidade:** AI Sessions + Messages (Módulo IA Assistente)

```typescript
import { supabase } from '../../supabaseClient';
import type { AISession, AISessionMessage } from '../../types';

// ═══ Sessions ═══

export async function fetchAISessions(
  userId: string
): Promise<AISession[]> {
  // Lines 975-1015 do original
}

export async function createAISession(
  userId: string,
  title: string,
  model?: string
): Promise<AISession | null> {
  // Lines 1025-1060 do original
}

export async function updateAISession(
  sessionId: string,
  updates: Partial<AISession>
): Promise<boolean> {
  // Lines 1070-1090 do original
}

export async function deleteAISession(
  sessionId: string
): Promise<boolean> {
  // Lines 1095-1110 do original
}

// ═══ Messages ═══

export async function addAIMessage(
  sessionId: string,
  message: Omit<AISessionMessage, 'id' | 'createdAt'>
): Promise<AISessionMessage | null> {
  // Lines 1120-1155 do original
}

export async function updateAIMessage(
  messageId: string,
  updates: Partial<AISessionMessage>
): Promise<boolean> {
  // Lines 1165-1185 do original
}
```

---

### 6. `ai-skills.repository.ts` (~100 linhas)

**Responsabilidade:** AI Skills + Agents (Módulo IA Assistente)

```typescript
import { supabase } from '../../supabaseClient';
import type { AISkill, AIAgent } from '../../types';

// ═══ Skills ═══

export async function fetchAISkills(
  userId: string
): Promise<AISkill[]> {
  // Lines 1200-1230 do original
}

export async function createAISkill(
  userId: string,
  skill: Omit<AISkill, 'id' | 'createdAt' | 'updatedAt'>
): Promise<AISkill | null> {
  // Lines 1240-1270 do original
}

export async function updateAISkill(
  skillId: string,
  updates: Partial<AISkill>
): Promise<boolean> {
  // Lines 1280-1300 do original
}

export async function deleteAISkill(
  skillId: string
): Promise<boolean> {
  // Lines 1305-1320 do original
}

// ═══ Agents ═══

export async function fetchAIAgents(
  userId: string
): Promise<AIAgent[]> {
  // Similar structure to Skills
}

export async function createAIAgent(...): Promise<AIAgent | null>
export async function updateAIAgent(...): Promise<boolean>
export async function deleteAIAgent(...): Promise<boolean>
```

---

### 7. `automations.repository.ts` (~100 linhas)

**Responsabilidade:** Regras de automação + Preferências de notificação (Fase 4.3)

```typescript
import { supabase } from '../../supabaseClient';
import type { 
  AutomationRule, 
  NotificationPreferences 
} from '../../types';

// ═══ Automations ═══

export async function fetchAutomations(
  userId: string
): Promise<AutomationRule[]> {
  // Lines 1400-1430 do original
}

export async function saveAutomation(
  userId: string,
  rule: AutomationRule
): Promise<boolean> {
  // Lines 1440-1470 do original
}

export async function deleteAutomation(
  ruleId: string
): Promise<boolean> {
  // Lines 1475-1490 do original
}

// ═══ Notification Preferences ═══

export async function fetchNotificationPrefs(
  userId: string
): Promise<NotificationPreferences | null> {
  // Lines 1500-1525 do original
}

export async function saveNotificationPrefs(
  userId: string,
  prefs: NotificationPreferences
): Promise<boolean> {
  // Lines 1535-1560 do original
}
```

---

### 8. `preferences.repository.ts` (~50 linhas)

**Responsabilidade:** LocalStorage UI preferences (não sincronizadas)

```typescript
/**
 * Preferências de UI armazenadas localmente (não sincronizadas com Supabase).
 */

const LS_PREFIX = 'orga_app_';

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${LS_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
  } catch (e) {
    console.error(`[preferences] localStorage.setItem failed for key "${key}"`, e);
  }
}

// ═══ AI Settings (localStorage) ═══

import type { AISettings } from '../../types';

export function getAISettings(): AISettings {
  // Lines 1580-1595 do original
}

export function setAISettings(settings: Partial<AISettings>): void {
  // Lines 1600-1610 do original
}
```

---

### 9. `repository.ts` (barrel — ~50 linhas)

**Responsabilidade:** Re-exports para compatibilidade (evita breaking changes)

```typescript
/**
 * src/data/repository.ts
 *
 * Barrel file mantido para compatibilidade com código existente.
 * Componentes que já importam de './data/repository' continuam funcionando.
 */

// Core (main entities)
export {
  fetchUserData,
  saveUserData,
  initUserData,
  type UserAppData
} from './repositories/core.repository';

// Attachments
export {
  fetchAttachments,
  uploadAttachment,
  deleteAttachmentFile,
  unlinkAttachment,
  getAttachmentSignedUrl
} from './repositories/attachments.repository';

// Activity Log
export {
  fetchActivityLog,
  logActivity
} from './repositories/activity.repository';

// AI Sessions & Messages
export {
  fetchAISessions,
  createAISession,
  updateAISession,
  deleteAISession,
  addAIMessage,
  updateAIMessage
} from './repositories/ai.repository';

// AI Skills & Agents
export {
  fetchAISkills,
  createAISkill,
  updateAISkill,
  deleteAISkill,
  fetchAIAgents,
  createAIAgent,
  updateAIAgent,
  deleteAIAgent
} from './repositories/ai-skills.repository';

// Automations
export {
  fetchAutomations,
  saveAutomation,
  deleteAutomation,
  fetchNotificationPrefs,
  saveNotificationPrefs
} from './repositories/automations.repository';

// Preferences (localStorage)
export {
  lsGet,
  lsSet,
  getAISettings,
  setAISettings
} from './repositories/preferences.repository';
```

---

## ✅ BENEFÍCIOS DA MODULARIZAÇÃO

### 1. **Single Responsibility Principle**
Cada repositório tem uma responsabilidade clara:
- `core.repository.ts` → Entidades principais
- `attachments.repository.ts` → Storage
- `activity.repository.ts` → Auditoria
- `ai.repository.ts` → IA (sessões)
- Etc.

### 2. **Facilita Testes**
```typescript
// Antes: mock de repository.ts inteiro (1,646 linhas)
// Depois: mock apenas do repositório necessário
import { fetchTasks } from './repositories/core.repository';

// Mock isolado
vi.mock('./repositories/core.repository', () => ({
  fetchTasks: vi.fn().mockResolvedValue([...])
}));
```

### 3. **Reduz Conflitos de Merge**
- Times diferentes podem trabalhar em repositórios diferentes
- Menos conflitos em `repository.ts` gigante

### 4. **Performance de IDE**
- TypeScript analisa ficheiros menores mais rápido
- IntelliSense mais responsivo

### 5. **Clareza de Imports**
```typescript
// Antes (não fica claro o que vem de onde)
import { fetchUserData, uploadAttachment, logActivity } from './data/repository';

// Depois (clareza total)
import { fetchUserData } from './data/repositories/core.repository';
import { uploadAttachment } from './data/repositories/attachments.repository';
import { logActivity } from './data/repositories/activity.repository';

// Ou (compatibilidade via barrel)
import { fetchUserData, uploadAttachment, logActivity } from './data/repository';
```

### 6. **Code Splitting (futuro)**
- Lazy loading de repositórios não usados
- Bundle size otimizado

---

## 🚧 ESTRATÉGIA DE MIGRAÇÃO

### Passo 1 — Criar estrutura
1. Criar diretório `src/data/repositories/`
2. Criar 8 ficheiros vazios com esqueleto básico

### Passo 2 — Extrair por domínio
1. `base.repository.ts` — Interfaces + helpers
2. `preferences.repository.ts` — LocalStorage (mais simples)
3. `activity.repository.ts` — Activity log
4. `attachments.repository.ts` — Storage
5. `automations.repository.ts` — Automations + Prefs
6. `ai-skills.repository.ts` — Skills + Agents
7. `ai.repository.ts` — Sessions + Messages
8. `core.repository.ts` — Entidades principais (maior, por último)

### Passo 3 — Criar barrel
1. Criar `repository.ts` com re-exports
2. Manter imports existentes funcionando (zero breaking changes)

### Passo 4 — Validar
1. Compilação TypeScript (`npx tsc --noEmit`)
2. Testes (se existirem)
3. Smoke test no browser

---

## ⚠️ COMPATIBILIDADE GARANTIDA

### Imports Existentes Continuam Funcionando

```typescript
// ✅ Código existente (não precisa mudar)
import { fetchUserData, saveUserData } from './data/repository';

// ✅ Novo código (mais explícito, opcional)
import { fetchUserData } from './data/repositories/core.repository';
```

**Motivo:** O ficheiro `repository.ts` vira um **barrel** (re-exports), mantendo 100% de compatibilidade.

### Zero Breaking Changes

- Todos os imports existentes funcionam
- Assinaturas de funções iguais
- Comportamento idêntico
- Apenas organização interna muda

---

## 📊 MÉTRICAS ESPERADAS

| Métrica | Antes | Depois | Melhoria |
|---------|-------|--------|----------|
| **Ficheiros** | 1 | 9 | Modularização |
| **Maior ficheiro** | 1,646 linhas | ~900 linhas | -45% |
| **Linhas/ficheiro médio** | 1,646 | ~190 | -88% |
| **Responsabilidades/ficheiro** | 8 | 1 | -88% |
| **Testabilidade** | Baixa | Alta | ✅ |
| **Manutenibilidade** | Baixa | Alta | ✅ |

---

## 🎯 OBJETIVOS DA FASE 6

- [x] Analisar `repository.ts` (1,646 linhas)
- [ ] Criar 8 repositórios modulares (~1,710 linhas)
- [ ] Criar barrel (`repository.ts`) com re-exports
- [ ] Manter 100% compatibilidade (zero breaking changes)
- [ ] Validar compilação TypeScript
- [ ] Smoke test no browser

**Tempo estimado:** ~3 horas

---

## 📝 NOTAS TÉCNICAS

### Offline Mode Preservado
```typescript
// Mantido em cada repositório que precisa
if (userId === 'offline-dev-admin') {
  // LocalStorage fallback
}
```

### Error Handling Consistente
```typescript
// Padrão aplicado em todos os repositórios
try {
  // Supabase operation
} catch (err) {
  console.error(`[repository-name] operation error:`, err);
  throw err; // ou return null, dependendo da operação
}
```

### Imports Supabase
```typescript
// Cada repositório importa o que precisa
import { supabase } from '../../supabaseClient';
```

---

## 🚀 PRÓXIMAS AÇÕES

1. **Aprovação desta proposta** (aguardando user)
2. **Criar estrutura de diretórios**
3. **Extrair repositórios (ordem: simples → complexo)**
4. **Criar barrel de compatibilidade**
5. **Validar compilação + smoke test**
6. **Documentar em FASE_6_RESUMO_FINAL.md**

---

## ❓ PERGUNTAS PARA APROVAÇÃO

1. **Estrutura aprovada?** (8 repositórios + barrel)
2. **Nomes dos ficheiros OK?** (`core.repository.ts`, `ai.repository.ts`, etc.)
3. **Manter barrel para compatibilidade?** (recomendado: sim)
4. **Prosseguir com extração sequencial?** (simples → complexo)

---

**Última atualização:** 2026-08-03  
**Status:** Aguardando aprovação para iniciar Fase 6  
**Estimativa:** ~3h de trabalho após aprovação
