/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/ai/telemetry.ts
 * 
 * Observabilidade básica em memória (telemetria + feedback).
 * Move de server.ts sem alterações.
 * 
 * LIMITAÇÃO ASSUMIDA: reiniciar o servidor zera os contadores.
 * Isso é intencional — é telemetria agregada para decisões de modelo/limites,
 * não auditoria por usuário (que já existe no activity_log do client).
 */

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

export interface TelemetryRecord {
  provider: string;
  latencyMs: number;
  ok: boolean;
  ts: number;
}

export interface FeedbackRecord {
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
 * Fase 6.2 — observabilidade básica (em memória, por processo). Sem tabela de
 * banco: é telemetria agregada pra tomar decisão de modelo/limites, não dado
 * de auditoria por utilizador — o `activity_log` (client) já cobre isso.
 * Limitação assumida: reiniciar o servidor zera os contadores. Feedback de
 * resposta (👍/👎) fica retido com o mesmo ciclo de vida.
 */
export function recordTelemetry(provider: string, latencyMs: number, ok: boolean): void {
  telemetry.push({ provider: provider || 'unknown', latencyMs, ok, ts: Date.now() });
  if (telemetry.length > MAX_TELEMETRY) telemetry.shift();
}

export function recordFeedback(provider: string, rating: 'up' | 'down'): void {
  feedback.push({ provider, rating, ts: Date.now() });
  // Sem limit para feedback — assume volume baixo
}

export function getTelemetry(): readonly TelemetryRecord[] {
  return telemetry;
}

export function getFeedback(): readonly FeedbackRecord[] {
  return feedback;
}

/**
 * Estatísticas agregadas (útil para endpoints de health/metrics).
 */
export function getTelemetryStats() {
  const byProvider = new Map<string, { count: number; totalLatency: number; successes: number }>();

  for (const record of telemetry) {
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

