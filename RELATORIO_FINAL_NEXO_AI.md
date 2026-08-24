# Auditoria Definitiva — Módulo Assistente Virtual NEXO AI

**Produto:** Organiza Hub
**Módulo:** Assistente Virtual NEXO AI
**Tipo de análise:** Principal Product Analyst + Senior UX Auditor + Competitive Intelligence Researcher
**Fonte de verdade:** Código-fonte completo do projeto (front-end React + backend Express + migrações Supabase) + duas passagens anteriores de auditoria
**Data:** 06/08/2026

> **Metodologia:** Esta auditoria consolida duas passagens anteriores (a primeira baseada em 21 ficheiros enviados manualmente; a segunda com leitura do projeto completo) e fecha as 5 lacunas que ficaram em aberto na segunda passagem. Foram lidos diretamente nesta rodada final: `server.ts` (registo de rotas), `server/controllers/ai.controller.ts`, `src/hooks/useAISessionManager.ts`, `src/data/repositories/ai-sessions.repository.ts`, `src/components/AssistantWorkspacePage.tsx`, `src/components/DailyBriefingCard.tsx`, `src/components/ExecutionChainCard.tsx`, `src/components/notes/useNoteAIActions.ts`, e feita busca exaustiva por endpoints e limites de mensagens.

---

## ASISTENTE VIRTUAL NEXO AI

### 1. Função no produto

O NEXO AI é a **camada de inteligência transversal** do Organiza Hub: lê o estado completo do workspace (tarefas, metas, hábitos, notas, planos, planeamento diário, revisões, activity log) e atua sobre ele de duas formas:

1. **Conversacional** — chat com duas superfícies: painel flutuante global (`AIAssistant.tsx`, presente em todos os separadores exceto `ai_hub`) e Hub de IA dedicado em ecrã inteiro (`AIHubView.tsx` → `AssistantWorkspacePage`).
2. **Operacional** — executa ações reais no sistema (concluir/reagendar tarefas, criar hábitos/notas/metas, operações em lote, criar regras de automação) sempre com **confirmação do utilizador**, e com **undo** em pelo menos parte das ações.

Posicionamento dentro da proposta de valor: o NEXO não é um chatbot accessory — é o **orquestrador que liga os módulos** (tarefas ↔ metas ↔ hábitos ↔ revisões ↔ automações). É, potencialmente, a principal alavanca de retenção e diferenciação do produto.

### 2. O que já existe

Inventário baseado em evidência de código:

**Superfícies e UX de chat**
- Painel flutuante (botão fixo, `Ctrl/Cmd+K`, `Esc` fecha, focus trap, backdrop) e Hub de IA em ecrã inteiro com layout próprio (`App.tsx` trata `ai_hub` com overflow/padding distintos).
- Streaming de resposta com cursor animado e `aria-live`; botão **parar** (abort); **regenerar** última resposta; **editar e reenviar** a última mensagem (`↑`); copiar resposta; timestamps no hover; retry em erro.
- Markdown com GFM nas respostas; label de provider por mensagem ("via {provider}"); badge de modelo no header (NEXO-1 para provider integrado).
- **Sugestões dinâmicas contextuais** calculadas do estado real: tarefas atrasadas, tarefas de hoje, sobrecarga semanal (`detectWeeklyOverload`), streaks de hábitos (`AIAssistant.tsx`).
- **@menções** com autocomplete (tarefas não concluídas, metas <100%, notas; limite de 40) com navegação por teclado.
- Empty state com quick prompts (`AIAssistantEmptyState`); composer da home com frases rotativas (`AIHomeComposer`).
- Chip de **context snapshot** (contagens de tarefas/metas/hábitos/notas/planos/mensagens enviados ao modelo) — transparência rara no mercado.
- Chips clicáveis de **entidades referenciadas** na resposta, com navegação para o separador/entidade; chips de **fontes citadas** (notas usadas como fonte).

**Ações e agência (a camada mais forte)**
- Ações confirmáveis com cartão dedicado: `complete_task`, `reschedule_task`, `link_task_goal`, `create_habit`, `create_note`.
- **Ações em lote** (`reschedule_batch`, `complete_batch`) com confirmação parcial por IDs filtrados (`BatchActionCard`).
- Ação composta `save_weekly_review` (cartão com score de bem-estar e focos).
- **Proposta de automação** a partir do chat (`ProposedAutomationCard` → cria regra real no motor de automações via `handleCreateAutomationRuleFromAI`).
- Cartão de tarefa sugerida **editável** antes de criar, com vínculo a meta (`SuggestedTaskEditorCard`).
- **Undo** pós-confirmação (`undoSnapshots`, `undoableIds`, `handleRestoreTaskStatus`) — evidenciado para estado de tarefas; cobertura para hábitos/notas/automações: **informação insuficiente**.
- Handlers reais ligados no `App.tsx`/`useAIHandlers`: 11 handlers de IA que mutam dados de verdade.

**Skills, agentes e fluxos guiados**
- **6 skills nativas** (`ai-skills-constants.ts`): Revisão Semanal, Meta Guiada com Marcos, Detectar Padrões e Gargalos (beta), Planejar o Dia, Resumir Workspace, Propor Automação — cada uma com system prompt próprio.
- **3 "Superagentes" preset** (Planejamento Estratégico, Triagem e Limpeza, Performance e Hábitos) com `allowedActions` (whitelist de ações) e modelo default por agente; **agentes customizados** criáveis pelo utilizador.
- Fluxos guiados fora do chat: `AIReviewFlow` (revisão semanal gerada por `/api/gemini/generate-review`, rascunho **editável** — lições, 3 focos, bem-estar — com "gerado há X min"), `AIPatternsFlow` (deteção de padrões de hábitos via `/api/gemini/detect-patterns`, com empty state sem hábitos e CTA para o módulo), e três cartões de workflow (`WeeklyReviewWorkflow`, `PatternDetectionWorkflow`, `GuidedGoalWorkflow`).

**Persistência e governação**
- Conversa principal em **Supabase** (`ai_conversations`, upsert por utilizador, **limitada às últimas 30 mensagens** — confirmado em `ai-conversations.repository.ts`, comentário C3).
- Infra de **multi-sessão** (`ai_sessions`/`ai_session_messages`), **agentes custom** e **activity log de IA** — tudo em **localStorage** (comentários no código confirmam: "tabelas não existem no banco"; activity log limitado a 50 itens).
- **BYOK** (provider/chave/modelo próprios, passados aos endpoints), aviso de privacidade no composer, **exportação da conversa em .md antes de limpar** o histórico, feedback 👍/👎 por mensagem.

**Briefing diário (novo dado desta rodada)**
- `DailyBriefingCard` no Dashboard: briefing determinístico (tarefas de hoje, atrasadas, hábitos em risco) com **ações confirmáveis** (concluir, adiar para hoje, marcar hábito) + botão "Resumo do NEXO" que dispara chamada de IA **manual e opcional** via `/api/digest/today/ai-touch`. **Não é proativo** — não há agendamento nem notificação.

### 3. Avaliação crítica

**Pontos fortes (raros no segmento de produtividade pessoal):**
- **Ação com confirmação + undo + lote com seleção parcial** é o padrão de excelência em AI agents (human-in-the-loop). A maioria dos concorrentes pessoais (Todoist, TickTick, Reflect) tem IA de leitura/geração, não de escrita confirmada.
- **Fecho de ciclo IA → automação**: a IA não só recomenda, cria a regra no motor de automações. Isto é diferencial estrutural.
- Transparência (context snapshot, provider por mensagem, aviso de privacidade, export antes de apagar) e acessibilidade (focus trap, aria-live, aria-pressed) acima da média.
- Sugestões dinâmicas calculadas do estado real (não hardcoded) — bom sinal de "IA contextual" e não "chat colado".
- O pipeline de extração de ações no servidor (`extractors.ts`) tem defesas em várias camadas (validação de enums, remoção de marcadores residuais, `createMarkerSafeChunkFilter` que esconde marcadores durante o streaming) — mais sofisticado do que a primeira leitura sugeria.

**Fragilidades (por ordem de gravidade):**

1. **🔴 CRÍTICO — Endpoints de IA sem autenticação.** Confirmado nesta rodada: `app.post('/api/ai/chat', AIController.chatHandler)` está registado no `server.ts` **sem middleware de autenticação** — apenas o `aiLimiter` global por IP (30 pedidos/10 min). O `chatHandler` também **não** chama `getAuthenticatedUserId` internamente (ao contrário dos handlers de sessões). O mesmo se aplica a `/api/ai/summarize`, `/api/ai/test-key`, `/api/ai/stats` (expõe telemetria de todos os utilizadores!) e `/api/ai/semantic-search`. **Risco**: qualquer pessoa que descubra o endpoint pode consumir as chaves de sistema (Groq/Gemini/OpenAI) sem autenticação, gerando custo e potencial abuso. É o ponto de maior risco técnico do módulo.

2. **🔴 CRÍTICO — Ações de IA sobre notas estão QUEBRADAS (novo achado).** O `useNoteAIActions.ts` chama `/api/ai/extract-tasks` e `/api/ai/summarize-note`, mas **esses endpoints não existem** no servidor (busca exaustiva: 0 resultados). O `server.ts` regista apenas `/summarize`, `/test-key`, `/chat`, `/stats`, `/feedback`, `/semantic-search`, `/sessions*`, `/catalog`. Ou seja: **"Extrair tarefas" e "Resumir nota" via IA retornam 404** — funcionalidades documentadas e com UI construída, mas mortas no backend. Nenhuma das auditorias anteriores apanhou isto.

3. **Persistência fragmentada e arriscada.** Sessões, mensagens de sessão, agentes custom e activity log vivem só em `localStorage`: perdem-se com limpeza do browser, não sincronizam entre dispositivos, e estão sujeitos a quota (~5MB). A conversa principal está na nuvem mas **capada a 30 mensagens** — ou seja, o produto tem "amnésia" estrutural. Para um assistente cujo valor cresce com histórico, isto é a lacuna arquitetural nº 1. **Confirmado**: `ai-sessions.repository.ts` usa 100% localStorage; `session.service.ts` no servidor é código morto que grava em tabelas que não existem.

4. **Duas arquiteturas de sessão que nunca se encontram.** O `session.service.ts` no servidor grava sessões em `ai_sessions`/`ai_session_messages` no Supabase, mas não existe migração para essas tabelas (procurado em `supabase_migrations/` inteiro). O cliente usa os repositórios localStorage. O código do servidor para sessões está morto e engana quem lê o código a pensar que há persistência real.

5. **Parsing por marcadores de texto.** `extractors.ts` usa regex ancorados ao fim da string (`$`). Se o modelo escrever qualquer coisa depois do marcador — mesmo um espaço a mais — a extração falha silenciosamente, o `stripRawActionMarkers` apaga o marcador cru, e o utilizador fica a ler uma resposta que parece propor uma ação mas sem botão. Não há log nem aviso desse tipo de falha.

6. **Deteção de erro por string mágica**: `msg.content.includes('⚠️')` decide se mostra "Tentar novamente". Se o modelo mudar o emoji, a UX de erro morre. Erro deve ser campo estruturado (`msg.status = 'error'`).

7. **Dois sistemas de design a coexistir.** `AIReviewFlow`/`AIPatternsFlow` usam o design system da app (zinc/violet, light+dark). `WeeklyReviewWorkflow`, `PatternDetectionWorkflow` e `GuidedGoalWorkflow` têm **cores dark hardcoded** (`#1e2024`, `#282a2e`, `#afc6ff`) — ficam quebrados em light mode e denunciam duas gerações de código. Incoerência interna visível.

8. **Código morto e dados hardcoded**: em `GuidedGoalWorkflow`, o ramo `else` (título vazio → `onLaunchSkillPrompt`) é inalcançável porque o botão fica `disabled` sem título; categorias limitadas a 5 valores fixos.

9. **Modelos default obsoletos em toda a cadeia**: `gemini-1.5-flash` (família 1.5 descontinuada), `llama-3.1-8b-instant` (Groq), `gpt-4o-mini` (OpenAI) nos defaults do servidor; `llama-3.1-70b-versatile` e `mixtral-8x7b-32768` (ambos descontinuados pela Groq) na lista de modelos oferecida ao utilizador em `aiProviders.ts`. Sem cadeia de fallback nem superfície de custo/uso.

10. **Contexto por "dump completo".** O aviso de privacidade confirma: tarefas, metas, hábitos e notas são enviados como contexto. Não há evidência de retrieval seletivo/ranking. Com workspaces grandes: custo sobe, latência sobe, qualidade cai (contexto diluído). O `planning` chega ao provider como **array de 1 elemento** (só o planeamento atual) — o histórico de planeamentos (`recentPlanningEntries`) não alimenta a IA.

11. **Dados enviados e nunca lidos.** O cliente manda `recentActivity` (últimas 20 entradas do log de atividade) em cada pedido a `/api/ai/chat`. Confirmado por grep em todo o `server/` que essa propriedade **nunca é lida** em lado nenhum do backend. É payload morto — ocupa espaço no pedido e não influencia a resposta da IA.

12. **IA cega ao calendário.** A app tem sync com Google Calendar (`useCalendarSync`, eventos, `calendarLimiter` dedicado), mas o `AIChatProvider` não recebe eventos nem disponibilidade. A skill "Planejar o Dia" planeia sem saber as horas livres do utilizador.

13. **"Superagentes" são personas, não agentes.** Têm system prompt e whitelist de ações, mas não há evidência de execução autónoma, agendamento ou iniciativa própria. O nome promete agência; a implementação entrega perfis de chat. Expectativa vs. realidade = risco de desilusão.

14. **Loop de feedback aberto**: 👍/👎 fica gravado na mensagem, mas não há evidência de agregação, análise ou influência no sistema. Activity log de IA em localStorage com cap de 50 reforça a leitura: telemetria decorativa.

15. **@menção é só texto**: insere `@Título` no input; não há evidência de referência estruturada (ID) resolvida no contexto enviado ao modelo — títulos ambíguos/renomeados quebram a ligação.

16. **Semantic search é reranking por LLM, não embeddings.** `semanticSearch.service.ts` manda até 30 itens para o modelo, pede um JSON com scores de relevância, e filtra por score mínimo 40. Funciona para workspaces pequenos, mas escala mal e custa uma chamada de LLM inteira só para pesquisar. Retrieval de notas é lexical (`noteSearch.ts`), rápido e sem custo, mas não apanha sinónimos nem parafraseamento.

### 4. Comparação com o mercado

| Dimensão | Referência | Posição do NEXO |
|---|---|---|
| Ações de escrita com confirmação e undo | Notion AI (escrita recente, sem undo granular), Todoist/TickTick (IA essencialmente de leitura), ClickUp Brain (ações, sem undo fino) | **Acima da média** — lote + undo + confirmação parcial é best-in-class no segmento pessoal |
| IA → automação real | ClickUp Brain/Autopilot é o único próximo; Todoist/TickTick/Sunsama: inexistente | **Acima da média / diferencial** |
| UX de chat (streaming, regenerar, editar, sugestões) | ChatGPT/Claude/Notion AI | **Na média** — paridade honesta |
| Transparência e privacidade (BYOK, snapshot de contexto, export, aviso) | Apps pessoais raramente têm BYOK + snapshot | **Acima da média** |
| Histórico multi-conversa, pesquisa, memória | ChatGPT, Notion AI, Reflect (histórico ilimitado, threads, memória) | **Abaixo da média** — 1 conversa, 30 mensagens, sem pesquisa |
| Agendamento inteligente com calendário | Motion, Morgen, Reclaim (núcleo do produto) | **Ausente** — a IA não vê o calendário |
| Proatividade (briefing diário, agentes agendados, alertas iniciados pela IA) | Motion (auto-scheduling), ClickUp (autopilot), Sunsama (ritual guiado, mas humano) | **Ausente** — tudo é iniciado pelo utilizador; o `DailyBriefingCard` é manual |
| Voz e anexos no chat | ChatGPT/Notion/Reflect: padrão | **Ausente** — composer só texto; a app tem anexos mas o chat não |
| Skills/agentes configuráveis | ClickUp Brain agents, GPTs | **Na média** em configuração; **abaixo** em execução (sem autonomia) |
| Ritual de revisão semanal | Sunsama/Reflect (ritual com tendências e histórico) | **Na média** — geração boa, mas sem tendência temporal nem lembrete |
| Segurança de endpoints (autenticação) | Qualquer SaaS com backend | **Abaixo da média / risco grave** — endpoints de IA sem auth |
| Ações de IA sobre notas (extrair/resumir) | Notion AI, Reflect (núcleo) | **Quebrado** — UI existe, endpoints não existem (404) |

### 5. Funcionalidades ausentes ou fracas

**Lacunas críticas**
- **Autenticação nos endpoints de IA** — `/api/ai/chat`, `/summarize`, `/test-key`, `/stats`, `/semantic-search` sem `getAuthenticatedUserId` nem middleware. Risco de abuso das chaves de sistema.
- **Endpoints de notas quebrados** — `/api/ai/extract-tasks` e `/api/ai/summarize-note` não existem; a UI de extração/resumo de notas está morta.
- **Persistência cloud de sessões/agentes/atividade** (hoje localStorage) — sem ela, multi-dispositivo e confiabilidade ficam comprometidos; é também pré-requisito para memória e telemetria.
- **Histórico real (>30 mensagens) e multi-conversa com pesquisa** — o assistente "esquece"; padrão de mercado há anos.
- **Contexto de calendário** — a skill de planeamento diário opera sem agenda; é o gap que separa o NEXO de Motion/Morgen.
- **Parsing estruturado de ações** (function calling) — o mecanismo atual por marcadores de texto é um risco técnico silencioso.
- **Modelos default atualizados + fallback** — presets com `gemini-1.5-flash` e modelos Groq descontinuados tendem a falhar.

**Melhorias relevantes**
- Memória de longo prazo (factos/preferências extraídos e injetados como resumo, com gestão pelo utilizador).
- Briefing diário proativo (o `DailyBriefingCard` já existe; falta o motor: scheduler + notificação usando `notificationPrefs`).
- Revisão semanal com lembrete agendado e tendência de bem-estar semana-a-semana.
- Deteção de padrões cruzando tarefas + activity log (hoje: só hábitos) e execução periódica automática.
- Undo universal (hábitos, notas, automações — não só tarefas).
- @menção com referência estruturada (ID de entidade, não texto).
- Estado de erro estruturado na mensagem (substituir o `includes('⚠️')`).
- Unificação visual dos 3 workflow cards hardcoded-dark.
- Remover `recentActivity` do payload (ou usá-lo de facto no backend).

**Otimizações opcionais**
- Anexos e voz no composer; visibilidade de custo/tokens; dashboard de feedback 👍/👎; sugestões dinâmicas também no Hub (hoje só no painel flutuante, aparentemente).

**Diferenciais estratégicos**
- Agentes com execução agendada/autónoma (ex.: "Triagem" corre domingo 18h e propõe redistribuição da semana).
- "IA que age com undo" como identidade de marca — ninguém no segmento pessoal comunica isto.
- Automações propostas proativamente (a IA deteta repetição no activity log e sugere regra — meio caminho já anda).

### 6. Melhorias recomendadas

1. **🔴 Adicionar autenticação a todos os endpoints de IA** (`getAuthenticatedUserId` no `chatHandler`, `summarizeHandler`, `testKeyHandler`, `statsHandler`, `feedbackHandler`, `semanticSearchHandler`). *Impacto:* elimina o risco de abuso das chaves de sistema; alinha com os handlers de sessões que já autenticam. É o item de maior risco técnico.
2. **🔴 Criar os endpoints `/api/ai/extract-tasks` e `/api/ai/summarize-note`** (ou reencaminhar para os endpoints existentes com a lógica adequada). *Impacto:* ressuscita funcionalidades documentadas e com UI construída; hoje o utilizador clica e recebe erro.
3. **Migrar `ai_sessions`, `ai_session_messages`, `ai_agents`, `ai_activity` para Supabase** (tipos já modelados) e **apagar o `session.service.ts` morto** (ou criar a migração e ligar o cliente aos endpoints). *Impacto:* elimina perda de dados, habilita multi-dispositivo e desbloqueia memória/telemetria. É fundação.
4. **Subir o cap de 30 mensagens e expor lista de conversas com pesquisa** no Hub. *Impacto:* retenção — o utilizador constrói histórico com o produto em vez de o perder semanalmente.
5. **Passar eventos/disponibilidade do Google Calendar ao `AIChatProvider`** e reescrever a skill "Planejar o Dia" para alocar prioridades nos blocos livres. *Impacto:* transforma a skill mais "vendável" num planeamento realista; paridade com Motion/Morgen no caso de uso nº 1.
6. **Adotar function calling/structured output** para ações (manter os cartões de confirmação). *Impacto:* fiabilidade das ações deixa de depender de formatação de texto; menos falhas silenciosas.
7. **Atualizar modelos default dos presets + fallback automático** (ex.: falha no modelo do agente → provider integrado) + superfície mínima de uso/custo. *Impacto:* evita agentes "mortos" e suporte evitável.
8. **Briefing diário proativo**: job matinal gera plano do dia (skill existente) e entrega via notificação (`notificationPrefs` já existe; `startNotificationScheduler` já corre no servidor). O `DailyBriefingCard` já é o ponto de aterragem perfeito. *Impacto:* cria hábito diário de abrir a app — a alavanca de retenção mais direta que a IA pode puxar.
9. **Memória de longo prazo com gestão**: extrair factos ("prefere tarefas de manhã") para tabela própria, injetar resumo no contexto, e dar ao utilizador ecrã de ver/editar/apagar. *Impacto:* personalização crescente = switching cost; coerente com a postura de transparência (memória visível e editável).
10. **Erro estruturado + undo universal + @menção por ID**: três correções cirúrgicas de robustez. *Impacto:* menos fricção invisível e menos ações irreversíveis.
11. **Unificar os workflow cards ao design system** (remover cores hardcoded, corrigir dark/light) e limpar o código morto de `GuidedGoalWorkflow`. *Impacto:* perceção de qualidade; hoje o Hub parece duas apps diferentes.
12. **Revisão semanal 2.0**: lembrete de domingo + gráfico de tendência de bem-estar + comparação com a semana anterior. *Impacto:* converte uma feature boa num ritual semanal (o que faz da Sunsama "pegajosa").
13. **Padrões 2.0**: cruzar hábitos × tarefas adiadas × activity log; correr automaticamente 1×/semana e notificar só quando há insight novo. *Impacto:* a skill beta vira prova de "inteligência contextual" real.
14. **Retrieval seletivo de contexto** (ranking por relevância/recência; embeddings quando escalar). *Impacto:* custo e latência controlados; qualidade mantém-se com workspaces grandes.
15. **Usar ou remover `recentActivity`**: ou o backend passa a consumir o activity log no contexto, ou o cliente deixa de o enviar. *Impacto:* elimina payload morto; se consumido, dá à IA consciência do comportamento recente do utilizador.

### 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| 1. Autenticação nos endpoints de IA | Correção de incoerência interna / risco de segurança | **Crítico** | Baixo | **P0 — Alto impacto / baixo esforço** | Endpoints expostos sem auth; risco de abuso das chaves de sistema; correção de horas |
| 2. Criar endpoints de notas (extract-tasks, summarize-note) | Correção de incoerência interna | **Alto** | Baixo | **P0 — Alto impacto / baixo esforço** | Funcionalidades com UI construída estão mortas (404); ressuscita valor existente |
| 3. Persistência Supabase (sessões/agentes/atividade) + remover código morto | Correção de incoerência interna | Alto | Médio | **P0 — Alto impacto / esforço contido** | Fundação; sem ela tudo o resto (memória, telemetria, multi-device) fica bloqueado |
| 7. Modelos default + fallback | Correção de incoerência interna | Alto | Baixo | **P0 — Alto impacto / baixo esforço** | Presets hoje apontam para modelos descontinuados; correção de horas, evita falhas em produção |
| 10. Erro estruturado, undo universal, @menção por ID | Correção de incoerência interna | Médio-Alto | Baixo | **P0 — Alto impacto / baixo esforço** | Robustez cirúrgica em código já existente |
| 11. Unificar design dos workflow cards | Correção de incoerência interna | Médio | Baixo | **P1 — Baixo impacto / baixo esforço** (quick win de polimento) | Incoerência visível no ecrã de "montra" da IA |
| 15. Usar ou remover recentActivity | Correção de incoerência interna | Baixo-Médio | Baixo | **P1 — Baixo impacto / baixo esforço** | Elimina payload morto; se consumido, melhora contexto |
| 4. Multi-conversa + histórico >30 + pesquisa | Padrão de mercado | Alto | Médio | **P1 — Alto impacto / esforço contido** | Paridade mínima; depende da nº 3 |
| 5. Calendário no contexto + skill de dia realista | Paridade competitiva | Alto | Médio | **P1 — Alto impacto / esforço contido** | Dados já existem na app (`useCalendarSync`); falta ligar |
| 6. Function calling estruturado | Padrão de mercado | Alto | Médio | **P1 — Alto impacto / esforço contido** | Elimina a maior fonte de falhas silenciosas |
| 8. Briefing diário proativo | Oportunidade de diferenciação | Alto | Alto | **P2 — Alto impacto / alto esforço** | Alavanca de retenção; requer jobs/notificações fiáveis; o card já existe |
| 9. Memória de longo prazo editável | Paridade competitiva (ChatGPT/Reflect já têm) | Alto | Alto | **P2 — Alto impacto / alto esforço** | Switching cost; exige nº 3 + UX de gestão |
| 12. Revisão semanal 2.0 (lembrete + tendência) | Paridade competitiva (Sunsama/Reflect) | Médio-Alto | Médio | **P2** | Ritual semanal = retenção; constrói sobre `AIReviewFlow` já bom |
| 13. Padrões 2.0 (cruzamento + automático) | Oportunidade de diferenciação | Médio-Alto | Médio | **P2** | Tira a skill de beta com prova real de inteligência |
| 14. Retrieval seletivo de contexto | Padrão de mercado | Médio | Alto | **P3 — Baixo impacto / alto esforço** (hoje) | Só dói com workspaces grandes; pré-otimização agora |
| Anexos/voz no composer | Padrão de mercado | Médio | Alto | **P3 — Baixo impacto / alto esforço** | Nice-to-have; o núcleo do produto é ação, não multimédia |
| Agentes autónomos agendados | Oportunidade de diferenciação | Alto | Alto | **P3 (aposta de longo prazo)** | Cumpre a promessa do nome "Superagente"; depende de 1, 3, 6, 8 |

### 8. Veredito do módulo

**Nota de maturidade: 5,5 / 10**

**Diagnóstico:** O NEXO AI tem uma **camada de ação claramente acima da média** (confirmação, undo, lote, IA→automação) e UX de chat polida com transparência rara — mas esta rodada final revelou **dois problemas críticos que rebaixam a nota**: (1) **endpoints de IA sem autenticação** (risco de segurança e abuso das chaves de sistema) e (2) **ações de IA sobre notas completamente quebradas** (UI existe, endpoints não existem — 404). A isto soma-se a **fundação de memória frágil** (localStorage + cap de 30 mensagens), **código morto no servidor** (`session.service.ts`), **IA cega ao calendário**, **sem proatividade** e **fragilidades técnicas evitáveis** (parsing por marcadores, erro por emoji, modelos obsoletos). O módulo tem teto altíssimo — a camada de ação com undo é genuinamente rara no segmento — mas os alicerces precisam de consolidação urgente antes de qualquer feature nova. O caminho é: **fechar os buracos de segurança e funcionalidade (P0), consolidar persistência e fiabilidade (P0/P1), e só depois ligar calendário e proatividade (P1/P2)**. Aí, torna-se o motivo para escolher o Organiza Hub em vez de "mais uma feature de IA".

---

## Lacunas transversais

1. **Persistência em duas velocidades**: entidades core na nuvem, camada de IA em localStorage. O padrão "tabela não existe no banco" repete-se em 3 repositórios — sugere dívida arquitetural que provavelmente afetará qualquer módulo novo.
2. **Dados existem mas não chegam à IA**: calendário sincronizado, histórico de planeamentos (`recentPlanningEntries`) e activity log completo ficam de fora do contexto. O produto coleta mais do que usa — inteligência contextual sub-aproveitada em todos os módulos. O caso extremo é o `recentActivity`: enviado em cada pedido e **nunca lido** no backend.
3. **Dois design systems vivos** (zinc/violet responsivo vs. dark hardcoded) — problema de governação de UI que tenderá a replicar-se.
4. **Sem telemetria fechada**: feedback 👍/👎 e activity log não agregam; sem isto, nenhum módulo consegue iterar com dados.
5. **Fiabilidade por convenção de strings** (marcadores de ação, ⚠️ como erro) — padrão frágil que não escala para novas integrações.
6. **Front-end e backend dessincronizados**: o `useNoteAIActions` chama endpoints que não existem; o `session.service.ts` grava em tabelas que não existem. Há uma desconexão sistemática entre o que o cliente assume e o que o servidor oferece — provavelmente resultado de desenvolvimento em fases sem verificação cruzada.

## Oportunidades estratégicas

1. **"A IA que age — e deixa desfazer."** Confirmar/undo/lote já existe; ninguém no segmento pessoal o comunica. Posicionamento de confiança (vs. caixa-negra) é defensável e barato de ativar: já está construído.
2. **IA → Automação como motor composto**: a ponte chat→regras é rara fora do ClickUp. Evoluir para propostas proativas (a IA deteta repetição e oferece a regra) cria um flywheel que concorrentes de lista-de-tarefas não têm.
3. **Planeamento realista com calendário**: com sync Google já feito, ligar disponibilidade à skill diária coloca o Organiza Hub na conversa de Motion/Morgen com custo marginal — e com uma vantagem: metas/hábitos/revisões no mesmo sítio.
4. **Transparência como marca** (snapshot de contexto, BYOK, memória editável, export): em PT/EU, com sensibilidade a privacidade, isto é discurso de venda concreto.
5. **Nicho linguístico**: produto e IA nativamente em português (PT-BR/PT-PT) — mercado mal servido pelos incumbentes em IA contextual.
6. **Briefing diário como porta de entrada**: o `DailyBriefingCard` já existe no Dashboard com ações confirmáveis. Falta apenas o motor proativo (scheduler + notificação) para criar o hábito diário — a alavanca de retenção mais direta que a IA pode puxar, com custo marginal baixo porque o card e o scheduler já existem.

## Roadmap recomendado

**Curto prazo (0–4 semanas) — Fechar buracos e consolidar alicerces**
- **P0 Segurança**: adicionar `getAuthenticatedUserId` a todos os endpoints de IA (`chat`, `summarize`, `test-key`, `stats`, `feedback`, `semantic-search`).
- **P0 Funcionalidade**: criar os endpoints `/api/ai/extract-tasks` e `/api/ai/summarize-note` (ou reencaminhar para a lógica existente).
- Migrar repositórios de IA para Supabase; subir cap de histórico; lista de conversas no Hub; **apagar ou ligar o `session.service.ts` morto**.
- Atualizar modelos default + fallback; erro estruturado; undo universal; @menção por ID.
- Unificar design dos workflow cards; remover código morto; usar ou remover `recentActivity`.
- *Critério de saída:* zero endpoints de IA sem auth; zero funcionalidades com UI mas sem backend; zero dados de IA em localStorage; zero falhas silenciosas conhecidas.

**Médio prazo (1–3 meses) — Inteligência contextual real**
- Calendário no contexto + skill "Planejar o Dia" com blocos livres.
- Function calling estruturado em todas as ações.
- Briefing diário proativo com notificação (aproveitar `DailyBriefingCard` + `startNotificationScheduler` + `notificationPrefs`); Revisão Semanal 2.0 (lembrete + tendência); Padrões 2.0 (cruzamento de dados, execução automática).
- Memória de longo prazo visível e editável.
- *Critério de saída:* a IA inicia valor 1×/dia sem o utilizador abrir o chat.

**Longo prazo (3–6+ meses) — Diferenciação defensável**
- Superagentes com execução agendada e relatório de ações (cumprir a promessa do nome).
- Propostas proativas de automação a partir do activity log.
- Retrieval seletivo/embeddings; anexos e voz no composer; dashboard de qualidade (feedback + evals).
- *Critério de saída:* o NEXO deixa de ser "chat com ações" e passa a ser sistema operacional pessoal proativo — a razão de retenção do Organiza Hub.