# FASE 7 — PLANO DE CLEANUP & VALIDATION

**Data:** 2026-08-03  
**Status:** 🚀 EM EXECUÇÃO

---

## 🎯 OBJETIVOS

1. ✅ Corrigir erros TypeScript restantes (4 erros)
2. ⏳ Remover código duplicado em server.ts
3. ⏳ Validar compilação (0 erros)
4. ⏳ Smoke test no browser
5. ⏳ Documentação final

**Tempo estimado:** 50 minutos

---

## 📝 ERROS A CORRIGIR

### Grupo 1: Backend (não críticos — deixar para depois)
1. `server.ts:21` — asyncRoute import conflict
2. `server/controllers/ai.controller.ts:71` — ChatContext type

**Decisão:** Focar em erros do frontend primeiro

### Grupo 2: Frontend (corrigir agora)
3. `AccountSettingsTab.tsx:314` — Type number vs SetStateAction<0|1>
4. `AccountSettingsTab.tsx:315` — Type number vs 0|1

**Ação:** Converter number para 0|1

---

## 🧹 CÓDIGO DUPLICADO A REMOVER

### server.ts
- `getAuthenticatedUserId()` — Agora em auth.service.ts
- `asyncRoute()` — Agora em middleware/async.ts
- Outros helpers inline que foram migrados

---

## ✅ CHECKLIST

- [ ] Corrigir AccountSettingsTab.tsx (types)
- [ ] Auditar contra backup (verificar funções críticas)
- [ ] Validar compilação TypeScript (0 erros frontend)
- [ ] Remover código duplicado server.ts
- [ ] Smoke test browser
- [ ] Documentar Fase 7
- [ ] Criar PANORAMA_COMPLETO atualizado

---

**Início:** 2026-08-03  
**Backup disponível:** C:\Dev\Produtividade\Beckup\
