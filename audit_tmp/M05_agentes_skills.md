# Auditoria M05 — Agentes e skills de IA (Organiza Hub)

Auditor: agente de auditoria senior (rodada 2 — revalidacao de itens listados)
Data: sessao atual. Metodo: leitura direta do codigo-fonte (sem edicao).
Escopo: Hub de IA (`AssistantWorkspacePage` e arvore de componentes/hooks/repositorios de agentes, skills, sessoes e atividade).

---

## M05 - Agentes e skills de IA

### 1. Funcao no produto/sistema

O modulo e o "Hub de IA" do Organiza Hub (aba `ai_hub`), que agrega:
1. **Chat com IA (NEXO AI)** — conversa por SSE com provedores configurados (integrado ou chave propria), com streaming, historico por sessao persistido em API Supabase com fallback localStorage, acoes confirmaveis (criar tarefa, completar, reagendar, meta, habito, nota, lote, automacao) com drawer de confirmacao e undo.
2. **Skills** — catalogo nativo (6 skills constantes) + skills customizadas criadas pelo usuario (localStorage), anexaveis a uma mensagem (system prompt) e executaveis via "Galeria de Skills" com workflows dedicados.
3. **Superagentes** — catalogo de agentes preset (3) + criacao de agentes customizados; "Iniciar" abre uma sessao de chat com contexto do agente.
4. **Conexoes & Provedores** — gestao de chaves API por provedor, teste de chave, provedor ativo.
5. **Atividade da IA** — timeline de atividades (respostas, acoes, skills, agentes).

Montagem: `App.tsx` → `AIChatProvider` (userId = `session?.user?.id`) → `AppRouter` (caso `ai_hub`) → `AIHubView` → `AssistantWorkspacePage` (userId vindo do contexto).

---

### 2. O que ja existe (evidencia direta, sem opiniao)

**Cadeia de montagem e userId**
- `App.tsx:282` passa `userId={session?.user?.id}` ao `AIChatProvider`; `App.tsx:365` passa ao `AppRouter`; `AppRouter.tsx:179-187` renderiza `AIHubView` no caso `ai_hub`.
- `AIHubView.tsx:39` obtem `userId` de `useAIChatContext()` e repassa em `AIHubView.tsx:44` a `AssistantWorkspacePage`.
- `AssistantWorkspacePage.tsx:33` tem default `userId = 'offline-dev-admin'` (fallback defensivo).
- `useAppAuth.ts:133-136` cria sessao offline explicita com `user.id = 'offline-dev-admin'`.

**Chat / sessoes**
- `useAIChat.ts:275-511`: `sendMessage` monta contexto (tarefas pendentes, metas <100%, notas, historico recente de 10, resumo automatico >20 msgs) e chama `POST /api/ai/chat` consumindo SSE (`chunk`, `done`, `error`), com `skillSystemPrompt` (`useAIChat.ts:378`) e `agent` (`useAIChat.ts:379`) no corpo.
- Sessoes: `ai-sessions.repository.ts` — `fetchAISessions` (API com cache local por userId `ai_sessions_<userId>`, linhas 31-64), `createAISession` (API + fallback local, 66-115), `deleteAISession` (API DELETE + local, 142-159), mensagens em `ai_messages_<sessionId>` (165-171).
- `useAISessionManager.ts`: carrega sessoes/agentes (48-51), sincroniza historico da sessao (54-78), persiste resposta da IA ao fim do streaming (82-105), cria sessao com primeira mensagem (138-185).
- Acoes confirmaveis executam mutacoes reais: `AssistantWorkspacePage.tsx:116-142` (drawer) → `chatContext.handleConfirmAction` (`useAIChat.ts:184-231`) → handlers de App (`handleCompleteTaskFromAI`, etc. em `App.tsx:195-219`).

**Skills**
- `ai-skills-constants.ts:19-75`: `NATIVE_SKILLS` com slugs `revisao-semanal`, `meta-guiada`, `detectar-padroes`, `planejar-dia`, `resumo-contexto`, `criar-automacao`.
- `useCustomSkills.ts:10`: chave `custom_ai_skills` (localStorage direto); `addCustomSkill` (42-67) cria id `custom_<Date.now()>`, salva e emite evento.
- Anexo de skill na mensagem: `SkillAttachControl.tsx` (popover, chip, hook unico); em `AssistantHome.tsx:84` e `AssistantChatView.tsx:87` a skill viaja como `systemPrompt` (comentario IA-08 em `AssistantChatView.tsx:85-86`).
- `AssistantSkillLauncher.tsx:51-62` delega execucao a `useSkillExecutor`; `useSkillExecutor.ts` implementa `executeWeeklyReview` (34-48), `executeGuidedGoal` (51-74), `executePatternDetection` (77-85), `executeGenericSkill` (88-92), `executeDailyPlanner` (95-100).

**Agentes**
- `ai-agents.repository.ts`: `fetchAIAgents` (23-57) busca `GET /api/ai/agents`, combina `[...dbAgents, ...PRESET_AGENTS]` (linha 46) e sobrescreve cache local; `createAIAgent` (73-120) faz POST na API e, se falhar, mantem id local `agent_custom_<Date.now()>`; `deleteAIAgent` (124-147) chama `DELETE /api/ai/agents/:id` quando ha sessao e depois atualiza cache.
- `PRESET_AGENTS` em `ai-skills-constants.ts:81-117` (3 agentes com `allowedActions`).

**Conexoes / Atividade**
- `AssistantConnectionsView.tsx`: salva chave por provedor (38-52), ativa provedor (54-57), testa chave via `testAIProviderKey` (59-70); secao "Integracoes" com Google Calendar e Notion estatica ("Sem conexao", 164-190).
- `AssistantActivityView.tsx:27-88`: `mockActivities` hardcoded (8 entradas) com comentario "Mock data — estruturalmente pronto para dados reais via logAIActivity".
- `ai-activity.repository.ts:18-35`: `fetchAIActivityLog`/`logAIActivity` em localStorage `ai_activity_<userId>` via `lsGet`/`lsSet` (que tem try/catch interno, `preferences.repository.ts:18-36`), limite de 50 itens.

**Navegacao/UI**
- `AssistantSidebar.tsx`: secao "IA", Skills (badge Beta), Conexoes, Superagentes (Criar agente / Todos / Meus / Atividade), chats recentes (max 12), rodape com `usageCount`/`creditsLeft` com defaults `24`/`1500` (linhas 46-47) — `AssistantWorkspacePage.tsx:238-253` nao passa esses valores.
- `CreateSkillModal.tsx`: formulario (nome, gatilho "Usar quando...", system prompt, escopo) em overlay `fixed inset-0 z-50` (51).

---

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Workflows dedicados de skill sao inalcancaveis por divergencia de slug.** O launcher compara slugs ingleses (`AssistantSkillLauncher.tsx:119` `'weekly-review'`, `:130` `'guided-goal'`, `:137` `'pattern-detection'`), mas as skills nativas usam slugs em portugues (`ai-skills-constants.ts:22` `'revisao-semanal'`, `:32` `'meta-guiada'`, `:41` `'detectar-padroes'`). Resultado: as 3 skills nativas caem no fallback generico (`AssistantSkillLauncher.tsx:147-163`) e `WeeklyReviewWorkflow`, `GuidedGoalWorkflow` e `PatternDetectionWorkflow` nunca renderizam a partir do catalogo — todo o investimento em workflows dedicados e codigo morto em producao.

2. **Fluxo "Meta Guiada" promete criar no banco e nao entrega (cadeia quebrada em 2 pontos + slug).** `AppRouter.tsx:182` passa `onCreateGoalWithTasks` ao `AIHubView`, mas `AIHubView.tsx:43-51` NAO repassa ao `AssistantWorkspacePage`; a interface de `AssistantWorkspacePage` (`:20-28`) nem tem a prop; `AssistantWorkspacePage.tsx:186-193` (caso `skills`) nao passa `onCreateGoalWithTasks` ao `AssistantSkillLauncher` (que declara a prop em `:32`). Assim `onCreateGoalWithTasks` e sempre `undefined` e `executeGuidedGoal` cai no fallback `onLaunchSkillPrompt` (`useSkillExecutor.ts:71-73`): o botao "Criar Meta e Tarefas Associadas no Banco de Dados" (`GuidedGoalWorkflow.tsx:73`) apenas abre um chat com um prompt.

3. **Execucao de skill tem duas semânticas divergentes.** Pelo anexo (home/chat), o system prompt vai como `skillSystemPrompt` de verdade (`AssistantHome.tsx:84`, `AssistantChatView.tsx:87`). Pelo launcher, `executeGenericSkill` (`useSkillExecutor.ts:88-92`) envia o `systemPrompt` da skill como TEXTO DE USUARIO via `onLaunchSkillPrompt` → `startSessionFromPrompt` (`useAISessionManager.ts:187-196`) sem `attachedSkill` → `skillSystemPrompt` undefined. A mesma skill se comporta diferente conforme a entrada, e o "Executar Skill com o Assistente" polui o historico com as instrucoes cruas como mensagem do usuario.

4. **Saidas dos workflows sao cacadas, nao derivadas dos dados exibidos.** `executeWeeklyReview` (`useSkillExecutor.ts:34-48`) salva rascunho com `lessonsLearned` fixo ("Semana focada em organizacao de tarefas...") apesar de o `WeeklyReviewWorkflow.tsx:25-47` exibir contadores reais (concluidas/pendentes/metas) — o diagnostico mostrado nao alimenta o rascunho salvo. `executePatternDetection` (`useSkillExecutor.ts:77-85`) cria UMA tarefa generica ("Reorganizar tarefas atrasadas identificadas no diagnostico") em vez de resolver/reagendar os itens identificados — o botao se chama "Executar Resolucao Automatica de Gargalos" (`PatternDetectionWorkflow.tsx:48`).

5. **Agente = apenas "iniciar chat"; contexto do agente so vale na 1a mensagem e `allowedActions` nao e usado no cliente.** `startSessionFromAgent` (`useAISessionManager.ts:214-233`) so cria sessao e chama `sendMessage` com `options.agent` (via `initSessionWithMessage:177-182`). Nas mensagens seguintes, `AssistantWorkspacePage.tsx:165-169` chama `sendMessage` sem `agent` — a persona/instrucoes do agente somem apos o primeiro turno. `allowedActions` e enviado ao backend (`useAIChat.ts:379`) mas o cliente nunca filtra: `handleConfirmAction` (`useAIChat.ts:184-231`) executa qualquer tipo de acao independentemente do `allowedActions` do agente (`ai-skills-constants.ts:88,100,112`). Enforcement no backend: **informacao insuficiente** (codigo do servidor fora do escopo; nenhuma evidencia no cliente de gating).

6. **Duas fontes de verdade para mensagens com heuristica fragil.** `useAISessionManager.ts:34-45` mescla `localSessionMessages` com `chatContext.messages` usando `streamingMessageId` e, pior, `m.role === 'assistant'` (linha 38) — qualquer mensagem assistant no contexto global do provider durante streaming pode ser injetada na sessao errada. `chatContext.messages` e global por provider (`useAIChat.ts:111`, persistido por userId em `useAIChat.ts:127-144`), enquanto o hub usa `persistToThread:false`/`origin:'hub'` (`useAIChat.ts:280`) para excluir do thread — mecanismo duplo e facil de divergir.

7. **Exclusao de agente: botao morto na UI.** `AssistantAgentView.tsx:22` define `isOwned = agent.userId && agent.userId !== 'system'`; o botao de excluir so renderiza se `isOwned` (`:40-48`). Porem nenhum agente recebe `userId`: `createAIAgent` nao seta `userId` (`ai-agents.repository.ts:73-85`), o map do fetch nao mapeia `user_id` (`:34-45`) e `PRESET_AGENTS` nao tem o campo. Logo `isOwned` e sempre `false`: a aba "Meus agentes" sempre vazia (`:94-96`), badge sempre "Agente nativo" e `deleteAIAgent` e inalcancavel pela UI — mesmo tendo sido corrigido no repositorio.

8. **`deleteAIAgent` corrigido no repositorio, mas com ressalvas.** `ai-agents.repository.ts:130-142` agora chama `DELETE /api/ai/agents/:id` com Bearer token. Porem: (a) se a API retornar `!res.ok`, o cache local e atualizado mesmo assim (`:136-137`) e o agente "reaparece" no proximo `fetchAIAgents` autenticado (que sobrescreve o cache com `[...dbAgents, ...PRESET_AGENTS]`, `:46-48`); (b) `PRESET_AGENTS` sao re-adicionados a cada fetch — agentes nativos sao indeletaveis por construcao; (c) id local `agent_custom_<ts>` nao existe no banco → DELETE 404 (warn silencioso).

9. **Agente orfao do fallback local.** Sem token ou com falha de rede, `createAIAgent` retorna agente com id `agent_custom_<Date.now()>` so no localStorage (`ai-agents.repository.ts:87-118`). No proximo fetch autenticado, `saveAgents(combined)` (`:47`) sobrescreve o cache com dbAgents+PRESET e o orfao some do UI sem aviso — dado criado pelo usuario e perdido silenciosamente.

10. **Skills custom sem isolamento por userId e com gravacao nao guardada.** `useCustomSkills.ts:10` usa chave global `custom_ai_skills` (sem userId, sem prefixo `orga_app_` usado em todo o resto) → skills de um usuario vazam para outro no mesmo browser. `localStorage.setItem` em `useCustomSkills.ts:63` nao tem try/catch (diferente do padrao `lsSet`). Sem exclusao de skill (so existe `addCustomSkill`).

11. **Atividade da IA e shell com dados falsos.** `AssistantActivityView.tsx:27-88` renderiza `mockActivities` fixas; o componente nunca chama `fetchAIActivityLog` (`ai-activity.repository.ts:18-20`), embora `logAIActivity` seja chamado em `useAISessionManager.ts:205,226` e `AssistantWorkspacePage.tsx:132-137`. A linha 27 admite: "Mock data — estruturalmente pronto para dados reais". Rodape diz "atividades sao mantidas por 30 dias" (`:188`) sem respaldo em codigo (limite real e 50 itens em `ai-activity.repository.ts:34`).

12. **`logAIActivity` sem try/catch: risco mitigado, nao eliminado.** A funcao (`ai-activity.repository.ts:22-35`) usa `lsGet`/`lsSet`, que engolem erros internamente (`preferences.repository.ts:18-36`) → na pratica nao lanca. Ainda assim, em `AssistantWorkspacePage.tsx:132-137` a chamada esta ANTES do reset de estado (`:139-141`); se um dia lancar, o drawer nunca fecha. Em `useAISessionManager.ts:205,226` e `await`-ed dentro de `startSessionFromSkill/Agent` — uma rejeicao quebraria o fluxo de launch (baixa probabilidade hoje).

13. **Metricas falsas na sidebar.** `AssistantSidebar.tsx:46-47` usa defaults `usageCount = 24`, `creditsLeft = 1500`; `AssistantWorkspacePage.tsx:238-253` nao passa valores → "Usos da IA" e "Creditos restantes" sao numeros estaticos sem fonte de dados.

14. **Acessibilidade do `CreateSkillModal` insuficiente.** `CreateSkillModal.tsx:51-54`: overlay sem `role="dialog"`, sem `aria-modal`, sem focus trap, sem fechamento por Escape; botao fechar com apenas icone X sem `aria-label` (`:67-73`); labels sem `htmlFor`/`id`. `SkillAttachPopover` (`SkillAttachControl.tsx:110-158`) tambem sem `role`/`aria` de popover.

15. **Conexoes: funcional para chaves, placeholder para integracoes.** `AssistantConnectionsView.tsx:38-70` funciona (salvar/testar/ativar provedor). A secao "Integracoes" (`:164-190`) e estatica (Google Calendar e Notion "Sem conexao") com aviso textual de indisponibilidade — honesto, mas o item de menu "Conexoes" sugere mais do que entrega.

16. **Codigo morto/duplicado.** `executeDailyPlanner` (`useSkillExecutor.ts:95-100`) nunca e desestruturado no launcher (`AssistantSkillLauncher.tsx:51-62`). `fetchStoredAgents`/`createCustomAgent` sao alias (`ai-agents.repository.ts:59,122`). `AssistantWorkspacePage` usa `useCustomSkills` e o launcher usa outra instancia do mesmo hook (`useCustomSkills.ts:21-74`) — estados separados sincronizados por evento `storage`/custom event (`:31-40`), solucao fragil para multiplas instancias.

---

### 4. Comparacao com o padrao do mercado (Claude Skills, OpenAI GPTs, Assistants API)

| Aspecto | Organiza Hub (M05) | Claude Skills / OpenAI GPTs / Assistants API | Diferencial |
|---|---|---|---|
| Definição de skill | Nome + gatilho descritivo + system prompt + escopo (`CreateSkillModal.tsx`) | Arquivos de instrucao versionados (Claude), GPT com instrucoes+acoes+conhecimento, Assistants com tools/instructions | Modelo conceitual parecido (instrucao + gatilho), mas sem versionamento, sem files/tools |
| Execucao de skill | Workflow determinístico cacado ou injecao do prompt como texto de usuario (`useSkillExecutor.ts:88-92`) | Skill interage com tools (web/file/code) e modelo vê instruções como system-level; GPTs executam acoes declaradas | Atrasado: "execucao" aqui e prompt-echo ou regras fixas; nao ha tools nem agentic loop |
| Agente | "Iniciar" abre chat com systemPrompt na 1a mensagem; `allowedActions` declarado mas nao aplicado | Assistants/GPTs tem tool-use real, file search, RAG, stateful threads com instructions persistentes por thread | Muito atrasado: agente e um chat com prompt; sem loop, sem tools, sem persistencia de identidade |
| Permissoes | `allowedActions` viaja no payload (`useAIChat.ts:379`) sem gating client-side; backend **informacao insuficiente** | OpenAI Assistants: tools e `permissions` no API; Claude: hooks/permissions por tool | Atrasado e sem verificacao possivel no cliente |
| Persistencia | Sessao por userId (`ai_sessions_<userId>`), mensagens por sessao | Threads stateful no servidor | Adequado em modelo, fragil na implementacao (2 fontes de verdade) |
| Atividade/telemetria | Mock estatico (`AssistantActivityView.tsx:27-88`) | Dashboards de usage/evals | Atrasado: nao ha feed real |

Classificacao geral: o desenho conceitual (skill = instrucao + gatilho; agente = persona + acoes) e alinhado ao mercado, mas a execucao real esta **atrasada do mercado** (sem agentic loop/tools), com **erros** de integracao (slug mismatch, cadeia quebrada) e **incompleto** (atividade mock, metricas falsas, sem delete de skill).

---

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Workflows dedicados inalcancaveis (slug mismatch EN vs PT) | Errado | 3 skills nativas mostram so o fallback generico; funcionalidade construida e nunca entregue |
| "Criar Meta e Tarefas no Banco" nao cria nada (prop nunca conectada) | Errado | Botao promete persistencia e so abre chat; quebra confianca no produto |
| `allowedActions` nao enforced (cliente) / verificacao backend ausente | Atras-do-mercado | Agente declara acoes que o chat pode executar livremente; risco de acao fora do escopo |
| Execucao de skill generica envia system prompt como texto de usuario | Errado | Instrucoes cruas entram no historico; semantica difere do anexo por popover |
| Workflows com saidas cacadas (revisao semanal, deteccao de padroes) | Incompleto | Diagnostico exibido nao alimenta a saida; "resolucao automatica" cria 1 tarefa generica |
| Exclusao de agente inalcancavel (sem `userId` em nenhum agente) | Errado | `deleteAIAgent` corrigido no repositorio, mas botao nunca renderiza |
| Agente orfao do fallback local (id `agent_custom_<ts>`, sem userId) | Errado | Dado do usuario some no proximo fetch autenticado; sem rastreio |
| Skills custom sem isolamento por userId e sem delete | Errado | Vazamento entre usuarios no mesmo browser; dados imutaveis |
| Atividade da IA mock (nao le `fetchAIActivityLog`) | Incompleto | Historico falso em producao; log real gravado mas invisivel |
| Metricas da sidebar estaticas (24 usos / 1500 creditos) | Incompleto | Numeros falsos no rodape do hub |
| Contexto do agente so na 1a mensagem da sessao | Errado | Persona se perde no meio da conversa |
| Modal sem acessibilidade (role/aria/focus/Escape) | Incompleto | Violacao de acessibilidade basica; teclado/tela-leitor quebrados |
| Sem versionamento/export/import de skills e agentes | Atras-do-mercado | Mercado (Claude/OpenAI) versiona e compartilha; aqui tudo e efemero/local |

---

### 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar slugs** das skills nativas para os valores esperados no launcher (ou o inverso) e adicionar um teste unitario que garanta que toda skill nativa com workflow dedicado o encontre (`AssistantSkillLauncher.tsx:119-143` vs `ai-skills-constants.ts:21-75`).
2. **Completar a cadeia `onCreateGoalWithTasks`**: adicionar a prop em `AssistantWorkspacePageProps`, repassa-la do `AIHubView.tsx:43-51` ao workspace e ao `AssistantSkillLauncher`, e validar com um fluxo de teste ponta-a-ponta.
3. **Enforcar `allowedActions` no cliente**: filtrar `confirmableAction`/`suggestedTask`/`compositeAction` contra `agent.allowedActions` antes de exibir o drawer (`AssistantWorkspacePage.tsx:116-122` / `useAIChat.ts:184-231`), e verificar/documentar o enforcement no backend.
4. **Persistir o agente na sessao**: salvar `agentId`/`systemPrompt` na sessao (`ai-sessions.repository.ts:66-115` ja tem `agentId`) e re-anexar `options.agent` em todo `sendMessage` daquela sessao (`AssistantWorkspacePage.tsx:165-169`).
5. **Resolver as duas fontes de verdade**: derivar as mensagens do hub exclusivamente do repositorio da sessao (`ai_messages_<sessionId>`) e usar `chatContext.messages` apenas como origem do streaming; remover a heuristica `m.role === 'assistant'` (`useAISessionManager.ts:34-45`).
6. **Eliminar o agente orfao**: em `createAIAgent` (`ai-agents.repository.ts:73-120`), se nao houver token/API, marcar `userId` e `localOnly:true`, preservar no cache apos fetch autenticado (nao sobrescrever com `saveAgents(combined)` cego em `:46-48`) e mostrar badge/aviso; ou bloquear criacao sem autenticacao.
7. **Corrigir o CRUD de agentes na UI**: propagar `userId` (do contexto) no map do fetch e no `createAIAgent` para reativar "Meus agentes" e o botao excluir (`AssistantAgentView.tsx:22,40-48,94-96`); tratar `!res.ok` no DELETE como falha visivel (toast) em vez de warn silencioso (`ai-agents.repository.ts:136-137`).
8. **Isolar skills custom por userId** (`custom_ai_skills_<userId>`, prefixo `orga_app_`), envolver `localStorage.setItem` em try/catch (`useCustomSkills.ts:63`) e adicionar exclusao/edicao de skill na galeria.
9. **Tornar a atividade real**: `AssistantActivityView` deve consumir `fetchAIActivityLog(userId)` (com efeito de carregamento), remover `mockActivities`; ajustar o rodape de "30 dias" para o limite real (50 itens).
10. **Derivar saidas dos dados**: `executeWeeklyReview` deve compor `lessonsLearned`/`focusNextWeek` a partir dos contadores reais de tarefas/metas/habitos; `executePatternDetection` deve listar/reagendar as tarefas atrasadas de fato (usar `onRescheduleBatchFromAI`), nao criar 1 tarefa generica.
11. **Remover metricas falsas**: ou ligar `usageCount`/`creditsLeft` a fonte real (contagem de sessoes/atividade; API de creditos) ou ocultar o rodape da sidebar.
12. **Acessibilidade do modal**: `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, fechamento por Escape e `aria-label` no botao X (`CreateSkillModal.tsx:51-74`); mesmos cuidados no `SkillAttachPopover`.
13. **Eliminar codigo morto e padronizar**: remover `executeDailyPlanner` nao usado (`useSkillExecutor.ts:95-100`) ou conecta-lo a uma skill; consolidar instancias de `useCustomSkills` em um unico estado (ex.: contexto) em vez de eventos `storage`/custom (`useCustomSkills.ts:31-40`); remover alias `fetchStoredAgents`/`createCustomAgent`.

---

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Unificar slugs e testar roteamento de workflows | Correcao de bug | Alto | Baixo | 1 | Funcionalidade ja construida (workflows) fica invisivel; correcao de 1 linha + teste |
| Enforcar `allowedActions` no cliente | Correcao/seguranca | Alto | Medio | 2 | Acoes fora do escopo do agente podem executar mutacoes reais no banco |
| Re-anexar agente em toda mensagem da sessao | Correcao | Alto | Baixo | 3 | Sem isso, "agente" e so um prompt de abertura; quebra a promessa do produto |
| Corrigir cadeia `onCreateGoalWithTasks` | Correcao | Alto | Baixo | 4 | Botao que promete criar meta no banco e nao cria |
| Propagar `userId` em agentes (CRUD UI) | Correcao | Medio | Baixo | 5 | Reativa "Meus agentes" e exclusao; sem isso `deleteAIAgent` corrigido fica inutil |
| Eliminar agente orfao do fallback local | Correcao | Medio | Medio | 6 | Perda silenciosa de dados do usuario |
| Unificar fonte de mensagens da sessao | Refatoracao | Alto | Medio | 7 | Heuristica `role==='assistant'` pode injetar mensagem de outra sessao |
| Atividade real (remover mock) | Funcionalidade | Medio | Baixo | 8 | Historico falso em producao; log real ja existe |
| Isolar skills por userId + try/catch + delete | Correcao | Medio | Medio | 9 | Vazamento entre usuarios no mesmo browser |
| Derivar saidas dos workflows dos dados reais | Funcionalidade | Medio | Medio | 10 | Workflows cacados geram saidas que contradizem o diagnostico mostrado |
| Acessibilidade dos modais | Qualidade | Medio | Baixo | 11 | Requisito basico de acessibilidade |
| Metricas da sidebar reais ou ocultas | Qualidade | Baixo | Baixo | 12 | Numeros falsos minam confianca |
| Versionamento/export de skills e agentes | Atras-do-mercado | Medio | Alto | 13 | Diferencial de mercado, pos-gabarito dos bugs acima |

---

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 4.5 / 10**

O chat com IA, sessoes e acoes confirmaveis funcionam de ponta a ponta (streaming SSE, persistencia com fallback, undo), mas o modulo de **agentes e skills** — o coracao do Hub — entrega muito menos do que promete: workflows dedicados inalcancaveis (slug mismatch), "Meta Guiada" que nao persiste, agente que e so um chat de 1 turno com `allowedActions` nao enforced, exclusao de agente morta na UI, skills sem isolamento por usuario, atividade mock e metricas falsas. Base solida de chat; camada de agencia/skill em estado de prototipo com bugs de integracao.

---

### Conflitos documentais (subsecao final)

- **Slug de skills**: `ai-skills-constants.ts` (PT: `revisao-semanal`, `meta-guiada`, `detectar-padroes`) x `AssistantSkillLauncher.tsx:119-143` (EN: `weekly-review`, `guided-goal`, `pattern-detection`). Nenhum comentario no codigo documenta qual padrao e o correto; o efeito e que os workflows dedicados nunca disparam.
- **"Atividades mantidas por 30 dias"** (`AssistantActivityView.tsx:188`) x implementacao `ai-activity.repository.ts:34` (limite de 50 itens, sem TTL de 30 dias).
- **"Confirmação explícita ativa"** (`CreateAgentForm.tsx:148-149` e `AssistantAgentView.tsx:65`) x `allowedActions` declarados nos presets (`ai-skills-constants.ts:88,100,112`) que nao sao aplicados em nenhuma camada verificavel no cliente (`useAIChat.ts:184-231`).
- **Rodape "Usos da IA" / "Creditos restantes"** (`AssistantSidebar.tsx:46-47`) apresenta valores de default como se fossem dados de uso; `AssistantWorkspacePage.tsx:238-253` nao fornece fonte.
- **`AIHubView` recebe `onCreateGoalWithTasks`** (`AppRouter.tsx:182`) mas nao o repassa (`AIHubView.tsx:43-51`) — interface declara contrato que o fluxo nunca cumpre.
- **`fetchAIAgents` sobrescreve cache com db+preset** (`ai-agents.repository.ts:46-48`) enquanto `deleteAIAgent` atualiza o mesmo cache (`:144-146`) — os dois caminhos divergem sobre o que e "fonte de verdade" para agentes locais.
- **Comentario de auditoria anterior (D5)** em `ai-agents.repository.ts:125-127` afirma que o delete agora chama a API — verdadeiro no repositorio, porem contradito na pratica pela UI (`AssistantAgentView.tsx:22,40-48`) que nunca permite chegar ao repositorio.

---

### Anexo — Revalidacao dos 8 itens da Rodada 2

1. **(1) `deleteAIAgent` sem DELETE na API** → **[ALTERADO] (parcialmente resolvido)**. Agora chama `DELETE /api/ai/agents/:id` quando ha sessao (`ai-agents.repository.ts:130-142`). Ressalvas: botao de excluir nunca renderiza (nenhum agente tem `userId`, `AssistantAgentView.tsx:22,40-48`); `!res.ok` ainda atualiza cache (`:136-137`); PRESET_AGENTS sao re-adicionados a cada fetch (`:46`).
2. **(2) userId default `offline-dev-admin`** → **[ALTERADO]** (risco residual). `App.tsx:282` passa `session?.user?.id` real; offline usa id explicito `offline-dev-admin` (`useAppAuth.ts:133-136`); `AIHubView.tsx:44` repassa do contexto. O default em `AssistantWorkspacePage.tsx:33` so vale se o componente for usado fora do `AIHubView` (nao ha outro uso hoje).
3. **(3) agent run = so inicia chat; `allowedActions` nao enforced** → **[PERSISTE]** com agravante. `startSessionFromAgent` (`useAISessionManager.ts:214-233`) so cria sessao; o contexto do agente vale apenas na 1a mensagem (`AssistantWorkspacePage.tsx:165-169` nao re-anexa `agent`); `handleConfirmAction` (`useAIChat.ts:184-231`) nao filtra por `allowedActions`. Enforcement no backend: **informacao insuficiente** (sem acesso ao codigo do servidor).
4. **(4) skills custom em chave global `custom_ai_skills`** → **[PERSISTE]**. `useCustomSkills.ts:10` sem userId, sem prefixo `orga_app_`; `setItem` sem try/catch (`:63`); sem delete de skill.
5. **(5) `createAIAgent` fallback cria agente orfao `agent_custom_<ts>`** → **[PERSISTE]**. `ai-agents.repository.ts:75,87-118`; sem `userId`; orfao some quando fetch autenticado sobrescreve o cache (`:46-48`).
6. **(6) duas fontes de verdade para mensagens** → **[PERSISTE]**. `useAISessionManager.ts:34-45`: mescla `localSessionMessages` + `chatContext.messages` com heuristica `m.id === streamingMessageId || m.role === 'assistant'` (`:37-39`); contexto global por provider (`useAIChat.ts:111,127-144`) x persistencia por sessao (`ai-sessions.repository.ts:165-171`).
7. **(7) ConnectionsView/ActivityView shells?** → **[ALTERADO]**. ConnectionsView e funcional para chaves API/teste/ativacao (`AssistantConnectionsView.tsx:38-70`); secao "Integracoes" e placeholder (`:164-190`). ActivityView continua **[PERSISTE]** shell: `mockActivities` fixas (`AssistantActivityView.tsx:27-88`), nunca le `fetchAIActivityLog`.
8. **(8) `logAIActivity` sem try/catch bloqueia fluxo?** → **[ALTERADO] (risco baixo)**. `lsGet`/`lsSet` engolem erros (`preferences.repository.ts:18-36`) → nao lanca hoje. Risco residual: chamada em `AssistantWorkspacePage.tsx:132-137` fica antes do reset de estado (`:139-141`) e `useAISessionManager.ts:205,226` a aguarda no fluxo de launch sem try/catch proprio.

---

*Fim do relatorio M05. Todas as afirmacoes referenciam arquivos/linhas lidos nesta sessao. Itens sem evidencia no codigo-fonte (ex.: enforcement de `allowedActions` no backend, TTL real de atividades) foram marcados como **informacao insuficiente**.*
