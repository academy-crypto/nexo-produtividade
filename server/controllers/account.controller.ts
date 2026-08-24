/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response } from 'express';
import { deleteAccountService } from '../services/account.service';

export async function deleteAccountHandler(req: Request, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

    if (!token) {
      res.status(401).json({ error: 'Token de autenticação ausente.' });
      return;
    }

    const result = await deleteAccountService(token);
    if (!result.success) {
      res.status(result.status || 500).json({ error: result.error });
      return;
    }

    res.json({ success: true });
  } catch (error) {
    console.error('[account/delete] Erro inesperado:', error);
    res.status(500).json({ error: 'Erro inesperado ao excluir conta.' });
  }
}
