# Fluxo de Dados — parentTaskId e Kanban

## 1. Rastreio parentTaskId (etapa a etapa)

### Definição do tipo
- `src/types.ts:34`: `parentTaskId?: string` — comentário "M-05: Optional link to original Task ID for recurring instances"
- **Status:** definido na interface Task, parte do estado do frontend

### Onde é definido/atribuído
- `src/hooks/useDataHandlers.ts:134`: `parentTaskId: taskToToggle.id` — quando cria uma nova instância de tarefa recorrente (toggleTaskStatus, ao concluir)
- `src/components/TasksView.tsx:345`: `parentTaskId: editingTask.id` — ao criar sub-tarefa
- `src/components/TasksView.tsx:413`: `parentTaskId: newTask.id` — ao criar tarefa derivada
- **Status:** recebido e usado em 3 pontos de criação

### Onde é usado para dedup
- `src/hooks/useDataHandlers.ts:121`: `prev.some(t => (t.parentTaskId === taskToToggle.id || t.id === taskToToggle.parentTaskId || t.title === taskToToggle.title) && t.dueDate === nextDateStr && t.recurrence === taskToToggle.recurrence)` — verifica se já existe instância recorrente para evitar duplicação
- **Status:** usado para lógica de negócio (dedup de recorrência)

### Persistência (core.repository.ts)
- **LOAD (fetchUserData, L164-178):** mapeia tasks com `id, title, description, priority, status, dueDate, category, createdAt, recurrence, goalId, completedAt, subtasks` — **NÃO mapeia parentTaskId**
- **UPSERT (saveUserData, L339-359):** constrói objeto com `id, user_id, goal_id, title, description, category, priority, status, due_date, recurrence, created_at, completed_at, updated_at` — **NÃO inclui parent_task_id**
- **DELETE (saveUserData, L397-402):** deleta tasks removidas — não afeta parentTaskId

### Schema (migrations)
- `supabase_migrations/fase_0_core_schema.sql:63-80`: tabela `tasks` com colunas `id, user_id, goal_id, title, description, category, priority, status, due_date, recurring, recurrence, created_at, updated_at` — **NÃO tem parent_task_id**
- `supabase_migrations/*.sql`: nenhuma migration adiciona `parent_task_id` (grep confirmou zero ocorrências)

### Conclusão do rastreio
| Etapa | Status | Onde |
|---|---|---|
| Definido no tipo | ✅ | types.ts:34 |
| Recebido em criação | ✅ | useDataHandlers:134, TasksView:345,413 |
| Validado | ❌ N/A | Sem validação (opcional) |
| Transformado | ❌ N/A | Não há transformação |
| Persistido (load) | ❌ | core.repository:164-178 — não mapeia |
| Persistido (upsert) | ❌ | core.repository:339-359 — não inclui |
| Coluna no banco | ❌ | Nenhuma migration tem |
| Retornado pela API | ❌ | Supabase retorna colunas existentes |
| Mantido no estado frontend | ✅ | ParentTaskId persiste na memória enquanto o app está aberto |
| Reenviado em updates | ❌ | Ao salvar, o campo não é incluído → Supabase ignora → no reload, perde |

**Ponto de perda:** `parentTaskId` é usado em memória para dedup de recorrência, mas **nunca chega ao banco**. No reload (fechar/reabrir app), todas as tarefas com parentTaskId perdem o vínculo. A recorrência dedup ainda funciona porque a verificação em L121 inclui `t.title === taskToToggle.title` (fallback por título).

## 2. Mapa de drop no Kanban

### Análise do fluxo de movimentação
- KanbanView é **puramente display** (258 linhas): recebe `tasks`, `goals`, `onMoveTask`, `onOpenTask`, `onDeleteTask` como props
- `onMoveTask` = `updateTaskStatus` (useDataHandlers.ts:143)
- `updateTaskStatus` (L143-149): `setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t)))` — **spread operator preserva todos os campos**
- `toggleTaskStatus` (L109-141): também usa `{ ...t, status: nextStatus, completedAt: ... }` — **spread preserva todos os campos**

### Conclusão
**NÃO há triplo-drop no Kanban.** O spread operator no `updateTaskStatus` e `toggleTaskStatus` preserva todos os campos existentes da tarefa (incluindo parentTaskId, description, subtasks, etc.). O achado "triplo-drop de campos no Kanban" da auditoria NÃO se confirma no código atual.

### Riscos residuais
- `handleCreateQuickTask` (L166-173) cria nova task com campos mínimos (id, title, priority, status, dueDate, category, createdAt) — **intencional** (quick task não tem subtasks/recurrence/goalId)
- `handleCreateTaskWithSource` (L230-234) idem — **intencional** (campos mínimos para task extraída de nota)
- Ambos são **criação de novas tarefas**, não atualização de tarefas existentes

## 3. Estado atual da persistência (schema vs código)

| Campo | types.ts | Migration | core.repository load | core.repository upsert | Persiste? |
|---|---|---|---|---|---|
| parentTaskId | ✅ L34 | ❌ | ❌ | ❌ | ❌ |
| planId | ✅ L32 | ❌ | ❌ | ❌ | ❌ |
| dueTime | ✅ L38 | ❌ | ❌ | ❌ | ❌ |
| estimateMinutes | ✅ L40 | ❌ | ❌ | ❌ | ❌ |
| bestStreak (Habit) | ✅ | ❌ | ❌ | ❌ | ❌ |
| habitStatus | ✅ | ❌ | ❌ | ❌ | ❌ |

## 4. Compatibilidade com registros antigos
- Como `parent_task_id` não existe no banco, não há registros antigos para migrar
- A adição de `ADD COLUMN parent_task_id text` é não-destrutiva e compatível com dados existentes
- O load mapeará `parent_task_id: t.parent_task_id || undefined` — para registros sem o campo, ficará `undefined` (compatível com `optional`)

## 5. Testes existentes e lacunas
- `src/data/__tests__/cascade.test.ts` — testa cascade de recorrência? (verificar nome — provavelmente testa cálculo de datas de recorrência, não persistência)
- **Lacuna:** nenhum teste verifica parentTaskId no ciclo save/load
- **Lacuna:** nenhum teste de integração do repositório

## 6. Correções recomendadas
1. **Nova migration:** `supabase_migrations/fase_13_add_parent_task_id.sql` — `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_task_id text;`
2. **core.repository load (L164-178):** adicionar `parentTaskId: t.parent_task_id || undefined,`
3. **core.repository upsert (L339-359):** adicionar `parent_task_id: t.parentTaskId || null,`
4. **Teste:** criar teste que verifica round-trip de task com parentTaskId (mock supabase or use vitest + mocked data)

## 7. Resumo
- **parentTaskId:** perdido na persistência (não mapeado no load nem no upsert; sem coluna no banco). Correção: migration + 2 linhas no repository.
- **Kanban triplo-drop:** NÃO CONFIRMADO. O fluxo de movimentação usa spread operator e preserva todos os campos.
- **Risco residual:** quick tasks e tasks criadas por IA têm campos mínimos (intencional — não é bug).
## 7. Execucao do Lote 2 (implementacao)

### Mudancas feitas
1. CRIADO supabase_migrations/fase_13_add_parent_task_id.sql � ADD COLUMN IF NOT EXISTS parent_task_id text + indice (nao-destrutivo).
2. core.repository.ts LOAD: adicionado 'parentTaskId: t.parent_task_id || undefined' ao mapeamento de tasks.
3. core.repository.ts UPSERT: adicionado 'parent_task_id: t.parentTaskId || null' ao objeto tasksToUpsert.
4. CRIADO src/data/__tests__/parentTaskId.test.ts � 3 testes (LOAD mapeia, UPSERT grava, sem parentTaskId grava null) com mock do supabaseClient.

### Resultado
- npm test: 107/107 passing (12 test files, incl. 3 novos de parentTaskId).
- npm run lint (tsc --noEmit): exit 0, sem erros.

### Decisao sobre o triplo-drop Kanban
- NAO CONFIRMADO: updateTaskStatus (useDataHandlers.ts:143-149) e toggleTaskStatus (L109-141) usam spread {...t, status} que preserva todos os campos. Nenhuma correcao necessaria.

### Riscos residuais
- A migration precisa ser aplicada no banco real (fora do escopo; ADD COLUMN nao-destrutiva).
- Registros antigos sem a coluna carregam parentTaskId=undefined (comportamento esperado para campo opcional).
