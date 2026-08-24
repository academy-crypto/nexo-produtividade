# Organiza Hub — Plano de Implementação
## Módulo: Assistente de IA

**Base:** duas auditorias completas do módulo (código: `useAIChat.ts`, `AIAssistant.tsx`, `AIChatPanel.tsx`, `AIChatMessages.tsx`, `AIChatComposer.tsx`, `AIHubView.tsx`, `AIReviewFlow.tsx`, `AIPatternsFlow.tsx`, `App.tsx`).
**Data:** 30/07/2026
**Formato:** 6 fases sequenciais, cada uma com subfases. Cada subfase tem: o que resolve, ficheiros tocados, critério de saída, e o código de referência da auditoria (F = fragilidade técnica, U = UX, T = transversal, M = melhoria, E = estratégico).

**Assistente rebatizado:** NEXO AI (substitui "Organiza AI" em todas as strings de UI).

---

## Descobertas de backend (`server.ts` / `repository.ts`) — atualização pós-auditoria

As duas auditorias anteriores marcaram o backend como "informação insuficiente". Com acesso a `server.ts` e `repository.ts`, algumas conclusões mudam. Isto substitui os pressupostos usados nas versões anteriores deste plano.

| Descoberta | Efeito no plano |
|---|---|
| Os 4 endpoints `/api/gemini/*` **já aceitam e usam** `userApiKey`/`userProvider` — `callLLM` já roteia certo. O bug é o frontend não enviar esses campos. | F5 deixa de ser "bloqueado, precisa de backend" — é correção **client-side apenas**. Subfase 2.3 revista. |
| Não existe provider `opencode`; `callLLM`/`callLLMStream` só suportam `groq`/`openai`/`gemini`, com **modelo hardcoded** em cada função (`llama-3.1-8b-instant`, `gpt-4o-mini`, `gemini-1.5-flash`). Nenhuma função aceita parâmetro `model`. | M19 (seletor de modelo) exige mudança real de backend: novo branch de provider + parâmetro `model` em cascata. Subfase 2.8 revista, esforço subiu de "baixo" para "médio". |
| `AISettings` é `{ provider, apiKey }` em `localStorage` puro (`prefs.getAiSettings`), sem tabela no Supabase. | Adicionar `model?: string` ao tipo é trivial, sem migração de banco. |
| `ai_conversations`: `upsert(..., { onConflict: 'user_id' })`, array `messages` **substituído por inteiro** a cada save. | Confirma tecnicamente que F2 só se resolve no frontend (Fase 1.1) — não há "merge" possível no schema atual. |
| Rate limit (`aiLimiter`): 30 req / 10 min, **por IP, global**, aplicado a `/api/ai/*` **e** `/api/gemini/*` juntos. | Agrava F4: navegar pelos cards do Hub consome do mesmo orçamento do chat. Reforça a urgência de 1.4. |
| Sistema de digest diário **já existe e funciona**: `runDigestCycle` + `buildDigestForUser` (tarefas de hoje/atrasadas, hábitos em risco de quebrar streak) + `notification_log` (idempotência) + envio via Resend. Roda a cada 30 min, checa `DIGEST_HOUR_UTC`. | M15 (briefing diário) passa de "alto esforço" para "médio esforço" — a base determinística já existe; falta trazer para dentro do produto e anexar ações. Subfase 6.3 revista. |
| `automation_rules` é gerido **100% client-side via Supabase direto** (`repository.ts`), sem rota no Express. | M14 (ponte IA → Automação) não precisa de endpoint novo — só um novo marcador de texto no `/api/ai/chat` e reaproveitar `createAutomationRule` já existente. Subfase 6.1 revista, esforço desce de "médio-alto" para "médio". |
| O sistema real de "ação da IA" é um **padrão de marcador de texto**: a IA termina a resposta com uma linha `[[NOME_DA_MARCA campo="valor" ...]]`, extraída por regex no backend (`extractSuggestedTask`, `extractCompositeReview`, `extractConfirmableAction`), com um filtro de streaming (`createMarkerSafeChunkFilter`) que retém a saída assim que vê `[[` para o utilizador nunca ver a sintaxe crua sendo digitada. | Este é o contrato que qualquer ação nova (lote, hábitos, notas, automação) tem que seguir. Documentado como padrão obrigatório nas Fases 3, 4 e 6. |
| O snapshot (`buildWorkspaceSnapshot`) já inclui `[id: ...]` real de cada tarefa e meta — a IA nunca inventa um id, ela cita o que está no contexto. | Confirma que a base para ações em lote (4.1) e para novas ações sobre hábitos/notas (3.3) já existe; é extensão do padrão, não arquitetura nova. |

---

## Mapa de rastreabilidade

| Código | Descrição curta | Fase |
|---|---|---|
| F1 | Sem `AbortController` / stop | 1.2 |
| F2 | Duas instâncias do hook sobrescrevem histórico | 1.1 |
| F3 | Closures obsoletas em Review/Patterns | 1.3 |
| F4 | Chamadas de IA sem consentimento nem cache | 1.4 |
| F5 | Fluxos do Hub ignoram `aiSettings`/provider | 2.3 |
| F6 | `QUICK_PROMPTS` duplicado | 2.5 |
| M18 | Home do Hub redesenhada (caixa central + sugestões animadas + nome próprio) | 2.7 |
| M19 | Seletor de modelo/provider (multi-modelo, ex. opencode) | 2.8 |
| U1 | Markdown incompleto | 2.1 |
| U2 | Wizard tranca utilizador novo | 1.5 |
| U3 | Prévia do wizard não editável | 3.2 |
| U4 | `suggestedTask` empobrecido | 3.2 |
| U5 | Datas ISO cruas nos cards | 2.2 |
| U6 | Sem regenerar/editar/copiar/timestamps | 4.2 |
| U7 | Memória rasa sem sumarização | 5.1 |
| U8 | Limpar histórico sem confirmação/exportação | 2.4 |
| U9 | Truncagem invisível | 2.6 |
| U10 | `activeTab` não gera nada | 5.2 |
| U11 | Sem escopo/`@menção` | 5.3 |
| U12 | Acessibilidade do modal | 5.4 |
| U13 | Taxonomia de erro imprecisa | 2.2 |
| T1 | Assimetria leitura/escrita | 3.1, 3.3 |
| T2 | IA e Automação não se conhecem | 6.1 |
| T3 | Histórico não entra no contexto | 3.1 |
| T4 | Truncagem sem política comunicada | 2.6 |
| T5 | Sem reversão pós-confirmação | 4.1 |
| T6 | Convenções internas divergentes (IDs, datas, rotas) | 2.2, 2.3 |
| T7 | Ciclo de vida assíncrono inconsistente | 1.3 |
| T8 | Onboarding depende de feature falível | 1.5 |
| T9 | Sem observabilidade de IA | 6.2 |
| M1–M13 | Ver secções correspondentes | 1–5 |
| M14 (E1) | Ponte IA → Automação | 6.1 |
| M15 (E3) | Briefing diário proativo | 6.3 |
| M16 (E4) | Q&A sobre notas e anexos | 6.4 |
| M17 (E5) | Replaneamento de carga de trabalho | 6.5 |
| E2 | Confiança como funcionalidade | 6.2 |
| E6 | Onboarding como vantagem de ativação | 6.6 |

---

## FASE 1 — Estabilização crítica

**Objetivo:** parar a perda de dados e o erro silencioso. Nada disto é visível como "feature nova" — é o alicerce sem o qual as fases seguintes constroem em cima de areia.

### 1.1 — Unificar o estado do chat (resolve F2)
- **Problema:** `AIAssistant` e `AIChatPanel` chamam `useAIChat` cada um por si. Duas instâncias, dois arrays `messages`, ambos escrevendo em `saveAIConversation(userId, ...)`. Conversar no Hub e depois abrir o balão sobrescreve o histórico do Hub no Supabase.
- **Ação:** extrair um `AIChatProvider` (React Context) no root do `App.tsx`, contendo o estado hoje devolvido por `useAIChat`. `AIAssistant` e `AIChatPanel` passam a consumir via `useContext`, sem chamar o hook diretamente.
- **Ficheiros:** novo `AIChatProvider.tsx`; alterar `App.tsx`, `AIAssistant.tsx`, `AIChatPanel.tsx`. `useAIChat.ts` mantém-se, só muda quem o invoca (uma vez só, no provider).
- **Critério de saída:** abrir o balão e o painel do Hub na mesma sessão mostra sempre a mesma lista de mensagens, em tempo real, sem re-fetch.

### 1.2 — `AbortController` + botão "Parar" (resolve F1)
- **Problema:** `fetch` sem `signal`; sair do Hub a meio do stream desmonta o componente mas o `reader` continua a resolver e a persistência nunca fecha com o estado final.
- **Ação:** `useAIChat` cria um `AbortController` por `sendMessage`, guarda a referência em `useRef`, passa `signal` ao `fetch`. Cleanup do componente (ou do provider, pós-1.1) chama `abort()`. Botão "Parar" no `AIChatComposer` visível quando `isLoading || streamingMessageId`.
- **Ficheiros:** `useAIChat.ts`, `AIChatComposer.tsx`.
- **Critério de saída:** sair do Hub a meio de uma resposta não perde a mensagem gravada até ali; clicar "Parar" interrompe o stream e marca a mensagem como truncada.

### 1.3 — Corrigir closures obsoletas (resolve F3, contribui para T7)
- **Problema:** `generate` em `AIReviewFlow`/`AIPatternsFlow` tem deps `[]`, fecha sobre `tasks/goals/habits` do primeiro render. `AIPatternsFlow` agrava: o efeito redispara quando `habits.length` muda, mas chama a mesma closure velha.
- **Ação:** passar `tasks/goals/habits` como argumentos de `generate(tasks, goals, habits)` em vez de capturá-los por closure; ou mover para `useCallback` com as deps reais e aceitar o rebuild da função. Adicionar guarda de hidratação: não disparar `generate` enquanto `isDataLoaded` (ou equivalente) for `false`.
- **Ficheiros:** `AIReviewFlow.tsx`, `AIPatternsFlow.tsx`; expor `isDataLoaded` do `App.tsx` como prop se ainda não existir.
- **Critério de saída:** abrir Review/Patterns imediatamente após o login nunca gera resultado sobre array vazio; `AIPatternsFlow` faz exatamente uma chamada por entrada no fluxo.

### 1.4 — Gerar a pedido, com cache datado (resolve F4)
- **Problema:** `AIReviewFlow` e `AIPatternsFlow` disparam a chamada de IA na montagem. Cada visita ao card é uma chamada paga, sem cache, sem consentimento.
- **Ação:** trocar o auto-fire por um estado inicial "pronto para gerar" com botão explícito ("Analisar minha semana" / "Detectar padrões"). Guardar `{ result, generatedAt }` em estado (ou persistido, se a fase 3 já tiver `activityLog`/tabela própria disponível) e mostrar "gerado há Xh · Atualizar" em vez de regenerar sempre.
- **Ficheiros:** `AIReviewFlow.tsx`, `AIPatternsFlow.tsx`.
- **Critério de saída:** entrar no card não dispara chamada de IA sozinho; só o clique explícito gera; reabrir o card dentro da mesma sessão mostra o último resultado sem nova chamada.

### 1.5 — Destrancar o wizard para o utilizador novo (resolve U2, mitiga T8)
- **Problema:** `useState<HubFlow>(isNewUser ? 'wizard' : null)` e o botão "Cancelar" só existe `{!isNewUser && ...}`. Sem tarefas/metas, os outros 3 cards do Hub são inalcançáveis.
- **Ação:** `isNewUser` passa a pré-selecionar o wizard, nunca a trancá-lo — renderizar sempre "Explorar o Hub" / "Voltar", independentemente de `isNewUser`. Se a chamada de onboarding falhar (`genError`), oferecer explicitamente "Criar minha primeira tarefa manualmente" como saída, já que o caminho crítico de ativação hoje depende de uma feature que pode falhar.
- **Ficheiros:** `AIHubView.tsx`.
- **Critério de saída:** um utilizador sem dados consegue sair do wizard para a home do Hub a qualquer momento, e tem um caminho manual se a IA falhar.

**Saída da Fase 1:** nenhuma perda de histórico entre superfícies; nenhuma análise sobre dados vazios; nenhuma chamada de IA sem intenção do utilizador; ninguém preso no onboarding.

---

## FASE 2 — Coerência interna

**Objetivo:** o módulo parar de se contradizer. Nenhum item aqui muda comportamento estrutural — é alinhar o que já existe com o padrão que o resto do produto já usa.

### 2.1 — Renderizador de markdown completo (resolve U1)
- **Problema:** `renderFormattedMessage` só suporta `**negrito**` e bullets simples. O quick prompt "PLANEJAR" garante resposta com listas numeradas/cabeçalhos/tabelas que hoje aparecem como texto cru (`## Segunda`, `1.`, pipes de tabela).
- **Ação:** substituir por `react-markdown` (+ `remark-gfm` para tabelas) com sanitização, mantendo os cards de ação (`suggestedTask`, `compositeAction`, `confirmableAction`) renderizados fora do corpo markdown, como hoje.
- **Ficheiros:** `AIChatMessages.tsx`; `package.json`.
- **Critério de saída:** pedir "monte um planejamento da semana" produz cabeçalhos, listas ordenadas e tabelas legíveis, não texto cru com símbolos.

### 2.2 — Datas formatadas e taxonomia de erro corrigida (resolve U5, U13, parte de T6)
- **Problema:** `AIChatMessages` mostra `newDueDate` em ISO cru (`2026-08-14`) num botão de mutação, enquanto `AIHubView`/`AIReviewFlow` usam `formatDatePt`. O `catch` genérico de `useAIChat` sempre sugere "verifique sua chave de IA", mesmo em `provider: 'integrated'` ou em falha de rede.
- **Ação:** importar `formatDatePt` (ou extrair para util partilhado) em `AIChatMessages.tsx` para o botão de reagendar. Diferenciar a mensagem de erro por causa real: sem rede → "Erro de conexão, verifique sua internet"; erro de autenticação vindo do backend → "Verifique sua chave nas Configurações" (só quando `aiSettings.provider !== 'integrated'`).
- **Ficheiros:** `AIChatMessages.tsx`, `useAIChat.ts`.
- **Critério de saída:** todas as datas visíveis no chat seguem o mesmo formato pt-BR do resto do app; a mensagem de erro aponta para a causa certa.

### 2.3 — Unificar provider entre chat e fluxos do Hub (resolve F5, parte de T6)
- **Problema real (confirmado no código):** os quatro endpoints já têm o parâmetro certo — `callLLM(prompt, systemPrompt, userApiKey, userProvider)` já roteia para `groq`/`openai`/`gemini` conforme `userProvider`. O que falta é só o cliente enviar isso: `AIHubView.tsx` (onboarding), `AIReviewFlow.tsx` e `AIPatternsFlow.tsx` fazem `fetch` sem incluir `userApiKey`/`userProvider` no body, então o backend cai sempre no fallback por variável de ambiente (`GROQ_API_KEY`/`GEMINI_API_KEY` do servidor).
- **Ação:** nos três `fetch` (`onboarding-plan`, `generate-review`, `detect-patterns`), incluir `userApiKey: aiSettings.provider !== 'integrated' ? aiSettings.apiKey : undefined` e `userProvider: aiSettings.provider !== 'integrated' ? aiSettings.provider : undefined` no body — exatamente o padrão que `useAIChat.ts` já usa para `/api/ai/chat`. Os três endpoints já devolvem `provider` seria útil, mas hoje só `/api/ai/chat` devolve isso no payload de resposta (`sendEvent('done', {..., provider})`); os outros três (`generate-review`, `suggest-task`, `detect-patterns`, `onboarding-plan`) fazem `res.json(JSON.parse(jsonMatch[0]))` — precisam também devolver `provider` fora do JSON puro do LLM (ex.: `res.json({ ...parsed, _provider: result.provider })`), pra o cliente poder mostrar o badge.
- **Ficheiros:** `AIHubView.tsx`, `AIReviewFlow.tsx`, `AIPatternsFlow.tsx` (enviar os campos); `server.ts` (pequeno ajuste nos 4 endpoints `/api/gemini/*` para devolver `provider` na resposta, já que hoje só extraem o JSON do LLM e descartam o `provider` que `callLLM` já retorna).
- **Critério de saída:** um utilizador com chave própria configurada vê essa chave a ser usada — e sinalizada com o mesmo badge `via {provider}` — em todos os quatro fluxos, não só no chat.

### 2.4 — Confirmação e exportação antes de limpar histórico (resolve U8)
- **Problema:** `handleClearHistory` apaga local e remoto num clique, sem diálogo — inconsistente com `confirmAndResolveAttachments`, que já existe no app para apagar anexos.
- **Ação:** reaproveitar o padrão de `ConfirmDialog` já usado noutros módulos antes de `handleClearHistory`. Oferecer "Exportar antes de limpar" (gera `.md` ou `.json` simples da conversa).
- **Ficheiros:** `AIAssistant.tsx`, `AIChatPanel.tsx`, `useAIChat.ts`.
- **Critério de saída:** limpar a conversa pede confirmação explícita, no mesmo padrão visual do resto do app.

### 2.5 — Eliminar `QUICK_PROMPTS` duplicado (resolve F6)
- **Problema:** o mesmo array de 5 prompts está copiado em `AIAssistant.tsx` e `AIChatPanel.tsx`.
- **Ação:** mover para `constants/aiQuickPrompts.ts` (ou similar), importar nos dois ficheiros.
- **Ficheiros:** novo ficheiro de constantes; `AIAssistant.tsx`, `AIChatPanel.tsx`.
- **Critério de saída:** um único array fonte de verdade; editar um prompt muda os dois surfaces automaticamente.

### 2.6 — Transparência de contexto: "O que a IA vê" (resolve U9, T4; base para M9/E2)
- **Problema:** a IA vê 15 de N tarefas, 10 de N metas, etc., sem qualquer disclosure. Resposta pode ser confiantemente incompleta sem o utilizador saber.
- **Ação:** chip discreto anexado à resposta do assistente: "baseado em 15 de 200 tarefas · 10 metas · janela de 10 mensagens", expansível para a lista exata enviada nesse turno.
- **Ficheiros:** `useAIChat.ts` (expor o snapshot enviado junto à mensagem), `AIChatMessages.tsx` (renderizar o chip).
- **Critério de saída:** toda resposta do assistente indica, de forma verificável, que fatia dos dados foi considerada.

### 2.7 — Redesenhar a home do Hub: caixa central + sugestões animadas + nome próprio (entrega M18)
- **Contexto:** proposta trazida depois das duas auditorias, inspirada no Brain do ClickUp. Hoje a home do `AIHubView` é um grid 2×2 de cards estáticos. A ideia é inverter a hierarquia: uma caixa de input grande no centro, com placeholder que cicla frases de exemplo (efeito fade in/out a cada 3–4s, tipo "Cria uma meta para organizar minhas finanças em 3 meses...", "Resuma minhas tarefas atrasadas...", "O que mudou nos meus hábitos essa semana?"), e os quatro fluxos atuais (wizard, review, patterns, chat) descem para virar chips/cards pequenos de sugestão abaixo da caixa — mantendo exatamente a mesma lógica de navegação (`setFlow('wizard' | 'review' | 'patterns' | 'chat')`) que já existe.
- **Nome do assistente:** o assistente chama-se **NEXO AI**. Substituir as menções a "Organiza AI" em `AIAssistant.tsx` e `AIChatPanel.tsx`, com um pequeno ajuste de identidade visual (ícone/cor já existentes podem ser mantidos). **Atenção:** o nome também está cravado no backend — o `systemPrompt` de `/api/ai/chat` em `server.ts` começa com `Você é o "Organiza AI", um assistente pessoal...`. Trocar essa string também, senão o NEXO AI vai se apresentar com o nome errado quando o utilizador perguntar "quem és tu?".
- **Ação:**
  1. Novo componente `AIHomeComposer.tsx`: textarea grande estilizada, com um hook `useCyclingPlaceholder(phrases[])` que troca a frase por transição CSS, sem qualquer chamada de rede.
  2. Escrever na caixa e enviar (Enter ou botão) vai direto para o fluxo `'chat'` já com a mensagem prenchida — reaproveita `sendMessage` do `AIChatProvider` (Fase 1.1).
  3. Os quatro cards atuais do `AIHubView` (`Nova meta guiada`, `Revisar minha semana`, `Detectar padrões`, `Conversar com o assistente`) passam para uma fila de sugestões compactas abaixo da caixa, mantendo os mesmos `onClick={() => setFlow(...)}`.
  4. Renomear a marca do assistente nas strings de UI (`AIAssistant.tsx`, `AIChatPanel.tsx`, `AIHubView.tsx`) — não é mudança de lógica, só de texto/label.
- **Ficheiros:** novo `AIHomeComposer.tsx`; `AIHubView.tsx` (home redesenhada); `AIAssistant.tsx`, `AIChatPanel.tsx` (renomear); `server.ts` (renomear no `systemPrompt`).
- **Dependência:** idealmente depois de 1.1 (estado unificado), pra a caixa central já escrever direto na mesma conversa que o balão usa.
- **Critério de saída:** a home do Hub mostra a caixa central com placeholder animado; os quatro fluxos continuam a funcionar exatamente como hoje, só que como sugestões abaixo da caixa; o assistente tem um nome próprio consistente nos dois surfaces.

### 2.8 — Seletor de modelo/provider (entrega M19)
- **Contexto real (confirmado no código):** hoje `callLLM`/`callLLMStream` só suportam `groq`, `openai`, `gemini`, e cada um tem o **modelo fixo no código** (`llama-3.1-8b-instant`, `gpt-4o-mini`, `gemini-1.5-flash` respetivamente). Não existe `opencode` como provider, e nenhuma função aceita um parâmetro `model` — isto não é ajuste de frontend, é trabalho real de backend.
- **Ação (backend, `server.ts`):**
  1. Adicionar `userModel?: string` às interfaces de request (`ChatRequestBody`, `ReviewRequestBody`, `SuggestTaskRequestBody`, `DetectPatternsRequestBody`, `OnboardingPlanRequestBody`).
  2. Criar `callopencodeStream`/`callopencode`, reaproveitando `readOpenAICompatibleStream` (a API da opencode é OpenAI-compatible, endpoint `https://opencode.ai/api/v1/chat/completions`, aceita `model` no body — ex. `"meta-llama/llama-3.1-8b-instruct:free"`). Adicionar os headers que a opencode recomenda (`HTTP-Referer`, `X-Title`) para elegibilidade nos modelos gratuitos.
  3. Estender `callLLM`/`callLLMStream` com o branch `if (userProvider === 'opencode') return callopencode(Stream)(prompt, systemPrompt, userApiKey, userModel, onChunk)`.
  4. Para `groq`/`openai`/`gemini`, aceitar opcionalmente `userModel` e passar adiante em vez do valor fixo (com fallback pro modelo atual se `userModel` não vier, pra não quebrar quem já usa sem escolher modelo).
- **Ação (frontend):**
  1. Estender `AISettings` com `model?: string`.
  2. Novo componente `ModelSelector.tsx`: dropdown junto à caixa central (Fase 2.7), listando modelos por provider. Para `opencode`, manter uma lista curada e estática dos modelos gratuitos mais estáveis (evita depender de uma chamada de rede extra só para listar opções; pode evoluir depois para buscar dinamicamente em `https://opencode.ai/api/v1/models`).
  3. Persistir via `prefs.setAiSettings` (mesmo mecanismo já existente).
  4. Propagar `model` no payload de `sendMessage` (`useAIChat.ts`) e nos três fetches do Hub (2.3), como `userModel`.
- **Ficheiros:** `server.ts` (novo provider + parâmetro `model` em cascata pelas 5 rotas e pelas funções `callLLM`/`callLLMStream`/`callGroq(Stream)`/`callOpenAI(Stream)`/`callGemini(Stream)`); `types.ts` (`AISettings.model`); novo `ModelSelector.tsx`; `AIHomeComposer.tsx`, `useAIChat.ts`, `AIHubView.tsx`, `AIReviewFlow.tsx`, `AIPatternsFlow.tsx` (enviar `model`).
- **Critério de saída:** com provider opencode selecionado, o utilizador escolhe entre os modelos gratuitos disponíveis num dropdown, e essa escolha é respeitada em todos os quatro fluxos (chat, review, patterns, onboarding), não só no chat.

**Saída da Fase 2:** o módulo deixa de se contradizer em pontos visíveis ao utilizador — mesma formatação de data, mesmo comportamento de provider, mesmo padrão de confirmação destrutiva, mesma fonte de prompts, transparência básica sobre o que foi lido, e agora também uma home reformulada com identidade própria e controlo de modelo.

---

## FASE 3 — Integração entre módulos

**Objetivo:** fechar a assimetria leitura/escrita. Hoje a IA lê 9 tipos de entidade e escreve em 3 — esta fase é onde a "camada de ação" passa a ter a mesma amplitude que a "camada de leitura".

### 3.1 — Trazer o Histórico para o contexto da IA (resolve T3, parte de T1)
- **Problema:** `recordActivity` grava tudo o que a IA faz, mas `activityLog` nunca entra no snapshot de `sendMessage`. A IA não consegue responder "o que mudei esta semana?" nem detectar os seus próprios padrões de ação.
- **Ação:** incluir uma fatia recente e relevante de `activityLog` (ex.: últimos 20 registos, ou os dos últimos 7 dias) no payload de `context`, filtrando por `source` quando fizer sentido.
- **Ficheiros:** `useAIChat.ts` (parâmetro `activityLog` já teria de vir de quem monta o provider), `AIChatProvider`/`App.tsx`.
- **Critério de saída:** perguntar "o que a IA mudou esta semana?" ou "o que eu concluí?" tem resposta fundamentada em dados reais do Histórico.

### 3.2 — Prévias editáveis e `suggestedTask` rico (resolve U3, U4)
- **Problema:** a prévia do wizard só permite "Criar" ou "Gerar de novo" — nenhuma edição de campo. `handleQuickCreateTaskFromAI` força `dueDate = hoje` e `category = 'Pessoal'`, descartando qualquer data ou meta que a IA tenha entendido do pedido.
- **Ação:**
  - No wizard (`AIHubView.tsx`): campos inline editáveis para título/categoria/prazo da meta e de cada tarefa da prévia, com opção de remover uma tarefa da lista antes de confirmar — no mesmo padrão de `AIReviewFlow`.
  - No card de `suggestedTask` (`AIChatMessages.tsx`): estender o payload para incluir `dueDate` e `goalId` sugeridos (requer o backend devolver isso), e permitir edição rápida (data/categoria) antes do clique final em "Criar tarefa".
- **Ficheiros:** `AIHubView.tsx`, `AIChatMessages.tsx`, `types.ts` (estender `suggestedTask`), backend do endpoint de chat (para devolver `dueDate`/`goalId` quando aplicável).
- **Critério de saída:** "cria uma tarefa para revisar o orçamento na sexta, ligada à minha meta de finanças" produz uma tarefa com a data e a meta corretas, não uma tarefa genérica para hoje.

### 3.3 — Ações da IA sobre hábitos, notas e planos (resolve parte de T1)
- **Problema:** hábitos, notas, planos, planning diário, templates e anexos são território 100% de leitura — a IA descreve e o utilizador executa à mão.
- **Ação (por ordem de valor/esforço):**
  1. **Hábitos:** nova ação confirmável `create_habit` / `adjust_habit_frequency`, reaproveitando o mesmo padrão de card confirmável já existente para tarefas.
  2. **Notas:** ação confirmável `create_note` a partir de um resumo de conversa ("salvar isto como nota").
  3. **Planos/templates:** deixar para a Fase 6 (ligado ao Q&A de M16), pois exige mais contexto de conteúdo, não só metadados.
- **Ficheiros:** `types.ts` (novo tipo em `confirmableAction`), `AIChatMessages.tsx` (novo card), `useAIChat.ts`, handlers novos em `App.tsx` (`handleCreateHabitFromAI`, `handleCreateNoteFromAI`).
- **Critério de saída:** a IA consegue criar/ajustar pelo menos hábitos e notas, sempre atrás de confirmação explícita — não só tarefas e metas.

**Saída da Fase 3:** a IA passa a agir em pelo menos 5–6 módulos (tarefas, metas, revisão, hábitos, notas), com prévias editáveis onde faz sentido, e com memória do que ela própria já fez.

---

## FASE 4 — Ações em lote e reversibilidade

**Objetivo:** o pedido mais natural num app de tarefas — "resolve isto tudo de uma vez" — passa a ser possível, e toda ação confirmada deixa de ser definitiva sem saída.

### 4.1 — Ações confirmáveis em lote, com undo (resolve M8, T5)
- **Problema:** cada `confirmableAction` age sobre um único alvo. "Reagenda estas 6 tarefas atrasadas" é impossível hoje. Depois de confirmar, não há como desfazer — o card vira "Feito" e acaba, mesmo o `activityLog` tendo o registo necessário para reverter.
- **Contrato a seguir (confirmado no backend):** toda ação da IA hoje segue o mesmo padrão — a resposta termina com uma linha `[[NOME_MARCA campo="valor" ...]]`, extraída por regex em `server.ts` (`extractConfirmableAction`), com o `systemPrompt` instruindo exatamente o formato esperado e os ids/títulos "EXATOS como aparecem no contexto" (o snapshot já lista `[id: ...]` real de cada tarefa/meta). O lote segue o mesmo molde, só com uma lista em vez de um valor único, ex.: `[[REAGENDAR_LOTE ids="id1,id2,id3" novaData="YYYY-MM-DD"]]`.
- **Ação:**
  - Backend: novo regex `batchRescheduleRegex` em `extractConfirmableAction` (ou função irmã), novo tipo em `ConfirmableActionResult` (`{ type: 'reschedule_batch'; taskIds: string[]; taskTitles: string[]; newDueDate: string }`), nova instrução no `systemPrompt` de `/api/ai/chat` explicando quando emitir a versão em lote vs. a singular.
  - Frontend: estender `confirmableAction` no tipo `ChatMessage`; novo card em `AIChatMessages.tsx` com lista dos alvos e checkbox por item (desmarcar remove do lote antes de confirmar); handler em `App.tsx` que itera e aplica a mutação por item, com um único `recordActivity` agregado ou um por item (manter o padrão já usado pelas ações singulares).
  - Undo: adicionar botão "Desfazer" nos itens recém-confirmados (`confirmedActionIds`), reconstruindo o valor anterior a partir do próprio payload da ação confirmável (que já tem `taskId`/valor novo — falta só guardar o valor antigo antes de aplicar, num `Map` temporário em memória, sem precisar ler `activityLog` de volta).
- **Ficheiros:** `server.ts` (regex + tipo + systemPrompt), `types.ts`, `AIChatMessages.tsx`, `useAIChat.ts`, `App.tsx` (handlers em lote e de undo).
- **Critério de saída:** "reagenda meus atrasos para segunda" produz um único card com todos os alvos, confirmável de uma vez, com opção de excluir itens antes de confirmar; qualquer confirmação recente pode ser desfeita.

### 4.2 — Higiene de conversa (resolve U6)
- **Problema:** sem regenerar, editar-e-reenviar, copiar ou retry; `timestamp` existe em `ChatMessage` e nunca é mostrado.
- **Ação:** adicionar por mensagem do assistente: botão copiar, botão regenerar (reenvia a última pergunta do utilizador), e retry específico quando a mensagem terminou em erro. Renderizar `timestamp` (hover ou texto pequeno). Para o utilizador, permitir editar a última mensagem enviada e reenviar (substitui, não duplica).
- **Ficheiros:** `AIChatMessages.tsx`, `AIChatComposer.tsx`, `useAIChat.ts`.
- **Critério de saída:** paridade básica com qualquer chat de IA de mercado — copiar, regenerar, ver quando foi enviado.

**Saída da Fase 4:** operações em lote deixam de ser um muro; toda ação de IA é reversível; a experiência de conversa atinge o piso de mercado.

---

## FASE 5 — Memória, escopo e apresentação avançada

**Objetivo:** a IA passa a saber mais, por mais tempo, e a deixar o utilizador apontar exatamente do que está a falar.

### 5.1 — Sumarização de memória (resolve U7)
- **Problema:** janela de 10 mensagens sem sumarização; 30 mensagens persistidas no máximo. Contradiz o propósito declarado do painel grande ("pensado pra planejamento mais longo").
- **Ação:** ao ultrapassar N mensagens (ex.: 20), sumarizar as mais antigas num bloco curto de "contexto da conversa até aqui", mantido como um pseudo-turno no início do payload enviado ao modelo. Elevar o limite de persistência para além de 30, agora que 1.1 já unificou o estado.
- **Ficheiros:** `useAIChat.ts` (lógica de sumarização, possivelmente uma chamada adicional leve ao próprio backend de IA), `App.tsx`.
- **Critério de saída:** uma sessão de planeamento de 40+ mensagens ainda lembra decisões tomadas no início, sem re-enviar tudo literalmente.

### 5.2 — Prompts contextuais e persistentes (resolve U10)
- **Problema:** `activeTab` viaja no contexto e não produz nada visível; os 5 quick prompts são estáticos, iguais nas duas superfícies, e desaparecem após a primeira mensagem.
- **Ação:** derivar 2–3 sugestões dinâmicas a partir de `activeTab` + estado real (ex.: 4 tarefas atrasadas → "Reorganizar meus atrasos"; hábito em risco de quebrar streak → "Ver o que fazer hoje"). Manter uma fila discreta acima do composer mesmo depois da primeira mensagem, não só no empty state.
- **Ficheiros:** `AIAssistant.tsx`, `AIChatPanel.tsx`, `AIChatComposer.tsx` (nova secção de sugestões).
- **Critério de saída:** os prompts sugeridos mudam conforme o ecrã e o estado real do utilizador, e continuam disponíveis ao longo da conversa.

### 5.3 — Escopo explícito de contexto (resolve U11)
- **Problema:** não há forma de dirigir o foco da IA a uma entidade específica — só descrever por palavras e esperar que caia no top-15/top-10 do snapshot.
- **Ação:** implementar `@menção` no composer (autocomplete de tarefas/metas/notas por título), que ancora essa entidade específica no payload independentemente do corte por relevância. Permitir "perguntar sobre isto" a partir de uma vista de tarefa/meta específica, abrindo o chat já com essa entidade fixada.
- **Ficheiros:** `AIChatComposer.tsx` (autocomplete), `useAIChat.ts` (parâmetro de entidades ancoradas), pontos de entrada nas vistas de Tarefas/Metas (fora do escopo destes ficheiros, mas o gancho é o mesmo `sendMessage`).
- **Critério de saída:** mencionar `@Meta de finanças` na pergunta garante que essa meta específica está no contexto, mesmo que não estivesse no top-10 por padrão.

### 5.4 — Acessibilidade do chat (resolve U12)
- **Problema:** só o "Pensando..." tem `role="status"`/`aria-live`; streaming não é anunciado; sem focus trap, sem `Esc`, sem atalho de teclado.
- **Ação:** `aria-live="polite"` no container de mensagem em streaming; focus trap no modal do balão (`AIAssistant`); `Esc` fecha o modal; atalho de teclado global (ex. `Cmd/Ctrl+K` ou similar, alinhado ao resto do produto) para abrir o assistente.
- **Ficheiros:** `AIAssistant.tsx`, `AIChatMessages.tsx`.
- **Critério de saída:** navegação por teclado e leitor de ecrã cobrem abertura, resposta em streaming e fecho do assistente.

**Saída da Fase 5:** a IA lembra-se mais, aceita direcionamento explícito, sugere de forma contextual, e é utilizável por teclado/leitor de ecrã.

---

## FASE 6 — Diferenciação estratégica

**Objetivo:** sair de "feature de chat competente" para o que nenhum concorrente da lista de benchmark oferece de forma acessível a um utilizador pessoal. Esta fase é deliberadamente a última — só faz sentido em cima de um módulo já estável, coerente e com amplitude de ação (Fases 1–4).

### 6.1 — Ponte IA → Automação (resolve T2; entrega M14/E1)
- **A jogada:** o produto já tem dois motores — o determinístico (`AutomationRule`, `raise_priority`) e o de linguagem — e eles não se conhecem. Uni-los é a alavanca mais defensável e menos copiável da lista: a IA deixa de resolver o problema uma vez e passa a instalar a regra que o resolve sempre.
- **Descoberta que baixa o esforço:** `automation_rules` é gerido inteiramente client-side (`fetchAutomationRules`/`createAutomationRule`/etc. em `repository.ts` chamam o Supabase diretamente) — **não há rota Express para automação**. Logo, esta subfase não precisa de endpoint novo: só precisa que a IA emita um marcador novo no mesmo padrão dos existentes, e o frontend chama `createAutomationRule`, que já existe e já funciona.
- **Ação:**
  - Backend (`server.ts`): novo marcador `[[PROPOR_AUTOMACAO nome="..." gatilho="overdue" diasGatilho=N acao="raise_priority" valorAcao="..."]]`, com nova função `extractProposedAutomation` seguindo o mesmo molde de `extractConfirmableAction`; nova instrução no `systemPrompt` explicando quando propor (ex.: "se o usuário descrever um padrão repetitivo que poderia virar regra automática").
  - Frontend: novo tipo em `ChatMessage` (`proposedAutomation`), novo card em `AIChatMessages.tsx` com a mesma disciplina de prévia rotulada já usada em `AIHubView` ("Prévia — nada foi criado ainda"), handler em `App.tsx` que chama `createAutomationRule` (já existente) ao confirmar.
- **Ficheiros:** `server.ts` (marcador + extração + systemPrompt), `types.ts`, `AIChatMessages.tsx`, `useAIChat.ts`, `App.tsx` (handler de confirmação, reaproveitando `createAutomationRule`).
- **Critério de saída:** existe pelo menos um caminho em que a IA propõe e o utilizador confirma a criação de uma regra de automação real, sem endpoint novo no backend além do novo marcador.

### 6.2 — Painel de confiança e observabilidade (resolve T9; entrega E2)
- **A jogada:** o produto já tem os três pilares de confiança (confirmação humana, trilha de auditoria, BYO key) e não os comunica em lado nenhum. Esta subfase torna isso visível e mensurável.
- **Ação:** filtro "ações da IA" na vista de Histórico; expandir o chip de 2.6 num painel de contexto completo; camada básica de observabilidade — contagem de chamadas, latência, taxa de erro por provider, e feedback simples (👍/👎) por resposta.
- **Ficheiros:** `HistoryView` (fora do escopo dos ficheiros de IA, mas o filtro consome `activityLog` já existente), `AIChatMessages.tsx` (feedback por mensagem), novo endpoint/tabela de telemetria (backend).
- **Critério de saída:** dá para ver, num único lugar, tudo o que a IA já tocou, e o produto tem dados objetivos para decidir sobre modelo/limites no futuro.

### 6.3 — Briefing diário proativo (entrega M15/E3)
- **A jogada:** hoje 100% da IA é pull — nada acontece se o utilizador não clicar. É a diferença estrutural com os produtos mais retentivos da categoria (Sunsama, Motion, Morgen).
- **Descoberta que baixa o esforço:** o cálculo determinístico já existe e já roda em produção — `runDigestCycle` (a cada 30 min, checando `DIGEST_HOUR_UTC`) → `buildDigestForUser` calcula `dueToday`, `overdue` e `habitsAtRisk` por utilizador, com idempotência via `notification_log` (nunca manda duas vezes no mesmo dia) e envio por email via Resend. O que falta é trazer isso **para dentro do produto**, não recalcular do zero.
- **Ação:**
  1. Expor o resultado de `buildDigestForUser` também via um endpoint de leitura (ex. `GET /api/digest/today`), não só como efeito colateral do envio de email.
  2. Novo `DailyBriefingCard.tsx` no Dashboard, que busca esse endpoint ao carregar a vista e mostra o mesmo conteúdo do email (tarefas de hoje, atrasadas, hábitos em risco), mas com os cards de ação confirmável já construídos nas fases anteriores (concluir, reagendar, lote de 4.1) em vez de texto estático.
  3. Opcional (mais rico): passar o resultado de `buildDigestForUser` por uma chamada de IA leve (mesmo padrão de `callLLM`) para dar um tom mais pessoal/priorizado ao resumo, em vez do texto fixo do email.
- **Ficheiros:** `server.ts` (novo endpoint de leitura reaproveitando `buildDigestForUser`), novo `DailyBriefingCard.tsx`, `DashboardView` (fora do escopo dos ficheiros de IA, mas é o ponto de montagem natural).
- **Critério de saída:** existe um momento em que a IA entrega valor sem ter sido convocada nesse dia, dentro do próprio produto — não só por email.

### 6.4 — Q&A sobre notas e anexos (entrega M16/E4)
- **A jogada:** notas e anexos entram no contexto como metadados (título) e não produzem nada. É o ativo mais subaproveitado do módulo, e a peça que falta para o Hub ser de facto um "hub".
- **Ação:** busca semântica sobre o conteúdo de notas (embeddings + retrieval simples) e extração de texto de anexos, com resposta citando a fonte. Como extensão natural, permitir "transformar esta nota em meta + tarefas" reaproveitando o wizard da Fase 1/3.
- **Ficheiros:** novo pipeline de indexação (backend), `AIChatComposer.tsx`/`AIChatMessages.tsx` (citação de fonte na resposta), integração com o wizard existente.
- **Critério de saída:** perguntar sobre o conteúdo de uma nota específica traz uma resposta fundamentada nela, com a fonte indicada — não apenas o título.

### 6.5 — Replaneamento de carga de trabalho (entrega M17/E5)
- **A jogada:** o núcleo de valor do Motion é aplicável aqui sobre dados que já existem — prazo, prioridade, categoria, recorrência, `goalId`, e um `onRescheduleTask` já ligado.
- **Ação:** detectar sobrecarga da semana (ex.: mais tarefas com prazo esta semana do que o histórico de conclusão sugere ser realista) e propor um plano de reagendamento em lote, usando o contrato de ação em lote já construído na Fase 4.1.
- **Ficheiros:** lógica de deteção (backend ou client), reaproveita `confirmableAction` em lote.
- **Critério de saída:** a IA detecta e propõe um replaneamento realista da semana, com prévia item a item antes de aplicar.

### 6.6 — Reforço do onboarding como vantagem de ativação (entrega E6)
- **A jogada:** com U2 e T8 já corrigidos na Fase 1, o onboarding guiado deixa de ser um risco e pode virar diferencial de ativação de facto.
- **Ação:** gerar `milestones` reais no wizard (o `Goal` já suporta o campo; hoje é sempre `[]`), e garantir que o fallback manual (Fase 1.5) está bem integrado como caminho alternativo, não como pedido de desculpas.
- **Ficheiros:** `AIHubView.tsx`, backend de `/api/gemini/onboarding-plan` (para devolver milestones).
- **Critério de saída:** a primeira meta criada via onboarding já vem com marcos intermédios, não só o título e as tarefas.

**Saída da Fase 6:** o módulo tem pelo menos um caminho de valor proativo, uma ponte real com o motor de automação, conhecimento sobre o conteúdo de notas/anexos, e um onboarding que é vantagem competitiva em vez de ponto frágil.

---

## Resumo executivo por fase

| Fase | Foco | Esforço agregado | Resultado |
|---|---|---|---|
| 1 — Estabilização crítica | Perda de dados, erro silencioso, aprisionamento de onboarding | Baixo–médio | Módulo confiável e sem bugs de estado |
| 2 — Coerência interna | Markdown, datas, provider (fix client-side), confirmação destrutiva, transparência, home redesenhada (estilo Brain), seletor de modelo (exige backend: novo provider opencode + parâmetro `model`) | Baixo–médio (seletor de modelo é médio) | Módulo consistente consigo mesmo, com identidade própria |
| 3 — Integração entre módulos | Histórico no contexto, prévias editáveis, ações sobre hábitos/notas | Médio | IA age com a mesma amplitude com que lê |
| 4 — Lote e reversibilidade | Ações em massa, undo, higiene de conversa | Médio–alto | Paridade de mercado + resolução do pedido mais natural do produto |
| 5 — Memória e escopo | Sumarização, prompts contextuais, `@menção`, acessibilidade | Médio | IA que lembra mais e aceita direcionamento |
| 6 — Diferenciação estratégica | Automação (esforço menor que o previsto — sem endpoint novo), confiança, briefing diário (esforço menor — reaproveita digest existente), Q&A, replaneamento | Médio–alto | Vantagem competitiva defensável |

**Se o recurso for limitado:** Fases 1–2 primeiro, sempre. Sozinhas, já levam o módulo de 6,5 para ~8 sem uma única funcionalidade nova — só corrigindo o que já está construído.
