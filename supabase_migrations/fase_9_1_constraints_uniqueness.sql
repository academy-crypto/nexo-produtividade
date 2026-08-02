-- =============================================================================
-- fase_9_1_constraints_uniqueness.sql
-- Adiciona constraints de unicidade às tabelas reviews e planning.
-- Corrige o risco E2: regras de negócio RN08/RN11 que só viviam no cliente.
--
-- IMPORTANTE: se a BD de produção já tiver duplicados nestas tabelas,
-- esta migration vai falhar. Limpar duplicados antes com:
--   DELETE FROM public.reviews
--   WHERE id NOT IN (
--     SELECT MIN(id) FROM public.reviews
--     GROUP BY user_id, period_start, period_end
--   );
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tabela: reviews
-- Garante que um utilizador não pode ter mais de uma revisão para o mesmo
-- período semanal (RN08). Sem isto, duas abas abertas ou um retry de rede
-- produzem duplicados que corrompem o histórico de revisões.
-- ---------------------------------------------------------------------------
-- ---------------------------------------------------------------------------
-- Tabela: reviews
-- Garante que um utilizador não pode ter mais de uma revisão para o mesmo
-- período semanal (RN08). Sem isto, duas abas abertas ou um retry de rede
-- produzem duplicados que corrompem o histórico de revisões.
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'reviews_user_period_unique') THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_user_period_unique
      UNIQUE (user_id, period_start, period_end);
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Tabela: planning
-- Garante um planeamento por utilizador por data (RN11 / E3 fix).
-- Trabalha em par com a remoção do DELETE histórico em repository.ts:
-- o upsert agora faz ON CONFLICT (user_id, entry_date) DO UPDATE.
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'planning_user_date_unique') THEN
    ALTER TABLE public.planning
      ADD CONSTRAINT planning_user_date_unique
      UNIQUE (user_id, entry_date);
  END IF;
END $$;
