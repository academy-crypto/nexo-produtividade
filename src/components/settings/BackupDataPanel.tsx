/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Download, Upload, Check } from 'lucide-react';
import { todayLocalStr } from '../../data/dateUtils';
import { downloadFile } from '../../utils/downloadUtils';
import ConfirmDialog from '../ConfirmDialog';

interface BackupDataPanelProps {
  onExportData: () => string;
  onExportCSV: () => string;
  onImportData: (jsonData: string) => boolean;
}

export default function BackupDataPanel({
  onExportData,
  onExportCSV,
  onImportData,
}: BackupDataPanelProps) {
  const [importJson, setImportJson] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [showImportFeedback, setShowImportFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  const handleExport = () => {
    const dataStr = onExportData();
    const filename = `organizador_produtividade_backup_${todayLocalStr()}.json`;
    downloadFile(filename, dataStr, 'application/json');
  };

  const handleExportCSVClick = () => {
    const csvStr = onExportCSV();
    const filename = `organizador_produtividade_dados_${todayLocalStr()}.csv`;
    downloadFile(filename, csvStr, 'text/csv');
  };

  const handleImportSubmit = () => {
    if (!importJson.trim()) return;

    const ok = onImportData(importJson);
    if (ok) {
      setShowImportFeedback({ success: true, msg: 'Dados carregados e sincronizados com sucesso!' });
      setImportJson('');
      setImportFileName('');
    } else {
      setShowImportFeedback({ success: false, msg: 'Erro: JSON inválido ou incompatível.' });
    }

    setTimeout(() => setShowImportFeedback(null), 4000);
  };

  return (
    <div className="bg-surface border border-default rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-soft">
        <Download className="w-4 h-4 text-ink-soft" />
        <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
          Backup e Portabilidade de Dados
        </h3>
      </div>

      <p className="text-xs text-ink-muted leading-normal">
        Seus dados ficam sincronizados no Supabase, mas recomendamos baixar um backup periódico — o JSON permite restauração completa, o CSV é útil para abrir em planilhas.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          id="btn-export-backup"
          onClick={handleExport}
          className="btn btn-sm btn-secondary flex-1"
        >
          <Download className="w-4 h-4" />
          Exportar Backup (JSON)
        </button>
        <button
          id="btn-export-csv"
          onClick={handleExportCSVClick}
          className="btn btn-sm btn-secondary flex-1"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      <div className="space-y-2 pt-2 border-t border-soft">
        <label className="text-micro font-bold text-ink-muted font-mono uppercase block">
          Restaurar / Importar Dados via JSON
        </label>

        <div className="flex flex-col sm:flex-row gap-2">
          <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-canvas hover-bg-sunken border border-default rounded-lg text-xs text-ink font-semibold cursor-pointer">
            {importFileName ? (
              <>
                <Check className="w-3.5 h-3.5 text-success" /> {importFileName}
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" /> Selecionar ficheiro JSON
              </>
            )}
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  setImportJson(reader.result as string);
                  setImportFileName(file.name);
                  setShowImportConfirm(true);
                };
                reader.readAsText(file);
              }}
            />
          </label>
          {importJson && (
            <button
              type="button"
              onClick={() => {
                setImportJson('');
                setImportFileName('');
              }}
              className="btn btn-sm btn-secondary"
            >
              Limpar
            </button>
          )}
        </div>

        {importJson && !showImportConfirm && (
          <div className="text-micro text-ink-soft bg-canvas border border-default rounded-lg p-2 max-h-24 overflow-y-auto font-mono whitespace-pre-wrap">
            {importJson.length > 400 ? importJson.slice(0, 400) + '…' : importJson}
          </div>
        )}

        {showImportFeedback && (
          <div
            className={`p-2 rounded-lg text-xs ${
              showImportFeedback.success ? 'bg-success-soft text-success' : 'bg-error-soft text-error'
            }`}
          >
            {showImportFeedback.msg}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={showImportConfirm}
        variant="danger"
        title="Importar backup?"
        message={`Isto vai substituir todas as tuas tarefas, metas, hábitos, notas e planejamentos pelos dados do ficheiro "${importFileName}". Esta ação não pode ser desfeita.`}
        confirmLabel="Importar e Substituir"
        typeToConfirm="IMPORTAR"
        onCancel={() => {
          setShowImportConfirm(false);
          setImportJson('');
          setImportFileName('');
        }}
        onConfirm={() => {
          setShowImportConfirm(false);
          handleImportSubmit();
        }}
      />
    </div>
  );
}
