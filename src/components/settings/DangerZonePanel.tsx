/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertTriangle, RotateCcw, Eraser, LogOut, Trash2 } from 'lucide-react';
import { deleteAccount } from '../../data/repository';
import ConfirmDialog from '../ConfirmDialog';

interface DangerZonePanelProps {
  onClearAllData: () => void;
  onLoadExampleData: () => void;
  onLogout: () => void | Promise<void>;
}

export default function DangerZonePanel({
  onClearAllData,
  onLoadExampleData,
  onLogout,
}: DangerZonePanelProps) {
  const [showLoadExampleConfirm, setShowLoadExampleConfirm] = useState(false);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [loadExampleFeedback, setLoadExampleFeedback] = useState(false);
  const [clearAllFeedback, setClearAllFeedback] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleLoadExampleConfirmed = () => {
    setShowLoadExampleConfirm(false);
    onLoadExampleData();
    setLoadExampleFeedback(true);
    setTimeout(() => setLoadExampleFeedback(false), 2500);
  };

  const handleClearAllConfirmed = () => {
    setShowClearAllConfirm(false);
    onClearAllData();
    setClearAllFeedback(true);
    setTimeout(() => setClearAllFeedback(false), 2500);
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError(null);
    const result = await deleteAccount();
    setDeleteLoading(false);

    if (!result.success) {
      setDeleteError(result.error || 'Não foi possível excluir a conta.');
      return;
    }

    setShowDeleteConfirm(false);
    await onLogout();
  };

  return (
    <>
      <div className="bg-red-50/20 dark:bg-red-950/10 border border-red-100 dark:border-red-950/30 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500" />
          <h3 className="text-xs font-bold text-red-800 dark:text-red-400 uppercase tracking-wider font-sans">
            Zona de Risco
          </h3>
        </div>

        <div className="space-y-3">
          <p className="text-xs text-red-700/80 dark:text-red-300/80 leading-normal">
            Carregar dados de exemplo substitui tarefas, hábitos, planejamentos e metas pelo conteúdo de demonstração padrão. Limpar tudo apaga tudo e deixa o app vazio, sem repor exemplos.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              id="btn-load-example-data"
              onClick={() => setShowLoadExampleConfirm(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-red-200 dark:border-red-900/60 hover:bg-red-100/50 text-red-700 dark:text-red-400 font-semibold rounded-lg text-xs transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {loadExampleFeedback ? 'Exemplo Carregado!' : 'Carregar Dados de Exemplo'}
            </button>
            <button
              id="btn-clear-all-data"
              onClick={() => setShowClearAllConfirm(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-red-200 dark:border-red-900/60 hover:bg-red-100/50 text-red-700 dark:text-red-400 font-semibold rounded-lg text-xs transition-all cursor-pointer"
            >
              <Eraser className="w-4 h-4" />
              {clearAllFeedback ? 'Tudo Limpo!' : 'Limpar Tudo'}
            </button>
          </div>
        </div>

        <div className="h-px bg-red-100 dark:bg-red-950/40" />

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="inline-flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-xs hover:underline cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sair da Conta
          </button>

          <button
            onClick={() => { setDeleteError(null); setShowDeleteConfirm(true); }}
            className="inline-flex items-center gap-2 text-red-700 dark:text-red-400 font-semibold text-xs hover:underline cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Excluir Conta Permanentemente
          </button>
        </div>

        {deleteError && (
          <p className="text-xs text-red-600 dark:text-red-400">{deleteError}</p>
        )}
      </div>

      <ConfirmDialog
        open={showLoadExampleConfirm}
        variant="danger"
        title="Carregar dados de exemplo?"
        message="Isso substitui todas as tuas tarefas, metas e hábitos criados pelo conteúdo de demonstração padrão. Não afeta login, nome ou email."
        confirmLabel="Carregar exemplo"
        onCancel={() => setShowLoadExampleConfirm(false)}
        onConfirm={handleLoadExampleConfirmed}
      />

      <ConfirmDialog
        open={showClearAllConfirm}
        variant="danger"
        title="Limpar todos os dados?"
        message="Isso apaga permanentemente todas as tuas tarefas, metas, hábitos, notas e planejamentos, deixando o app vazio — sem repor dados de exemplo. Não afeta login, nome ou email."
        confirmLabel="Limpar tudo"
        typeToConfirm="LIMPAR"
        onCancel={() => setShowClearAllConfirm(false)}
        onConfirm={handleClearAllConfirmed}
      />

      <ConfirmDialog
        open={showLogoutConfirm}
        variant="danger"
        title="Sair da conta?"
        message="Vais precisar de fazer login novamente pra continuar de onde parou."
        confirmLabel="Sair"
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => { setShowLogoutConfirm(false); onLogout(); }}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        variant="danger"
        title="Excluir conta permanentemente"
        message="Isso apaga a tua conta, todas as tarefas, metas, hábitos, notas e anexos, sem período de graça. Não tem como desfazer."
        confirmLabel={deleteLoading ? 'Excluindo...' : 'Excluir definitivamente'}
        typeToConfirm="EXCLUIR"
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteAccount}
      />
    </>
  );
}
