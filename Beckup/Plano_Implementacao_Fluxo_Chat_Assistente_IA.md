# Plano de Implementação — Correção do Fluxo de Chat do Assistente IA
### (Botão "Criar" / Isolamento de Sessão + Botão "Skills" no Composer + Formato de Resposta Premium)

**Base:** leitura do código-fonte em `src/` do zip enviado. Ver diagnóstico completo abaixo antes das fases.

> **Atualização (01/08/2026):** este documento foi atualizado com o **status de execução** de cada fase e cada achado de auditoria (IA-01…IA-10). O que foi verificado como corrigido no código está marcado como **Concluído**; o restante está listado em **Próximos passos pendentes**. Foi acrescentada a **FASE 7 — Formato de resposta do assistente** (o principal trabalho deste ciclo).
>
> **2ª atualização (01/08/2026):** concluídos nesta rodada — **IA-06** (`AIChatPanel` removido), **IA-07** (`allowedActions` imposto no backend), **IA-08** (skill como `skillSystemPrompt`), **IA-09** (`providerKeys` sincronizado entre as duas telas), **IA-10** (rótulo honesto do Google Calendar), **FASE 2.2/2.3** (isolamento de sessão no `sendMessage`) e **FASE 4** (`SkillAttachControl` compartilhado). `npm run lint` e `npm test` (78 testes) passando. Restam as fases operacionais: **FASE 3 (build/deploy)**, **FASE 5 (QA)** e **FASE 6 (rollout)**.

---

## ✅ Status de execução (verificação direta no código)

| ID | Problema | Status | Evidência |
|:--|:--|:--|:--|
| IA-01 | "Confirmar e Executar" não muta nenhum dado | ✅ **Concluído** | `AssistantWorkspacePage.tsx:334-351` agora chama `chatContext.handleConfirmAction(msg)` real |
| IA-02 | "Testar conexão" não valida a chave | ✅ **Concluído** | Endpoint `/api/ai/test-key` (`server.ts:1385-1401`) + frontend envia `{provider, apiKey}` (`AssistantConnectionsView.tsx:120-141`) |
| IA-03 | `onUpdateAiSettings` no-op dentro do Hub | ✅ **Concluído** | `App.tsx:1469` repassa `setAiSettings` ao provider; `AIHubView.tsx:39,46` lê do contexto e repassa para baixo |
| IA-04 | Resposta da IA não é salva em `ai_session_messages` | ✅ **Concluído** | Efeito `IA-04 Fix` em `AssistantWorkspacePage.tsx:128-154` persiste a resposta do assistente ao fim do streaming |
| IA-05 | Estado de mensagens cai de volta para a thread global | ✅ **Concluído** | `AssistantWorkspacePage.tsx:79-90` usa somente `localSessionMessages` (sem fallback), mesclando apenas a msg em streaming |
| Problema 1 | "Criar" não abre chat novo / race condition | ✅ **Concluído (código)** | `handleNewChat` (`:159-164`) reinicia estado; efeito de sync (`:99-126`) sempre define `chatting` para sessão vazia |
| Problema 2 | Botão Skills navega para a página inteira | ⚠️ **Parcial** | Corrigido no `src/` (popover inline em `AssistantHome.tsx` e `AssistantChatView.tsx`), mas **`dist/` está desatualizado** (build de 14:10 vs `src/` de 15:33; bundle sem a string "Anexar Skill ao Contexto") → **pendente build/deploy (Fase 3)** |
| IA-06 | `AIChatPanel.tsx` é código morto | ✅ **Concluído** | `AIChatPanel.tsx` removido; comentário corrigido em `App.tsx:898-901` |
| IA-07 | `allowedActions` de agente nunca imposto | ✅ **Concluído** | Backend aceita `agent` no `/api/ai/chat` e filtra ações fora de `allowedActions` (`server.ts`); frontend envia o agente (`handleRunAgent`) |
| IA-08 | Instrução de skill vai como mensagem de usuário | ✅ **Concluído** | Skill viaja como `skillSystemPrompt` no body e é composta no `systemPrompt` do backend; nunca mais prefixada no prompt |
| IA-09 | Duas UIs / modelos de dado de chave de provedor | ✅ **Concluído** | `AccountSettingsTab` preserva e espelha a chave em `providerKeys` (sincronização bidirecional com `AssistantConnectionsView`) |
| IA-10 | Integração Google Calendar órfã | ✅ **Concluído** | Backend mantido; UI troca "Em breve" por "Sem conexão" + texto honesto (`AssistantConnectionsView.tsx`) |
| Fase 0.2 | Testes de regressão do "Criar" | ⚠️ **Parcial** | Extração de marcadores testado em `cleanText.test.ts` (7 casos); testes de hook/race ainda pendentes |
| Fase 2.2/2.3 | Isolamento de sessão no `sendMessage` | ✅ **Concluído** | `sendMessage` aceita `historyOverride`/`persistToThread:false`; mensagens do Hub marcadas `origin:'hub'` e excluídas da thread global e da sumarização |
| Fase 4 | Hardening do seletor de skills | ✅ **Concluído** | `SkillAttachControl.tsx` compartilhado (hook + chip + popover); `AssistantHome` e `AssistantChatView` refatorados; link "Ver todas as skills" ativo na Home |
| Formato | Resposta mistura texto livre com `[[...]]` brutos | ✅ **Concluído — FASE 7** | `stripRawActionMarkers()` no servidor + `stripActionMarkers` no frontend (render/copiar/exportar); 78 testes passando |

---

## FASE 0 — Preparação e trava de regressão

> **Status: parcial.** O levantamento de pontos de entrada (0.3) foi feito; os testes de regressão (0.2) ainda não existem.

### 0.1 Confirmar ambiente de build/deploy — **pendente**
- Verificar pipeline (CI/script `npm run build`) e confirmar que o `dist/` publicado corresponde ao commit atual do `src/`.
- **Confirmado o problema:** `dist/` está mais antigo que `src/` (build 14:10, fonte 15:33) e o bundle não contém a correção do popover de skills.
- Adicionar (se não existir) um passo automático que falhe o deploy se `dist/` estiver mais antigo que o último commit em `src/`.

### 0.2 Escrever os testes de regressão ANTES da correção (red first) — **pendente**
- Teste de integração/hook para `useAIChat`/`AssistantWorkspacePage`: "criar novo chat após conversa existente não deve mostrar mensagens antigas".
- Teste para a *race condition*: "enviar primeira mensagem de sessão nova não deve reverter `chatMode` para `idle` durante o streaming".
- Teste da extração: "resposta com marcador no meio do texto não deve expor `[[...]]` ao usuário" — ✅ **feito** em `src/data/__tests__/cleanText.test.ts` (7 casos).

### 0.3 Levantamento de todos os pontos de entrada do "novo chat" — ✅ **concluído**
- `onNewChat` tem um único ponto de entrada: botão "Criar" na `AssistantSidebar.tsx:53` → `handleNewChat` (`AssistantWorkspacePage.tsx:159-164`).

---

## FASE 1 — Corrigir "Criar" (isolamento real de sessão)

> **Status: ✅ Concluído no código.** Verificado em `AssistantWorkspacePage.tsx`.

- **1.1 — Fallback perigoso eliminado:** `messages` (linhas 79-90) usa somente `localSessionMessages`; o fallback para `chatContext.messages` foi removido. Durante o streaming, apenas a mensagem em transmissão é mesclada (sem vazar histórico de outras sessões).
- **1.2 — `handleNewChat` é a autoridade do estado vazio:** reseta `currentSessionId`, `localSessionMessages`, `chatMode` e volta para `home` (linhas 159-164).
- **1.3 — Race condition neutralizada:** o efeito de sincronização (linhas 99-126) sempre define `chatMode('chatting')` para sessão nova/vazia, não competindo mais com `handleSendPromptFromHome`.
- **1.4 — Composer abre vazio:** `AssistantHome` nasce com `useState('')`; o reset pelo `handleNewChat` cobre o fluxo principal.
- **1.5 — Testes manuais/automatizados:** falta rodar o roteiro manual e criar a automação (ver Fase 0.2 e Fase 5).

---

## FASE 2 — Fechar a persistência de sessão (IA-04)

> **Status: ✅ Concluído no código.**

- **2.1 — Resposta do assistente persistida:** efeito `IA-04 Fix` (`AssistantWorkspacePage.tsx:128-154`) observa `[streamingMessageId, currentSessionId, chatContext.messages]`; quando a resposta termina, salva a última mensagem `role: 'assistant'` via `saveAISessionMessage` e a insere no estado local (sem duplicar).
- **2.2 — `sendMessage` "aware" de sessão: ✅ concluído.** `useAIChat.ts` agora aceita `SendMessageOptions` (`historyOverride`, `persistToThread`, `skillSystemPrompt`, `agent`). O Hub de IA envia `historyOverride` com o histórico da sessão atual e `persistToThread: false`; mensagens originadas no Hub recebem `origin: 'hub'` e são filtradas da thread global (`ai_conversations`) e da sumarização. `AssistantWorkspacePage` passa as opções nas 3 rotas de envio (`handleSendPromptFromHome`, `handleLaunchSkill`, `handleRunAgent`) e no wrapper `onSendMessage` do chat.
- **2.3 — Migração para `ai_session_messages` como única fonte: ✅ concluído.** As conversas do Hub vivem em `ai_session_messages` (carregadas por `fetchAISessionMessages` e persistidas por `saveAISessionMessage`); a thread global fica exclusivamente para o balão flutuante.

---

## FASE 3 — Sincronizar build/deploy (Problema 2) — 🔜 **PENDENTE**

> O código do popover de skills está correto no `src/`, mas o `dist/` publicado não foi regenerado. **Este é o próximo passo operacional mais imediato.**

### 3.1 Rebuild a partir do `src/` atual
- Rodar `npm run build` e confirmar que o novo `dist/` contém a string `"Anexar Skill ao Contexto"`.

### 3.2 Deploy e smoke test em produção/staging
- Publicar o novo build e validar: botão Skills no composer abre popover inline, seleciona skill, chip aparece, remove chip, envia mensagem — sem navegar.

### 3.3 Adicionar verificação automatizada anti-regressão de build
- Grep no `dist/` gerado (ou E2E leve) falhando o pipeline se o comportamento antigo reaparecer.

---

## FASE 4 — Hardening do seletor de Skills — ✅ **CONCLUÍDO**

- **4.1 — Componente compartilhado extraído:** `SkillAttachControl.tsx` (hook `useSkillAttachment` + `SkillChip` + `SkillAttachPopover` + `getSkillIcon`). `AssistantHome.tsx` e `AssistantChatView.tsx` refatorados para consumir a fonte única — sem estado/JSX duplicado.
- **4.2 — `onOpenSkills` decidido:** link discreto "Ver todas as skills →" no rodapé do popover (opção b). Ativo na Home (`AssistantHome` → `setActiveSection('skills')`); no chat é opcional e não usado (não navega no meio da conversa).
- **4.3 — Modelo multi-skill:** `attachedSkills: AISkill[]` no hook, pronto para múltiplas skills; UX mantém 1 seleção por ora (escolher outra substitui).

---

## FASE 5 — QA e critérios de aceite (end-to-end) — 🔜 **PENDENTE**

- Roteiro manual completo (5.1), testes automatizados (5.2) e critérios formais (5.3) seguem conforme original, agora incluindo os casos da Fase 7:
  - [ ] Nenhuma resposta contém `[[...]]` visível, em streaming ou final.
  - [ ] Respostas com ação seguem a estrutura: análise → tarefas afetadas → ação sugerida → confirmação.

---

## FASE 6 — Rollout — 🔜 **PENDENTE**

- Deploy faseado (6.1), monitoramento via `/api/ai/stats` por 48h (6.2) e fechar o ciclo estrutural da Fase 2 (6.3).

---

## FASE 7 — Formato de resposta do assistente (Premium / sem marcadores brutos) — ✅ **CONCLUÍDO NO CÓDIGO** (validar em runtime)

**Objetivo:** eliminar a mistura de linguagem natural com marcadores internos brutos (`[[REAGENDAR_LOTE ...]]`, etc.) e padronizar as respostas num formato estruturado, limpo e orientado a ação.

### 7.1 Regras de formatação aplicadas (nesta atualização)
- **Nunca** exibir marcadores internos brutos na resposta final (nem no streaming).
- Separar claramente: **análise → sugestão → ação recomendada → confirmação final**.
- Linguagem natural curta e objetiva; a ação sempre apresentada como **proposta**, não como comando técnico.
- Para criação/conclusão/reagendamento/atualização, mostrar apenas: **o que foi identificado**, **o que será feito**, **o impacto da mudança**.
- Não repetir a mesma lista duas vezes; não mostrar IDs técnicos; sem blocos de comando/tokens; sem tom de log de sistema.
- Se envolver múltiplas tarefas, organizar por prioridade; se exigir confirmação humana, deixar explícito.

### 7.2 Estrutura da resposta (quando houver ação sobre tarefas)
1. **Resumo da análise** — uma frase curta.
2. **Tarefas afetadas** — nome, prioridade, prazo atual, sugestão de ajuste.
3. **Ação sugerida** — frase direta do que fazer.
4. **Confirmação** — pedir confirmação (se não executada) ou informar o resultado (se executada).

### 7.3 Implementação técnica
- **Server (`server.ts`):** reescrita do `systemPrompt` para instruir o formato estruturado e a emissão de marcadores apenas numa linha final própria e oculta; adicionado `stripRawActionMarkers()` como defesa em profundidade no evento `done` (remove qualquer `[[...]]` residual, inclusive quando o modelo sai do formato).
- **Ajuste do formato (2ª rodada):** o prompt inicial forçava rótulos literais ("Resumo da análise", "Tarefas afetadas"...), o que gerava respostas robotizadas com ids técnicos e confirmações repetidas. A seção `# 1. Formato de resposta` foi reescrita para **linguagem natural** (sem cabeçalhos mecânicos, sem ids, sem `[prioridade: ...]`), com bullets simples e UMA pergunta de confirmação por resposta.
- **Frontend:** novo utilitário `src/data/cleanText.ts` (`stripActionMarkers`) aplicado na renderização (`AIChatMessages.tsx`); novo `stripMarkdownForPlainText` aplicado no botão copiar e na exportação de conversa (`chatExport.ts`) — cobre também mensagens antigas já persistidas com marcadores, e remove negrito/realce para texto plano em cópias.
- **Testes:** `src/data/__tests__/cleanText.test.ts` (12 casos cobrindo marcadores no fim, meio, múltiplos, markdown de cópia e texto limpo) — 83 testes passando no total.

**Critério de saída da Fase 7:** nenhum `[[...]]` visível em nenhuma resposta (streaming/final/cópia/exportação); respostas com ação seguem a estrutura 1-4.

---

## Resumo executivo (para quem só quer o essencial)

| Item | O que resolve | Status |
|:--|:--|:--|
| Fase 0 | Preparação + testes de regressão | 🔜 Parcial (0.3 ok; 0.2 parcial — extração testada; 0.1 pendente) |
| Fase 1 | "Criar" abre chat vazio, sem race condition | ✅ Concluído no código |
| Fase 2 | Sessões guardam a resposta da IA + isolamento real | ✅ Concluído (2.1, 2.2 e 2.3) |
| Fase 3 | Publicar o build já corrigido do botão Skills | 🔜 **Pendente — próximo passo** |
| Fase 4 | Consolidar seletor de skills | ✅ Concluído |
| Fase 5 | QA formal | 🔜 Pendente |
| Fase 6 | Rollout controlado | 🔜 Pendente |
| Fase 7 | Formato de resposta premium sem `[[...]]` | ✅ Concluído no código (validar runtime) |
| IA-06…IA-10 | Dívidas de auditoria (dead code, agente, skill, chaves, calendário) | ✅ Concluídas |

---

## Próximos passos pendentes (priorizados)

1. **FASE 3 — Rebuild + deploy** (corrige o Problema 2 ao vivo; o código já está pronto).
2. **FASE 7 — Validar em runtime** o formato de resposta (streaming/final/cópia/exportação).
3. **FASE 0.2 — Testes de regressão** do "Criar" e da race condition (o teste da extração de marcadores já existe).
4. **FASE 0.1 / 3.3 — Verificação automatizada anti-regressão de build** (falhar deploy se `dist/` ficar desatualizado).
5. **FASE 5 — Roteiro manual + QA formal** end-to-end com os critérios da Fase 7.
6. **FASE 6 — Rollout** faseado com monitoramento via `/api/ai/stats`.

> IA-06 a IA-10, Fase 2.2/2.3 e Fase 4 foram **concluídos** nesta rodada de implementação.
