/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseAdmin } from '../config/supabase';
import { runAutomationCycle } from './automation.service';
import { runDigestCycle, DIGEST_HOUR_UTC } from './notification.service';

export function startNotificationScheduler(): void {
  if (!supabaseAdmin) {
    console.warn('[notifications] SUPABASE_SERVICE_ROLE_KEY não configurada — scheduler de notificações desativado.');
    return;
  }

  setInterval(() => {
    runAutomationCycle().catch(e => console.error('[automation] Erro no ciclo de automação:', e));
    runDigestCycle().catch(e => console.error('[notifications] Erro no ciclo de digest:', e));
  }, 30 * 60 * 1000);

  console.log(`[scheduler] Automação + Digest diário ativos (janela: ${DIGEST_HOUR_UTC}h UTC).`);
}
