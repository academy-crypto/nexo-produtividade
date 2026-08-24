# M11 - Notas

> Auditoria sénior — módulo Notas e Documentos do Organiza Hub (base de conhecimento + editor + IA contextual).
> Data: sessão de auditoria; fonte primária: código real em `src/components/notes/*`, `src/components/NotesView.tsx`, `src/hooks/*`, `src/data/noteSearch.ts`, `src/types.ts`, `src/components/AppRouter.tsx`, `src/components/TasksView.tsx`, `src/hooks/useAppData.ts`, `server.ts`.

## 1. Funcao no produto/sistema

O módulo Notas é a "Base de Conhecimento" do Organiza Hub (`NotesToolbar.tsx:40`). Layout de 3 colunas — coleção | editor | contexto (`NotesShell.tsx:169-327`): à esquerda, lista com busca, categorias, ordenação, filtros por vínculo e lixeira; ao centro, editor markdown com modo view/edit/preview, undo/redo e autosave; à direita, painel de contexto com metadados (datas, categoria, tags), vínculos (tarefa/meta/notas relacionadas), ações de IA (extrair tarefas, resumir, busca contextual) e anexos. As notas vinculam-se a tarefas e metas (`Note.linkedTaskId`/`linkedGoalId`, `types.ts:259-260`), são persistidas em Supabase através do save debounced global (`useAppData.ts:159-186`) e alimentam o chat contextual/Q&A da IA (`noteSearch.ts`). O módulo é renderizado por `NotesView` (wrapper fino) → `NotesShell` (composição de 4 hooks de domínio).

## 2. O que ja existe (evidencia direta, sem opiniao)

**Arquitetura (3 colunas + hooks SRP).**
- `NotesShell.tsx` compõe 4 hooks com responsabilidades separadas: `useNoteEditorState` (título/conteúdo/autosave/histórico/seleção/vínculos), `useNoteAIActions` (resumir/extrair/busca contextual), `useNoteAttachments` (upload/download), `useNoteFilters` (busca/filtros/lixeira/arquivo/tags) — `NotesShell.tsx:68-86`.
- `NotesView.tsx:31-33` é wrapper fino que delega a `NotesShell`, preservando a interface de props (Restrição 2).
- 19 componentes + 4 hooks + `markdownRenderer.ts`/`markdownUtils.ts` + `notesConstants.ts`/`notesTypes.ts` sob `src/components/notes/` (verificação via glob).

**Editor e autosave.**
- Autosave com debounce de 800ms no hook: `setSaveStatus('saving')` → `setTimeout` 800ms → `'saved'` → `setTimeout` 2000ms → `'idle'` (`useNoteEditorState.ts:101-107`).
- Cada tecla dispara `handleContentChange` → `pushHistory(val)` + `handleSave({content: val})` (`useNoteEditorState.ts:135-139`); título dispara `handleSave({title: val})` a cada mudança (`NotesShell.tsx:212`).
- Persistência real é global: efeito em `useAppData.ts:159-186` com debounce de 1500ms + `saveUserData(session.user.id, {..., notes, ...})` + retry/backoff 1s→3s→8s e `saveStatus` próprio (idle/saving/saved/error). `saveStatusRef` alimenta guard de `beforeunload` (`useAppData.ts:188-199`).

**Histórico de versões (undo/redo).**
- Histórico em memória: `contentHistory: string[]` + `historyIndex` (`useNoteEditorState.ts:38-39`); `pushHistory` trunca o histórico a partir do índice e adiciona novo snapshot (`useNoteEditorState.ts:127-133`); `handleUndoContent`/`handleRedoContent` restauram e salvam (`useNoteEditorState.ts:141-157`).
- Botões ↩/↪ no cabeçalho, desabilitados por `canUndo`/`canRedo` (`NotesShell.tsx:206-211`; `NoteEditorHeader.tsx:84-105`), com tooltips "Desfazer (Ctrl+Z)"/"Refazer (Ctrl+Y)" (`NoteEditorHeader.tsx:91,100`).
- **Não existe** nenhum listener de teclado Ctrl+Z/Ctrl+Y no módulo (grep por `ctrlKey`/`metaKey` em `src/**` retorna apenas Ctrl+K em `App.tsx:112`, `AIAssistant.tsx:119`, `Header.tsx:259`).

**IA contextual.**
- `useNoteAIActions.ts`: `handleAIExtractTasks` (POST `/api/ai/extract-tasks`, `:91-95`), `handleAISummarize` (POST `/api/ai/summarize-note`, `:186-190`), `handleContextualSearch` (chama prop `onAIContextualSearch`, `:271-291`). Endpoints existem no servidor (`server.ts:73-74`).
- Captura de `sourceNoteId`/`requestContent` no início das operações assíncronas e comparação antes de aplicar mutações: extração (`useNoteAIActions.ts:85-86`), resumo (`:180-181`, `applySummary` valida `currentSelectedNoteId !== pendingSummary.sourceNoteId` → descarta, `:219-224`).
- Painel de revisão `AISuggestionReviewPanel.tsx`: checkboxes de tarefas extraídas e modos Inserir/Substituir/Copiar/Descartar para resumo.
- Busca semântica/Q&A existe no servidor (`/api/ai/semantic-search`, `server.ts:70`) e em `noteSearch.ts` (`retrieveRelevantNotes` — retrieval lexical com pesos título=4/conteúdo=1, `noteSearch.ts:65-91`; `extractSources` — marcadores `[[FONTE nota="..."]]`, `noteSearch.ts:100-111`).

**Vínculos nota↔tarefa/meta.**
- Do lado da nota: `NoteLinksCard.tsx` — select de tarefa/meta (edit) ou texto (view) + "Notas relacionadas" navegáveis por `onSelectNote` (`NoteLinksCard.tsx:47-127`).
- Do lado da tarefa: `TasksView.tsx:1149-1175` lista "Notas Ligadas" (conteúdo truncado + botão ✕ para apagar), e `handleAddLinkedNote` cria nota com `linkedTaskId` (`TasksView.tsx:237-249`).
- `NotesShell` deriva `linkedTask`, `linkedGoal`, `relatedNotes` (mesmo vínculo) e `noteAttachments` (`NotesShell.tsx:91-114`).

**Soft-delete/lixeira.**
- Tipo suporta: `isDeleted?: boolean; deletedAt?: string` (`types.ts:268-270`).
- Lixeira: toggle 🗑 no toolbar (`NotesToolbar.tsx:44-56`), filtro `showTrash` → `n.isDeleted` (`useNoteFilters.ts:46-47`), ordenação por `deletedAt` (`useNoteFilters.ts:92-93`), estado vazio "Lixeira vazia." (`NoteList.tsx:37`).
- Fluxo de delete no hook: `handleDelete` (só seta `deletingNoteId`, `useNoteFilters.ts:124-126`), `confirmDelete` (marca `isDeleted: true` + `deletedAt`, `useNoteFilters.ts:128-139`), `handleRestore` (limpa `isDeleted`/`deletedAt`; chama `onRestoreNote` se existir, `useNoteFilters.ts:141-148`), `handlePermanentDelete` (chama `onDeleteNote`, `:150-152`).
- Botão "Excluir" no cabeçalho do editor (`NoteEditorHeader.tsx:113-120`) → `NotesShell.tsx:214` → `filters.handleDelete`.

**Filtros e organização.**
- Busca textual em título/conteúdo/tags (`useNoteFilters.ts:58-65`); chips de categoria (`NotesFilters.tsx:34-47`); ordenação updatedAt/createdAt/title (`NotesFilters.tsx:52-61`); filtro de vínculo withTask/withGoal/noLink/withAttachment (`NotesFilters.tsx:63-74`; lógica `useNoteFilters.ts:73-86`); agrupamento Fixadas/Recentes(7d)/Notas (`NoteList.tsx:52-63`); tags editáveis no card de metadados (`NoteMetadataCard.tsx:84-129`); templates de nota (`notesConstants.ts` + dropdown `NotesToolbar.tsx:76-93`).

**Markdown.**
- Renderizador próprio (`MarkdownPreview.tsx` + `markdownRenderer.ts`): H1-H6, negrito, itálico, código inline, blocos de código com linguagem, links, imagens, listas, citações, HR, tabelas. Usa `React.createElement` (sem `dangerouslySetInnerHTML` — XSS-safe).

**Anexos.**
- Upload via `onUploadAttachment` (`useNoteAttachments.ts:28-51`), download via `getAttachmentSignedUrl` (`:53-68`), card `NoteAttachmentsCard.tsx` com contagem, tamanho formatado e feedback.

**recordActivity.**
- **Zero chamadas** `recordActivity` dentro de `src/components/notes/**` (grep vazio). Fora do módulo: `recordActivity('note', ..., 'deleted')` no hard-delete (`useDataHandlers.ts:241`) e `'created'` para nota criada via assistente de IA (`useAIHandlers.ts:181`).

**Acessibilidade.**
- Zero atributos `aria-*`/`role=` em todo o módulo (grep vazio em `src/components/notes`). Botões têm `title`, selects têm label visual; sem `aria-live` no badge de salvamento, sem `aria-expanded` no dropdown de templates.

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

**ERROS (funcionamento incorreto):**

1. **Botão "Excluir" é um no-op — soft-delete nunca acontece pela UI.** `NoteEditorHeader.tsx:113-120` → `NotesShell.tsx:214` chama `filters.handleDelete`, que apenas faz `setDeletingNoteId(id)` (`useNoteFilters.ts:124-126`). `confirmDelete` (`useNoteFilters.ts:128-139`) **nunca é invocado em lugar nenhum do código** (grep `confirmDelete(` em `src` → 0 ocorrências). Consequência: o botão Excluir não apaga nada (nem soft nem hard); a nota permanece na coleção; a lixeira nunca é populada pela UI (só por importação de dados). Estado `deletingNoteId` é código morto. Por que importa: ação destrutiva aparente sem efeito — falha funcional P0 visível ao utilizador.

2. **Feedback de "saved" é falso — sem verificação de persistência real.** `useNoteEditorState.ts:101-107`: `'saving'` → 800ms → `'saved'` → +2000ms → `'idle'`, incondicionalmente. A persistência real corre em outra camada com debounce de 1500ms + rede (`useAppData.ts:159-186`). O badge diz "Salvo" (verde) enquanto o dado pode ainda nem ter saído para o servidor ou ter falhado (o editor nunca recebe o `error` do App; `SaveStatus` define `'error'`/`'dirty'` em `notesTypes.ts:9` mas nenhum deles é jamais setado no hook). Duas camadas de debounce independentes (800ms editor + 1500ms app) e dois `saveStatus` desconectados. Por que importa: perda de confiança no estado de gravação; utilizador fecha a página confiando no "Salvo" (o `beforeunload` guard existe mas depende do status do App, não do editor).

3. **Histórico de versões é perdido ao trocar de nota — e Ctrl+Z/Ctrl+Y não existem.** `handleSelectNote` faz `setContentHistory([note.content]); setHistoryIndex(0)` (`useNoteEditorState.ts:57-58`): ao trocar de nota, todo o undo/redo da nota anterior desaparece; e como o histórico é só em memória (nunca persistido), sair da aba ou recarregar também o apaga. Os tooltips anunciam "Desfazer (Ctrl+Z)"/"Refazer (Ctrl+Y)" (`NoteEditorHeader.tsx:91,100`), mas não há listener de teclado — o atalho não funciona; só os botões. Por que importa: perda silenciosa de trabalho recuperável e atalho prometido mas inexistente.

4. **Exclusão de anexo é um no-op na UI do módulo.** `NoteAttachmentsCard.tsx:76-81` (✕) → `onDeleteConfirm` → `handleDeleteAttachmentConfirm` só seta `deletingAttachmentId` (`useNoteAttachments.ts:77-79`), estado que **não é consumido por nenhum componente** (não é passado ao card; não há diálogo de confirmação; `handleDeleteAttachment` é um stub que apenas limpa o estado, `useNoteAttachments.ts:81-89`). Por que importa: o ✕ do anexo não apaga nada; usuário acredita ter excluído.

5. **Hard-delete inconsistente fora do módulo.** `TasksView.tsx:251-253` e `GoalsView` chamam `onDeleteNote` → `handleDeleteNote` (`useDataHandlers.ts:236-242`) que **remove a nota do array** (`filter`) com `recordActivity('deleted')` — bypass total da lixeira/soft-delete do próprio módulo. Por que importa: a mesma entidade tem dois regimes de exclusão (soft no módulo, hard nas views de tarefa/meta); dados apagados de forma irreversível sem passar pela lixeira.

**INCOMPLETO (parcialmente implementado):**

6. **IA contextual (busca na nota) é código morto na prática.** A UI existe (`NoteAIActionsCard.tsx:98-139`) e o hook chama `onAIContextualSearch` (`useNoteAIActions.ts:271-291`), mas a prop nunca é fornecida: `AppRouter.tsx:331-355` não passa `onAIContextualSearch`; `NotesShell.tsx:274` renderiza a secção apenas se `!!onAIContextualSearch` → **nunca renderiza**. Existe endpoint `/api/ai/semantic-search` (`server.ts:70`) e retrieval em `noteSearch.ts`, mas o módulo de notas não os consome. Por que importa: funcionalidade anunciada na UI de IA fica invisível; a busca semântica implementada no servidor fica sem consumidor.

7. **Pinned/arquivar sem UI.** `Note.pinned`/`archived` existem (`types.ts:264-267`), `handleSave` aceita overrides (`useNoteEditorState.ts:89-90,119-120`), a lista mostra ★ e "arquivada" (`NoteListItem.tsx:30-33,75-82`) e agrupa Fixadas (`NoteList.tsx:52`), mas **nenhum componente oferece toggle de fixar/arquivar** (grep em `src/components/notes` por Pin/Fixar/Arquivar → só indicadores e filtros). `showArchived` existe no hook (`useNoteFilters.ts:35`) mas não há botão que o ligue (o toggle do toolbar só alterna lixeira; `NotesShell.tsx:179` força `setShowArchived(false)`). Por que importa: recursos "P1" declarados no tipo ficam inacessíveis ao usuário.

8. **Restaurar da lixeira sem UI e sem backend.** `handleRestore` existe (`useNoteFilters.ts:141-148`) mas nenhum componente o invoca; `onRestoreNote` é prop opcional (`NotesShell.tsx:38`) **nunca passada** por `AppRouter`/`App.tsx` (grep: 0 ocorrências fora das definições). Mesmo que a lixeira tivesse notas, não haveria botão "Restaurar" nem chamada ao servidor dedicada. Por que importa: a lixeira é um beco sem saída.

9. **recordActivity ausente para o ciclo de vida da nota.** Criar (manual ou template), editar e soft-deletar não geram nenhum registro de atividade dentro do módulo (grep vazio em `src/components/notes`). Só o hard-delete e a criação via AIHub registram (`useDataHandlers.ts:241`, `useAIHandlers.ts:181`). Por que importa: o histórico de atividade fica cego a 90% das operações sobre notas.

10. **Busca lexical com duplicação.** `noteSearch.ts:65-91` usa `title.includes(token)`/`content.includes(token)` — substring, não token; stopwords só para a pergunta; o título é incluído no conteúdo? Não — mas `content.includes(token)` cobre parcialmente o título se o token aparecer no corpo. Sem stemming/acentos (tokenize mantém acentos; "reunião" vs "reuniao" não casam). Menor prioridade, mas afeta a qualidade do Q&A.

**ATRÁS DO MERCADO (existente mas abaixo do padrão):**

11. **Markdown próprio, incompleto.** `MarkdownPreview.tsx:104` mapeia H1→`h3`, H2→`h4`, H3→`h5`, H4+→`h6` (cabeçalhos rebaixados dois níveis — provável erro de intenção). Checklists `- [ ]` dos próprios templates (`notesConstants.ts:16,24`) são renderizados como bullet comum (sem checkbox). Tabelas perdem células vazias (`filter(c => c.length > 0)`, `MarkdownPreview.tsx:141`). Inline regex quebra com `*` em palavras e links com parênteses (`markdownRenderer.ts:24`). Sem realce de sintaxe, sem escapar HTML nas células. Notion/Reflect usam renderizadores maduros (marked/micromark/ProseMirror) e edição WYSIWYG.

12. **Editor é textarea cru.** `NoteEditorCanvas.tsx:47-58` — sem atalhos de formatação (Ctrl+B/I), sem digitação slash, sem autocompletar, sem toolbar de formatação, sem contador de palavras, sem blocos. Notion/Nota/Obsidian superam amplamente.

13. **Sem busca semântica no módulo e sem sugestão de notas relacionadas por conteúdo** (só por vínculo compartilhado, `NotesShell.tsx:91-99`). Reflect/Notion AI sugerem notas por similaridade.

## 4. Comparacao com o padrao do mercado (Notion, Reflect, Apple Notes, Google Keep)

| Dimensão | Organiza Hub (Notas) | Notion | Reflect | Apple Notes | Google Keep |
|---|---|---|---|---|---|
| Persistência/feedback | "Salvo" falso (800ms sem verificação) | Indicador real por sync | Sync com estado real | Sync automática com status | Sync com status |
| Undo/Redo | Botões + Ctrl+Z anunciado mas **não implementado**; histórico perdido ao trocar de nota | Ctrl+Z global + histórico persistente por página | Ctrl+Z + histórico de versões | Ctrl+Z nativo + versões | Ctrl+Z básico |
| Editor | Textarea + markdown renderizado | WYSIWYG blocos + markdown | Markdown nativo | Rich text | Notas simples |
| Lixeira | Soft-delete no tipo, mas fluxo de UI quebrado (delete no-op) | Lixeira com restaurar + prazo | Lixeira com restaurar | "Apagados recentemente" com restaurar | Lixeira com restaurar |
| Vínculos | Nota↔tarefa/meta visíveis dos dois lados, mas **sem navegação clicável** em nenhuma direção | Backlinks clicáveis bidirecionais | Backlinks bidirecionais | N/A | N/A |
| IA | Extrair tarefas + resumir (funcionais); busca contextual **morta**; sem busca semântica no módulo | Notion AI (sumariza, extrai, responde sobre base) | IA integrada com RAG sobre notas | Apple Intelligence (resumo) | Gemini no Keep |
| Busca | Lexical substring, sem filtro por tag, sem semântica | Filtros por propriedade + full-text | Full-text + semântica | Full-text + OCR | Full-text + OCR |

Posicionamento: o módulo está funcional na base (CRUD de conteúdo, anexos, templates, IA de extração/resumo), mas o "contrato de confiança" (autosave, undo, lixeira, navegação de vínculos) está abaixo do mínimo dos concorrentes diretos — exatamente os recursos que diferenciam um "bloco de notas" de uma "base de conhecimento".

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Delete por UI quebrado (no-op) — lixeira inacessível | **Erro P0** | Ação destrutiva principal não funciona; dados nunca chegam à lixeira |
| Autosave com feedback falso (sem confirmação real) | **Erro P0** | Usuário fecha/recarrega confiando em "Salvo" falso; risco de perda e descrédito |
| Ctrl+Z/Ctrl+Y anunciados mas inexistentes; histórico perdido na troca de nota | **Erro P1** | Perda silenciosa de trabalho recuperável; atalho prometido não funciona |
| Excluir anexo é no-op (estado nunca consumido) | **Erro P1** | Botão ✕ de anexo não apaga; usuário enganado |
| Restaurar da lixeira sem UI e sem prop `onRestoreNote` | **Gap P1** | Lixeira sem saída — beco sem saída de dados |
| Busca contextual IA da nota (UI morta, prop nunca fornecida) | **Gap P1** | Feature de IA visível no design, invisível na prática; `semantic-search` do servidor sem consumidor |
| Toggle de fixar/arquivar sem UI | **Gap P2** | Pinned/archived existem no tipo e na lista, mas o usuário não consegue fixar/arquivar |
| recordActivity ausente no ciclo de vida da nota | **Gap P2** | Histórico de atividade cego para criar/editar/apagar notas no módulo |
| Editor markdown incompleto (H1-H6 rebaixados, checklists não renderizados, tabelas perdem células vazias, sem atalhos) | **Atras-do-mercado P2** | Templates usam `- [ ]` que não viram checkboxes; hierarquia de títulos errada; sem produtividade de escrita |
| Sem busca semântica / sugestão de notas relacionadas por conteúdo | **Atras-do-mercado P2** | Base de conhecimento não escala sem descoberta por similaridade |
| Acessibilidade: zero `aria-*`/`role`; sem `aria-live` no badge; atalhos só por `title` | **Gap P2** | Leitores de tela e navegação por teclado comprometidos; acessibilidade exigida como padrão |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **Ligar o fluxo de exclusão (P0):** em `NotesShell`, substituir `onDelete={() => filters.handleDelete(...)}` por um fluxo que invoque `confirmDelete` (diálogo de confirmação) → marca `isDeleted` + `deletedAt` → `recordActivity('note', id, title, 'deleted')`; adicionar botão "Restaurar" no `NoteList`/item da lixeira que chame `handleRestore` + `recordActivity('note', ..., 'restored')`; passar `onRestoreNote` real do `App.tsx` (ex.: chamada ao repositório).
2. **Autosave com feedback real (P0):** unificar o status do editor com a persistência real — ou mover o debounce do App para o hook do editor com retorno de `Promise` do `saveUserData` (status `error` quando falhar), ou expor o `saveStatus` do App ao badge; eliminar o `setTimeout` cego de 800ms.
3. **Histórico persistente por nota (P1):** manter `contentHistory` por nota (ex.: `Map<noteId, string[]>` com índice) e restaurar ao selecionar; persistir snapshots (ex.: `note.revisionHistory` ou tabela) para sobreviver a reload; implementar listener global de Ctrl+Z/Ctrl+Y (com `preventDefault`) ou remover os tooltips enganosos.
4. **Corrigir exclusão de anexo (P1):** consumir `deletingAttachmentId` com diálogo de confirmação e chamar `handleDeleteAttachment` real (que invoca `onDeleteAttachment` + remove da lista); remover o stub `useNoteAttachments.ts:81-89`.
5. **Uniformizar exclusão (P1):** `TasksView`/`GoalsView` devem usar o mesmo soft-delete (marcar `isDeleted`) em vez de `handleDeleteNote` hard; centralizar num handler único.
6. **Ativar busca contextual (P1):** implementar `onAIContextualSearch` no `App.tsx` (usar `/api/ai/semantic-search` ou `retrieveRelevantNotes` + chat) e passá-lo ao `NotesView`; remover o gate `!!onAIContextualSearch` ou fornecer fallback local.
7. **Toggle de fixar/arquivar (P2):** botões ★/📦 no `NoteEditorHeader` ou `NoteMetadataCard` chamando `handleSave({pinned})`/`handleSave({archived})`; botão de arquivadas no toolbar.
8. **recordActivity no ciclo de vida (P2):** chamar `recordActivity('note', ...)` em `handleCreateNote`, `handleCreateFromTemplate`, `handleSave` (edição), soft-delete e restauro.
9. **Markdown (P2):** corrigir mapeamento de cabeçalhos (`H1→h1`); renderizar `- [ ]`/`- [x]` como checkboxes; preservar células vazias de tabela; melhorar a regex inline (escapes); ou adotar lib madura (marked/micromark) com sanitização.
10. **Acessibilidade (P2):** `aria-label` nos botões de ícone, `aria-live="polite"` no `SaveStatusBadge`, `aria-expanded` no dropdown de templates, foco gerenciado ao trocar de coluna.

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Ligar fluxo de exclusão + restaurar (itens 1, 5) | Correção de erro | Alto | Baixo-Médio | **P0** | Ação destrutiva principal não funciona; lixeira inacessível; risco de dados |
| Autosave com feedback real (item 2) | Correção de erro | Alto | Médio | **P0** | Confiança na persistência; risco de perda na saída |
| Histórico/undo persistente + Ctrl+Z real (item 3) | Correção de erro | Médio | Médio | **P1** | Perda silenciosa de trabalho; atalho prometido |
| Exclusão de anexo funcional (item 4) | Correção de erro | Médio | Baixo | **P1** | No-op visível na UI |
| Ativar busca contextual IA (item 6) | Funcionalidade | Médio | Médio | **P1** | Feature já construída (UI + servidor) sem consumidor |
| recordActivity no ciclo de vida (item 8) | Rastreabilidade | Médio | Baixo | **P2** | Histórico de atividade incompleto |
| Fixar/arquivar com UI (item 7) | Funcionalidade | Médio | Baixo | **P2** | Tipos existem; falta exposição |
| Markdown maduro (item 9) | Qualidade | Médio | Médio | **P2** | H1-H6 errados e checklists quebrados nos próprios templates |
| Acessibilidade (item 10) | Qualidade | Baixo-Médio | Médio | **P2** | Zero ARIA; leitores de tela comprometidos |
| Busca semântica no módulo (item 6 extensão) | Atras-do-mercado | Médio | Alto | **P3** | Diferencial competitivo, após estabilizar o básico |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5,0/10**

**Frase:** O módulo Notas tem uma base sólida e bem estruturada (3 colunas, hooks SRP, IA de extração/resumo com proteção contra nota trocada, templates, anexos), mas reprova nos "contratos de confiança" essenciais — exclusão que não exclui, autosave que confirma sem persistir, undo que desaparece ao trocar de nota e lixeira sem restauração — entregando uma experiência que promete mais do que cumpre.

### Revalidacao Rodada 2 (itens 1-5)

1. **(1) Autosave com feedback de sucesso falso — [PERSISTE].** `useNoteEditorState.ts:101-107` continua setando `'saved'` após 800ms sem verificar persistência; a persistência real (`useAppData.ts:159-186`, debounce 1500ms + rede) é desconectada do badge; `'error'`/`'dirty'` definidos em `notesTypes.ts:9` nunca são setados.
2. **(2) Histórico de versões perdido ao trocar de nota — [PERSISTE].** `handleSelectNote` continua resetando `contentHistory`/`historyIndex` (`useNoteEditorState.ts:57-58`); adicionalmente, confirmado que **Ctrl+Z/Ctrl+Y não possuem listener** em todo o app (grep `ctrlKey` → só Ctrl+K), apesar dos tooltips `NoteEditorHeader.tsx:91,100`.
3. **(3) handleSave com overrides não limpa timer anterior — [ALTERADO].** O `clearTimeout(saveTimerRef.current)` **agora existe** (`useNoteEditorState.ts:103`), corrigindo a reclamação original; porém persiste race residual: o `setTimeout` aninhado de volta a `'idle'` (linha 106) não é rastreado/limpo (pode setar `'idle'` prematuro sobre um save mais novo) e não há cleanup ao trocar de nota/desmontar.
4. **(4) Soft-delete isDeleted com lixeira visível — [PERSISTE] (e pior).** A lixeira é visível (`NotesToolbar.tsx:44-56`) e o tipo suporta `isDeleted`/`deletedAt` (`types.ts:268-270`), e `onRestoreNote` existe como prop (`NotesShell.tsx:38`); **mas** `confirmDelete` e `handleRestore` nunca são chamados por nenhum componente (grep: 0 usos), `onRestoreNote` nunca é passado pelo `AppRouter`, e `TasksView`/`GoalsView` fazem hard-delete via `handleDeleteNote` (`useDataHandlers.ts:236-242`) — a lixeira não pode ser populada pela UI.
5. **(5) Vínculo nota→tarefa unidirecional — [PERSISTE].** `NoteLinksCard.tsx` mostra a tarefa/meta vinculada e `TasksView.tsx:1149-1175` mostra as notas ligadas, mas **não há navegação clicável em nenhuma direção**: a nota não leva à tarefa (sem callback de navegação para a aba Tasks) e a nota ligada na tarefa não abre o módulo Notas (só lista conteúdo + ✕). A criação de tarefa com `sourceNoteId` (`useDataHandlers.ts:230-234`) não cria o vínculo inverso automático.

## Conflitos documentais (subsecao final)

- **`useNoteAttachments.ts:84-85` vs realidade:** comentário "A lógica completa fica no NotesShell que tem acesso a attachments[]" — mas o `NotesShell` não implementa a exclusão; `deletingAttachmentId` não é consumido. Documentação interna contradiz o código.
- **`NoteEditorHeader.tsx:91,100` vs implementação:** tooltips prometem Ctrl+Z/Ctrl+Y; nenhum listener existe — documentação de UI descreve funcionalidade ausente.
- **`notesTypes.ts:9` vs uso:** `SaveStatus` define `'dirty'` e `'error'`, mas o editor nunca os emite — o contrato de tipos promete estados que o código não produz.
- **`NotesShell.tsx:274`/`NoteAIActionsCard.tsx` vs `AppRouter.tsx:331-355`:** o módulo renderiza busca contextual condicionada a `onAIContextualSearch`, prop que o app nunca fornece — feature documentada na UI, ausente na integração.
- **`types.ts:264-267` (pinned/archived "P1") vs UI:** recursos declarados e parcialmente renderizados (indicadores, agrupamento) sem nenhum controle de ativação — especificação de tipo à frente da interface.
- **`noteSearch.ts` (Q&A/semântica) vs módulo Notas:** a capacidade de retrieval existe para o chat contextual, mas o módulo Notas não a consome — funcionalidade pronta sem ponto de entrada no próprio módulo.
