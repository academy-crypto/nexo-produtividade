# ADAPTAÇÃO DOS REPOSITÓRIOS ÀS TABELAS EXISTENTES

**Data:** 2026-08-03  
**Status:** 🔧 **EM PROGRESSO**

---

## 🎯 OBJETIVO

Adaptar os repositórios criados no refactoring para usarem as **tabelas que já existem** no banco Supabase, ao invés de criar novas tabelas.

---

## 📊 TABELAS EXISTENTES NO BANCO

### ✅ 1. ai_conversations (JÁ EXISTE)

**Estrutura atual:**
```sql
CREATE TABLE public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ai_conversations_user_unique UNIQUE (user_id)
);
```

**Características:**
- ✅ **1 registro por usuário** (constraint `user_unique`)
- ✅ Guarda array de mensagens em JSONB
- ✅ RLS habilitado

**Repositório:** ✅ **JÁ ADAPTADO**
- `src/data/repositories/ai-conversations.repository.ts`
- Usa `upsert` com `onConflict: 'user_id'`
- Limita a 30 mensagens

---

### ❌ 2. ai_sessions (NÃO EXISTE)

**Situação:** Tabela **não existe** no banco

**Opções:**
1. ⏳ **Criar tabela** (via migration)
2. ✅ **Usar localStorage** apenas (fallback)
3. ✅ **Adaptar para usar ai_conversations** (recomendado)

**Recomendação:** Usar `localStorage` para sessions enquanto não criar a tabela

---

### ❌ 3. ai_agents (NÃO EXISTE)

**Situação:** Tabela **não existe** no banco

**Recomendação:** Usar `localStorage` para agents personalizados + `PRESET_AGENTS` hardcoded

---

### ❌ 4. ai_activity_log (NÃO EXISTE)

**Situação:** Tabela **não existe** no banco

**Recomendação:** Usar `localStorage` para activity log

---

## 🔧 AJUSTES NECESSÁRIOS

### ✅ Ajuste 1: ai-conversations.repository.ts (FEITO)

**Arquivo:** `src/data/repositories/ai-conversations.repository.ts`

**Mudança aplicada:**
```typescript
// Antes
.upsert({ user_id, messages, updated_at })

// Depois  
.upsert({ user_id, messages, updated_at }, { onConflict: 'user_id' })
```

**Status:** ✅ CORRIGIDO

---

### ⏳ Ajuste 2: ai-sessions.repository.ts

**Arquivo:** `src/data/repositories/ai-sessions.repository.ts`

**Problema:** Tenta acessar tabela `ai_sessions` que não existe

**Solução:** Usar **apenas localStorage**

```typescript
export async function fetchAISessions(userId: string): Promise<AISession[]> {
  // Sempre usa localStorage (tabela não existe no banco)
  const sessions = localStorage.getItem(`ai_sessions_${userId}`);
  return sessions ? JSON.parse(sessions) : [];
}

export async function createAISession(
  userId: string,
  session: Omit<AISession, 'id' | 'createdAt'>
): Promise<AISession> {
  const newSession: AISession = {
    id: 'sess_' + Math.random().toString(36).substring(2, 9),
    ...session,
    userId,
    lastMessageAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };

  const existing = await fetchAISessions(userId);
  const updated = [newSession, ...existing];
  localStorage.setItem(`ai_sessions_${userId}`, JSON.stringify(updated));

  return newSession;
}

// ... demais funções usando localStorage
```

**Status:** ⏳ PENDENTE

---

### ⏳ Ajuste 3: ai-agents.repository.ts

**Arquivo:** `src/data/repositories/ai-agents.repository.ts`

**Problema:** Tenta acessar tabela `ai_agents` que não existe

**Solução:** Usar **localStorage + PRESET_AGENTS**

```typescript
import { PRESET_AGENTS } from './ai-skills-constants';

export async function fetchAIAgents(userId: string): Promise<AIAgent[]> {
  // Retorna PRESET_AGENTS + agents customizados do localStorage
  const customAgents = localStorage.getItem(`ai_agents_${userId}`);
  const custom = customAgents ? JSON.parse(customAgents) : [];
  
  return [...PRESET_AGENTS, ...custom];
}

export async function createAIAgent(
  userId: string,
  agent: Omit<AIAgent, 'id' | 'createdAt'>
): Promise<AIAgent> {
  const newAgent: AIAgent = {
    id: 'agent_' + Math.random().toString(36).substring(2, 9),
    ...agent,
    createdAt: new Date().toISOString(),
  };

  const existing = localStorage.getItem(`ai_agents_${userId}`);
  const agents = existing ? JSON.parse(existing) : [];
  agents.push(newAgent);
  localStorage.setItem(`ai_agents_${userId}`, JSON.stringify(agents));

  return newAgent;
}

// ... demais funções usando localStorage
```

**Status:** ⏳ PENDENTE

---

### ⏳ Ajuste 4: ai-activity.repository.ts

**Arquivo:** `src/data/repositories/ai-activity.repository.ts`

**Problema:** Tenta acessar tabela `ai_activity_log` que não existe

**Solução:** Usar **apenas localStorage**

```typescript
export async function fetchAIActivityLog(userId: string): Promise<AIActivityItem[]> {
  // Sempre usa localStorage (tabela não existe no banco)
  const activity = localStorage.getItem(`ai_activity_${userId}`);
  return activity ? JSON.parse(activity) : [];
}

export async function logAIActivity(
  userId: string,
  activity: Omit<AIActivityItem, 'id' | 'createdAt' | 'userId'>
): Promise<void> {
  const item: AIActivityItem = {
    id: 'act_' + Math.random().toString(36).substring(2, 9),
    userId,
    ...activity,
    createdAt: new Date().toISOString(),
  };

  const existing = await fetchAIActivityLog(userId);
  const updated = [item, ...existing.slice(0, 49)]; // Limita a 50
  localStorage.setItem(`ai_activity_${userId}`, JSON.stringify(updated));
}
```

**Status:** ⏳ PENDENTE

---

## 📋 CHECKLIST DE IMPLEMENTAÇÃO

### Ajustes em Repositórios
- [x] ✅ ai-conversations.repository.ts — corrigido `onConflict`
- [ ] ⏳ ai-sessions.repository.ts — remover Supabase, usar só localStorage
- [ ] ⏳ ai-agents.repository.ts — remover Supabase, usar só localStorage
- [ ] ⏳ ai-activity.repository.ts — já usa localStorage, verificar fallback

### Validação
- [ ] ⏳ Testar conversas AI (criar/salvar)
- [ ] ⏳ Testar sessões AI (criar/listar)
- [ ] ⏳ Testar agents (listar presets + custom)
- [ ] ⏳ Testar activity log

---

## 💡 DECISÃO ESTRATÉGICA

### Opção A: localStorage Apenas (ESCOLHIDA)
✅ **Prós:**
- Funciona imediatamente
- Não precisa migration
- Compatível com "offline-dev-admin"
- Simples de debugar

⚠️ **Contras:**
- Dados não sincronizam entre dispositivos
- Limite de storage (~5-10MB)

### Opção B: Criar Tabelas Novas
❌ **Prós:**
- Dados sincronizam
- Sem limite de storage

⚠️ **Contras:**
- Precisa migration SQL
- Precisa testar RLS
- Mais complexo

**Decisão:** Usar **Opção A** (localStorage) por enquanto, criar tabelas depois se necessário.

---

## 🚀 PRÓXIMOS PASSOS

1. ✅ Corrigir ai-conversations.repository.ts (FEITO)
2. ⏳ Modificar ai-sessions.repository.ts para localStorage puro
3. ⏳ Modificar ai-agents.repository.ts para localStorage + PRESET_AGENTS
4. ⏳ Verificar ai-activity.repository.ts (já deve estar OK)
5. ⏳ Testar assistente AI no browser
6. ⏳ Documentar mudanças

---

**Última atualização:** 2026-08-03  
**Status:** ai-conversations corrigido, demais repos aguardando ajuste
