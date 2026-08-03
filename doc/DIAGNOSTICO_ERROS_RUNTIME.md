# DIAGNÓSTICO — ERROS RUNTIME

**Data:** 2026-08-03  
**Status:** 🔍 **PARCIALMENTE RESOLVIDO**

---

## 🎯 PROBLEMAS IDENTIFICADOS

### ✅ Problema 1: 501 (Not Implemented) — RESOLVIDO

#### Erro
```
/api/calendar/status: 501 (Not Implemented)
/api/calendar/sync-task: 501 (Not Implemented)
```

#### Causa
A rota `/api/calendar/delete-task` ainda estava inline no server.ts com lógica antiga que retornava 501 quando `supabaseAdmin` não estava disponível.

#### Solução Aplicada
✅ Migrado `/api/calendar/delete-task` para `CalendarController.unlinkTaskHandler`
✅ Removida implementação inline

**Arquivo modificado:** `server.ts` (linha 903)

**Antes:**
```typescript
app.post('/api/calendar/delete-task', calendarLimiter, asyncRoute(async (req, res) => {
  if (!supabaseAdmin) {
    return res.status(501).json({ error: '...' });
  }
  // ... 50 linhas de lógica inline
}));
```

**Depois:**
```typescript
app.post('/api/calendar/delete-task', calendarLimiter, CalendarController.unlinkTaskHandler);
```

**Status:** ✅ **RESOLVIDO**

---

### ⚠️ Problema 2: 404 no Supabase (Tabelas AI) — CRÍTICO

#### Erros
```
404: /rest/v1/ai_sessions
404: /rest/v1/ai_agents
404: /rest/v1/ai_conversations
404: /rest/v1/ai_session_messages
404: /rest/v1/ai_activity_log
```

#### Causa
As tabelas AI **não existem** no banco de dados Supabase. O refactoring criou os repositórios que tentam acessar essas tabelas, mas elas nunca foram criadas no banco.

#### Impacto
🔴 **CRÍTICO** — Funcionalidades AI completamente quebradas:
- Conversas AI não persistem
- Sessões AI não salvam
- Agents customizados não funcionam
- Histórico de atividades não é gravado

---

## 📋 SOLUÇÃO REQUERIDA

### Opção 1: Criar Migrações SQL (Recomendado)

Criar as seguintes tabelas no Supabase:

#### 1. ai_conversations
```sql
CREATE TABLE ai_conversations (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id TEXT NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_conversations_user ON ai_conversations(user_id);
CREATE INDEX idx_ai_conversations_conv_id ON ai_conversations(conversation_id);
```

#### 2. ai_sessions
```sql
CREATE TABLE ai_sessions (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  summary TEXT,
  mode TEXT DEFAULT 'ask',
  provider TEXT,
  model TEXT,
  skill_id TEXT,
  agent_id TEXT,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_sessions_user ON ai_sessions(user_id);
CREATE INDEX idx_ai_sessions_archived ON ai_sessions(archived_at);
```

#### 3. ai_session_messages
```sql
CREATE TABLE ai_session_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_messages_session ON ai_session_messages(session_id);
CREATE INDEX idx_ai_messages_created ON ai_session_messages(created_at);
```

#### 4. ai_agents
```sql
CREATE TABLE ai_agents (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  goal TEXT,
  system_prompt TEXT,
  allowed_actions JSONB DEFAULT '[]'::jsonb,
  default_model TEXT,
  status TEXT DEFAULT 'active',
  icon TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_agents_user ON ai_agents(user_id);
CREATE INDEX idx_ai_agents_status ON ai_agents(status);
```

#### 5. ai_activity_log
```sql
CREATE TABLE ai_activity_log (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT,
  message_id TEXT,
  activity_type TEXT NOT NULL,
  title TEXT,
  details JSONB,
  provider TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_activity_user ON ai_activity_log(user_id);
CREATE INDEX idx_ai_activity_created ON ai_activity_log(created_at);
```

#### 6. Row Level Security (RLS)

```sql
-- ai_conversations
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own conversations"
  ON ai_conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own conversations"
  ON ai_conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own conversations"
  ON ai_conversations FOR UPDATE
  USING (auth.uid() = user_id);

-- ai_sessions
ALTER TABLE ai_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sessions"
  ON ai_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sessions"
  ON ai_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
  ON ai_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own sessions"
  ON ai_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- ai_session_messages (acesso via session)
ALTER TABLE ai_session_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages from their sessions"
  ON ai_session_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM ai_sessions 
      WHERE ai_sessions.id = ai_session_messages.session_id 
      AND ai_sessions.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert messages in their sessions"
  ON ai_session_messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM ai_sessions 
      WHERE ai_sessions.id = ai_session_messages.session_id 
      AND ai_sessions.user_id = auth.uid()
    )
  );

-- ai_agents
ALTER TABLE ai_agents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own agents and public agents"
  ON ai_agents FOR SELECT
  USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert their own agents"
  ON ai_agents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agents"
  ON ai_agents FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own agents"
  ON ai_agents FOR DELETE
  USING (auth.uid() = user_id);

-- ai_activity_log
ALTER TABLE ai_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own activity"
  ON ai_activity_log FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own activity"
  ON ai_activity_log FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

---

### Opção 2: Fallback para localStorage (Temporário)

Como os repositórios já têm fallback para localStorage quando `userId === 'offline-dev-admin'`, poderíamos:

1. Modificar os repositórios para **sempre** usar localStorage se as tabelas não existem
2. Detectar 404 e fazer fallback automático

**Desvantagem:** Dados não sincronizam entre dispositivos

---

## ⚠️ Problema 3: 401/409 em ai_conversations

#### Erros
```
401: /rest/v1/ai_conversations?select=messages&user_id=eq.xxx
409: /rest/v1/ai_conversations (insert)
```

#### Causa
- **401:** RLS (Row Level Security) pode estar bloqueando acesso
- **409:** Conflito de chave primária (tentativa de insert duplicado)

#### Solução
1. Verificar políticas RLS (ver SQL acima)
2. Verificar lógica de geração de IDs nos repositórios

---

## 📊 STATUS ATUAL

| Componente | Status | Criticidade |
|------------|--------|-------------|
| Calendar endpoints | ✅ Resolvido | Baixa |
| Tabelas AI (Supabase) | ❌ **Faltam criar** | 🔴 CRÍTICA |
| RLS Policies | ❌ **Faltam criar** | 🔴 CRÍTICA |
| Repositórios frontend | ✅ Implementados | - |

---

## 🚀 PRÓXIMOS PASSOS

### Urgente (Crítico)
1. ✅ Corrigir 501 calendar (FEITO)
2. ⏳ **Criar tabelas AI no Supabase** (SQL acima)
3. ⏳ **Aplicar RLS policies** (SQL acima)
4. ⏳ Testar funcionalidades AI

### Opcional
1. Smoke test completo
2. Validar todos endpoints
3. Performance profiling

---

## 📝 COMANDOS PARA APLICAR

### Via Supabase Dashboard
1. Acessar: https://supabase.com/dashboard/project/[PROJECT_ID]/editor
2. Abrir SQL Editor
3. Copiar SQL acima (5 CREATE TABLE + RLS policies)
4. Executar

### Via CLI (se disponível)
```bash
# Criar arquivo migration
supabase migration new create_ai_tables

# Copiar SQL para o arquivo gerado
# Aplicar migration
supabase db push
```

---

## ✅ VALIDAÇÃO PÓS-CORREÇÃO

Após criar as tabelas, validar:
```bash
# Testar endpoints AI
curl -H "Authorization: Bearer $TOKEN" \
  https://[PROJECT].supabase.co/rest/v1/ai_sessions

# Deve retornar 200 (OK) e array vazio []
```

---

**Última atualização:** 2026-08-03  
**Status:** 501 resolvido, 404 aguardando criação de tabelas
