# Walkthrough — Alinhamento de Schema Supabase & Refatoração do `saveUserData`

Foram corrigidos os problemas de sincronização silenciosa e perda de dados ao salvar o estado do utilizador no Supabase.

---

## 1. Migrations Aplicadas na Base de Dados de Produção (`fqzfizavmrduzsmhyjsj`)

1. **`fase_2_1_completed_at.sql`**:
   - Adicionada a coluna `completed_at` (timestamptz) à tabela `public.tasks`.
   - Criado o índice `idx_tasks_user_completed_at`.
2. **`fase_9_1_constraints_uniqueness.sql`** (corrigida sintaxe para bloco `DO $$` Postgres):
   - Efetuada deduplicação prévia de registos históricos.
   - Adicionada constraint de unicidade `reviews_user_period_unique` na tabela `reviews`.
   - Adicionada constraint de unicidade `planning_user_date_unique` na tabela `planning`.
3. **`fase_10_1_habits_goal_id.sql`**:
   - Adicionada a coluna `goal_id` à tabela `habits` com Foreign Key `habits_goal_id_fkey` para `goals(id)`.
   - Criado o índice `idx_habits_goal_id`.
4. **`fase_10_2_habit_entries.sql`**:
   - Criada a tabela `public.habit_entries` (`user_id`, `habit_id`, `entry_date`).
   - Ativado Row Level Security (RLS) com a política `habit_entries_rls`.
   - Executado o backfill idempotente a partir de `habits.history`.

---

## 2. Refatoração da Função `saveUserData` em `src/data/repository.ts`

- **Inversão da Ordem das Operações**: Os registos ativos são gravados primeiro (`UPSERT`), e a remoção dos itens excluídos (`DELETE`) ocorre **apenas após o sucesso do upsert**.
- **Captura e Tratamento de Erros**: Criada a função `handleErr` para cada chamada Supabase. Em caso de erro:
  1. É efetuado um `console.error` com o objeto completo retornado pelo Supabase (contendo `code`, `details`, `hint` e `message`).
  2. É lançada uma exceção (`throw new Error(...)`) para interromper a execução e evitar o feedback falso de "✓ Salvo".

---

## 3. Validação Realizada

- **Schema Check**: Confirmado via SQL que todas as colunas (`tasks.completed_at`, `habits.goal_id`), tabela (`habit_entries`) e constraints (`reviews_user_period_unique`, `planning_user_date_unique`) retornam `ok: true`.
- **Servidor Dev**: O projeto compila e executa sem erros em `http://localhost:8080`.
