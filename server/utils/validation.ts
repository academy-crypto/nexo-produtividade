/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/utils/validation.ts
 * 
 * Validação de enums e valores estruturados.
 * Centraliza os Sets de valores válidos usados em vários lugares.
 */

// Task priorities (usado em extractors e onboarding)
export const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'critical']);

// Task/Goal categories (usado em extractors, onboarding, suggest-task)
export const VALID_CATEGORIES = new Set(['Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos']);

// Task statuses (usado em automação e extractors)
export const VALID_TASK_STATUSES = new Set(['todo', 'in_progress', 'completed', 'postponed']);

// Goal timeframes (usado em onboarding)
export const VALID_TIMEFRAMES = new Set(['short', 'medium', 'long']);

// Automation trigger types (usado em extractors e engine de automação)
export const VALID_TRIGGER_TYPES = new Set(['overdue', 'stale_in_progress']);

// Automation action types (usado em extractors e engine de automação)
export const VALID_AUTOMATION_ACTIONS = new Set(['raise_priority', 'set_status', 'reschedule']);

/**
 * Valida se um valor está num Set de valores válidos.
 * Retorna o valor se válido, ou o fallback se inválido.
 */
export function validateEnum<T>(
  value: unknown,
  validSet: Set<T>,
  fallback: T
): T {
  return validSet.has(value as T) ? (value as T) : fallback;
}
