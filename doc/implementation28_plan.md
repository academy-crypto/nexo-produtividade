# Plano de Correção: Sincronização Supabase & Alinhamento de Schema

## Descrição do Problema e Diagnóstico
A função `saveUserData()` em `src/data/repository.ts` falhava silenciosamente e causava a perda total dos dados do utilizador após a atualização da página (refresh). 

Identificámos duas causas fundamentais:
1. **Desalinhamento de Schema (Schema Drift)**: Quatro migrations locais não tinham sido aplicadas na base de dados de produção do Supabase:
   - `fase_2_1_completed_at.sql`: Coluna `completed_at` na tabela `tasks`.
   - `fase_9_1_constraints_uniqueness.sql`: Constraints de unicidade em `reviews` e `planning`.
   - `fase_10_1_habits_goal_id.sql`: Coluna `goal_id` na tabela `habits`.
   - `fase_10_2_habit_entries.sql`: Tabela `habit_entries` inteira.
2. **Ignorar Erros do Supabase + Ordem Destrutiva (Delete antes de Upsert)**: 
   O `saveUserData()` iniciava executando `DELETE` de todos os dados existentes no Supabase (que funcionava, retornando 204). De seguida, executava os `UPSERT` enviando colunas e tabelas inexistentes. O SDK do Supabase JS não lança exceções (`throw`), devolvendo apenas `{ data, error }`. Como o erro era ignorado pelo código, a UI indicava "✓ Salvo", mas o banco de dados tinha apagado tudo e rejeitado os novos dados.

---

## User Review Required

> [!IMPORTANT]
> **Ordem das Operações no `saveUserData`**:
> Alteraremos a sequência interna de sincronização de **DELETE → UPSERT** para **UPSERT → DELETE**.
> Gravar os dados primeiro e apagar apenas os itens removidos *após* o sucesso garante que, mesmo se ocorrer uma falha de rede ou de validação, os dados existentes no Supabase **nunca serão destruídos**.

> [!NOTE]
> **Aplicação das Migrations em Produção**:
> As 4 migrations pendentes serão aplicadas via `execute_sql` diretamente no projeto Supabase (`fqzfizavmrduzsmhyjsj`).

---

## Proposed Changes

---

### Database Schema (Supabase)

#### [MODIFY] Execução de SQL Migrations no Supabase (`fqzfizavmrduzsmhyjsj`)
Serão executados os scripts SQL correspondentes às 4 migrations pendentes:
1. `fase_2_1_completed_at.sql`: Adiciona a coluna `completed_at` (timestamptz) e o índice `idx_tasks_user_completed_at` na tabela `tasks`.
2. `fase_9_1_constraints_uniqueness.sql`: Adiciona constraint de unicidade `reviews_user_period_unique` em `reviews(user_id, period_start, period_end)` e `planning_user_date_unique` em `planning(user_id, entry_date)`.
3. `fase_10_1_habits_goal_id.sql`: Adiciona a coluna `goal_id` (text), a foreign key `habits_goal_id_fkey` para `goals(id)` e o índice `idx_habits_goal_id` na tabela `habits`.
4. `fase_10_2_habit_entries.sql`: Cria a tabela `public.habit_entries` (com `user_id`, `habit_id`, `entry_date`), ativa RLS com política `habit_entries_rls`, cria os índices e executa o backfill idempotente a partir de `habits.history`.

---

### Data Layer

#### [MODIFY] [repository.ts](file:///c:/Dev/Produtividade/src/data/repository.ts)
Reestruturação completa da função `saveUserData()`:
1. **Verificação estrita de Erros**:
   - Cada chamada Supabase (upsert/delete/select) terá a resposta desestruturada `{ error }`.
   - Se `error` for retornado, a função lançará uma exceção explicitamente com mensagem descritiva (ex: `throw new Error(\`[repository] Erro ao salvar goals: \${error.message}\`)`).
2. **Inversão da Ordem (Upsert Primeiro, Delete Depois)**:
   - Para cada entidade (`goals`, `tasks`, `subtasks`, `habits`, `habit_entries`, `planning`, `reviews`, `plans`, `notes`, `task_templates`):
     - **1º Passo**: Fazer `upsert` dos itens atuais no Supabase.
     - **2º Passo**: Executar o `delete` **apenas dos IDs que já não pertencem à lista ativa** do utilizador.
3. **Tratamento de Exceções**:
   - Garantir que qualquer falha interrompa a cadeia de sincronização e propague o erro para que a UI não exiba o estado falso "✓ Salvo", ativando o mecanismo de retry/notificação de erro.

---

## Verification Plan

### Automated Tests
- Execução de `npm run test` (se aplicável) e validação sintática via TypeScript com `npm run lint` ou `npx tsc --noEmit`.

### Manual Verification
1. **Verificação do Schema no Supabase**:
   - Executar SQL de verificação via MCP para confirmar a presença das colunas `tasks.completed_at`, `habits.goal_id`, da tabela `habit_entries` e das constraints de unicidade.
2. **Teste de Persistência Completa**:
   - Abrir a aplicação em `http://localhost:8080`.
   - Ir a **Configurações → Carregar Dados de Exemplo** (ou criar tarefas, metas e hábitos manualmente).
   - Recarregar a página (F5 / Ctrl+R) e verificar que todos os dados permanecem intactos.
3. **Inspeção de Logs**:
   - Confirmar no console do browser e nos logs do PostgREST que todas as chamadas retornam status `200` / `201` / `204` sem nenhum erro ou log de `[DIAGNÓSTICO]`.
