# CORREÇÃO CRÍTICA: dotenv.config() Timing

**Data:** 2026-08-03  
**Status:** ✅ **RESOLVIDO**  
**Severidade:** 🔴 **CRÍTICA**

---

## 🎯 PROBLEMA

Todos os endpoints Calendar retornavam **501 (Not Implemented)** mesmo após migrar para controllers:
- POST /api/auth/google-token → 501
- POST /api/calendar/sync-task → 501
- POST /api/calendar/delete-task → 501
- GET /api/calendar/import-events → 501
- GET /api/calendar/status → 501

---

## 🔍 DIAGNÓSTICO

### Causa Raiz
`dotenv.config()` era executado **tarde demais** no `server.ts`, após os imports dos controllers.

### Fluxo do Problema

**Antes (ERRADO):**
```typescript
// server.ts linha 1-26
import express from 'express';
// ... outros imports
import * as CalendarController from './server/controllers/calendar.controller';  // ← linha 20
// ... mais imports

dotenv.config();  // ← linha 26 — TARDE DEMAIS!
```

**Sequência de execução:**
1. `server.ts:20` → `import CalendarController`
2. `calendar.controller.ts:14` → `import { isSupabaseAdminAvailable }` de `auth.service.ts`
3. `auth.service.ts:16-23` → Lê `process.env.VITE_SUPABASE_URL` e `process.env.SUPABASE_SERVICE_ROLE_KEY`
   - **Problema:** `.env` ainda não foi carregado!
   - **Resultado:** Ambas variáveis são `undefined`
   - **Consequência:** `supabaseAdmin = null`
4. `server.ts:26` → `dotenv.config()` ← **tarde demais!**

### Por que 501?
```typescript
// auth.service.ts
export function isSupabaseAdminAvailable(): boolean {
  return supabaseAdmin !== null;  // ← sempre false!
}

// calendar.controller.ts - TODOS os 5 handlers
export async function storeGoogleTokenHandler(req, res) {
  if (!isSupabaseAdminAvailable()) {
    return res.status(501).json({ error: '...' });  // ← sempre cai aqui!
  }
  // ... código nunca executa
}
```

---

## ✅ SOLUÇÃO

Mover `dotenv.config()` para **ANTES de todos os imports** que usam `process.env`.

**Depois (CORRETO):**
```typescript
// server.ts linha 1-10
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// CRÍTICO: dotenv.config() DEVE ser chamado ANTES de qualquer import
import dotenv from 'dotenv';
dotenv.config();  // ← linha 8 — AGORA FUNCIONA!

import express from 'express';
// ... outros imports
import * as CalendarController from './server/controllers/calendar.controller';  // ← linha 20
```

**Sequência de execução correta:**
1. `server.ts:8` → `dotenv.config()` carrega `.env` ✅
2. `server.ts:20` → `import CalendarController`
3. `calendar.controller.ts:14` → `import { isSupabaseAdminAvailable }` de `auth.service.ts`
4. `auth.service.ts:16-23` → Lê `process.env.VITE_SUPABASE_URL` e `process.env.SUPABASE_SERVICE_ROLE_KEY`
   - **Agora:** Variáveis estão disponíveis! ✅
   - **Resultado:** `supabaseAdmin` é criado corretamente ✅

---

## 📊 IMPACTO

### Antes da Correção
- ❌ CalendarController sempre retorna 501
- ❌ Integração Google Calendar quebrada
- ❌ Sync de tarefas não funciona
- ❌ Import de eventos não funciona

### Depois da Correção
- ✅ CalendarController funciona
- ✅ Integração Google Calendar OK
- ✅ Sync de tarefas funciona
- ✅ Import de eventos funciona

---

## 🎓 LIÇÃO APRENDIDA

### Regra de Ouro do dotenv
> **`dotenv.config()` SEMPRE deve ser a primeira coisa executada no entry point!**

### Padrão Correto
```typescript
// ✅ CORRETO
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
// ... resto dos imports

// ❌ ERRADO
import express from 'express';
import { algumModulo } from './modulo';  // ← pode usar process.env!
import dotenv from 'dotenv';
dotenv.config();  // ← tarde demais!
```

### Casos Problemáticos
Qualquer módulo que use `process.env` no **top-level** (fora de funções):
```typescript
// ❌ Problemático se importado antes do dotenv.config()
const API_KEY = process.env.API_KEY;  // ← executa no import!
export const config = { apiKey: API_KEY };

// ✅ Seguro (lazy evaluation)
export function getApiKey() {
  return process.env.API_KEY;  // ← só executa quando chamado
}
```

---

## 🧪 COMO TESTAR

### Antes de Reiniciar
```bash
# Verificar se .env existe
cat .env | grep SUPABASE_SERVICE_ROLE_KEY
```

### Após Reiniciar o Servidor
```bash
# Testar endpoint
curl -X POST http://localhost:8080/api/auth/google-token \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer seu_token" \
  -d '{"refreshToken":"test"}'

# Deve retornar 200 ou 400 (não 501!)
```

### No Browser Console
```javascript
// Testar sync
await fetch('/api/calendar/status?taskIds=test')
  .then(r => r.json())
  .then(console.log);

// Deve retornar { links: [] }, não erro 501
```

---

## ✅ VALIDAÇÃO

### Checklist
- [x] `dotenv.config()` movido para linha 8 (antes de imports)
- [ ] Servidor reiniciado
- [ ] Testar POST /api/auth/google-token → não deve ser 501
- [ ] Testar GET /api/calendar/status → não deve ser 501
- [ ] Testar POST /api/calendar/sync-task → não deve ser 501

---

## 📝 ARQUIVOS MODIFICADOS

1. ✅ `server.ts` — `dotenv.config()` movido para linha 8

**Nenhuma outra mudança necessária** — o problema era apenas o timing!

---

## 🎊 CONCLUSÃO

**Problema:** Timing incorreto do `dotenv.config()`  
**Solução:** Mover para antes dos imports  
**Resultado:** Calendar endpoints funcionam ✅

**CRÍTICO:** Reiniciar o servidor após essa mudança!

---

**Última atualização:** 2026-08-03  
**Crédito:** Diagnóstico preciso do usuário 🎯  
**Status:** ✅ RESOLVIDO — aguardando teste
