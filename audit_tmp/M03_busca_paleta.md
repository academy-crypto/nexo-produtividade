# M03 — Busca Global + Command Palette

## 1. Função no produto/sistema

A busca global é a camada de localização universal do Organiza Hub: com 13 módulos (sidebar), encontrar uma entidade exige lembrar onde ela foi guardada — a busca é o "antídoto" contra esse custo (doc/AUDITORIA_RODADA2_COMPLETA.md L245). No produto ela tem três vetores:

1. **Dropdown de busca no Header** — busca literal agrupada (tarefas, metas, hábitos, notas, planos, anexos, modelos), buscas recentes (LRU), chips de filtro por tipo, toggle "busca IA" e modo "ver todos os resultados".
2. **Command Palette (⌘K)** — paleta de comandos completa (navegação + recentes + ações + busca) que deveria ser a interface primária de teclado, no padrão Notion/Linear/ClickUp.
3. **Busca semântica (IA)** — endpoint `/api/ai/semantic-search` + serviço LLM para ranquear itens por relevância semântica, prometido como diferencial.

Estado real: o vetor 1 funciona para busca literal; o vetor 2 é **código morto (nunca montado)**; o vetor 3 tem backend funcional e rota registrada, mas o frontend **descarta os resultados** — o usuário nunca vê nada da busca semântica.

## 2. O que já existe (evidência direta, sem opinião)

| Arquivo | Evidência |
|---|---|
| `src/data/search.ts` | `globalSearch()` — `normalize()` NFD + strip diacríticos + lowercase (L29-31); `scoreItem()` 100 (exato)/80 (prefixo)/50 (contém)/20 (corpo, só se score<80) (L46-60); desempate `b.score - a.score \|\| b.recency - a.recency` (L97); `limitsPerGroup` default 4; suporta 9 coleções via `GlobalSearchSources` (tasks, goals, habits, notes, plans, attachments, templates, planning?, reviews?) (L4-14, L145-160); `getRecency()` normaliza YYYY-MM-DD via `normalizeDueDate` e avalia ao meio-dia local (L33-44, comentário T3). |
| `src/data/__tests__/search.test.ts` | Testes: acentuação/caixa (L50-64), ranking exato>prefixo>contém>corpo (L66-91), corte vs totalMatches e `Infinity` (L93-106), cobertura das 9 coleções incl. planning/reviews (L108-155). |
| `src/data/noteSearch.ts` | `retrieveRelevantNotes()` (retrieval lexical p/ Q&A de notas, título=4/conteúdo=1) e `extractSources()` — usado apenas por `server/services/ai/context.ts` (L15, L170) e pelo próprio teste; **não** é usado pela busca global da UI. |
| `src/components/Header.tsx` | Dropdown de busca (L376-626): `searchSources` com **7** coleções (tasks, goals, habits, notes, plans, attachments, templates — L207); recentes via `prefs.getRecentSearches` (L122, L159-181); chips de filtro `searchFilter` (L123, L477-488); toggle semântico `handleSemanticSearch` (L129-156); "ver todos" com `globalSearch(query, sources, Infinity)` (L220) e `expandedGroups` (L224-253); ⌘K foca busca (L257-275); deep link de tarefa via `setSelectedTaskId` (L277-286); `localStorage` direto `read_notification_ids` (L106-117). |
| `src/components/CommandPalette.tsx` | Shell de UI: dialog/backdrop/input/listbox/footer; importa `../hooks/useCommandPalette.jsx` (L18). **Nenhum outro arquivo importa `CommandPalette`.** |
| `src/hooks/useCommandPalette.tsx` | Hook completo: `buildItems()` (nav 13 módulos + recentes + ações + busca), `useFocusTrap(true)` (L183), navegação ↑↓/Enter/Esc (L236-245), recentes em **localStorage direto** `orga_app_command_palette_recent` (L68, L185-197). Importado apenas por `CommandPalette.tsx`. |
| `src/h` | 13.002 bytes, UTF-8 válido (0 U+FFFD, sem BOM), sem extensão, na raiz de `src/`: cópia antiga do hook (API `selectedIndex`/`safeIndex`, sem `buildItems`), **nunca importada**. |
| `src/hooks/useFocusTrap.ts` | Trap de Tab + retorno de foco ao fechar (L26-65). Usado por palette, AIAssistant, Sidebar. |
| `src/data/repositories/preferences.repository.ts` | `getRecentSearches`/`addRecentSearch` (LRU, máx 5, dedupe case-insensitive)/`clearRecentSearches` (L172-186). |
| `src/App.tsx` | **Não importa nem renderiza `CommandPalette`** (L6-19 imports; L268-450 JSX). ⌘⇧K → QuickCapture via `window` (L110-119). `selectedTaskId`/`prefillGoalId` existem (L74-75); `prefillGoalId` só é setado por `handleCreateTaskForGoal` (L77-80), nunca pela busca. |
| `server.ts` | Rota registrada: `app.post('/api/ai/semantic-search', aiLimiter, asyncRoute(AIController.semanticSearchHandler))` (L70). |
| `server/controllers/ai.controller.ts` | `semanticSearchHandler` valida `{query, items[]}` e chama o serviço (L303-319). |
| `server/services/ai/semanticSearch.service.ts` | `semanticSearch()`: prompt LLM, `MAX_ITEMS=30`, `MAX_RESULTS=5`, score≥40, `type` restrito a task|goal|habit|note|plan (L13-18, L34-61). |

## 3. Avaliação crítica

**Revalidação das Rodadas 1–2 (verificação no código atual):**

| # | Item | Status | Evidência |
|---|---|---|---|
| 1 | Cobertura das 9 coleções | **[ALTERADO]** engine 9/9, UI 7/9 | `search.ts` + teste cobrem planning/reviews (L108-155); `Header.tsx` L207 passa só 7 — planning/reviews **nunca chegam ao dropdown**. |
| 2 | Normalização NFD | **[RESOLVIDO]** | `search.ts` L29-31; teste L50-64. |
| 3 | Scoring 100/80/50/20 + recência | **[RESOLVIDO]** | `search.ts` L46-60/L97; nuance: goals/habits/templates têm recency `() => 0` (L113-114, L119-120, L143-144) → desempate inerte nesses grupos (ordem original do array). |
| 4 | Deep link da entidade | **[ALTERADO]** | Tarefa: sim — Header L283-285 → `TasksView` L162-171 abre modal de edição. Metas/notas/hábitos/planos: só navegação de aba (Header L559, L581, L601; hook L219-224). `prefillGoalId` (App L75) nunca é setado pela busca. |
| 5 | "Ver todos" com Infinity | **[RESOLVIDO]** | `Header.tsx` L220 + `expandedGroups` 7 grupos (L224-253); teste L101-105. |
| 6 | Buscas recentes via prefs | **[RESOLVIDO]** | `preferences.repository.ts` L172-186 + Header L122/L159-181. Nuances: grava só no Enter/submit (L163-189), não por digitação; `handleSearchSubmit` é código morto (não há `<form>`, L392). |
| 7 | Filtros por tipo no dropdown | **[PERSISTE]** | `searchFilter` é setado (L123, L480) mas **nunca lido** na renderização dos resultados — chips são decorativos. |
| 8 | Busca semântica | **[PERSISTE]** | Backend ok (server.ts L70; service L37-61), mas `handleSemanticSearch` (Header L129-156) **descarta `data.results`** — nada é renderizado. |
| 9 | CommandPalette montada no App.tsx | **[PERSISTE]** | `grep CommandPalette` em `src/` → apenas `CommandPalette.tsx` e `useCommandPalette.tsx`. App.tsx não importa; nenhum `lazy()`/`import()` dinâmico. **Nunca é montada.** |
| 10 | Conflito de atalhos Ctrl+K | **[PERSISTE]** | 3 listeners (ver mapa abaixo); CommandPalette **não tem atalho de abertura**. |

**Mapa de listeners de teclado (tecla exata):**

| Tecla | Arquivo/Linha | Ação |
|---|---|---|
| Ctrl/Cmd+Shift+K | `App.tsx` L110-119 (`window`) | Abre QuickCapture |
| Ctrl/Cmd+K (sem Shift) | `Header.tsx` L257-275 (`document`) | `preventDefault` + foca busca + abre dropdown |
| Ctrl/Cmd+K (sem guarda de Shift) | `AIAssistant.tsx` L116-126 (`document`) | `preventDefault` + abre/fecha painel NEXO AI |
| Esc | `Header.tsx` L266-271 | Fecha dropdown/busca |
| Esc | `AIAssistant.tsx` L109-114, `QuickCaptureModal` L51-61, `ConfirmDialog` L53-64, `Sidebar` L102-107 | Fecham seus modais |
| ↑↓/Enter/Esc | `useCommandPalette.tsx` L236-245 | Navegação da paleta (componente nunca montado) |
| Tab (trap) | `useFocusTrap.ts` L43-58 | Trava foco (paleta, AIAssistant, Sidebar) |

**Avaliação crítica numerada (o quê / onde / por que importa):**

1. **CommandPalette nunca montada — código morto em duas camadas.** `CommandPalette.tsx` e `useCommandPalette.tsx` (≈460 linhas) não são importados por ninguém; App.tsx não os renderiza. O import `'../hooks/useCommandPalette.jsx'` (CommandPalette.tsx L18) aponta para um arquivo que não existe (o real é `.tsx`) — só não quebra o build (`vite build`, package.json L8) e o lint (`tsc --noEmit`) porque o módulo nunca entra no grafo. **Bug latente + dead code**: montar a paleta hoje quebraria o build. Contradiz o roadmap que tratou "paleta ⌘K" como resolvida (ver Conflitos documentais).
2. **Filtros por tipo são decorativos — bug visível.** `searchFilter` (Header L123) é setado pelos chips (L480) e usado apenas no estilo do chip (L481); a renderização de resultados (L528-622) mostra todos os grupos sem filtrar. Usuário clica "Tarefas" e vê metas/hábitos/notas na mesma lista. Estado morto = controle que promete e não entrega.
3. **Busca semântica não exibe resultados — feature fantasma.** `handleSemanticSearch` (Header L129-156) faz fetch, e no sucesso apenas `prefs.addRecentSearch(searchQuery)` (L150) — `data.results` nunca é armazenado em estado nem renderizado. O toggle `semanticMode` fica ligado para sempre (sem off; guarda L130 bloqueia novo clique). Snippet de hábito é `Sequencia: ${h.streak}d` (L138) — não é conteúdo pesquisável. Server trunca em `MAX_ITEMS=30` (service L40) e o frontend envia **todas** as entidades de 5 coleções (sem attachments/templates/planning/reviews) — corte silencioso. Backend funciona; entrega ao usuário é zero.
4. **Conflito real de atalhos — Ctrl+K dispara duas ações.** Na mesma tecla: Header (foca busca) + AIAssistant (abre painel) — ambos em `document`, sem `stopImmediatePropagation`, os dois executam. Ctrl+Shift+K: App (QuickCapture) + AIAssistant (sem guarda de Shift, AIAssistant L119) → abre modal E painel juntos. CommandPalette não disputa porque não tem atalho (item 9). Três handlers não coordenados para a mesma tecla (L4 na doc Rodada 2, não corrigido).
5. **`handleSearchSubmit` é código morto.** O input de busca está num `<div>` (Header L392), não num `<form>`; o `onSubmit` (L163-169) nunca dispara. A gravação de recentes no Enter vive em `handleSearchKeyDown` (L184-189) — lógica duplicada que funciona, mas o handler de form é resíduo.
6. **localStorage direto fora do repositório — violação de LRD 1.2 (documentada).** `useCommandPalette.tsx` L185-197 usa `localStorage` cru com chave `orga_app_command_palette_recent` **sem userId** (vazamento entre contas no mesmo navegador); `Header.tsx` L106-117 usa `localStorage` direto para `read_notification_ids` — getter com try/catch, mas o `setItem` (L116) **sem** try/catch (pode lançar em modo privado/quota). A própria doc (AUDITORIA_RODADA2_COMPLETA L418) lista esses 3 pontos como violações pendentes.
7. **Escopo da busca nunca é declarado.** Busca opera apenas sobre dados já carregados em memória (`searchSources` de props) — sem aviso ao usuário de que resultados se limitam ao workspace carregado; nem informa quais campos são indexados (metas/hábitos só título; categoria de tarefa **não** é indexada — confirmado pelo teste L55). Placeholder "Buscar tarefas, metas ou documentos..." não esclarece o escopo. Cegueira de produto: usuário pode concluir que "não existe" o que só não foi carregado/indexado.
8. **Acessibilidade incompleta.** Dropdown do Header: sem `role=combobox/listbox`, sem `aria-expanded`, sem `aria-live`, e **sem navegação por setas** — mouse-only. CommandPalette: `role=dialog/option`, `aria-selected` e Esc corretos, mas `role="option"` em `<button>` (L43) sem `aria-activedescendant`/`aria-controls` no input; sem `aria-live` para "Nenhum resultado encontrado" (L169); `scrollIntoView` mira o filho da lista (`listRef.children[safe]`, hook L248) que é a **seção** (`CommandSection`), não o item; input sem `aria-label` explícito (só placeholder). Foco: trap correto, mas `useFocusTrap(true)` fixo (hook L183) — se a paleta fosse montada persistente, o trap ficaria ativo com ela fechada (fragilidade já apontada na Rodada 2, L273).
9. **Deep link parcial — só tarefas.** `selectedTaskId` navega e abre o modal de edição (TasksView L162-171). Metas/notas/hábitos/planos caem na aba sem selecionar a entidade; `prefillGoalId` (infra de deep link para meta, App L77-80 + TasksView L175-181) **nunca é usado pela busca** — a busca de metas não poderia nem criar tarefa vinculada à meta encontrada.
10. **UI cobre 7 das 9 coleções.** A engine suporta planning/reviews (e há testes), mas `Header.tsx` L207 não os recebe (App.tsx não passa `planning`/`reviews` para Header) → conteúdo de `mainFocus`/`lessonsLearned` é pesquisável em tese, invisível na prática.
11. **Resíduo `src/h` confirmado (com correção de caracterização).** Byte-level: 13.002 bytes, UTF-8 válido (0 replacement chars, sem BOM) — **não é mojibake literal**; é uma **cópia órfã e desatualizada** do hook (API antiga `selectedIndex`/`safeIndex`, sem extração `buildItems`), sem extensão, na raiz de `src/`, nunca importada. A própria doc (PLANO_IMPLEMENTACAO_RODADA2.md F0.4, L43) já a classifica como "13KB dump" tracked a remover.
12. **Correções confirmadas no motor.** Cegueira temporal resolvida: `getRecency` (search.ts L33-44) normaliza YYYY-MM-DD e avalia ao meio-dia local (comentário T3), sem `new Date('YYYY-MM-DD')` cru. NFD, scoring e Infinity estão corretos e testados — o motor de busca literal é a parte mais madura do módulo.

## 4. Comparação com o padrão do mercado (Notion Cmd+K, Linear, ClickUp Command Center, Reflect)

- **Paleta como camada primária de navegação.** Notion/Linear/Reflect assumem ⌘K como interface principal de teclado (navegar, buscar, agir). O Organiza tem a implementação pronta (CommandPalette) mas **inacessível**; o que o usuário usa é o dropdown do Header, mouse-first, com navegação por setas inexistente.
- **Ranking e fuzzy matching.** Linear e Notion usam fuzzy/subsequência com tolerância a erro de digitação. O Organiza faz substring exata pós-NFD (100/80/50/20) — correto e previsível, mas sem aproximação ("vpnc" não acha "Vendas") — abaixo do mercado em busca tolerante a erros.
- **Ações a partir da consulta.** Notion/ClickUp/Linear executam ações com o texto digitado ("criar tarefa X", "perguntar à IA sobre Y"). O Organiza tem isso em `buildItems` (hook L155-168) — dentro da paleta morta.
- **Recentes e histórico.** Linear/Notion mantêm recentes de navegação e buscas. O Organiza tem os dois mecanismos (prefs LRU 5 p/ buscas; localStorage p/ recentes da paleta) — mas o de busca só grava no Enter, e o da paleta é inacessível.
- **Busca semântica (IA).** Notion AI/Linear Ask posicionam busca semântica como produto. O Organiza tem backend LLM funcional e roteado, mas o frontend descarta os resultados — o diferencial estratégico está construído pela metade.
- **Positivos acima da média.** NFD, desempate por recência, modo "ver todos" sem corte (Infinity) e agrupamento por coleção com contagem real (`totalMatches` ≠ exibidos) são decisões melhores que muitos concorrentes de nicho.

## 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Porque importa |
|---|---|---|
| CommandPalette (⌘K) implementada mas **nunca montada** — sem entrada (atalho/botão/rota) | Lacuna crítica | ~460 linhas de paleta (navegação+recentes+ações+busca) inacessíveis; a principal promessa do roadmap vira custo morto |
| Filtros por tipo no dropdown não filtram (`searchFilter` nunca aplicado) | Lacuna crítica | Controle visível que não funciona quebra confiança; usuário não consegue restringir busca por coleção |
| Busca semântica (IA) sem exibição de resultados | Lacuna crítica | Diferencial estratégico (backend pronto) com entrega zero ao usuário; botão "IA" engana |
| Conflito Ctrl+K (foca busca + abre IA; ⌘⇧K abre captura + IA) | Lacuna crítica | Tecla universal de paleta vira fonte de ações inesperadas; sem registro central de atalhos |
| Dropdown real sem navegação por teclado (setas) e sem semântica ARIA de combobox | Melhoria relevante | Usuários de teclado/leitores de tela ficam presos ao mouse; contraste com a paleta morta que tinha isso |
| Fuzzy matching / tolerância a erros de digitação | Melhoria relevante | Busca por substring exata perde itens com digitação aproximada; padrão Notion/Linear |
| Deep link para metas/notas/hábitos/planos (hoje só tarefa) e `prefillGoalId` não usado pela busca | Melhoria relevante | Resultado de meta deveria abrir a meta (ou criar tarefa vinculada); hoje cai numa lista |
| Planning/Revisões fora do escopo da busca na UI (engine suporta) | Melhoria relevante | Conteúdo de planejamento/revisão pesquisável em tese, invisível na prática |
| Escopo da busca não declarado (só dados carregados; campos indexados desconhecidos) | Otimização opcional | Falsos negativos ("não achei") sem explicação ao usuário |
| Buscas recentes gravadas só no Enter (não por digitação); `handleSearchSubmit` morto | Otimização opcional | Histórico de buscas incompleto; código duplicado |
| aria-live/aria-activedescendant ausentes na paleta; `role="option"` em `<button>` | Otimização opcional | Anúncio de resultados/seleção inexistente para leitores de tela |
| Busca semântica limitada a 5 coleções e `MAX_ITEMS=30` server-side sem aviso | Diferencial estratégico | Anexos/modelos/planning/reviews excluídos; corte silencioso de itens enviados ao LLM |

## 6. Melhorias recomendadas

1. **Montar `<CommandPalette>` no App.tsx** (dentro de `AIChatProvider`), passando `searchSources` com as 9 coleções, `setSelectedTaskId`, `onOpenQuickCapture` e `onOpenAIAssistant`; corrigir o import `'../hooks/useCommandPalette.jsx'` → `'../hooks/useCommandPalette'` (ou `.tsx`) — condição para a paleta não quebrar o build.
2. **Centralizar atalhos** num único registry (ex.: `src/hooks/useShortcuts.ts`): ⌘K abre a paleta; ⌘⇧K captura rápida; ⌘K no Header vira delegado para abrir a paleta (não foco do input); AIAssistant perde o bind ⌘K (ou ganha guarda de Shift e prioridade única quando aberto).
3. **Aplicar o filtro de tipo de verdade** em Header: filtrar `matchedTasks/Goals/...` por `searchFilter` na renderização (ou remover os chips até implementar).
4. **Renderizar os resultados semânticos** (reusar o `semanticSearchHandler` já roteado): exibir lista ranqueada com score/explicação e fallback para busca literal quando a resposta vier vazia/erro; remover o efeito colateral de gravar recente; adicionar off no toggle.
5. **Migrar recentes da paleta e `read_notification_ids` para `prefs`** (chaves por userId, padrão `preferences.repository.ts`); try/catch no `setItem` do Header; apagar `src/h` e `handleSearchSubmit`.
6. **Keyboard-first no dropdown**: navegação ↑↓ com `aria-activedescendant`, `role=combobox/listbox`, `aria-expanded`, `aria-live` para contagem/vazio; ou substituir o dropdown pela paleta montada (item 1).
7. **Deep link por entidade**: aceitar `selectedGoalId`/`selectedNoteId` (padrão TasksView L162-171) nas telas de destino; fazer a busca de metas usar `prefillGoalId` (ex.: "criar tarefa vinculada" a partir do resultado).
8. **Passar `planning` e `reviews` para `searchSources` do Header** (e adicionar grupos no modo expandido), completando as 9 coleções na UI.
9. **Aviso de escopo**: rodapé do dropdown/paleta com "Busca em dados carregados (X itens)" e indicação dos campos indexados.
10. **Fuzzy opcional** no `scoreItem` (subsequência/Levenshtein leve) como 4º nível antes do corpo; e `aria-live`/`aria-activedescendant` na paleta.

## 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Montar CommandPalette + corrigir import `.jsx` | Correção de bug / ativação de asset morto | Alto | Baixo | **Alta** | ~460 linhas prontas viram produto; remove dead code que quebraria o build se tocado |
| Centralizar atalhos ⌘K/⌘⇧K (conflito Header×AIAssistant×App) | Correção de bug de UX | Alto | Baixo | **Alta** | Tecla universal com dupla ação; corrige L4 sem novo código de UI |
| Aplicar (ou remover) filtros por tipo | Correção de bug | Médio | Baixo | **Alta** | Controle visível quebrado; ou funciona ou sai |
| Exibir resultados da busca semântica | Correção de bug / diferencial | Alto | Médio | **Alta** | Backend pronto; entrega visível do diferencial |
| Migrar localStorage direto → prefs com userId | Refatoração (LRD 1.2) | Médio | Baixo | **Média** | Violação documentada; vazamento entre contas |
| Keyboard-first + ARIA no dropdown (ou paleta como substituta) | Acessibilidade | Médio | Médio | **Média** | Acessibilidade obrigatória; dropdown hoje é mouse-only |
| Deep link por entidade (metas/notas/hábitos) + prefillGoalId na busca | Feature | Médio | Médio | **Média** | Completa o item 4 da revalidação |
| Planning/Reviews na UI de busca (9/9) | Feature | Baixo | Baixo | **Média** | Engine já suporta; só falta passar props |
| Aviso de escopo da busca | UX/transparência | Baixo | Baixo | **Baixa** | Evita falsos negativos; custo mínimo |
| Fuzzy matching | Diferencial | Médio | Médio | **Baixa** | Padrão de mercado; depois de estabilizar o básico |

## 8. Veredito do módulo

**Nota: 5,0/10.** O motor de busca literal é sólido (NFD, scoring 100/80/50/20 com desempate por recência, modo Infinity, 9 coleções na engine com testes), mas o produto entrega uma fração disso: a Command Palette — o principal investimento do módulo — nunca é montada, os filtros por tipo e o botão de busca semântica não produzem nenhum efeito visível, o atalho ⌘K dispara ações concorrentes, e o dropdown real não tem navegação por teclado. Muito código e backend construídos, pouco valor acessível ao usuário.

### Conflitos documentais

- **AUDITORIA_RODADA2_COMPLETA.md se contradiz internamente:** L79/L85 marcam "Paleta ⌘K integrada à sidebar" e "⌘K (Header + CommandPalette)" como **RESOLVIDO**, enquanto L251/L264/L273 afirmam — corretamente, confirmado nesta auditoria — que a paleta "NUNCA É MONTADA" e que "⌘K no Header foca o input, não abre a paleta". O roadmap tratou como resolvido o que nunca entrou no app.
- **Nota 9,5/10 (04/08) vs 5,5/10 (Rodada 2):** a própria doc (L323) declara que a nota 9,5 "não se sustenta". Esta rodada confirma que os problemas centrais (paleta morta, semântica sem exibição, conflito ⌘K) **persistem** — nenhum deles foi corrigido desde então; a nota cai para 5,0 também por novos defeitos (filtros decorativos, botão IA sem entrega).
- **`src/h`:** a instrução de auditoria o descreve como "cópia corrompida (mojibake)"; a inspeção byte-level mostra UTF-8 válido (0 U+FFFD) — é uma **duplicata órfã e desatualizada** do hook (13.002 bytes, sem extensão), coerente com o PLANO_IMPLEMENTACAO_RODADA2.md F0.4 que o trata como "13KB dump" tracked a remover.
- **Comentário vs código (Header L255-256):** o comentário documenta ⌘K como atalho "para focar o input de busca" sem mencionar que `AIAssistant.tsx` L116-126 registra a mesma combinação para abrir/fechar o painel — a documentação inline silencia o conflito que o próprio código provoca.
- **LRD 1.2 vs implementação:** a camada de repositório (preferences.repository.ts, "LRD 1.2 compliant" L171) convive com localStorage cru em `useCommandPalette` e no `read_notification_ids` do Header — a regra documentada não cobre o código novo.
- **PLANO_IMPLEMENTACAO_PENDENCIAS_AUDITORIA.md (L63-65):** planeja a CommandPalette como pendência de 12–16h; o código já existe (e está morto), o plano descreve trabalho já feito porém não integrado — o "pendente" real é a montagem, não a implementação.
- **Busca semântica:** a doc da Rodada 2 afirma "backend funcional, frontend não exibe resultados" — confirmado, com detalhe adicional: a rota `/api/ai/semantic-search` **existe e está registrada** (server.ts L70), ao contrário da impressão de que o endpoint faltava.

### Informação insuficiente

- Se o pipeline executa `npm run lint` (tsc) em CI — o build (`vite build`) não; logo, o impacto real do import `.jsx` inexistente (TS2307 provável) não pôde ser verificado em execução.
- Se `GoalsView` (e telas de notas/hábitos) suportam seleção de entidade por prop — apenas `TasksView` foi inspecionado; a viabilidade do deep link de metas depende dessa API.
- Custo/latência de uma chamada `semantic-search` por query (LLM) — não medido; relevante para decidir UX (debounce/off).
- `dist/server.cjs` (build servido) não foi comparado byte a byte com `server.ts` — não confirmado se a rota semântica está no artefato em produção.
