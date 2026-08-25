/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Painel de revisão de sugestões da IA.
 * Dois modos: tarefas extraídas (com checkboxes de seleção) e
 * resumo gerado (com opções Inserir/Substituir/Copiar/Descartar).
 *
 * Portado do fluxo original do NotesView.tsx (Restrição 3).
 */

import React from 'react';
import type { PendingExtractedTasks, PendingSummary } from './notesTypes';

interface AISuggestionReviewPanelProps {
    // Tarefas extraídas
    pendingExtractedTasks: PendingExtractedTasks | null;
    onToggleTaskSelection: (index: number) => void;
    onConfirmExtractedTasks: () => void;
    onCancelExtractedTasks: () => void;

    // Resumo
    pendingSummary: PendingSummary | null;
    onApplySummary: (mode: 'insert' | 'replace') => void;
    onCopySummary: () => void;
    onDiscardSummary: () => void;
}

export default function AISuggestionReviewPanel({
    pendingExtractedTasks,
    onToggleTaskSelection,
    onConfirmExtractedTasks,
    onCancelExtractedTasks,
    pendingSummary,
    onApplySummary,
    onCopySummary,
    onDiscardSummary,
}: AISuggestionReviewPanelProps) {
    return (
        <>
            {/* ══════════════════════════════════════════════════════════════ */}
            {/* Painel de revisão de tarefas extraídas                        */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {pendingExtractedTasks && (
                <div
                    className="rounded-lg p-2 space-y-1.5"
                    style={{
                        backgroundColor: 'var(--accent-soft)',
                        border: '1px solid rgba(99,102,241,0.2)',
                    }}
                >
                    <p
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--accent)' }}
                    >
                        Tarefas extraídas — revise antes de criar:
                    </p>

                    <div className="space-y-1 max-h-[200px] overflow-y-auto">
                        {pendingExtractedTasks.tasks.map((t, i) => (
                            <label
                                key={i}
                                className="flex items-start gap-1.5 text-[11px] cursor-pointer"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                <input
                                    type="checkbox"
                                    checked={t.selected}
                                    onChange={() => onToggleTaskSelection(i)}
                                    className="mt-0.5 accent-[var(--accent)]"
                                />
                                <span className="leading-relaxed">{t.title}</span>
                            </label>
                        ))}
                    </div>

                    <div className="flex gap-1.5 pt-1">
                        <button
                            onClick={onConfirmExtractedTasks}
                            className="px-2 py-0.5 text-[11px] font-semibold text-white rounded transition-colors hover:opacity-90"
                            style={{ backgroundColor: 'var(--accent)' }}
                        >
                            Criar selecionadas
                        </button>
                        <button
                            onClick={onCancelExtractedTasks}
                            className="px-2 py-0.5 text-[11px] font-semibold rounded transition-colors hover:bg-white/5"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* Painel de revisão de resumo                                   */}
            {/* ══════════════════════════════════════════════════════════════ */}
            {pendingSummary && (
                <div
                    className="rounded-lg p-2 space-y-1.5"
                    style={{
                        backgroundColor: 'rgba(99,102,241,0.08)',
                        border: '1px solid rgba(99,102,241,0.2)',
                    }}
                >
                    <p
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--accent)' }}
                    >
                        Resumo gerado — escolha como aplicar:
                    </p>

                    <p
                        className="text-[11px] max-h-[100px] overflow-y-auto leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        {pendingSummary.summary}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-1">
                        <button
                            onClick={() => onApplySummary('insert')}
                            className="px-2 py-0.5 text-[11px] font-semibold text-white rounded transition-colors hover:opacity-90"
                            style={{ backgroundColor: 'var(--accent)' }}
                            title="Insere o resumo no topo da nota"
                        >
                            Inserir
                        </button>
                        <button
                            onClick={() => onApplySummary('replace')}
                            className="px-2 py-0.5 text-[11px] font-semibold text-white rounded transition-colors hover:opacity-90"
                            style={{ backgroundColor: 'var(--accent)' }}
                            title="Substitui todo o conteúdo pelo resumo"
                        >
                            Substituir
                        </button>
                        <button
                            onClick={onCopySummary}
                            className="px-2 py-0.5 text-[11px] font-semibold rounded transition-colors hover:bg-white/5"
                            style={{
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--border-subtle)',
                            }}
                            title="Copia o resumo para a área de transferência"
                        >
                            Copiar
                        </button>
                        <button
                            onClick={onDiscardSummary}
                            className="px-2 py-0.5 text-[11px] font-semibold rounded transition-colors hover:bg-white/5"
                            style={{ color: 'var(--text-muted)' }}
                            title="Descarta o resumo sem aplicar"
                        >
                            Descartar
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}