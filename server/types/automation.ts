/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/types/automation.ts
 * 
 * Tipos relacionados ao motor de automação.
 */

export interface AutomationRuleRow {
  id: string;
  user_id: string;
  name: string;
  enabled: boolean;
  trigger_type: string;
  trigger_days: number;
  action_type: string;
  action_value: string | null;
}

export type TriggerType = 'overdue' | 'stale_in_progress';
export type ActionType = 'raise_priority' | 'set_status' | 'reschedule';
