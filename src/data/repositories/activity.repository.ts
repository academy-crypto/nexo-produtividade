/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/activity.repository.ts
 *
 * Activity log repository for audit trail (Fase 3.1).
 * Handles read/write operations to the activity_log table.
 */

import { supabase } from '../../supabaseClient';
import type { ActivityLogEntry, ActivityEntityType, ActivityAction } from '../../types';

/**
 * Busca as últimas entradas do histórico, mais recentes primeiro.
 * `cursor` (ISO string opcional) = createdAt da última entrada já carregada,
 * ignora essa e carrega as próximas.
 * `limit` default 50 — paginação de página em página.
 */
export async function fetchActivityLog(
  userId: string,
  limit = 50,
  cursor?: string,
): Promise<ActivityLogEntry[]> {
  let query = supabase
    .from('activity_log')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (cursor) {
    query = query.lt('created_at', cursor);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[activity] fetchActivityLog error:', error);
    return [];
  }

  return (data || []).map(row => ({
    id: row.id,
    entityType: row.entity_type as ActivityEntityType,
    entityId: row.entity_id,
    entityTitle: row.entity_title,
    action: row.action as ActivityAction,
    details: row.details || undefined,
    createdAt: row.created_at,
  }));
}

/**
 * Grava uma entrada no histórico. É "fire-and-forget" por design — quem
 * chama não precisa aguardar nem tratar falha: uma linha de auditoria
 * perdida por erro de rede não pode travar a ação principal do usuário
 * (concluir uma tarefa não pode falhar por causa do log). Por isso não
 * lança erro, só regista no console se algo falhar.
 */
export async function logActivity(
  userId: string,
  entry: { 
    entityType: ActivityEntityType; 
    entityId: string; 
    entityTitle: string; 
    action: ActivityAction; 
    details?: string 
  }
): Promise<void> {
  const { error } = await supabase.from('activity_log').insert({
    user_id: userId,
    entity_type: entry.entityType,
    entity_id: entry.entityId,
    entity_title: entry.entityTitle,
    action: entry.action,
    details: entry.details || null,
  });

  if (error) {
    console.error('[activity] logActivity error:', error);
  }
}
