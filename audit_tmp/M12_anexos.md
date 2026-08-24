# M12 - Anexos

> Auditoria sénior — módulo Anexos do Organiza Hub (bucket privado Supabase Storage + metadados + view de gestão).
> Data: sessão de auditoria; fonte primária: código real — `src/components/AttachmentsView.tsx`, `src/data/repositories/attachments.repository.ts`, `src/types.ts` (Attachment), `src/App.tsx`, `src/components/AppRouter.tsx`, `src/hooks/useDataHandlers.ts`, `src/components/TasksView.tsx`, `src/components/GoalsView.tsx`, `src/components/notes/NoteAttachmentsCard.tsx`, `src/components/notes/useNoteAttachments.ts`, `src/components/notes/NotesShell.tsx`, `src/components/Header.tsx`, `src/components/DashboardView.tsx`, `src/hooks/useAppData.ts`, `src/data/search.ts`, `supabase_migrations/fase_5_2_attachments.sql`, `supabase_migrations/fase_6_3_attachments_goal.sql`, `supabase_migrations/fase_0_core_schema.sql`.

## 1. Funcao no produto/sistema

O módulo Anexos gere ficheiros do utilizador no Supabase Storage (bucket privado `attachments`) com metadados na tabela `attachments` (nome, path, tamanho, MIME, vínculos task/note/goal, data). O upload acontece nos contextos de entidade — edição de tarefa (`TasksView.tsx:256-267`), meta (`GoalsView.tsx:91-101`) e nota (`useNoteAttachments.ts:28-51`) — e os ficheiros podem ser vinculados a `linkedTaskId`/`linkedNoteId`/`linkedGoalId` (`types.ts:285-295`). A view `AttachmentsView` (aba "Anexos") lista, filtra, busca, transfere, desvincula e apaga; o Dashboard mostra "Anexos Recentes" (`DashboardView.tsx:1246-1287`) e a busca global do Header indexa `fileName` (`search.ts:133-138`). Fluxos de exclusão de entidade (tarefa/meta/nota) perguntam ao utilizador se quer apagar ou desvincular os anexos vinculados (`useDataHandlers.ts:200-205`, `App.tsx:413-428`).

## 2. O que ja existe (evidencia direta, sem opiniao)

**Camada de dados — Storage (correcto).**
- Bucket privado: `insert into storage.buckets (id, name, public) values ('attachments', 'attachments', false)` (`fase_5_2_attachments.sql:44-46`).
- Path por utilizador: `"${userId}/${uniquePrefix}-${safeName}"` (`attachments.repository.ts:64`); políticas RLS de Storage comparam o 1º segmento do path com `auth.uid()` (`fase_5_2_attachments.sql:52-71`). Comentário do repo documenta a convenção (`attachments.repository.ts:52-55`).
- URLs assinadas: `createSignedUrl(filePath, 60 * 60)` — 60 min (`attachments.repository.ts:149-158`).
- RLS na tabela: `attachments_select_own/insert_own/update_own/delete_own` com `auth.uid() = user_id` (`fase_5_2_attachments.sql:31-36`).
- Rollback de órfão no upload: se o insert de metadados falha, remove o ficheiro do Storage (`attachments.repository.ts:90-94`).
- Sanitização do nome: `file.name.replace(/[^a-zA-Z0-9._-]/g, '_')` (`attachments.repository.ts:63`).

**View `AttachmentsView` (correcta na base).**
- Props: `attachments`, `setAttachments`, `setActiveTab` (`AttachmentsView.tsx:21-25`); renderizada em `AppRouter.tsx:400-407` com exatamente essas 3 props.
- Filtros por vínculo: `all | task | note | goal | orphan` (`AttachmentsView.tsx:27-43`, lógica `:78-81`); busca por nome (`:83-86`).
- Delete com confirmação (`ConfirmDialog` danger, `:242-251`) e unlink com confirmação (`:253-262`).
- Update do array pai: delete → `setAttachments(prev => prev.filter(...))` (`:105`); unlink → `map` limpando os 3 vínculos (`:112-114`).
- Chip de navegação para a aba da entidade (`setActiveTab(linked.tab)`, `:197-205`).
- Estados vazios distintos (sem anexos vs. sem correspondência ao filtro, `:154-163`).

**Handlers globais (`useDataHandlers.ts`).**
- `handleUploadAttachment` (linhas 187-192): chama `uploadAttachment(session.user.id, file, linked)` e faz `setAttachments(prev => [uploaded, ...prev])` — array pai actualizado no upload.
- `handleDeleteAttachment` (linhas 194-198): `deleteAttachmentFile` + `filter` no array.
- Exclusão de entidade com anexos: `confirmAndResolveAttachments` (linhas 200-205) abre diálogo único no App (`App.tsx:413-428`) — "Apagar Anexo(s)" vs "Apenas Desvincular" — e depois apaga/desvincula via `handleDeleteAttachment`/`unlinkAttachment`.

**Upload nos contextos de entidade.**
- Tarefa: input `type="file"` sem `accept` (`TasksView.tsx:1238-1243`); handler `:256-267`; sem validação de tipo/tamanho.
- Meta: `GoalsView.tsx:824-829` (sem `accept`); handler `:91-101`.
- Nota: `NoteAttachmentsCard.tsx:106-111` (sem `accept`); `useNoteAttachments.ts:28-51` — feedback "Ficheiro enviado com sucesso!" / "Falha ao enviar ficheiro.".

**Download nos 4 pontos.**
- `AttachmentsView.tsx:91-99`: `getAttachmentSignedUrl` + `window.open(url, '_blank', 'noopener,noreferrer')`.
- `TasksView.tsx:269-277`: idem `window.open`.
- `GoalsView.tsx:103-111`: idem `window.open`.
- Notas: `useNoteAttachments.ts:53-68` — **único caminho com `<a>` real** (`document.createElement('a')` + `a.download`), mas com `target='_blank'`.

**Navegação a partir de outros pontos.**
- Dashboard "Anexos Recentes": clique vai só para a aba (`DashboardView.tsx:1270-1275`); orphan → `'dashboard'` (`:1270`).
- Busca global: `handleAttachmentClick` no Header — tarefa com deep-link `setSelectedTaskId(entityId)` (`Header.tsx:283-285, 288-296`); nota/meta só trocam de aba.

## 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

**ERROS (funcionamento incorreto):**

1. **Delete de anexo no módulo Notas é um no-op total (código morto).** Em `NoteAttachmentsCard.tsx:75-82` o botão ✕ chama `onDeleteConfirm` → `NotesShell.tsx:310` passa `att.handleDeleteAttachmentConfirm`, que **apenas** faz `setDeletingAttachmentId(id)` (`useNoteAttachments.ts:77-79`). Esse estado não é consumido por nenhum componente (grep: zero ocorrências fora de `notesTypes.ts:76` e do próprio hook; nenhum `ConfirmDialog` em `src/components/notes`). O `handleDeleteAttachment` do hook (`useNoteAttachments.ts:81-89`) é um stub que só limpa o estado e **nunca chama `onDeleteAttachmentProp`** — a prop `onDeleteAttachment` passada pelo AppRouter (`AppRouter.tsx:337-338`) é recebida mas jamais invocada. Por que importa: o utilizador clica ✕ em "Anexos" de uma nota e nada acontece — ação destrutiva aparente sem efeito (P0 de UX). Já flagrado na auditoria M11 (item 4), persiste.

2. **Download por `window.open` assíncrono — popup blocker quase certo na view principal.** `AttachmentsView.tsx:91-99` (e idêntico em `TasksView.tsx:269-277`, `GoalsView.tsx:103-111`): o `window.open` só roda **depois** de `await getAttachmentSignedUrl(...)` (rede). A janela já não é aberta dentro do gesto de clique síncrono do utilizador, logo a maioria dos blockers bloqueia a aba. Não há `<a href>` real; se bloqueado, não há feedback. Por que importa: o botão "Transferir" da view de Anexos pode simplesmente não fazer nada — funcionalidade central do módulo.

3. **`deleteAttachmentFile` ignora o resultado do `storage.remove` — órfãos e estados inconsistentes.** `attachments.repository.ts:117`: `await supabase.storage.from(...).remove([...])` sem capturar erro; depois apaga a linha do DB. Se o remove falhar (ex.: RLS/limite) e o delete do DB passar → bytes órfãos no bucket; se o remove passar e o delete do DB falhar → metadado sem ficheiro → signed URL partida. Não há compensação nem ordem reversa. Por que importa: integridade armazenamento↔metadados sem garantia.

4. **Exclusão de anexo sem confirmação fora da view do módulo.** `TasksView.tsx:1220-1227` e `GoalsView.tsx:801-807` chamam `onDeleteAttachment(att)` directo — apagam definitivamente do Storage sem `ConfirmDialog` (ao contrário da `AttachmentsView`, que confirma). O título do botão em Tasks é "Remover anexo" mas a acção é apagar permanentemente o ficheiro. Por que importa: acção irreversível (o ficheiro some do Storage) com um único clique, sem aviso.

5. **Upload silencioso: TasksView/GoalsView ignoram o retorno `null`.** `onUploadAttachment` devolve `Attachment | undefined` e falha → `null`/`undefined` sem feedback (`TasksView.tsx:256-267`; `GoalsView.tsx:91-101`). `handleUploadAttachment` ainda retorna `undefined` silenciosamente sem sessão (`useDataHandlers.ts:188`). Só as Notas mostram erro (`useNoteAttachments.ts:41-44`). Por que importa: ficheiros grandes (acima do limite do plano Supabase, ~50MB) ou erros de Storage falham em silêncio — utilizador acha que enviou.

**INCOMPLETO (parcialmente implementado):**

6. **Sem validação de tipo/tamanho em nenhuma camada.** Nenhum `<input accept=...>` (`TasksView.tsx:1238-1243`, `GoalsView.tsx:824-829`, `NoteAttachmentsCard.tsx:106-111`); nenhum `file.size`/`file.type` verificado no repo nem nos handlers. O limite real é imposto só pelo servidor (erro devolvido e engolido, ver #5). Por que importa: UX e superfície de erro arbitrária; sem mensagem de "máx. 50MB / tipo não suportado".

7. **Chip de navegação não abre a entidade — só troca de aba.** `AttachmentsView.tsx:197-205` faz `setActiveTab(linked.tab)`; `AppRouter.tsx:400-407` não passa `setSelectedTaskId`/`prefillGoalId`, logo em Tarefas o utilizador cai na lista sem a tarefa seleccionada; em Notas/Metas nem sequer abre a entidade. A busca global do Header tem deep-link para tarefas (`Header.tsx:283-285`) — inconsistência: busca aprofunda, view de Anexos não. Por que importa: o chip promete "Ir para Tarefa" mas não leva à tarefa.

8. **Sem preview inline de imagens/PDFs.** Nenhum `<img>`, `<iframe>` ou modal de preview no módulo; a signed URL (60 min) só serve download. Notion/ClickUp/Drive mostram thumbnails e preview no clique. Por que importa: caso de uso básico de anexos (conferir imagem anexa sem baixar) ausente.

9. **Sem upload na própria AttachmentsView.** A aba "Anexos" recebe apenas `attachments/setAttachments/setActiveTab` (`AppRouter.tsx:400-407`) — não há input de ficheiro; anexos "órfãos" só nascem do fluxo de desvincular. O empty state "Nenhum anexo enviado ainda." (`AttachmentsView.tsx:158-160`) não oferece acção. Por que importa: a view não é um ponto de captura; utilizador que quer anexar algo avulso não tem caminho.

10. **Ordenação por `localeCompare` de string ISO.** `AttachmentsView.tsx:88` e `DashboardView.tsx:1267`: `(b.createdAt || '').localeCompare(a.createdAt || '')`. Funciona para ISO uniforme (mesmo formato/tz), mas é frágil: o fallback `''` desordena registos sem `createdAt`, e a ordenação depende do formato da string, não do instante. `Date.parse` seria robusto. Por que importa: ordem de "Anexos Recentes" pode divergir do real com dados heterogéneos.

**ATRÁS DO MERCADO (ver secção 4):**

11. Sem quotas/limites de armazenamento visíveis; sem multi-upload/drag&drop; sem ícones por MIME (Paperclip genérico, `AttachmentsView.tsx:169-171`); sem versões; sem lixeira de anexos; sem partilha/link público; anexos indisponíveis em modo offline (`fetchAttachments` retorna `[]` para `'offline-dev-admin'`, `attachments.repository.ts:26`).

## 4. Comparacao com o padrao do mercado (Notion, ClickUp, Google Drive)

| Aspecto | Organiza Hub (M12) | Notion | ClickUp | Google Drive |
|---|---|---|---|---|
| Upload de ficheiros | Via entidades (task/goal/note) apenas; sem drag&drop; 1 ficheiro | Drag&drop/multi na página | Drag&drop/multi no task | Drag&drop/multi nativo |
| Download | `window.open` assíncrono (bloqueável) em 3/4 pontos; `<a>` em notas | `<a>` real, download directo | `<a>` real | `<a>` real com stream |
| Preview inline | Nenhum | Imagens/PDF/áudio embutidos | Thumbnails + preview | Viewer integrado (imagem, PDF, docs) |
| Validação upload | Nenhuma (só servidor) | Tipos permitidos + limites claros | Limite por plano + aviso | Limites por plano com UI |
| Gestão central | Filtros task/note/goal/orphan + busca | View de ficheiros com drag | View de ficheiros + pastas | Pastas, estrelas, recentes |
| Segurança | Bucket privado + RLS + signed URLs (boa) | ACLs por workspace | ACLs por task | ACLs granulares |
| Restauro/versões | Não | Histórico de versões | Versionamento de ficheiros | Versionamento + lixeira 30 dias |
| Navegação a partir do anexo | Troca de aba (sem abrir entidade) | Link para a página/bloco | Abre o task | — |
| Limites visíveis | Não | Não mostra quota | Mostra uso do plano | Mostra quota |

Diferencial positivo raro: bucket privado + RLS por path + signed URLs de 60 min — paridade de segurança com o mercado. O resto (download, preview, validação, navegação profunda) está abaixo do padrão mínimo dos três concorrentes.

## 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Download com link real (não `window.open` assíncrono) | Erro (P1) | Funcionalidade central pode ser bloqueada pelo popup blocker, sem fallback nem feedback |
| Delete de anexo nas notas (código morto) | Erro (P0) | Botão ✕ não faz nada — falha funcional visível ao utilizador |
| Validação de tipo/tamanho no upload | Incompleto (P1) | Falhas de limite de plano em silêncio; sem mensagem orientadora |
| Preview inline de imagens/PDF | Ausente | Caso de uso básico de anexos; concorrentes têm nativo |
| Upload na própria AttachmentsView | Ausente | View não captura anexos; sem caminho para anexo avulso/órfão |
| Navegação profunda do chip (abrir a entidade) | Incompleto | "Ir para Tarefa" não abre a tarefa — promessa de UX não cumprida |
| Confirmação de delete consistente (Tasks/Goals) | Incompleto | Acção irreversível sem aviso em 2 dos 3 pontos de delete |
| Feedback de erro de upload (Tasks/Goals) | Incompleto | Falhas invisíveis; utilizador assume que enviou |
| Quota/uso de armazenamento | Ausente | Sem noção de limite do plano |
| Multi-upload / drag&drop | Ausente | Padrão de produtividade; anexar 5 ficheiros = 5 cliques |
| Ícones/thumbnails por tipo MIME | Ausente | Lista homogénea dificulta reconhecimento rápido |
| Ordenação robusta por `Date.parse` | Incompleto | `localeCompare` + fallback `''` fragilizam "Recentes" |
| Anexos em modo offline | Ausente | `offline-dev-admin` nunca vê anexos (`attachments.repository.ts:26`) |
| Undo de tarefa não restaura vínculos de anexos | Incompleto | `handleDeleteTask` desvincula/apaga antes do toast; undo repõe só a tarefa (`useDataHandlers.ts:224-227`) |

## 6. Melhorias recomendadas (lista numerada concreta)

1. **P0 — Ligar o delete de anexos nas Notas:** em `NotesShell.tsx` adicionar `ConfirmDialog` ligado a `att.deletingAttachmentId` e chamar `onDeleteAttachment` real (o stub `handleDeleteAttachment` de `useNoteAttachments.ts:81-89` deve invocar a prop ou ser removido junto com o estado morto).
2. **P1 — Download com link real:** trocar `window.open` por `<a href={url} download target="_blank">` renderizado com a URL assinada (ou `createObjectURL`/fetch→blob com `download` forçado e nome original). Aplicar em `AttachmentsView.tsx:91-99`, `TasksView.tsx:269-277`, `GoalsView.tsx:103-111` — unificar com o padrão já usado em notas (`useNoteAttachments.ts:58-63`), que deve cair o `target='_blank'` para respeitar o `download`.
3. **P1 — Validação de upload:** em `attachments.repository.ts` ou nos handlers, checar `file.size` (limite do plano, ex. 50MB) e lista de `file.type` permitidos; retornar erro estruturado; exibir feedback em Tasks/Goals (igual às Notas).
4. **P1 — Integridade do delete:** em `deleteAttachmentFile` capturar o resultado do `storage.remove` e só apagar o metadado em sucesso; em falha, devolver `false` com motivo (e, se o DB falhar após o remove, tentar re-upload/compensação ou log).
5. **P2 — Upload na AttachmentsView:** adicionar input de ficheiro com `onUploadAttachment(file, {})` — precisa passar `handleUploadAttachment` via `AppRouter` (`AppRouter.tsx:400-407`) e `userId`.
6. **P2 — Preview inline:** para `mimeType` imagem/PDF, mostrar thumbnail ou abrir modal com a signed URL (`getAttachmentSignedUrl`) — reutiliza a infra já existente.
7. **P2 — Navegação profunda:** passar `setSelectedTaskId`/`prefillGoalId` para `AttachmentsView` (via AppRouter) e abrir a entidade após `setActiveTab` — paridade com o Header (`Header.tsx:283-285`).
8. **P2 — Confirmação consistente:** usar `ConfirmDialog` para delete em `TasksView`/`GoalsView` (ou centralizar num handler único com confirmação).
9. **P3 — Ordenação robusta:** substituir `localeCompare` por comparação de `Date.parse` (`AttachmentsView.tsx:88`, `DashboardView.tsx:1267`).
10. **P3 — UX de lista:** ícone por MIME, tamanho na coluna, contagem por vínculo no chip, e quota de armazenamento simples (soma de `fileSize` vs limite).

## 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Ligar delete de anexos nas Notas (#1) | Correção (bug P0) | Alto | Baixo | **Crítica** | Funcionalidade quebrada com um clique; código morto já conhecido desde M11 |
| Download com link real (#2) | Correção (bug P1) | Alto | Baixo | **Crítica** | Função central do módulo pode não funcionar (popup blocker) |
| Validação de tipo/tamanho + feedback (#3) | Correção | Médio | Baixo | Alta | Falhas silenciosas geram perda de dados percebida |
| Integridade delete Storage↔DB (#4) | Correção | Médio | Baixo | Alta | Evita órfãos e metadados sem ficheiro |
| Upload na AttachmentsView (#5) | Funcionalidade | Médio | Médio | Alta | Torna a view um ponto de captura real |
| Preview inline (#6) | Funcionalidade | Médio | Médio | Média | Padrão de mercado; usa infra já existente |
| Navegação profunda do chip (#7) | Funcionalidade | Médio | Baixo | Média | Cumpre a promessa do chip "Ir para Tarefa" |
| Confirmação de delete em Tasks/Goals (#8) | Correção | Médio | Baixo | Média | Consistência de acções irreversíveis |
| Ordenação por Date.parse (#9) | Robustez | Baixo | Baixo | Baixa | Casos raros com dados heterogéneos |
| Ícones/thumbnails/quota (#10) | UX | Baixo | Médio | Baixa | Polimento; pós-núcleo funcional |

## 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5,5/10**

A camada de dados é sólida (bucket privado, RLS por path, signed URLs de 60 min, rollback de órfão no upload) e a view central tem filtros, busca e confirmações; mas o módulo é minado por um delete de anexos morto nas Notas, download bloqueável por popup blocker, ausência total de validação de upload, sem preview, sem upload na própria view e navegação que não abre a entidade — funcionalidade "mediana com erros funcionais no caminho mais usado".

---

### Conflitos documentais (subsecao final)

1. **Migrations contraditórias — tipo e semântica de `linked_*`:** `fase_5_2_attachments.sql:18-20` define `linked_task_id uuid references tasks(id) on delete cascade` e `linked_note_id uuid references notes(id) on delete cascade`, mas `tasks.id` e `notes.id` são `text` no schema real (`fase_0_core_schema.sql:64, 208`). A FK `uuid references text` é inválida na prática. `fase_6_3_attachments_goal.sql:10-12` corrige para `text` com `ON DELETE SET NULL`, mas usa `CREATE TABLE IF NOT EXISTS` — não altera a tabela já existente criada pela 5.2, e **não recria** os índices `idx_attachments_task_id/note_id` nem as policies `*_own` (cria só uma policy `attachments_rls` de SELECT, `fase_6_3:26-28`). Ou seja: aplicando só a 6.3 num DB novo, a tabela nasce sem índices de vínculo e sem policies de INSERT/UPDATE/DELETE; aplicando 5.2 depois 6.3, prevalece o schema com FK uuid inválida + CASCADE (delete de tarefa apagaria o metadado do anexo, deixando o ficheiro órfão no Storage, `fase_5_2:18` vs. comportamento esperado "desvincular" da app, `attachments.repository.ts:130-146`). **Informação insuficiente:** não há migration que ALTER a tabela para `text`/`SET NULL` — o schema em produção real não é verificável só pelo código.
2. **RLS duplicada:** `fase_6_3` faz `DROP POLICY IF EXISTS "attachments_rls"` e cria a mesma policy de SELECT; as policies da 5.2 (`attachments_select_own` etc.) não são tocadas — duas policies de SELECT sobrepostas na mesma tabela (permissivo por OR).
3. **`fase_5_2` versus implementação de unlink:** a migration prevê `ON DELETE CASCADE` para vínculos, mas o produto promete "desvincular sem apagar" (`unlinkAttachment`, `attachments.repository.ts:130-146`) — se o schema CASCADE estiver activo, apagar uma tarefa via SQL apaga os metadados de anexos silenciosamente, divergindo do fluxo da UI.
4. **Export/import de anexos é só metadados:** `handleExportData` inclui os campos do anexo (`useDataHandlers.ts:254`) e `handleImportData` restaura (`:284`), mas o `filePath` aponta para a pasta do utilizador antigo (`attachments.repository.ts:64`) — importar o backup noutra conta gera signed URLs quebradas (RLS por path). Não há re-upload/renaming no import. **Informação insuficiente:** se o formato de backup pretende suportar anexos, o import está incompleto; se não, exportar metadados de anexos é ruído.
5. **Modo offline:** `fetchAttachments` retorna `[]` para `'offline-dev-admin'` (`attachments.repository.ts:26`), e `handleUploadAttachment` depende de `session?.user?.id` (`useDataHandlers.ts:188`). **Informação insuficiente:** o fluxo `handleOfflineLogin` (`App.tsx:46`) não foi auditado aqui — não é possível afirmar se o utilizador offline vê anexos ou se upload falha silenciosamente; mas a view em modo offline certamente não mostra anexos.
