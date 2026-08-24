/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/ai/telemetry.ts
 * 
 * Observabilidade em memória (telemetria + feedback).
 * RODADA 4: adicionado userId para escopo por usuário. StatsHandler filtra
 * por userId do token autenticado. Agregado global (userId null) permanece
 * interno — exposto apenas com feature de admin (futuro).
 * 
 * LIMITAÇÃO ASSUMIDA: reiniciar o servidor zera os contadores.
 * Isso é intencional — é telemetria agregada para decisões de modelo/limites,
 * não auditoria por usuário (que já existe no activity_log do client).
 */

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export interface TelemetryRecord {
  userId: string | null;
  provider: string;
  latencyMs: number;
  ok: boolean;
  ts: number;
}

export interface FeedbackRecord {
  userId: string | null;
  messageId: string;
  provider: string;
  rating: 'up' | 'down';
  ts: number;
}

// ---------------------------------------------------------------------------
// Storage em memória (por processo)
// ---------------------------------------------------------------------------

const MAX_TELEMETRY = 300;
const telemetry: TelemetryRecord[] = [];
const feedback: FeedbackRecord[] = [];

// ---------------------------------------------------------------------------
// Funções públicas
// ---------------------------------------------------------------------------

/**
 * Fase 6.2 — observabilidade básica (em memória, por processo).
 * Rodada 4: userId opcional (null para chamadas sem contexto de usuário,
 * ex.: internas que não passam pelo chatHandler).
 */
export function recordTelemetry(userId: string | null, provider: string, latencyMs: number, ok: boolean): void {
  telemetry.push({ userId, provider: provider || 'unknown', latencyMs, ok, ts: Date.now() });
  if (telemetry.length > MAX_TELEMETRY) telemetry.shift();
}

/**
 * Registra feedback de uma mensagem de IA.
 * Rodada 4: userId (do token) + messageId (obrigatórios).
 */
export function recordFeedback(userId: string, messageId: string, provider: string, rating: 'up' | 'down'): void {
  feedback.push({ userId, messageId, provider, rating, ts: Date.now() });
  // Sem limit para feedback — assume volume baixo
}

/**
 * Retorna registros de telemetria, filtrados por userId se fornecido.
 */
export function getTelemetry(userId?: string): readonly TelemetryRecord[] {
  if (userId) return telemetry.filter(r => r.userId === userId);
  return telemetry;
}

/**
 * Retorna registros de feedback, filtrados por userId se fornecido.
 */
export function getFeedback(userId?: string): readonly FeedbackRecord[] {
  if (userId) return feedback.filter(r => r.userId === userId);
  return feedback;
}

/**
 * Estatísticas agregadas (útil para endpoints de health/metrics).
 * Se userId for fornecido, agrega apenas os registros daquele usuário.
 */
export function getTelemetryStats(userId?: string) {
  const source = userId ? telemetry.filter(r => r.userId === userId) : telemetry;
  const byProvider = new Map<string, { count: number; totalLatency: number; successes: number }>();

  for (const record of source) {
    const key = record.provider;
    const existing = byProvider.get(key) || { count: 0, totalLatency: 0, successes: 0 };
    existing.count++;
    existing.totalLatency += record.latencyMs;
    if (record.ok) existing.successes += 1;
    byProvider.set(key, existing);
  }

  const stats: Record<string, { count: number; avgLatency: number; successRate: number }> = {};
  for (const [provider, data] of byProvider) {
    stats[provider] = {
      count: data.count,
      avgLatency: data.count > 0 ? Math.round(data.totalLatency / data.count) : 0,
      successRate: data.count > 0 ? Math.round((data.successes / data.count) * 100) / 100 : 0,
    };
  }

  return stats;
}