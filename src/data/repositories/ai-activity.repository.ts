/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/ai-activity.repository.ts
 *
 * AI Activity log repository.
 * Handles logging and retrieval of AI assistant activity.
 * 
 * IMPORTANTE: Usa apenas localStorage (tabela ai_activity_log não existe no banco)
 */

import type { AIActivityItem } from '../../types';
import { lsGet, lsSet } from './preferences.repository';

export async function fetchAIActivityLog(userId: string): Promise<AIActivityItem[]> {
  return lsGet<AIActivityItem[]>(`ai_activity_${userId}`, []);
}

export async function logAIActivity(
  userId: string,
  activity: Omit<AIActivityItem, 'id' | 'createdAt' | 'userId'>
): Promise<void> {
  const item: AIActivityItem = {
    id: 'act_' + Math.random().toString(36).substring(2, 9),
    userId,
    ...activity,
    createdAt: new Date().toISOString(),
  };

  const existing = lsGet<AIActivityItem[]>(`ai_activity_${userId}`, []);
  lsSet(`ai_activity_${userId}`, [item, ...existing.slice(0, 49)]); // Limita a 50
}
