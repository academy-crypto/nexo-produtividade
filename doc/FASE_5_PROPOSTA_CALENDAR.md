# FASE 5 — Calendar Integration

**Data:** 2026-08-03  
**Status:** 🚀 **EM PROGRESSO**  
**Objetivo:** Extrair lógica de integração Google Calendar para módulos dedicados

---

## 🎯 OBJETIVO DA FASE 5

Modularizar a **integração com Google Calendar**, separando:
- Autenticação OAuth (token management)
- Sincronização de eventos (task → calendar event)
- Importação de eventos (calendar → app)
- Gestão de vínculos (task_calendar_links)

### O que NÃO muda:
- ❌ API endpoints (URLs permanecem iguais)
- ❌ Request/Response schemas
- ❌ Comportamento observável
- ❌ OAuth flow

### O que muda:
- ✅ Lógica de Calendar separada em service
- ✅ Helpers de autenticação isolados
- ✅ Controller dedicado para Calendar
- ✅ Facilita testes e manutenção

---

## 📦 ESCOPO DA FASE 5

### Endpoints a migrar (Calendar)

| Endpoint | Método | Descrição | Prioridade |
|----------|--------|-----------|------------|
| `/api/auth/google-token` | POST | Guarda refresh_token | 🔴 Alta |
| `/api/calendar/sync-task` | POST | Cria/atualiza evento | 🔴 Alta |
| `/api/calendar/unlink-task` | DELETE | Remove vínculo | 🟡 Média |
| `/api/calendar/import-events` | GET | Importa eventos (14-90 dias) | 🟡 Média |
| `/api/calendar/status` | GET | Status de sincronização | 🟢 Baixa |

**Total:** 5 endpoints

### Funções auxiliares a extrair

| Função | Responsabilidade | Destino |
|--------|------------------|---------|
| `getAuthenticatedUserId` | Valida session token | `services/auth.ts` |
| `getGoogleAccessToken` | Renova access_token | `services/calendar.ts` |
| `asyncRoute` | Wrapper async/await | `middleware/async.ts` |

---

## 🏗️ ARQUITETURA PROPOSTA

### Estrutura de diretórios

```
server/
├── controllers/
│   ├── ai.controller.ts           # ✅ Já criado (Fase 4)
│   ├── legacy.controller.ts       # ✅ Já criado (Fase 4)
│   └── calendar.controller.ts     # 🆕 Novo
├── services/
│   ├── ai/                        # ✅ Já criado (Fase 3)
│   ├── calendar.service.ts        # 🆕 Novo
│   └── auth.service.ts            # 🆕 Novo
├── middleware/
│   └── async.ts                   # 🆕 Novo (asyncRoute wrapper)
└── integrations/
    └── google/
        └── calendar.ts            # 🆕 Novo (API calls)
```

### Separação de responsabilidades

```
HTTP Request
    ↓
calendar.controller.ts
    ↓
calendar.service.ts (business logic)
    ├─ auth.service.ts (token validation)
    └─ integrations/google/calendar.ts (API calls)
```

---

## 📋 PLANO DE EXECUÇÃO

### Etapa 1: Services & Helpers ✅ PRÓXIMO

**1.1 Auth Service** (`server/services/auth.service.ts`)
- `getAuthenticatedUserId(req)` — Valida JWT Supabase
- Reutilizável em outros controllers

**1.2 Middleware** (`server/middleware/async.ts`)
- `asyncRoute()` — Wrapper para handlers async
- Captura rejeições e passa para error middleware

**1.3 Google Calendar Integration** (`server/integrations/google/calendar.ts`)
- `refreshAccessToken(refreshToken)` — Troca refresh_token por access_token
- `createOrUpdateEvent(accessToken, eventData)` — POST/PATCH na Calendar API
- `deleteEvent(accessToken, eventId)` — DELETE na Calendar API
- `listEvents(accessToken, timeMin, timeMax)` — GET events da Calendar API

**1.4 Calendar Service** (`server/services/calendar.service.ts`)
- `getGoogleAccessToken(userId)` — Orquestração completa (DB + refresh)
- `syncTaskToCalendar(userId, taskData)` — Business logic de sincronização
- `unlinkTaskFromCalendar(userId, taskId)` — Remove vínculo + evento
- `importCalendarEvents(userId, days)` — Importa eventos futuros
- `getTaskCalendarStatus(userId, taskIds)` — Status de sincronização

**Estimativa:** ~400 linhas

---

### Etapa 2: Controller

**Arquivo:** `server/controllers/calendar.controller.ts`

**Funções a criar:**
1. `storeGoogleTokenHandler` — POST `/api/auth/google-token`
2. `syncTaskHandler` — POST `/api/calendar/sync-task`
3. `unlinkTaskHandler` — DELETE `/api/calendar/unlink-task`
4. `importEventsHandler` — GET `/api/calendar/import-events`
5. `statusHandler` — GET `/api/calendar/status`

**Estimativa:** ~200 linhas

---

### Etapa 3: Atualizar server.ts

**Mudanças:**
```typescript
// Antes: helpers inline + handlers inline (~300 linhas)
async function getAuthenticatedUserId(req) { ... }
async function getGoogleAccessToken(userId) { ... }
app.post('/api/calendar/sync-task', calendarLimiter, asyncRoute(async (req, res) => { ... }));

// Depois: imports + delegação (~10 linhas)
import * as CalendarController from './server/controllers/calendar.controller';
app.post('/api/calendar/sync-task', calendarLimiter, CalendarController.syncTaskHandler);
```

**Estimativa de redução:** ~300 linhas removidas

---

## 🔍 VALIDAÇÕES CRÍTICAS

### 1. OAuth Flow

**Preservar comportamento:**
- ✅ `refresh_token` guardado em `google_tokens` (service_role only)
- ✅ `access_token` renovado a cada sincronização
- ✅ Falha silenciosa se sem permissão (409 Conflict)

### 2. Event Management

**Lógica crítica:**
- ✅ Verificar vínculo existente em `task_calendar_links`
- ✅ PATCH se evento existe, POST se não existe
- ✅ Se 404 no PATCH → apagar vínculo + criar novo evento
- ✅ Eventos de dia inteiro (`start.date`, não `start.dateTime`)

### 3. Rate Limiting

**Preservar limiter:**
```typescript
const calendarLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 120, // 120 requests/hora
});
```

### 4. Error Handling

**Falhas silenciosas:**
- Rede indisponível → não crashar servidor
- Token expirado → 409 Conflict (não 500)
- Evento apagado → recriar automaticamente

---

## 📊 MÉTRICAS DE SUCESSO

| Métrica | Objetivo | Como medir |
|---------|----------|------------|
| **Linhas removidas de server.ts** | >300 | Contagem manual |
| **Endpoints migrados** | 5/5 | Checklist |
| **OAuth flow funciona** | 100% | Teste manual |
| **Sincronização funciona** | 100% | Teste com Google Calendar |
| **Compilação TypeScript** | 0 erros | `npx tsc --noEmit` |

---

## 🚨 RISCOS E MITIGAÇÕES

### Risco 1: Quebrar OAuth flow

**Mitigação:**
- Copiar lógica de refresh token byte-por-byte
- Preservar endpoints exatos (`/api/auth/google-token`)
- Testar com conta Google real

### Risco 2: Eventos duplicados

**Mitigação:**
- Manter lógica de `task_calendar_links` intacta
- Sempre verificar vínculo antes de criar
- Nunca confiar em googleEventId vindo do cliente

### Risco 3: Rate limiting quebrado

**Mitigação:**
- Aplicar `calendarLimiter` em todos os endpoints
- Não mudar configuração (120 req/hora)
- Testar em ambiente local primeiro

### Risco 4: Supabase service_role

**Mitigação:**
- Todos os métodos verificam `supabaseAdmin` antes de usar
- Retornar 501 se não configurado
- Nunca expor service_role key ao client

---

## 🎯 ENTREGÁVEL DA FASE 5

**Ficheiros criados:**
1. ✅ `server/services/auth.service.ts` (~50 linhas)
2. ✅ `server/services/calendar.service.ts` (~250 linhas)
3. ✅ `server/middleware/async.ts` (~20 linhas)
4. ✅ `server/integrations/google/calendar.ts` (~150 linhas)
5. ✅ `server/controllers/calendar.controller.ts` (~200 linhas)

**Ficheiros modificados:**
1. ✅ `server.ts` (~300 linhas removidas, +15 linhas de imports)

**Documentação:**
1. ✅ Este ficheiro (`doc/FASE_5_PROPOSTA_CALENDAR.md`)
2. ✅ `doc/PROGRESSO_FASE_5_CALENDAR.md` (tracking)

---

## 📅 CRONOGRAMA

| Etapa | Estimativa | Status |
|-------|------------|--------|
| **Proposta aprovada** | — | ✅ Completo |
| **Criar auth.service.ts** | 10min | ⏳ Próximo |
| **Criar async middleware** | 5min | ⏳ Pendente |
| **Criar google/calendar.ts** | 20min | ⏳ Pendente |
| **Criar calendar.service.ts** | 30min | ⏳ Pendente |
| **Criar calendar.controller.ts** | 25min | ⏳ Pendente |
| **Atualizar server.ts** | 10min | ⏳ Pendente |
| **Validar compilação** | 5min | ⏳ Pendente |
| **Testar OAuth flow** | 15min | ⏳ Pendente |

**Total estimado:** ~120 minutos

---

## ✅ CRITÉRIO DE CONCLUSÃO

**Fase 5 estará completa quando:**

1. ✅ Todos os 5 endpoints migrados para controller
2. ✅ `server.ts` reduzido em >300 linhas
3. ✅ TypeScript compila sem erros
4. ✅ OAuth flow funciona (login + sincronização)
5. ✅ Eventos são criados/atualizados corretamente no Google Calendar
6. ✅ Documentação de progresso atualizada

---

## 🔑 CONCEITOS CHAVE

### OAuth 2.0 Refresh Flow

```
1. User → Google Login (consent screen)
2. Google → Supabase → Frontend (provider_refresh_token)
3. Frontend → Backend: POST /api/auth/google-token
4. Backend → google_tokens table (refresh_token armazenado)

// A cada sincronização:
5. Backend → google_tokens (SELECT refresh_token)
6. Backend → Google OAuth: POST /token (grant_type=refresh_token)
7. Google → Backend: access_token (válido por ~1h)
8. Backend → Calendar API: POST/PATCH/GET (Authorization: Bearer {access_token})
```

### Task ↔ Calendar Event Linking

```
Tabela: task_calendar_links
Columns: user_id, task_id, google_event_id, synced_due_date

Fluxo de sincronização:
1. Verificar se task_id já tem vínculo
2. Se sim → PATCH evento existente (google_event_id)
3. Se 404 → Evento foi apagado manualmente → Apagar vínculo + criar novo
4. Se não → POST novo evento
5. Guardar/atualizar vínculo com novo google_event_id
```

---

**Pronto para começar a implementação?**  
**Próximo passo:** Criar `server/services/auth.service.ts`
