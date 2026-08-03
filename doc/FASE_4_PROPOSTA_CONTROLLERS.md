# FASE 4 — Controllers & Routes

**Data:** 2026-08-03  
**Status:** 🚀 **EM PROGRESSO**  
**Objetivo:** Extrair endpoint handlers de `server.ts` para controllers modulares

---

## 🎯 OBJETIVO DA FASE 4

Migrar **handlers HTTP** de `server.ts` para controllers dedicados, mantendo **100% compatibilidade de API**.

### O que NÃO muda:
- ❌ Rotas (URLs permanecem iguais)
- ❌ Request/Response schemas
- ❌ Comportamento observável
- ❌ Status codes

### O que muda:
- ✅ Lógica HTTP separada dos services
- ✅ Validação de entrada nos controllers
- ✅ Error handling consistente
- ✅ Facilita testes unitários

---

## 📦 ESCOPO DA FASE 4

### Endpoints a migrar (AI)

| Endpoint | Método | Service | Prioridade |
|----------|--------|---------|------------|
| `/api/ai/chat` | POST | `processChatStream()` | 🔴 Alta |
| `/api/ai/summarize` | POST | `callLLM()` | 🟡 Média |
| `/api/ai/test-key` | POST | `callLLM()` | 🟢 Baixa |
| `/api/ai/stats` | GET | `getTelemetryStats()` | 🟢 Baixa |
| `/api/ai/feedback` | POST | `recordFeedback()` | 🟢 Baixa |
| `/api/ai/onboarding-plan` | POST | `callLLM()` + prompts | 🟡 Média |

### Endpoints legacy (Gemini)

| Endpoint | Método | Service | Nota |
|----------|--------|---------|------|
| `/api/gemini/generate-review` | POST | `callLLM()` + prompts | Legacy |
| `/api/gemini/suggest-task` | POST | `callLLM()` + prompts | Legacy |
| `/api/gemini/detect-patterns` | POST | `callLLM()` + prompts | Legacy |

**Total:** 9 endpoints de IA

---

## 🏗️ ARQUITETURA PROPOSTA

### Estrutura de diretórios

```
server/
├── controllers/
│   ├── ai.controller.ts       # Chat, summarize, test-key, stats, feedback
│   └── legacy.controller.ts   # Review, suggest-task, patterns, onboarding
├── services/
│   └── ai/                    # ✅ Já criado (Fase 3)
├── integrations/
│   └── llm/                   # ✅ Já criado (Fase 3)
└── types/
    └── requests.ts            # ✅ Já existe
```

### Padrão Controller

```typescript
import { Request, Response } from 'express';
import { processChatStream, recordTelemetry } from '../services/ai';

export async function chatHandler(req: Request, res: Response) {
  try {
    // 1. Validação de entrada
    const { messages, context, ... } = req.body;
    if (!messages || messages.length === 0) {
      return res.status(400).json({ error: 'Messages required' });
    }

    // 2. Setup SSE (se streaming)
    res.writeHead(200, { 'Content-Type': 'text/event-stream', ... });
    
    // 3. Chamar service
    const result = await processChatStream(input, onChunk);
    
    // 4. Responder
    res.write(`event: done\ndata: ${JSON.stringify(result)}\n\n`);
    res.end();

  } catch (error) {
    // 5. Error handling
    console.error('[chat] Error:', error);
    res.status(500).json({ error: 'Internal error' });
  }
}
```

---

## 📋 PLANO DE EXECUÇÃO

### Etapa 1: Controller de Chat (Crítico) ✅ PRÓXIMO

**Arquivo:** `server/controllers/ai.controller.ts`

**Funções a criar:**
1. ✅ `chatHandler` — `/api/ai/chat` (streaming SSE)
   - Integra `processChatStream()`
   - Mantém lógica de `clientDisconnected`
   - Error handling + telemetria

2. ✅ `summarizeHandler` — `/api/ai/summarize`
   - Usa `callLLM()` + `SUMMARIZE_SYSTEM_PROMPT`
   - Validação: messages obrigatório

3. ✅ `testKeyHandler` — `/api/ai/test-key`
   - Valida apiKey + provider
   - Caso especial: `provider === 'integrated'`

4. ✅ `statsHandler` — `/api/ai/stats`
   - Usa `getTelemetryStats()` + `getFeedback()`
   - Calcula agregações (thumbs up/down)

5. ✅ `feedbackHandler` — `/api/ai/feedback`
   - Usa `recordFeedback()`
   - Validação: provider + rating

**Estimativa:** ~200 linhas

---

### Etapa 2: Controller Legacy (Baixa prioridade)

**Arquivo:** `server/controllers/legacy.controller.ts`

**Funções a criar:**
1. ✅ `generateReviewHandler` — `/api/gemini/generate-review`
   - Usa `buildReviewPrompt()` + `callLLM()`

2. ✅ `suggestTaskHandler` — `/api/gemini/suggest-task`
   - Usa `buildSuggestTaskPrompt()` + `callLLM()`

3. ✅ `detectPatternsHandler` — `/api/gemini/detect-patterns`
   - Usa `buildDetectPatternsPrompt()` + `callLLM()`

4. ✅ `onboardingPlanHandler` — `/api/ai/onboarding-plan`
   - Usa `buildOnboardingPlanPrompt()` + `callLLM()`

**Estimativa:** ~150 linhas

---

### Etapa 3: Atualizar server.ts

**Mudanças em `server.ts`:**

```typescript
// Antes (handler inline)
app.post('/api/ai/chat', async (req, res) => {
  const { messages, context, ... } = req.body;
  // ... 200 linhas de lógica ...
});

// Depois (delegação para controller)
import { chatHandler } from './server/controllers/ai.controller';
app.post('/api/ai/chat', chatHandler);
```

**Ações:**
- ✅ Importar controllers
- ✅ Substituir handlers inline por funções importadas
- ✅ Remover código duplicado (extractors, etc. já movidos)

**Estimativa de redução:** ~800 linhas removidas de `server.ts`

---

## 🔍 VALIDAÇÕES CRÍTICAS

### 1. Compatibilidade de API

**Testes necessários:**
- ✅ Request schema idêntico
- ✅ Response schema idêntico
- ✅ Status codes preservados
- ✅ Headers SSE preservados (`Content-Type`, `X-Accel-Buffering`)

### 2. Comportamento de Streaming

**Chat endpoint crítico:**
- ✅ `res.writeHead(200, ...)` antes de qualquer `res.write()`
- ✅ Eventos SSE: `chunk`, `done`, `error`
- ✅ `req.on('close')` para detectar disconnect
- ✅ Filtro de markers seguro (`createMarkerSafeChunkFilter`)

### 3. Error Handling

**Padrão consistente:**
```typescript
try {
  // ...
} catch (error) {
  const message = error instanceof Error ? error.message : 'Internal error';
  console.error('[handler-name] Error:', error);
  
  // Se streaming: evento 'error'
  if (res.headersSent) {
    sendEvent('error', { error: message });
    res.end();
  } else {
    // Se não: JSON error
    res.status(500).json({ error: message });
  }
}
```

---

## 📊 MÉTRICAS DE SUCESSO

| Métrica | Objetivo | Como medir |
|---------|----------|------------|
| **Linhas removidas de server.ts** | >700 | `wc -l server.ts` antes/depois |
| **Endpoints migrados** | 9/9 | Checklist manual |
| **Testes passam** | 100% | Validação manual (sem testes unitários ainda) |
| **Compilação TypeScript** | 0 erros | `npx tsc --noEmit` |
| **Compatibilidade API** | 100% | Testar frontend existente |

---

## 🚨 RISCOS E MITIGAÇÕES

### Risco 1: Quebrar streaming SSE

**Mitigação:**
- Preservar ordem exata de `res.writeHead()` → `res.write()` → `res.end()`
- Copiar lógica de `clientDisconnected` byte-por-byte
- Testar com frontend real

### Risco 2: Error handling inconsistente

**Mitigação:**
- Criar helper `sendSSEError()` reutilizável
- Sempre logar erro antes de responder
- Sempre registrar telemetria (success/error)

### Risco 3: Importar funções antigas de server.ts

**Mitigação:**
- Controllers importam APENAS de `services/` e `integrations/`
- NUNCA importar de `server.ts` (seria ciclo)
- Validar imports após criação

---

## 🎯 ENTREGÁVEL DA FASE 4

**Ficheiros criados:**
1. ✅ `server/controllers/ai.controller.ts` (~200 linhas)
2. ✅ `server/controllers/legacy.controller.ts` (~150 linhas)

**Ficheiros modificados:**
1. ✅ `server.ts` (~800 linhas removidas, +20 linhas de imports)

**Documentação:**
1. ✅ Este ficheiro (`doc/FASE_4_PROPOSTA_CONTROLLERS.md`)
2. ✅ `doc/PROGRESSO_FASE_4_CONTROLLERS.md` (tracking)

---

## 📅 CRONOGRAMA

| Etapa | Estimativa | Status |
|-------|------------|--------|
| **Proposta aprovada** | — | ✅ Completo |
| **Criar ai.controller.ts** | 30min | ⏳ Próximo |
| **Criar legacy.controller.ts** | 20min | ⏳ Pendente |
| **Atualizar server.ts** | 15min | ⏳ Pendente |
| **Validar compilação** | 5min | ⏳ Pendente |
| **Testar endpoints** | 20min | ⏳ Pendente |

**Total estimado:** ~90 minutos

---

## ✅ CRITÉRIO DE CONCLUSÃO

**Fase 4 estará completa quando:**

1. ✅ Todos os 9 endpoints migrados para controllers
2. ✅ `server.ts` reduzido em >700 linhas
3. ✅ TypeScript compila sem erros
4. ✅ Frontend funciona sem alterações
5. ✅ Documentação de progresso atualizada

---

**Pronto para começar a implementação?**  
**Próximo passo:** Criar `server/controllers/ai.controller.ts`
