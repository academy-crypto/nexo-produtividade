# Evidência de Testes — AUDITOR LOOP R5

> **Status global desta rodada: TESTES NÃO EXECUTADOS.**
> O ambiente desta sessão está sem spawn de processo (`0xC0000142` em toda criação de processo — confirmado também via subagente). Nenhum comando abaixo foi executado nesta sessão e **nenhum resultado é alegado**. A execução real é pré-requisito para o verificador independente aprovar o lote (Estado 4).

## 1. Comandos a executar quando o shell for restaurado

```powershell
# Typecheck
npm.cmd run lint                       # esperado: exit 0

# Suíte completa (119 testes da R4 + 5 novos de agent-definition-trust)
npm.cmd test                           # esperado: 16 files / 124 passing

# Build (frontend + bundle serverless)
npm.cmd run build                      # esperado: dist/ + dist/server.cjs com exports app/startServer

# Varredura de segredos nos artefatos (P0 da matriz)
Select-String -Path dist\assets\*.js,dist\server.cjs -Pattern 'gsk_','GOCSPX-','re_GOCSPX','service_role'   # esperado: nenhuma ocorrência
git.exe log --all --full-history -- .env    # esperado: vazio (com C:\Users\malj\App\PortableGit-2.55.0.4-64-bit\cmd\git.exe)

# Smoke do handler serverless (padrão da R4)
# VERCEL=1 NODE_ENV=production node -e "...require dist/server.cjs, GET /api/ai/stats => 401..."
```

## 2. Novos testes criados nesta rodada (código pronto, aguardando execução)

| Arquivo | Cobre | Critério de aceite |
|---|---|---|
| `src/__tests__/server/agent-definition-trust.test.ts` | [AGT-01] | Agente persistido ⇒ definição do banco vence a do cliente (e consulta escopada por userId — assert `listCalls`); id presente sem linha no banco ⇒ fallback; agente sem id ⇒ fallback; sem agente ⇒ fluxo normal; sem token ⇒ 401 |
| `supabase_migrations/fase_16_ai_tables_rls.sql` | [RLS-01] | Aplicação MANUAL pelo proprietário no SQL Editor; validação: `relrowsecurity = true` nas 3 tabelas |

## 3. Verificações que exigem humano/banco (fora do escopo automatizável)

1. Aplicar fase_16 no Supabase de produção e rodar a query de validação do cabeçalho do arquivo.
2. Confirmar schema vivo de `attachments` (drift uuid×text suspeito — [RLS-04]).
3. Rotacionar chaves se `git log --all -- .env` acusar histórico (esperado: não acusa).

## 4. Evidência estática desta sessão (o que FOI feito)

- Leitura integral de ~30 arquivos-fonte + 8 migrations + relatórios das rodadas 3/4 (referência de linha citada em cada achado).
- Confirmação em código dos 4 itens herdados da R4: automation.service `.eq('user_id')` (L61/L96/L104); statsHandler filtrado por userId (L188-190); feedbackHandler contrato messageId+rating (L218-227); export `app` sem listen automático (server.ts L43/L129 + api/server.js).
