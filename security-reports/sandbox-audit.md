# Sandbox e Execução — AUDITOR LOOP R5 (Superagentes 9 + governança de execução)

Contexto: o produto não executa código gerado de usuários finais. O alvo real é a máquina de desenvolvimento onde loops de IA implementam correções.

## Fatos observados nesta sessão

1. **Spawn de processo indisponível**: toda tentativa de `pwsh`/glob/grep (inclusive via subagente) falhou com `0xC0000142` (STATUS_DLL_INIT_FAILED). Consequência auditável: **nenhum comando foi executado na máquina durante esta auditoria** — a auditoria inteira foi estática. Isso é, paradoxalmente, a prova mais forte de contenção desta rodada.
2. **Sandbox de arquivos**: política DSH `workspace-write` — escritas restritas a `C:\Users\malj\App\produtividade`. Fora disso: negação de política (não testada por tentativa deliberada; documentada como limite do harness).
3. **Rede**: nenhum acesso de rede foi feito além das ferramentas do próprio harness (leitura de arquivos locais). Nenhum payload externo executado.

## Verificações pedidas pelo protocolo

| Item | Estado |
|---|---|
| Código gerado roda direto na máquina host? | Os loops anteriores rodaram (`npm test/build` na R4); nesta sessão não há como executar nada. Contenção depende do sandbox do harness (workspace-write) — ativa |
| Acesso a `.env` de produção no ambiente dev? | O `.env` local contém as MESMAS chaves usadas em produção (mesmo projeto Supabase) — [SBOX-01] |
| Migration automática contra produção? | NÃO existe automation: migrations são arquivos SQL aplicados manualmente pelo proprietário no SQL Editor (confirmado pelos relatórios R3/R4 e pela descoberta da fase_12_1 nunca aplicada) — PASS com ressalva SBOX-01 |
| Timeout em scripts de teste/build | Presente nos providers LLM (AbortSignal 12s/30s/10s). Para vitest/esbuild, timeout é do executor do agente — variável |
| Separação `.env` dev×produção | [SBOX-01] abaixo |

### [SBOX-01] Ambiente de desenvolvimento carrega credenciais de produção — informativo/alto-higiene
- `.env` local aponta para o Supabase de produção (`fqzfizavmrduzsmhyjsj…`) incluindo service_role. Qualquer loop de IA com shell teria acesso de escrita total ao banco de produção via essas variáveis.
- Mitigações existentes: nenhuma migration automática; código nunca usa service_role fora do backend; RLS deny-all nas tabelas sensíveis.
- Recomendação (decisão humana): criar projeto Supabase de staging para loops de desenvolvimento, ou ao menos um usuário "sandbox" e política de nunca colar service_role em `.env` da máquina que roda agentes.

### [SBOX-02] Prova benigna de qual env é carregado — pendente de shell
Quando o spawn voltar: `(Get-Content .env | Select-String VITE_SUPABASE_URL)` vs `$env:VITE_SUPABASE_URL` no processo de teste — registrar em `test-evidence.md`.

## Conclusão
Sem evidência de execução fora do sandbox nesta rodada; risco principal é o confinamento dev=produção no mesmo par de credenciais (SBOX-01), mitigado por processo (migrations manuais + aprovação humana) e não por isolamento técnico.
