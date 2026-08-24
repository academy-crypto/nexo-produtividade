# M04 — Assistente de IA / Chat

> Auditoria sênior — módulo Assistente de IA / Chat (Organiza Hub)
> Data: sessão atual · Método: leitura integral do código (frontend React + backend Express), revalidação dos itens das Rodadas 1 e 2, cruzamento do contrato cliente↔servidor.
> Arquivos auditados: AIAssistant, AIAssistantEmptyState, AIChatProvider, AIChatComposer, AIChatMessages, AIHubView, AIHomeComposer, AIPatternsFlow, AIReviewFlow, useAIChat, useAISessionManager, useAIHandlers, aiProviderService, chat/* (BatchActionCard, ChatActionCardWrapper, ContextSnapshotChip, ProposedAutomationCard, ReferencedEntitiesChips, SuggestedTaskEditorCard), chatExport, types.ts, ai.controller.ts, server/services/ai/{chat,context,extractors,prompts,telemetry}.ts, server.ts, rateLimits.ts, requests.ts, repositories de IA, App.tsx, Header.tsx, AssistantWorkspacePage/AssistantChatView/AssistantHome/AssistantConnectionsView, useFocusTrap, aiProviders.ts, preferences.repository.ts, Organiza_LRD.md.

---

## 1. Funcao no produto/sistema

O módulo entrega um copiloto conversacional ("NEXO AI") com **duas superfícies**:

1. **Balão flutuante** (`AIAssistant.tsx`), montado no `App.tsx:404-410` (oculto quando `activeTab === 'ai_hub'`): chat de conversa contínua por usuário, com histórico persistido, streaming SSE, ações confirmáveis e sugestões dinâmicas.
2. **Hub de IA** (`AIHubView.tsx` → `AssistantWorkspacePage.tsx`): workspace com sessões nomeadas (ask/skill/agent), skills, agentes customizados, conexões de provedores, análise de padrões de hábitos (`AIPatternsFlow`), revisão semanal (`AIReviewFlow`) e chat por sessão.

Ambas compartilham o **mesmo motor**: `AIChatProvider` → `useAIChat` (parse de SSE, contexto do workspace, janela deslizante, ações, undo, feedback) e `useAIHandlers` (mutações reais no estado global: tasks/goals/habits/notes/reviews). O backend (`ai.controller.ts` + `services/ai/*`) recebe o snapshot do workspace do cliente, monta o prompt (`prompts.ts`), faz streaming via `callLLMStream` e extrai ações estruturadas via regex (`extractors.ts`).

---

## 2. O que ja existe (evidencia direta, sem opiniao)

**Contrato e contexto (Rodada 1)**
- **todayStr** é calculado no cliente (`useAIChat.ts:304` — `todayLocalStr()`) e enviado em `context.todayStr` (`useAIChat.ts:361`); o servidor usa fallback próprio (`context.ts:90-91`). **[RESOLVIDO]**
- **planning + reviews** chegam ao contexto: `App.tsx:277-278` (`planning={planning ? [planning] : []}`, `reviews`); cliente corta `planning.slice(0,3)` / `reviews.slice(0,2)` (`useAIChat.ts:370-371`); `context.ts:211-233` injeta "PLANEJAMENTO DIÁRIO" e "ÚLTIMA REVISÃO SEMANAL". **[RESOLVIDO]**
- **Tarefas do contexto**: exclui `completed`, ordena por `dueDate` (`useAIChat.ts:308-315`; `context.ts:121-124`), dedupe por id, corta 15. Metas cortam em `progress < 100` (10); notas 30. **[RESOLVIDO]**
- **Payload limitado no cliente** (`useAIChat.ts:357-380`): 10 msgs, 15 tarefas, 10 metas, 10 hábitos, 30 notas, 5 planos, 5 anexos, 5 templates, 3 planning, 2 reviews, 20 activity. Servidor: `express.json({limit:'2mb'})` (`server.ts:43`) e rate limit `aiLimiter` 30 req/10min por IP em `/api/ai/*` (`server.ts:46`, `rateLimits.ts:18-24`). **[PARCIAL — ver §3.5]**
- **Janela deslizante**: cliente envia últimas 10 msgs (`useAIChat.ts:333`); servidor mantém 6 ativas e comprime as antigas (`chat.ts:120-148`); persistência limitada a 30 msgs (`ai-conversations.repository.ts:46`). **[RESOLVIDO]**
- **Debounce de gravação**: **não existe** para a conversa — o efeito persiste a cada mudança de `messages` (`useAIChat.ts:137-144`), ou seja, a cada chunk do streaming. **[PERSISTE]**
- **Markdown**: `ReactMarkdown` + `remarkGfm` (`AIChatMessages.tsx:113`), após `stripActionMarkers`.
- **Streaming SSE**: eventos `chunk`/`done`/`error` (contrato `ChatStreamChunkPayload`/`DonePayload`/`ErrorPayload`, `useAIChat.ts:74-84`); fallback JSON para não-SSE com mapeamento de 429/401/403 (`useAIChat.ts:383-402`); abort via AbortController (`useAIChat.ts:344,513-516`); tratamento de stream interrompido (`useAIChat.ts:484-489`). Servidor: `res.writeHead(200, 'text/event-stream')` + `sendEvent` (`ai.controller.ts:59-68`). **[RESOLVIDO]**
- **Ações**: `suggestedTask` (card editável `SuggestedTaskEditorCard`), `compositeAction` (save_weekly_review), 7 tipos de `ConfirmableAIAction` na union (`types.ts:201-209`) com handler real em `useAIHandlers` (todos os 7) e UI de confirmação em `AIChatMessages.tsx:231-283` (batch via `BatchActionCard`). **[PARCIAL — §3.4]**
- **Citações**: `sources` (chips âmbar, `AIChatMessages.tsx:145-157`) e `referencedEntities` (`ReferencedEntitiesChips`). **[PERSISTE — §3.3]**
- **Consciência do ecrã**: `activeTab` prop do `App.tsx:284` → payload (`useAIChat.ts:362`) → header do snapshot (`context.ts:99-101`). **[RESOLVIDO]**
- **'anthropic'**: zero ocorrências no código; `LLMProvider = 'integrated'|'openai'|'groq'|'gemini'|'opencode'` (`types.ts:174`); `PROVIDERS` idem (`aiProviders.ts:20-73`). **[RESOLVIDO]**
- **Chave própria**: `ai_settings` (com `apiKey` em texto plano) gravado em **localStorage** (`preferences.repository.ts:141-149`, `useAppData.ts:58,115`); aviso de privacidade no balão (`AIAssistant.tsx:235-238`) e no `AISettingsPanel.tsx:116`. **[PARCIAL — §3.6]**
- **A11y**: focus trap (`useFocusTrap.ts`), Esc fecha o balão (`AIAssistant.tsx:109-114`), `aria-live="polite"` no streaming (`AIChatMessages.tsx:124,346`), `role="dialog"`+`aria-modal`. **[PARCIAL — §3.7]**

**Rodada 2**
- **Duas fontes de verdade**: `chatContext.messages` (global, `useAIChat`) vs `localSessionMessages` (por sessão, `useAISessionManager`), mesclados por memo com heurística `m.id === streamingMessageId || m.role === 'assistant'` (`useAISessionManager.ts:34-45`). **[PERSISTE/AGRAVADO — §3.1]**
- **Atalhos**: App.tsx:112 → `Ctrl+Shift+K` (QuickCapture); Header.tsx:260 → `Ctrl+K` (foco na busca); AIAssistant.tsx:119 → `Ctrl+K` (toggle do painel). **[PERSISTE CONFLITO — §3.2]**

**Extras presentes**: undo de ações (`undoSnapshots`, `useAIChat.ts:227-260`), regenerar/editar última msg (balão), feedback 👍/👎 (`/api/ai/feedback`), exportar conversa `.md` (`chatExport.ts`), sumarização automática após 20 msgs (`useAIChat.ts:146-173`), @menção com autocomplete (`AIChatComposer.tsx:27-145`), sugestões dinâmicas (`AIAssistant.tsx:68-80`), sessões/skills/agentes (server.ts:77-84, `session.service.ts`, `agent.service.ts`), marcação de fonte `[[FONTE nota="..."]]` (`extractors.ts:75-92`, `prompts.ts:97-98`), telemetria em memória (`telemetry.ts`).

---

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Hub: mensagens do usuário (2ª+ por sessão) nunca aparecem na UI** — `useAISessionManager` só adiciona a mensagem do assistente a `localSessionMessages` (persistência pós-streaming, `useAISessionManager.ts:82-105`). O memo de merge devolve `[...localSessionMessages, streamingMsg]` durante o streaming e `localSessionMessages` fora dele (`:34-45`) — a mensagem de usuário enviada via `sendMessage(..., {persistToThread:false})` fica só em `chatContext.messages` (origin 'hub') e é **descartada da vista**. Resultado: no chat do Hub cada turno exibe apenas a resposta da IA; o prompt do usuário some. Isso é a materialização do item 15 (duas fontes de verdade sem sincronização real).

2. **Persistência pós-streaming usa heurística frágil sobre o contexto global** — `chatContext.messages.filter(m => m.role === 'assistant').pop()` (`useAISessionManager.ts:84`) pega a ÚLTIMA mensagem assistente do contexto GLOBAL (que mistura balão + todas as sessões do Hub). Se o usuário usou o balão ou trocou de sessão entre turnos, a resposta gravada na sessão pode ser de outra conversa. O memo de streaming usa `m.id === streamingMessageId || m.role === 'assistant'` (`:37-38`) — o fallback `m.role === 'assistant'` pode anexar qualquer mensagem assistente antiga se o id não bater.

3. **Citações de fonte quebradas no contrato + feature de chips sem produtor** — (a) o servidor devolve `sources: [{noteTitle}]` (`chat.ts:79-92`, `ai.controller.ts:97`) e o frontend lê `s.title` (`AIChatMessages.tsx:153`) → **chip renderiza vazio** (undefined). (b) `referencedEntities` não é produzido em NENHUM lugar (grep: só `types.ts:235` e `AIChatMessages.tsx:135-137`); mesmo que existisse, `ReferencedEntitiesChips` exige `setActiveTab`, que **não é passado** nem no balão (`AIAssistant` descarta `onNavigateTab` como `_onNavigateTab`, `AIAssistant.tsx:26`; `AIChatMessages` chamado sem `setActiveTab`, `:201-217`) nem no Hub (`AssistantChatView.tsx:195-210`). Feature de ponta a ponta morta.

4. **2 dos 7 `ConfirmableAIAction` são inalcançáveis** — `create_habit` e `create_note` existem na union (`types.ts:205-206`), têm handler (`useAIHandlers.ts:157-182`) e botão na UI (`AIChatMessages.tsx:272-277`), mas o servidor **não os produz**: sem marcador no system prompt (`prompts.ts:69-99` — só SUGERIR_TAREFA, CRIAR_REVISÃO, CONCLUIR_TAREFA, REAGENDAR_TAREFA, LIGAR_META, REAGENDAR_LOTE, CONCLUIR_LOTE, PROPOR_AUTOMACAO, FONTE) e sem regex no `extractors.ts` (o tipo `ConfirmableAction` do servidor só tem 5 variantes, `chat.ts:54-59`). Código morto no frontend (UI promete o que o backend nunca emite).

5. **Payload envia campos que o servidor ignora** — o cliente manda `attachments`, `templates` e `recentActivity` (`useAIChat.ts:368-372`), mas `buildWorkspaceSnapshot` (`context.ts`) não usa nenhum deles (só userName/todayStr/activeTab/tasks/goals/habits/notes/plans/planning/reviews). Bandwidth/tokens desperdiçados a cada request; o "payload limitado" existe mas parte dele é inútil.

6. **Gravação sem debounce → escreve no Supabase a cada chunk** — o efeito `useAIChat.ts:137-144` roda em toda mudança de `messages`; durante streaming cada chunk atualiza `messages`, disparando `saveAIConversation` (upsert da thread inteira) — dezenas de upserts por resposta. Contradiz o padrão RNF05 do LRD (debounce 1.5s) e gera custo/escrita desnecessários. Há ainda redundância: cliente faz `slice(-50)` (`:141`) e o repositório corta de novo `slice(-30)` (`ai-conversations.repository.ts:46`).

7. **Mensagens de sessão do Hub só em localStorage** — `fetchAISessionMessages`/`saveAISessionMessage` leem/escrevem apenas `ai_messages_${sessionId}` (`ai-sessions.repository.ts:165-172`); a metadata da sessão vai ao servidor (`/api/ai/sessions`), mas **as mensagens nunca sincronizam** (contradiz o cabeçalho do próprio arquivo "syncing with Supabase API"). Trocar de dispositivo/limpar dados do navegador apaga todo o histórico do Hub.

8. **Hub perde funcionalidades que o balão tem** — `AssistantWorkspacePage.tsx:158-179` não passa `onUndo`/`undoableIds`, `onRegenerate`, `onRateMessage`, `onConfirmAutomation`, `lastContextSnapshot`, `setActiveTab` ao `AssistantChatView`. Consequências: (a) automação proposta no Hub mostra "Criar regra de automação" (`ProposedAutomationCard`) mas o clique é **no-op** (`onConfirmAutomation?.` undefined em `AIChatMessages.tsx:296`); (b) sem undo após confirmar ação (drawer `ActionReviewDrawer` executa, mas `undoSnapshots` não é exposto); (c) sem feedback/regenerar; (d) sem chip de contexto.

9. **Conflito de atalho Ctrl+K** — `AIAssistant.tsx:117-126` e `Header.tsx:257-275` registram ambos o listener global para `Ctrl/Cmd+K` (sem Shift). Pressionar Ctrl+K **dispara as duas ações simultaneamente**: foca a busca do Header E abre/fecha o painel NEXO AI. `Ctrl+Shift+K` (QuickCapture, `App.tsx:112`) não conflita com estes, mas o par Ctrl+K sim.

10. **Chave de API em texto plano no localStorage, aviso de privacidade ausente no Hub** — a chave vive em `ai_settings` (`preferences.repository.ts:141-149`) sem ofuscação; o balão avisa (`AIAssistant.tsx:235-238`) e o `AISettingsPanel` avisa, mas as superfícies do Hub (`AssistantHome`, `AssistantChatView`, `AssistantConnectionsView`) **não têm nenhum aviso** de que tarefas/metas/notas são enviadas ao provedor — e o Hub é onde o usuário configura provedores de terceiros.

11. **A11y parcial** — no balão: foco preso, Esc, aria-live OK. Porém: botões somente-ícone sem `aria-label` (copiar, regenerar, limpar, X, stop, enviar do composer — `AIChatComposer.tsx:210-226`, `AIChatMessages.tsx:305-323`); textos de 9-10px com contraste fraco (aviso de privacidade `text-[9px]`, `AIAssistant.tsx:235`); no Hub, o textarea do chat não tem `aria-label` (`AssistantChatView.tsx:230-238`) e não há anúncio acessível do estado de streaming além do compartilhado. O chip de "Pensando..." tem `role="status"`+`aria-live` (ok).

12. **Acoplamento server→src** — `context.ts:15` importa `retrieveRelevantNotes` de `../../../src/data/noteSearch` (código do frontend rodando no backend). Funciona no bundle atual, mas é frágil em deploy separado e mistura camadas.

13. **Feedback 👍/👎 sem rastreio por mensagem** — o cliente envia `{provider, rating}` (`useAIChat.ts:531-537`) e o servidor guarda em memória por provider (`telemetry.ts:58-61`); `messageId`/`conversationId` do contrato `AIFeedbackRequestBody` (`requests.ts:108-112`) nunca são usados, e tudo zera no restart (assumido, mas irrelevante para produto).

14. **RAG é apenas palavras-chave + semântica local** — `retrieveRelevantNotes` (busca local) + `searchRelevantTasks/Goals` (termos > 2 chars, `context.ts:62-80`); o endpoint `/api/ai/semantic-search` existe mas não participa do fluxo de chat. Comparado ao mercado, o "RAG pessoal" é raso (sem embeddings).

---

## 4. Comparacao com o padrao do mercado (Notion AI, ClickUp Brain, Motion, Todoist, Sunsama)

| Dimensão | Organiza Hub (NEXO AI) | Mercado (referência) |
|---|---|---|
| Streaming | SSE próprio, chunk/done/error, abort — sólido e manual | Streaming padrão (SSE/WS) em todos |
| Ações executáveis no chat | 5 ações reais confirmáveis + lote + undo | ClickUp Brain executa tarefas/status com confirmação; Notion AI é mais consultivo |
| Contexto do workspace | Snapshot completo por request (tasks/goals/habits/notes/plans/planning/reviews) | Notion AI/ClickUp Brain usam embeddings + retrieval semântico real; Motion re-planeja agenda por IA |
| Sessões/memória | Sessões nomeadas + skills + agentes; porém mensagens só em localStorage e merge frágil | Memória de longo prazo server-side e contínua (Notion/ClickUp) |
| RAG | Palavras-chave/títulos (raso) | Embeddings vetoriais (Notion AI, ClickUp Brain) |
| Proatividade | Detecção de overload/atrasadas/streaks no prompt | ClickUp Brain e Motion têm proatividade calendarizada (digest diário existe aqui via `/api/digest/today`) |
| Citações/fontes | Marcador `[[FONTE]]` com chip — **quebrado** (vazio) | Citações clicáveis com trecho (Notion AI) |
| Automação | Proposta de regra no chat (rota no-op no Hub) | ClickUp Brain cria automações confirmadas |
| Plano/revisão semanal | Geração + edição + save (bom, acima de Todoist/Sunsama) | Sunsama/Reclaim integram agenda; revisão semanal assistida é diferencial aqui |
| Privacidade/portabilidade | Chave própria em localStorage, sem servidor; sem aviso no Hub | BYOK é padrão (ChatGPT/Notion); avisos de envio explícitos |

Veredito comparativo: o motor conversacional é **acima da média de Todoist/Sunsama** (que nem têm copiloto real) e empata em amplitude com ClickUp Brain no front, mas **atrás do mercado em retrieval semântico, memória persistida server-side, citações funcionais e consistência das superfícies**.

---

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Mensagens do usuário invisíveis no Hub (2ª+ por sessão) | Errado (bug de exibição) | Quebra a conversa; usuário perde o fio e a confiança no histórico |
| Citações vazias / chips de entidades sem produtor | Errado (contrato quebrado + feature morta) | "Fontes citadas" é promessa de transparência; renderiza vazio |
| `create_habit`/`create_note` sem backend | Incompleto (UI sem execução real) | Interface promete ação que nunca acontece |
| Sessões do Hub com mensagens só em localStorage | Incompleto (persistência) | Perde histórico ao trocar de dispositivo/limpar navegador |
| Merge `chatContext` × `localSessionMessages` frágil | Errado (arquitetura) | Risco de gravar resposta errada na sessão e duplicações |
| Gravação da conversa sem debounce | Atras-do-mercado (custo/perf) | Upsert por chunk; contradiz RNF05; custo Supabase |
| RAG por palavras-chave (sem embeddings) | Atras-do-mercado | Qualidade das respostas cai vs Notion/ClickUp |
| Hub sem undo/regenerate/rate/context-chip/confirmação de automação | Incompleto (paridade de superfícies) | Duas experiências divergentes do mesmo produto |
| Aviso de privacidade ausente no Hub | Incompleto (confiança/regulatório) | Usuário configura provedor externo sem saber o que é enviado |
| Feedback 👍/👎 sem vínculo a mensagem e em memória | Incompleto (observabilidade) | Impossível melhorar por resposta; zera no restart |
| A11y: botões-ícone sem aria-label, texto 9-10px | Atras-do-mercado (acessibilidade) | Leitor de tela e contraste; LGPD/boa prática |

---

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Unificar a fonte de verdade do Hub**: adicionar a mensagem de usuário (origin 'hub') a `localSessionMessages` no mesmo ponto em que a resposta é salva, e substituir a heurística `m.role === 'assistant'` pela combinação `id === streamingMessageId && origin === 'hub'` (ou filtrar `chatContext.messages` por `origin`). Atualizar o memo de merge para incluir user messages.
2. **Corrigir o contrato de `sources`**: alinhar o backend para `{title}` (ou o frontend para `noteTitle`) e, idealmente, anexar `referencedEntities` no payload `done` (o backend já tem ids no snapshot — emitir chips clicáveis de verdade); passar `setActiveTab`/`setSelectedTaskId` ao `AIChatMessages` nas duas superfícies.
3. **Adicionar marcadores `[[CRIAR_HABITO]]`/`[[CRIAR_NOTA]]`** ao prompt e extractors (ou remover os tipos/UI mortos) — decidir o contrato completo das 7 ações.
4. **Debounce a persistência** da conversa (ex.: 800ms-1.5s, como RNF05) e persistir apenas no fim do streaming; remover o `slice(-50)` redundante (manter `slice(-30)` num único lugar).
5. **Sincronizar mensagens de sessão ao servidor** (`/api/ai/sessions/:id/messages` ou tabela `ai_session_messages`), mantendo localStorage como cache offline.
6. **Resolver o conflito Ctrl+K**: mudar o balão para `Ctrl+Alt+K` (ou remover o handler quando o Header estiver focado); documentar no README de atalhos.
7. **Aviso de privacidade no Hub**: repetir o aviso do balão no `AssistantHome`/`AssistantChatView` quando `provider !== 'integrated'`; considerar ofuscar/mascarar a chave na UI de conexões.
8. **A11y**: `aria-label` em todos os botões-ícone do chat; subir textos auxiliares para ≥ 11px com contraste AA; `aria-label` no textarea do Hub.
9. **Evoluir o RAG**: usar o endpoint `semantic-search` existente (ou embeddings) para notas/tarefas em vez de só palavras-chave; remover `attachments`/`templates`/`recentActivity` do payload até serem usados.
10. **Paridade Hub↔balão**: expor undo/regenerate/rate/context chip no `AssistantChatView` e ligar `onConfirmAutomation` no `AssistantWorkspacePage`.
11. **Quebrar o acoplamento server→src** (`context.ts` → `src/data/noteSearch`): mover `retrieveRelevantNotes` para `server/services` (ou passar notas relevantes do cliente).

---

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| 1. Unificar fonte de verdade + user msg visível no Hub | Bugfix | Alto (usabilidade/confiança) | Médio | P0 | Quebra o fluxo conversacional principal do Hub |
| 2. Corrigir contrato `sources` + chips de entidades | Bugfix | Alto (transparência) | Baixo-Médio | P0 | Citações renderizam vazias hoje; feature declarada morta |
| 6. Conflito Ctrl+K | Bugfix | Médio (UX) | Baixo | P1 | Duas ações simultâneas num atalho global |
| 4. Debounce de gravação | Perf/custo | Médio (custo Supabase) | Baixo | P1 | Dezenas de upserts por resposta; contraria RNF05 |
| 5. Sincronizar mensagens de sessão | Persistência | Alto (durabilidade) | Médio | P1 | Histórico do Hub perdido ao trocar de dispositivo |
| 3. Ações create_habit/create_note | Funcional | Médio (paridade prometida) | Médio | P2 | UI promete ação inexistente |
| 7. Aviso de privacidade no Hub | Confiança/legal | Médio | Baixo | P1 | Provedores de terceiros configurados sem aviso |
| 8. A11y (aria-labels, contraste) | Acessibilidade | Médio | Baixo | P2 | Leitor de tela e contraste AA |
| 10. Paridade Hub↔balão (undo/rate/automation) | Funcional | Médio | Médio | P2 | Experiência divergente entre superfícies |
| 9. RAG semântico real | Estratégico | Alto (qualidade) | Alto | P3 | Diferencial vs mercado; depende de infra |
| 11. Desacoplar server de src | Arquitetura | Médio | Baixo | P2 | Risco em deploy separado |

---

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 6.5 / 10**

Motor conversacional ambicioso e funcional (streaming SSE robusto, janela deslizante, contexto do workspace, ações confirmáveis com undo, revisão semanal, sessões/skills/agentes) — mas a entrega é minada por bugs de integração de alto impacto no Hub (mensagens de usuário invisíveis, citações vazias, merge frágil de duas fontes de verdade, automação no-op), por 2 ações mortas no contrato e por persistência sem debounce e local-only no Hub. É um módulo "bonito por fora, frágil por dentro": precisa de uma rodada de consolidação (P0/P1 da tabela) antes de ser considerado estável.

---

## Conflitos documentais (subsecao final)

- **RF46 (LRD, `doc/Organiza_LRD.md:151`)**: "histórico de mensagens da sessão (**não persistido**) … 4 prompts rápidos predefinidos (Priorizar, Planejar, Hábitos, Metas)". O **código persiste** a conversa do balão no Supabase (`ai_conversations`, `ai-conversations.repository.ts:40-58`, efeito em `useAIChat.ts:137-144`), e hoje são **5 prompts** (`QUICK_PROMPTS`, `aiQuickPrompts.ts:3-9`). → LRD defasado em relação ao código.
- **Contrato `ChatMessage` — LRD 3.3 (`Organiza_LRD.md:466`)**: `{ id; role; content; timestamp }`. O `ChatMessage` real (`types.ts:211-236`) tem 10+ campos (`origin`, `suggestedTask`, `provider`, `compositeAction`, `confirmableAction`, `proposedAutomation`, `sources`, `feedback`, `referencedEntities`). → Contrato documental desatualizado.
- **RNF05 (`Organiza_LRD.md:165`)**: persistência com "debounce de 1.5 segundos" — vale para o workspace (`useAppData`), mas **não** para a conversa de IA, que grava sem debounce (ver §3.6). → Lacuna documental: RNF05 não cobre o chat.
- **Cabeçalho do repositório (`ai-sessions.repository.ts:10-12`)**: declara "syncing with Supabase API … with local fallback", mas mensagens de sessão são **só localStorage** (`:165-172`). → Comentário diverge do comportamento.
- **`requests.ts` (`AIFeedbackRequestBody`, `:108-112`)**: declara `messageId`/`conversationId`; o controller usa apenas `provider`+`rating` (`ai.controller.ts:209-231`) e o frontend nem envia `messageId` (`useAIChat.ts:537`). → Contrato de tipo órfão.

---

## Checklist de auditoria (resumo executivo)

- **Camada de dados**: acesso direto a `localStorage` (`ai_settings` com apiKey em claro; `ai_sessions_*`; `ai_messages_*`) e Supabase direto no frontend (`ai_conversations` via `supabaseClient` em `ai-conversations.repository.ts:13-34`).
- **Mais de uma fonte de verdade**: SIM — `chatContext.messages` vs `localSessionMessages` (item 15), com merge heurístico frágil e perda de user messages no Hub.
- **Cegueira temporal**: `todayStr` calculado no cliente a cada envio (`useAIChat.ts:304`); o período circadiano do servidor usa hora do servidor (`context.ts:93`) — possível divergência de fuso.
- **Custo/limites**: 10 msgs/request; 15 tarefas; ~90 itens de contexto; rate limit 30 req/10min/IP em `/api/ai/*`; body 2MB; janela 6 ativas no servidor; persistência 30 msgs; sem debounce de gravação.
- **Ações de IA**: 7 tipos na union, 7 handlers em `useAIHandlers` (todos ligados em `App.tsx:285-293`), UI de confirmação para todos; **mas** backend só emite 5 (`create_habit`/`create_note` sem marcador/extractor); automação prop. é no-op no Hub; undo só no balão.
- **Streaming**: SSE consumido manualmente (eventos chunk/done/error + JSON fallback + abort + aviso de interrupção) — robusto.
- **Acessibilidade**: focus trap/Esc/aria-live OK; falta aria-label em botões-ícone, contraste de textos 9-10px, aria-label no textarea do Hub.
- **Atalhos**: Ctrl+Shift+K (QuickCapture, App.tsx) OK; **Ctrl+K conflita** entre Header (busca) e AIAssistant (painel).

**Informação insuficiente**: não foi possível confirmar (a) se o `ActionReviewDrawer` é acessível por teclado (não lido); (b) comportamento de `semanticSearch.service` e filtros do router de LLM em produção (fora do escopo desta auditoria); (c) a política real do "Provedor Integrado" (o que o endpoint `integrated` usa por trás — não verificado em `llm/router.ts`). O restante foi verificado diretamente no código.
