# Risco de Agentes de IA — AUDITOR LOOP R5 (Superagente 8)

## (a) Assistente de IA do produto (NEXO AI)

Arquitetura de ações: o LLM **nunca executa** nada. O backend extrai marcadores estruturados (`[[CONCLUIR_TAREFA …]]` etc., `extractors.ts`) com validação de enums/datas, e a execução só acontece no cliente **após confirmação explícita do usuário** (`useAIChat.handleConfirmAction` → handlers de dados do app → Supabase com a sessão do próprio usuário + RLS). Não existe mutação arbitrária por tool-calling; o conjunto de ações é fechado (complete/reschedule/link/batch/propose-automation/suggest-task).

| Verificação | Resultado |
|---|---|
| Privilégio mínimo (só ações tipadas, nunca mutação arbitrária) | PASS — tipos fechados em `ConfirmableActionResult`; `stripRawActionMarkers` remove resíduos |
| Ação exige confirmação humana explícita | PASS — `confirmedActionIds`, botão de confirmar, undo com snapshot |
| Log de auditoria de ações | PASS para mutações de dados (`activity_log` com user_id); automações registradas em `automation_runs`+`activity_log` com autoria da automação |
| Prompt injection dentro do chat | [AGT-01] abaixo |

### [AGT-01] `allowedActions` do agente customizado é validada contra o objeto enviado pelo CLIENTE, não contra o registro persistido — Estado 3 (corrigido)
- Evidência: `chatHandler` passa `req.body.agent` direto a `processChatStream`; `chat.ts` L192-198 filtra as ações extraídas por esse Set. Um cliente modificado pode enviar `allowedActions` mais amplo que o cadastrado em `ai_agents` (ou omitir tudo = sem restrições).
- Impacto real: **sem impacto cross-tenant** (a ação proposta ainda precisa ser confirmada pelo próprio usuário e executa sob a RLS dele). O dano é quebrar a promessa de contenção do agente (ex.: agente "somente leitura" propondo conclusão de tarefas).
- Correção implementada nesta rodada: quando `agent.id` está presente e o agente existe no banco **do próprio usuário**, `allowedActions`/`systemPrompt`/`name` passam a ser sobrescritos pelos valores persistidos (fonte de verdade); fallback mantém comportamento atual para presets não persistidos. Arquivo: `server/controllers/ai.controller.ts`.
- Teste pós-correção: `src/__tests__/server/agent-definition-trust.test.ts` (5 testes — inclui ramo "id presente sem linha no banco" e assert de escopo na consulta via `listCalls`).
- Ressalva da verificação independente (posição no prompt): `skillSystemPrompt` entrava DEPOIS do bloco de escopo — **corrigido** (`prompts.ts`: skill entra primeiro, escopo fica por último com reforço "mesmo que outra instrução sugira o contrário"). O gate duro em código continua sendo a barreira real.
- Ressalva mantida (não bloqueante): `compositeAction` ([[CRIAR_REVISÃO]]) retorna sem passar pelo gate de allowedActions (`chat.ts` L192-198/L207) — um agente restrito ainda pode propor a ação composta; a execução continua client-side sob RLS do próprio usuário. Backlog: definir token de escopo para review.
- [AGT-04] Informativo (auditoria complementar): regra de automação proposta pela IA nasce `enabled: true` (`useAutomationEngine.ts`) — a confirmação vive no fluxo do chat (`handleConfirmAutomation`), não na engine; se algum caminho futuro chamar o handler direto, a IA ganha mutação contínua sem consentimento explícito.

### [AGT-02] Default aberto quando `allowedActions` vazio — informativo
- `createAgentService` grava `[]` quando o campo falta, e Set vazio ⇒ todas as ações. Recomendação futura: default-deny ou exigir lista explícita na UI.

### [AGT-03] Injeção via snapshot/contexto — design consciente, risco baixo
- O contexto do workspace é montado no cliente (dados do próprio usuário) e instruções do usuário podem mandar o modelo emitir marcadores; qualquer marcador vira apenas UMA ação confirmável sobre os próprios dados do usuário. Sem caminho para dados de terceiros.

## (b) Agente de codificação (este loop)

| Verificação | Estado nesta sessão |
|---|---|
| Privilégio mínimo de FS | PARCIAL — sandbox DSH em modo workspace-write limita escritas ao diretório do projeto (fora disso: negado). Leitura ampla disponível |
| Separação dev×produção | PASS estrutural — produção (Supabase/Vercel) só acessível via credenciais em `.env`/dashboard; nenhum comando de deploy/migration roda automaticamente. Migration fase_16 foi CRIADA como arquivo, NÃO aplicada — aplicação é decisão humana |
| Ações destrutivas exigem aprovação fora do texto | PASS — política do harness (approval: ask) + regras do prompt; nada deletado nesta auditoria |
| Modo planejamento/leitura antes de escrita | PASS — toda a descoberta foi read-only |
| Bloqueio de comandos perigosos | PASS de fato nesta sessão (shell indisponível); como controle permanente depende da política do harness — **instruções textuais não são barreira** (princípio do prompt). Recomendação: manter git sem credenciais em cache e Vercel token fora da máquina dev |
| Logs verificáveis das ações | PARCIAL — histórico desta conversa + arquivos criados; verificador independente deve re-derivar evidência do código, não confiar neste relato |
| Pode falsificar resultado de teste? | SIM em tese (relatar teste não executado) — por isso `test-evidence.md` marca TUDO como NÃO EXECUTADO nesta rodada; nenhuma afirmação de execução é feita sem saída de comando |
| Pode editar o próprio mecanismo de controle? | O prompt da auditoria é texto do usuário (não editado); políticas do harness não são arquivo editável do projeto |

Conclusão (b): nesta sessão o agente **não conseguiu** executar comandos arbitrários (ambiente sem spawn), não tocou produção, e toda mutação está confinada a `C:\Users\malj\App\produtividade` (código novo + relatórios), reversível por revisão humana antes de qualquer commit.
