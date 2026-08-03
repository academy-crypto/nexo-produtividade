/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/middleware/apiGuard.ts
 * 
 * Middleware de proteção de rotas de API.
 * Garante que qualquer /api/* não correspondido devolve JSON 404
 * (nunca o index.html do SPA, que provocaria erro de parsing JSON no frontend).
 */

import { Request, Response } from 'express';

/**
 * Middleware que captura qualquer rota /api/* não resolvida.
 * Deve ser aplicado DEPOIS de todas as rotas de API mas ANTES do handler de SPA.
 */
export function apiGuard(_req: Request, res: Response): void {
  res.status(404).json({
    error: 'Rota de API não encontrada.',
  });
}
