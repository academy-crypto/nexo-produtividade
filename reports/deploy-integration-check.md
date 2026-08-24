# Deploy Integration Check — Rodada 4

## 1. Estado verificado na Fase 0

| Item | Status | Evidência |
|---|---|---|
| Git portátil | ✅ Localizado | `C:\Users\malj\App\PortableGit-2.55.0.4-64-bit\cmd\git.exe` — `git version 2.55.0.windows.4`. NÃO está no PATH; usar caminho completo. |
| Repo local | ✅ Existe | `git init` feito na Fase 6 da Rodada 3. HEAD = `ecbe475` (docs do loop R3), pai = `f5d1dfc` (fix R3). Branch atual: `fix/deploy-handler-parenttaskid-kanban-deadcode`. Working tree limpo (status vazio). |
| Remote | ❌ Nenhum | `git remote -v` vazio — repo local NUNCA conectado ao GitHub. |
| URL GitHub documentada | ✅ Encontrada | `https://github.com/academy-crypto/nexo-produtividade.git` (doc/COMANDOS_RAPIDOS.md:72,198; DEPLOY_AGORA.md:73). |
| Migration fase_13 | ✅ Já aplicada | Arquivo `supabase_migrations/fase_13_add_parent_task_id.sql` existe. Usuário confirmou aplicação no Supabase SQL Editor ("Success. No rows returned"). NÃO reaplicar. |
| Scripts build/test/lint | ✅ Confirmados | `lint: tsc --noEmit`, `test: vitest run`, `build: vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs`, `vercel-build: npm run build`. |

## 2. Riscos da integração Vercel ↔ git (confirmados pelo contexto + verificação)

1. **Históricos desconectados:** o commit `f5d1dfc` é raiz (`git init` do zero, 385 arquivos). O histórico real do GitHub (que gerou o deploy de produção há ~7 dias) é uma árvore separada, sem ancestralidade comum. `f5d1dfc` **não** é garantia de igualdade com produção.
2. **Vercel com redeploy automático em push:** confirmado pelo usuário. Push em `main`/branch de produção = deploy imediato. Irreversível na prática.
3. **Risco de `--force`:** sobrescreveria o histórico real do GitHub e a Vercel redeployaria código nunca comparado com o que roda agora.

## 3. Estratégia conservadora (adotada — Fase 6 da Rodada 4)

1. `git remote add origin https://github.com/academy-crypto/nexo-produtividade.git`
2. `git fetch origin` — **nunca** `pull` nem `push` nesta etapa.
3. Inspecionar `git log origin/main --oneline` (ou branch de produção real) — entender o histórico remoto.
4. Comparar estado local vs `origin/main` arquivo por arquivo nos arquivos alterados (R3 + R4) — `git diff origin/main -- <arquivos>`; **não confiar** em diff automático de históricos não relacionados.
5. Push **somente** da branch de correção nova (ex.: `fix/multi-tenant-isolation-feedback-contract`) → gera *preview deployment* na Vercel, não toca produção.
6. **Nunca** merge/push em `main` nesta rodada — decisão humana após revisar preview + diff.

## 4. Conclusão

A integração Vercel↔git é **documentada e o risco real confirmado**. Nenhuma ação de rede é tomada antes da Fase 6; a abordagem é 100% conservadora: fetch-only até a comparação manual, push apenas de branch nova não-produção.
