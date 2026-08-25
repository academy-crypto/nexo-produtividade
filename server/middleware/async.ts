/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/middleware/async.ts
 * 
 * Middleware para handlers assíncronos no Express.
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Express 4 não reencaminha rejeições de handlers async para o middleware de
 * erro — um fetch/Supabase a falhar no meio de uma rota deixaria o pedido
 * preso. Este wrapper desvia qualquer rejeição para next(err), que chega ao
 * middleware global de erro (JSON 5xx) em vez de travar a rota.
 * 
 * @param fn - Handler assíncrono
 * @returns Middleware wrapper que captura erros
 */
export function asyncRoute(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}
