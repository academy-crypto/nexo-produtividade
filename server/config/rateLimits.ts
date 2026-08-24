/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/config/rateLimits.ts
 * 
 * Todos os rate limiters da aplicação, consolidados para auditoria fácil.
 */

import { rateLimit } from 'express-rate-limit';

/**
 * Limiter para endpoints de IA (chat, summarize, etc).
 * 30 requests por janela de 10 minutos.
 */
export const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a few minutes before trying again.' },
});

/**
 * Limiter para exclusão de conta.
 * Muito mais restritivo (ação destrutiva e irreversível).
 * 5 requests por hora.
 */
export const accountDeleteLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Aguarda um pouco antes de tentar de novo.' },
});

/**
 * Limiter para Google Calendar sync.
 * 600 requests por hora (permite sincronizações frequentes).
 *
 * O frontend sincroniza 1 evento por task + verifica status + guarda o
 * refresh_token no login — um reload é facilmente > 10 chamadas por IP.
 * 120/h era atingido com poucos relogins num app single-user (localhost),
 * gerando falsos 429. 600/h cobre holgadamente a rajada de arranque.
 */
export const calendarLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas sincronizações com o Calendar. Aguarda um pouco.' },
});
