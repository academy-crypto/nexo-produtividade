/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/middleware/errorHandler.ts
 * 
 * Middleware global de tratamento de erros.
 * Garante que qualquer erro não tratado devolve JSON (nunca HTML).
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Middleware de erro global (4 parâmetros = Express reconhece como error handler).
 * Captura qualquer erro que escape de um handler async e devolve JSON 500.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[server] Erro não tratado numa rota:', err);

  // Se o response já foi enviado, não tenta enviar de novo
  if (res.headersSent) {
    return;
  }

  res.status(500).json({
    error: 'Erro interno do servidor.',
  });
}

/**
 * Wrapper para handlers async do Express 4.
 * Express 4 não reencaminha rejeições de handlers async para o middleware
 * de erro — uma promise rejeitada deixaria o pedido preso. Este wrapper
 * desvia qualquer rejeição para next(err), que chega ao errorHandler.
 */
export function asyncRoute(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}
