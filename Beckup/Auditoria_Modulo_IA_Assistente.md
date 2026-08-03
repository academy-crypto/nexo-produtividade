# Auditoria Crítica — Módulo IA / Assistente Virtual (Organiza Hub)

**Escopo:** código-fonte em `Produtividade.zip` (React + Express/`server.ts` + Supabase). Auditoria restrita ao módulo de IA: balão flutuante (`AIAssistant.tsx`), painel do Hub de IA (`AIHubView` → `AssistantWorkspacePage` e satélites), hook de estado (`useAIChat.ts`) e endpoints `/api/ai/*` e `/api/gemini/*` em `server.ts`.

**Método:** leitura direta do código-fonte (não apenas descrição/PRD). Todo achado abaixo tem evidência em arquivo:linha. Onde não foi possível confirmar por leitura estática (ex.: comportamento em runtime, RLS do Supabase), está marcado explicitamente como "não confirmado".

---

## 1. Resumo do módulo

**O que deveria fazer:** um assistente de IA de produtividade com chat, histórico persistente, ações confirmáveis sobre tarefas/metas/hábitos, "skills" guiadas, "superagentes" com escopo de ação restrito, múltiplos provedores de LLM configuráveis pelo usuário, e um catálogo de conexões (Google Calendar, Notion "em breve").

**O que aparenta fazer (pela UI):** tudo isso — a superfície visual é rica: sidebar com sessões, drawer de confirmação de ação com ícone de escudo ("Confirmação de Ação da IA"), tela de conexões com "Testar conexão" e "Salvar & Ativar", agentes com propósito e ações permitidas, activity log.

**O que foi validado por leitura de código:** a stream de chat em si (SSE, Groq/Gemini/OpenAI/OpenRouter reais, não mockado) **funciona**. Mas a camada de produto construída em cima dela — o Hub de IA (`AssistantWorkspacePage` e tudo que ele orquestra) — tem uma cadeia de desconexões que fazem várias ações parecerem concluídas sem terem efeito real, e duas implementações paralelas e não sincronizadas do mesmo conceito (histórico de conversa).

---

## 2. Achados por camada

### Camada 1 — Funcionamento real

**1.1 — O botão "Confirmar e Executar" não executa nada. [CRÍTICO]**

- Evidência: `ActionReviewDrawer.tsx:124-133` renderiza um botão rotulado "Confirmar e Executar" que chama `onConfirm()`. Esse `onConfirm` é `handleExecutePendingReview` em `AssistantWorkspacePage.tsx:264-276`:
```js
const handleExecutePendingReview = () => {
  if (!pendingReviewAction) return;
  logAIActivity(userId, { activityType: 'action_executed', ... });
  setPendingReviewAction(null);
  setIsReviewOpen(false);
};
```
- Comportamento atual: a função **só grava uma entrada no log de atividade** e fecha o modal. Ela nunca chama `onCompleteTask`, `onRescheduleTask`, `onLinkTaskToGoal`, `onRescheduleBatch` ou `onCompleteBatch` — os handlers que de fato mutam a tarefa. Esses handlers existem e funcionam (ver `useAIChat.ts:200-247`, função `handleConfirmAction` do hook), mas **não são os mesmos** que o drawer do Hub usa. O `handleConfirmAction` local em `AssistantWorkspacePage.tsx:257-262` só abre o drawer; nunca delega para `chatContext.handleConfirmAction`.
- Comportamento esperado: clicar em "Confirmar e Executar" deveria concluir a tarefa / mudar a data / ligar à meta de fato.
- Impacto: o usuário pede "marca a tarefa X como feita", a IA propõe, o usuário revisa no drawer (que tem até um ícone de escudo de segurança), clica em confirmar, vê a modal fechar como se tivesse dado certo — **e a tarefa continua exatamente como estava**. Não há nenhum erro visível; a UI finge sucesso. É o pior tipo de bug possível num assistente que promete ações confirmáveis: mina a confiança do produto assim que descoberto, e é silencioso até lá.
- Severidade: **Crítico** — quebra a funcionalidade central anunciada do módulo (ações confirmáveis) em toda a superfície do Hub de IA (a única tela realmente roteada em `App.tsx`, ver 3.1).

**1.2 — "Testar conexão" não testa a chave inserida. [ALTO]**

- Evidência: `AssistantConnectionsView.tsx:120-131`:
```js
const handleTest = async () => {
  const res = await fetch('/api/ai/sessions');
  setTestResult({ ok: res.ok || openModal === 'integrated', message: ... });
};
```
- Comportamento atual: o botão chama um endpoint (`/api/ai/sessions`) que não tem relação nenhuma com o provedor de IA sendo configurado — só verifica se o servidor Node está de pé. A chave digitada (`keyInput`) nunca é enviada para validação.
- Comportamento esperado: uma chamada real e mínima ao provedor (ex.: listar modelos, ou uma chamada de 1 token) usando a chave informada, retornando sucesso/falha real.
- Impacto: o usuário pode colar uma chave inválida, inexistente ou de outro provedor, clicar em "Testar conexão", e ver "Servidor acessível. Provedor pronto." — uma falsa confirmação.
- Severidade: **Alto**.

**1.3 — "Salvar & Ativar" mostra sucesso mas não persiste nada, dentro do Hub de IA. [CRÍTICO — ver 3.2 para causa raiz]**

- Evidência: o botão em `AssistantConnectionsView.tsx:336-347` muda para "Salvo & Ativado!" com ícone de check verde após `handleSave()`, que chama `onUpdateAiSettings(...)`. Mas quando essa tela é alcançada a partir do Hub de IA, `onUpdateAiSettings` é literalmente `() => {}` (ver 3.2). O estado visual "salvo" é local ao componente (`useState`) e não reflete nenhuma persistência real.
- Severidade: **Crítico** (mesma causa-raiz de 3.2, listada aqui por ser um sintoma de Camada 1 distinto e visível).

### Camada 2 — Lógica de negócio

**2.1 — "Superagentes" não têm as ações restritas que anunciam. [ALTO]**

- Evidência: cada agente pré-definido em `repository.ts:1380-1425` declara `allowedActions` (ex.: o "Superagente de Triagem e Limpeza" declara `['reschedule_batch', 'complete_batch', 'set_priority']`). Busquei `allowedActions` em todo `src/` e `server.ts` (`grep -rn "allowedActions"`): o campo é **escrito** em `repository.ts` (criação/leitura de agente) e **nunca lido** em nenhum outro lugar — nem no endpoint `/api/ai/chat` (que nem recebe `agentId` — ver 3.3), nem em nenhum componente de UI (não há exibição de "ações permitidas" em `AssistantAgentView.tsx`).
- Comportamento esperado: um agente com escopo restrito deveria (a) comunicar ao modelo/prompt seu escopo, e (b) o backend ou o `extractConfirmableAction` deveria recusar/filtrar marcações fora do `allowedActions` daquele agente.
- Comportamento atual: qualquer "sessão de agente" roda com exatamente o mesmo `systemPrompt` genérico do NEXO AI (`server.ts:1428-1457`), sem qualquer menção ao agente ou restrição. O conceito de "agente com poderes limitados" existe só no modelo de dados e na descrição em português exibida na UI — não há imposição de regra nenhuma.
- Impacto: é uma promessa de segurança/governança (evitar que um agente "de hábitos" reagende tarefas em lote, por exemplo) que não é cumprida. Se a UI algum dia exibisse essa promessa ao usuário, seria uma informação falsa sobre o comportamento do sistema.
- Severidade: **Alto** (risco de produto, não de dados — ainda não vaza nada sensível, mas quebra a lógica de negócio declarada).

**2.2 — Skills não modificam o comportamento do modelo, só prefixam a mensagem do usuário. [MÉDIO]**

- Evidência: `AssistantWorkspacePage.tsx:170-173` e `:207`:
```js
const fullPrompt = attachedSkill
  ? `[Skill: ${attachedSkill.name}]\nInstruções: ${attachedSkill.systemPrompt}\n\nPedido do utilizador: ${promptText}`
  : promptText;
```
- O `systemPrompt` da skill vira parte da mensagem de **usuário**, não do `system prompt` real da chamada — que continua sendo o prompt fixo do NEXO AI, montado no backend (`server.ts:1428`). Isso é uma implementação frágil: qualquer instrução da skill compete em prioridade com o resto da conversa e pode ser ignorada ou "esquecida" após poucas mensagens, diferente de uma instrução de sistema.
- Comportamento esperado de um produto maduro: o backend deveria montar um `systemPrompt` composto (base + skill/agente), como já faz para outras variações de comportamento.
- Severidade: **Médio** — funciona parcialmente (o modelo geralmente segue a instrução na primeira mensagem), mas é estruturalmente frágil e não escala para conversas longas.

### Camada 3 — Integração entre módulos

**3.1 — `AIChatPanel.tsx` (230 linhas) é código morto; o comentário no código está desatualizado. [MÉDIO — sintoma de dívida de documentação]**

- Evidência: `grep -rln "AIChatPanel" src/` só retorna o próprio arquivo e `App.tsx`. Em `App.tsx`, a única ocorrência é um comentário (linha 900): *"painel maior do Hub de IA (`AIChatPanel`, dentro de `AIHubView`)"*. Mas `AIHubView.tsx:9,43` importa e renderiza `AssistantWorkspacePage`, não `AIChatPanel`. O componente nunca é instanciado em lugar nenhum do app.
- Impacto: qualquer correção futura feita em `AIChatPanel.tsx` (ex.: um bug de streaming corrigido lá) **não chega ao usuário**, porque essa tela nunca é exibida — o comentário no próprio hook (`useAIChat.ts:6-11`) afirma explicitamente que existe para evitar duplicar lógica entre dois "surfaces", mas um dos dois não existe mais em produção.
- Severidade: **Médio** — não quebra nada para o usuário hoje, mas é uma armadilha de manutenção real (alguém vai debugar/corrigir um bug em código morto, achando que está corrigindo o Hub de IA).

**3.2 — Dentro do Hub de IA, a atualização de configurações de IA é um no-op. [CRÍTICO — causa raiz de 1.2/1.3]**

- Evidência, cadeia completa:
  - `App.tsx:1221-1226`: `<AIHubView onCreateGoalWithTasks=... onSaveReviewDraft=... onQuickCreateTask=... onNavigateTab=... />` — **não recebe `aiSettings` nem `setAiSettings` como prop**, embora `App.tsx:227` mantenha o estado real (`const [aiSettings, setAiSettings] = useState...`) e o repasse corretamente para `DashboardView` (linha 1244) e para as telas de Settings (linha 1402-1403).
  - `AIHubView.tsx:39,46`: pega `aiSettings` de `useAIChatContext()` (somente leitura) e passa para `AssistantWorkspacePage`: `onUpdateAiSettings={() => {}}`.
  - `AIChatProvider.tsx` (o contexto por trás de `useAIChatContext`) nem expõe um setter de `aiSettings` — só o valor.
  - Esse `onUpdateAiSettings` no-op se propaga para `AssistantChatView`, `AssistantHome` e `AssistantConnectionsView` (`AssistantWorkspacePage.tsx:307,332,358`), ou seja, **todo seletor de modelo e toda tela de conexões dentro do Hub de IA está desconectado do estado real do app.**
- Comportamento esperado: mudar o provedor/modelo/chave dentro do Hub de IA deveria persistir e afetar a próxima chamada de `/api/ai/chat`.
- Comportamento atual: existe uma segunda tela funcional e real para a mesma configuração em **Configurações → Conta** (`AccountSettingsTab.tsx:40-41,558-567`, corretamente ligada a `setAiSettings` do `App.tsx`). Ou seja, há **duas UIs para a mesma configuração**: uma funciona (Configurações), outra finge funcionar (dentro do próprio módulo de IA, onde o usuário mais naturalmente iria procurar essa opção).
- Efeito colateral de tipo de dado: `AISettings.providerKeys` (`types.ts:154`, um mapa de chave por provedor, pensado para guardar várias chaves ao mesmo tempo) é escrito e lido **somente** por `AssistantConnectionsView.tsx` (linhas 88, 92, 101, 116) — nenhum outro lugar do código usa esse campo. Como o `onUpdateAiSettings` que o alimenta é um no-op dentro do Hub, `providerKeys` é, na prática, um campo morto: nunca é persistido de verdade, então os badges "Configurado" nunca vão realmente acender numa sessão nova.
- Severidade: **Crítico** — funcionalidade inteira (gestão de provedores de IA dentro do próprio módulo de IA) é decorativa.

**3.3 — Duas fontes de verdade paralelas e não sincronizadas para o histórico de conversa. [CRÍTICO]**

- Evidência:
  - Sistema A — thread única por usuário: `useAIChat.ts:141-157`, persistido via `fetchAIConversation`/`saveAIConversation` (`repository.ts:1212-1240`) na tabela `ai_conversations`. É o histórico que o balão flutuante (`AIAssistant.tsx`) usa, e é também o que `sendMessage()` do hook sempre escreve.
  - Sistema B — sessões múltiplas: `AISession`/`AISessionMessage`, tabelas `ai_sessions` e `ai_session_messages` (`repository.ts:1428-1581`), usado pela sidebar de sessões do Hub (`AssistantSidebar.tsx`) e por `AssistantWorkspacePage.tsx`.
  - O problema: `AssistantWorkspacePage.tsx` **usa os dois ao mesmo tempo**, sem sincronizá-los.
    - `sendMessage` que ele chama (linha 79, 175, 208, 235) é sempre o do Sistema A (`chatContext.sendMessage`) — ou seja, toda mensagem realmente enviada para o modelo passa pelo hook de thread única.
    - Depois de criar uma sessão nova (Sistema B), o código salva **manualmente só a mensagem do usuário** em `ai_session_messages` (linhas 177-189) — a resposta do assistente (que chega via streaming no Sistema A) **nunca é gravada na sessão**. Ao reabrir essa sessão mais tarde (`fetchAISessionMessages`, linha 90), o usuário verá só a própria pergunta, sem a resposta da IA.
    - Enquanto a resposta ainda não chegou, a tela usa `localSessionMessages.length > 0 ? localSessionMessages : chatContext.messages` (linha 76). Como `localSessionMessages` é esvaziado ao criar sessão nova (linhas 167, 204, 231) e só é repovoado quando `currentSessionId` muda (efeito nas linhas 88-115) — **entre criar a sessão e trocar de sessão, a tela mostra o histórico da thread global (Sistema A)**, não uma conversa vazia da nova sessão. Isso mistura mensagens de uma skill/agente/sessão anterior com o que deveria ser uma conversa nova e isolada.
- Comportamento esperado: uma sessão nova deveria começar vazia e conter exatamente a conversa daquela sessão, nada mais e nada menos, com histórico completo (pergunta + resposta) persistido nela.
- Impacto: sessões "perdem" a resposta da IA ao recarregar, e conversas de agentes/skills podem exibir conteúdo de outra sessão/contexto por alguns instantes — comportamento inconsistente e não confiável de um recurso central (histórico de conversas com múltiplas sessões, uma feature de produto amadurecido).
- Severidade: **Crítico**.

**3.4 — Integração de Google Calendar existe no backend mas está órfã (não específico da IA, mas visível pela mensagem "Em Breve" no módulo). [MÉDIO — não confirmado no runtime]**

- Evidência: `server.ts` tem rotas completas e funcionais em aparência — `/api/auth/google-token`, `/api/calendar/sync-task`, `/api/calendar/delete-task`, `/api/calendar/status` (linhas 877-1105) — com migrações dedicadas (`fase_8_1_google_tokens.sql`, `fase_8_2_task_calendar_links.sql`). As funções de repositório correspondentes (`saveGoogleRefreshToken`, `syncTaskToGoogleCalendar`, `deleteTaskFromGoogleCalendar`, `fetchCalendarSyncStatus`, `repository.ts:1089-1207`) **não são chamadas por nenhum componente** (`grep -rln` nos componentes não retorna nada).
- `AssistantConnectionsView.tsx:230` rotula "Google Calendar" como "Em Breve" dentro do módulo de IA — o que é tecnicamente verdade para a integração com IA, mas esconde o fato mais amplo de que a sincronização de calendário não está acessível em **nenhuma** tela do produto hoje, apesar do investimento de backend evidente.
- Precisa validar: se existe alguma outra tela fora do escopo desta auditoria (ex.: `CalendarView.tsx`) que chame essas funções — não encontrada na busca, mas recomendo confirmação manual em runtime.
- Severidade: **Médio** (é sobretudo um achado de produto/priorização, não um bug isolado do módulo de IA).

### Camada 4 — UX funcional e comportamento esperado

**4.1 — O usuário não recebe nenhum sinal de que "Confirmar e Executar" falhou silenciosamente. [CRÍTICO, ligado a 1.1]**

- Não há toast de erro, não há reversão visual, não há indicação de que a ação não foi aplicada. O único rastro é uma entrada no log de atividades (`AssistantActivityView`) que, para a maioria dos usuários, não será consultada logo em seguida para conferir se "realmente" a tarefa mudou.
- Comportamento esperado: no mínimo, um estado de erro visível; idealmente, a ação real acontecendo.
- Severidade: **Crítico** (mesma raiz de 1.1, mas cravado aqui como falha de UX/confiança separadamente porque mesmo se a lógica fosse "intencionalmente" incompleta, faltaria comunicar isso ao usuário).

**4.2 — Modelo/provedor "ativo" muda visualmente no Hub sem mudar de fato o que responde. [ALTO, ligado a 3.2]**

- Como `onUpdateAiSettings` é no-op dentro do Hub, o seletor de modelo em `AssistantChatView`/`AssistantHome` pode até dar a impressão de alternância (dependendo de estado local do `ModelSelector.tsx` — não verificado se ele guarda estado próprio otimista), mas a próxima chamada a `/api/ai/chat` usa sempre o `aiSettings` real vindo do contexto global (inalterado). Ou seja, escolher "GPT-4o" dentro do Hub de IA pode não ter nenhum efeito sobre qual modelo de fato responde.
- Não confirmado: se `ModelSelector.tsx` mantém estado local otimista que reverte no próximo render (precisa validar em runtime/DevTools), o que tornaria o bug ainda mais visível (o seletor "volta sozinho").

**4.3 — Duas telas de configuração para a mesma coisa (Configurações → Conta vs. Hub de IA → Conexões), com modelos de dados diferentes. [MÉDIO, ligado a 3.2]**

- `AccountSettingsTab.tsx` usa um modelo de "um provedor + uma chave ativos por vez" (`localAiProvider`, `localAiKey`, `localAiModel`). `AssistantConnectionsView.tsx` usa um modelo de "múltiplas chaves guardadas por provedor" (`providerKeys`). Nenhuma sincroniza dados com a outra além do campo simples `provider`/`apiKey` compartilhado no tipo `AISettings` — na prática, configurar uma chave numa tela não aparece configurada na outra (mesmo se o no-op de 3.2 fosse corrigido, o `providerKeys` continuaria invisível para `AccountSettingsTab`).
- Severidade: **Médio**.

### Camada 5 — Arquitetura, robustez e escalabilidade

**5.1 — Estado de chat espalhado em 3 lugares sem uma fonte única de verdade.**
`chatContext.messages` (hook global), `localSessionMessages` (estado local do componente) e os registros nas tabelas `ai_conversations` / `ai_session_messages` competem entre si (ver 3.3). Isso não é um detalhe cosmético: é um sintoma de que o modelo de sessões (`AISession`) foi adicionado por cima de uma arquitetura pensada originalmente para thread única, sem refatorar o hook `useAIChat` para ser "aware" de sessão. Qualquer evolução futura (multi-thread real, busca no histórico, exportação por sessão) vai herdar esse conflito.

**5.2 — Ausência de uma camada de "policy" entre marcação da IA e execução.**
`extractConfirmableAction` (server.ts) só faz parsing e validação de formato (regex + enums) — não valida se o `id` realmente existe nos dados do usuário (o próprio comentário do código admite isso, linha 1219-1224, delegando a checagem ao frontend) nem aplica `allowedActions` de agente (2.1). É uma arquitetura correta em espírito (nunca confiar de volta no que o modelo "disse" sobre um id), mas incompleta: falta o frontend realmente fechar esse ciclo — o que ele faz para o balão flutuante (`useAIChat.handleConfirmAction` busca a tarefa por id antes de agir) mas **não faz** no Hub (drawer não verifica nada, só chama `logAIActivity`).

**5.3 — Acoplamento de UI e lógica de persistência dentro de `AssistantWorkspacePage.tsx` (401 linhas fazendo roteamento, chamadas de rede e composição de prompt).**
Não há separação entre "controlador de sessão" e "view" — dificulta testar a lógica de sessão isoladamente (não há teste automatizado cobrindo esse componente; `useAIChat.test.ts` existe e cobre o hook, mas nada cobre `AssistantWorkspacePage`).

### Camada 6 — Benchmark funcional e maturidade de produto

- O motor de chat (streaming SSE, extração de marcações, fallback entre provedores, resumo de contexto, snapshot otimizado do workspace) é **surpreendentemente maduro** para os padrões do setor — bem além de MVP.
- Porém, a camada de produto construída em cima (Hub de IA com sessões, agentes, skills, conexões) está no estágio de **protótipo operacional**: a interface está pronta e polida visualmente, mas boa parte dos fluxos de "ação real" (confirmar ação, salvar chave de provedor, restringir agente) não fecha o ciclo até o dado.
- Isso é exatamente o padrão "parece bom mas é superficial" citado no seu roteiro de auditoria: um usuário avaliando a demo visualmente (ou mesmo testando o chat básico) teria uma impressão de maturidade alta; um usuário que realmente clica em "Confirmar e Executar" ou tenta trocar de provedor dentro do Hub descobre que não funciona.

---

## 3. Tabela de falhas

| ID | Módulo/Tela | Camada | Problema | Evidência | Impacto | Severidade | Recomendação |
|:--|:--|:--|:--|:--|:--|:--|:--|
| IA-01 | ActionReviewDrawer / AssistantWorkspacePage | 1 - Funcionamento | "Confirmar e Executar" não muta nenhum dado | `AssistantWorkspacePage.tsx:264-276` | Ações da IA (concluir/reagendar/ligar meta/lote) parecem aplicadas mas não são | Crítico | Trocar `handleExecutePendingReview` para chamar `chatContext.handleConfirmAction(msg, ids)` real, mantendo o log como efeito colateral, não como único efeito |
| IA-02 | AssistantConnectionsView | 1 - Funcionamento | "Testar conexão" não valida a chave real | `AssistantConnectionsView.tsx:120-131` | Falsa sensação de chave válida | Alto | Criar endpoint `/api/ai/test-key` que faz 1 chamada mínima ao provedor com a chave enviada |
| IA-03 | AIHubView → AssistantWorkspacePage | 1/3 - Funcionamento/Integração | `onUpdateAiSettings` é no-op dentro do Hub de IA | `AIHubView.tsx:46`, `App.tsx:1221-1226` | Nenhuma config de provedor/modelo feita dentro do módulo de IA persiste | Crítico | Passar `aiSettings`/`setAiSettings` reais do `App.tsx` para `AIHubView` e daí para baixo (ou expor um setter em `AIChatProvider`) |
| IA-04 | AssistantWorkspacePage (sessões) | 3 - Integração | Resposta da IA não é salva em `ai_session_messages`; só a pergunta é | `AssistantWorkspacePage.tsx:175-189, 208, 235` | Sessões reabertas mostram só metade da conversa | Crítico | Persistir a mensagem do assistente na sessão quando o evento `done` do stream chegar (ex.: efeito que observa `chatContext.messages` + `streamingMessageId===null`) |
| IA-05 | AssistantWorkspacePage | 3 - Integração | Estado de mensagens da sessão nova cai de volta para a thread global (`chatContext.messages`) antes do primeiro fetch de sessão | `AssistantWorkspacePage.tsx:76` | Vazamento de contexto entre sessões/skills/agentes distintos | Alto | Usar sempre `localSessionMessages` como fonte única após criar sessão; não fazer fallback para `chatContext.messages` |
| IA-06 | AIChatPanel.tsx | 3 - Integração / dívida técnica | Componente de 230 linhas nunca renderizado; comentário no código diz o contrário | `App.tsx:900` (comentário) vs `AIHubView.tsx:9,43` | Risco de manutenção (corrigir bug em código morto) | Médio | Remover o componente ou religar/atualizar o comentário |
| IA-07 | AIAgent.allowedActions | 2 - Lógica de negócio | Campo de escopo de agente nunca lido/imposto | `repository.ts:1396-1420`; ausente em `server.ts` e em toda a UI | Promessa de governança de agente não cumprida | Alto | Enviar `agentId`/`allowedActions` ao `/api/ai/chat` e filtrar `confirmableAction`/`proposedAutomation` fora do escopo no backend |
| IA-08 | AssistantSkillLauncher / handleSendPromptFromHome | 2 - Lógica de negócio | Instruções de skill viajam como mensagem de usuário, não como system prompt | `AssistantWorkspacePage.tsx:170-173,207` | Instrução da skill perde prioridade/pode ser "esquecida" em conversas longas | Médio | Backend deveria aceitar um `skillSystemPrompt` opcional e compor no `systemPrompt` real |
| IA-09 | AISettings.providerKeys | 3 - Integração | Campo escrito/lido só por uma tela desconectada (efeito de IA-03) | `types.ts:154`, `AssistantConnectionsView.tsx:88-117` | Badge "Configurado" nunca reflete realidade numa sessão nova | Alto | Resolver IA-03 primeiro; depois decidir um único modelo de dados (single-key vs multi-key) entre as duas telas de config |
| IA-10 | Integração Google Calendar | 3 - Integração (contexto de produto) | Rotas/repositório completos, nenhuma UI chama | `server.ts:877-1105`, `repository.ts:1089-1207` | Rotulado "Em Breve" no Hub de IA, mas na prática não existe em nenhuma tela do produto — não confirmado se há tela fora do escopo revisado | Médio | Validar se há uma `CalendarView` que deveria consumir isso; se não, decidir entre finalizar ou remover o backend órfão |

---

## 4. Correções prioritárias

**Críticas (bloqueiam confiança no produto — corrigir antes de qualquer divulgação do Hub de IA):**
1. IA-01 — ligar o drawer de confirmação à mutação real.
2. IA-03 — restaurar `setAiSettings` real dentro do Hub de IA.
3. IA-04 — persistir a resposta do assistente nas sessões.

**Altas:**
4. IA-02 — teste de chave real por provedor.
5. IA-05 — eliminar vazamento de mensagens entre sessões.
6. IA-07 — aplicar `allowedActions` de agente no backend.
7. IA-09 — unificar modelo de dados de chave de provedor entre as duas telas.

**Médias:**
8. IA-08 — mover instrução de skill para o system prompt.
9. IA-06 — remover ou reativar `AIChatPanel.tsx`; corrigir o comentário.
10. IA-10 — decidir o destino da integração de calendário órfã.

**Melhorias futuras:**
- Cobertura de teste automatizado para `AssistantWorkspacePage` (hoje só `useAIChat.test.ts` existe).
- Expor no UI, de forma honesta, quais `allowedActions` cada agente de fato aplica (depois de IA-07 corrigido).

---

## 5. Diagnóstico final do módulo

**Motor de chat (streaming, extração de marcações, roteamento de provedor):** funcional, robusto, pronto para produção com ressalvas menores.

**Camada de produto do Hub de IA (sessões, agentes, skills, conexões, confirmação de ações):** **visualmente bom, mas logicamente frágil / integrado de forma incompleta.** A tela mais crítica do módulo do ponto de vista de confiança — a confirmação de ações da IA sobre dados reais — não executa a ação que anuncia executar. Classificação: **protótipo operacional dentro de uma casca de produto maduro.**

---

*Observação metodológica: esta auditoria foi feita por leitura estática de código. Itens de RLS/Supabase, comportamento exato de `ModelSelector.tsx` em runtime, e a existência de uma tela de calendário fora do escopo revisado ficam marcados como "precisa validar em runtime" e não foram tratados como confirmados.*
