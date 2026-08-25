/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Cabeçalho editorial: toggle edit/preview, undo/redo, 
 * SaveStatusBadge, botão excluir, input de título.
 */

import React from 'react';
import SaveStatusBadge from './SaveStatusBadge';
import type { SaveStatus } from './notesTypes';

interface NoteEditorHeaderProps {
    viewMode: 'view' | 'edit';
    isPreviewMode: boolean;
    onTogglePreview: () => void;
    onEnterEditMode: () => void;
    canUndo: boolean;
    onUndo: () => void;
    canRedo: boolean;
    onRedo: () => void;
    saveStatus: SaveStatus;
    title: string;
    onTitleChange: (value: string) => void;
    onDelete: () => void;
}

export default function NoteEditorHeader({
    viewMode,
    isPreviewMode,
    onTogglePreview,
    onEnterEditMode,
    canUndo,
    onUndo,
    canRedo,
    onRedo,
    saveStatus,
    title,
    onTitleChange,
    onDelete,
}: NoteEditorHeaderProps) {
    return (
        <div className="p-4 border-b notes-divider">
            {/* Barra de ferramentas */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    {/* Botão Editar (apenas no modo view) */}
                    {viewMode === 'view' && (
                        <button
                            onClick={onEnterEditMode}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors btn-primary-shine"
                        >
                            <span style={{ fontSize: '12px' }}>✏️</span>
                            <span>Editar</span>
                        </button>
                    )}

                    {/* Toggle Edit/Preview (apenas no modo edit) */}
                    {viewMode === 'edit' && (
                        <button
                            onClick={onTogglePreview}
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-semibold transition-colors"
                            style={{
                                backgroundColor: 'var(--bg-elevated)',
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--border-subtle)',
                            }}
                        >
                            {isPreviewMode ? (
                                <>
                                    <span style={{ fontSize: '11px' }}>✏️</span>
                                    <span>Editar</span>
                                </>
                            ) : (
                                <>
                                    <span style={{ fontSize: '11px' }}>👁️</span>
                                    <span>Preview</span>
                                </>
                            )}
                        </button>
                    )}

                    {/* Undo / Redo (apenas no modo edit) */}
                    {viewMode === 'edit' && (
                        <div className="flex items-center gap-0.5">
                            <button
                                onClick={onUndo}
                                disabled={!canUndo}
                                className="px-1.5 py-0.5 rounded text-[11px] disabled:opacity-30 hover:bg-white/5 transition-colors"
                                style={{ color: 'var(--text-muted)' }}
                                title="Desfazer (Ctrl+Z)"
                            >
                                ↩
                            </button>
                            <button
                                onClick={onRedo}
                                disabled={!canRedo}
                                className="px-1.5 py-0.5 rounded text-[11px] disabled:opacity-30 hover:bg-white/5 transition-colors"
                                style={{ color: 'var(--text-muted)' }}
                                title="Refazer (Ctrl+Y)"
                            >
                                ↪
                            </button>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    {/* Save status badge (apenas no modo edit) */}
                    {viewMode === 'edit' && <SaveStatusBadge status={saveStatus} />}

                    {/* Botão Excluir */}
                    <button
                        onClick={onDelete}
                        className="px-2 py-0.5 rounded text-[11px] font-semibold transition-colors hover:opacity-80"
                        style={{ color: 'var(--danger)', backgroundColor: 'rgba(239,107,107,0.1)', border: '1px solid rgba(239,107,107,0.2)' }}
                        title="Mover para lixeira"
                    >
                        Excluir
                    </button>
                </div>
            </div>

            {/* Input de título (editável apenas no modo edit) */}
            {viewMode === 'edit' ? (
                <input
                    type="text"
                    value={title}
                    onChange={(e) => onTitleChange(e.target.value)}
                    className="w-full bg-transparent border-none outline-none font-syne font-bold text-lg"
                    style={{ color: 'var(--text-primary)', letterSpacing: '-0.03em' }}
                    placeholder="Título da nota..."
                />
            ) : (
                <h1
                    className="w-full font-syne font-bold text-lg"
                    style={{ color: 'var(--text-primary)', letterSpacing: '-0.03em' }}
                >
                    {title || 'Sem Título'}
                </h1>
            )}
        </div>
    );
}