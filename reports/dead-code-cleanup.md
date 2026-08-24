# Cleanup de Codigo Morto — Investigacao e Execucao

## 1. AIReviewFlow.tsx (215 linhas, src/components/AIReviewFlow.tsx)

### Evidencias de uso
- Grep global em todo o repositorio: 44 ocorrencias de "AIReviewFlow"
- Em src/: apenas auto-referencia (definicao no proprio arquivo) — zero imports
- Em doc/README.md: listado como componente existente ("Fluxos de revisao semanal / deteccao de padroes")
- Em doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md: planos de correcao detalhados — intencao futura documentada
- Em tests/: nenhum arquivo de teste importa AIReviewFlow

### Decisao
PRESERVAR. Intencao futura documentada em doc/README.md e doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md.

## 2. middleware/async.ts (29 linhas, server/middleware/async.ts)

### Evidencias de uso
- Grep "asyncRoute" em server/: 2 ocorrencias — definicao em async.ts (L23) e em errorHandler.ts (L43)
- Grep "asyncRoute" em src/: 0 ocorrencias
- Barrel (middleware/index.ts): exporta * from './errorHandler', './auth', './apiGuard' — NAO exporta de './async'
- server.ts: importa { asyncRoute, errorHandler } do barrel — satisfeito via errorHandler.ts (duplicata identica)
- Nenhum arquivo importa de './middleware/async' diretamente (grep pre-remocao confirmou)

### Decisao
REMOVER. Codigo morto confirmado; funcao duplicada em errorHandler.ts permanece em uso via barrel.

## 3. Verificacao anti-falso-positivo
- Imports dinamicos (import(), React.lazy): nenhum referencia AIReviewFlow ou asyncRoute
- dist/: nao contem AIReviewFlow (nao importado, nao bundlejado); contem asyncRoute de errorHandler.ts
- Testes: nenhum importa middleware/async.ts ou AIReviewFlow.tsx

## 4. Riscos da remocao
- async.ts removido: risco NENHUM (funcao duplicada em errorHandler.ts; barrel nao aponta para async.ts)
- AIReviewFlow preservado: risco de drift (arquivo 215 linhas nao compilado); mitigado por plano documentado

## 5. Decisoes documentadas
| Arquivo | Decisao | Justificativa |
|---|---|---|
| src/components/AIReviewFlow.tsx | PRESERVAR | Intencao futura documentada |
| server/middleware/async.ts | REMOVER | Codigo morto confirmado; duplicata viva em errorHandler.ts |
| server/middleware/apiGuard.ts | MANTER (fora do escopo) | Codigo morto mas nao no escopo dos 3 lotes |
| src/h | REMOVER (Lote 3) | Gitignorado, 13KB, copia orfa de useCommandPalette |

## 6. Execucao do Lote 3

### Removidos
- server/middleware/async.ts (unica referencia era o proprio comentario do arquivo; barrel nao exporta dele; asyncRoute usado vem de errorHandler.ts)
- src/h (13KB, orfa, gitignorada como /src/h)

### Preservado (decisao documentada)
- src/components/AIReviewFlow.tsx — intencao futura em doc/README.md e doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md

### Resultado
- npm test: 107/107 passing (12 test files)
- npm run lint (tsc --noEmit): exit 0
- Grep pre-remocao confirmou zero imports reais de middleware/async
