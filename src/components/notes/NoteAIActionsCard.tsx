/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card de ações de IA: extrair tarefas, resumir, busca contextual.
 * A lógica de revisão (pendingExtractedTasks, pendingSummary) é delegada ao AISuggestionReviewPanel.
 */

import React from 'react';

interface NoteAIActionsCardProps {
    hasAI: boolean;
    aiLoading: boolean;
    hasContent: boolean;
    canExtractTasks: boolean;
    onExtractTasks: () => void;
    onSummarize: () => void;
    aiFeedback: string | null;
    contextualQuery: string;
    onContextualQueryChange: (val: string) => void;
    onContextualSearch: () => void;
    contextualLoading: boolean;
    contextualAnswer: string | null;
    hasContextualSearch: boolean;
    // Slots para painéis de revisão
    reviewPanelSlot?: React.ReactNode;
}

export default function NoteAIActionsCard({
    hasAI,
    aiLoading,
    hasContent,
    canExtractTasks,
    onExtractTasks,
    onSummarize,
    aiFeedback,
    contextualQuery,
    onContextualQueryChange,
    onContextualSearch,
    contextualLoading,
    contextualAnswer,
    hasContextualSearch,
    reviewPanelSlot,
}: NoteAIActionsCardProps) {
    if (!hasAI) return null;

    return (
        <div className="space-y-2 pt-2 border-t notes-divider">
            <h4
                className="font-syne text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
            >
                Assistente IA
            </h4>

            {/* Botões de ação */}
            <div className="space-y-1.5">
                <button
                    onClick={onExtractTasks}
                    disabled={aiLoading || !hasContent || !canExtractTasks}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold disabled:opacity-40 transition-colors"
                    style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                        border: '1px solid rgba(99,102,241,0.2)',
                    }}
                    title="Extrai tarefas do texto da nota e permite revisão antes de criar"
                >
                    🧠 Extrair Tarefas
                </button>

                <button
                    onClick={onSummarize}
                    disabled={aiLoading || !hasContent}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold disabled:opacity-40 transition-colors"
                    style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                        border: '1px solid rgba(99,102,241,0.2)',
                    }}
                    title="Gera um resumo do conteúdo da nota"
                >
                    📄 Resumir Nota
                </button>
            </div>

            {/* Feedback IA */}
            {aiFeedback && (
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {aiFeedback}
                </p>
            )}

            {/* Painéis de revisão (slot) */}
            {reviewPanelSlot}

            {/* Busca contextual */}
            {hasContextualSearch && (
                <div className="space-y-1.5 pt-1 border-t notes-divider">
                    <div className="flex gap-1">
                        <input
                            type="text"
                            value={contextualQuery}
                            onChange={(e) => onContextualQueryChange(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    onContextualSearch();
                                }
                            }}
                            placeholder="Perguntar sobre esta nota..."
                            className="notes-input flex-1 text-[11px] py-1"
                            style={{ fontSize: '10px' }}
                        />
                        <button
                            onClick={onContextualSearch}
                            disabled={contextualLoading || !contextualQuery.trim()}
                            className="px-2 py-1 text-[11px] font-semibold text-white rounded disabled:opacity-40"
                            style={{ backgroundColor: 'var(--accent)' }}
                            title="Buscar informação contextual com IA"
                        >
                            →
                        </button>
                    </div>
                    {contextualAnswer && (
                        <div
                            className="rounded-lg p-2"
                            style={{ backgroundColor: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}
                        >
                            <p
                                className="text-[11px] whitespace-pre-wrap leading-relaxed"
                                style={{ color: 'var(--text-secondary)' }}
                            >
                                {contextualAnswer}
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}