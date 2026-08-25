/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Item individual da lista de notas.
 * Densidade alta, legível, com indicadores visuais para ativo, pinned e vínculos.
 */

import React from 'react';
import { Note } from '../../types';

interface NoteListItemProps {
    note: Note;
    isActive: boolean;
    onSelect: (note: Note) => void;
}

export default function NoteListItem({ note, isActive, onSelect }: NoteListItemProps) {
    return (
        <button
            onClick={() => onSelect(note)}
            className="w-full text-left px-3 py-2.5 transition-colors hover:bg-white/5"
            style={{
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
            }}
        >
            <div className="flex items-start gap-2 min-w-0">
                {/* Pin indicator */}
                {note.pinned && (
                    <span className="text-[11px] shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} title="Fixada">
                        ★
                    </span>
                )}

                <div className="min-w-0 flex-1">
                    {/* Título */}
                    <p
                        className="text-xs font-medium truncate"
                        style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                    >
                        {note.title || 'Sem Título'}
                    </p>

                    {/* Linha de metadados */}
                    <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                        {/* Categoria */}
                        {note.category && (
                            <span className="notes-chip text-[11px]">{note.category}</span>
                        )}

                        {/* Indicador de vínculo com tarefa */}
                        {note.linkedTaskId && (
                            <span
                                className="text-[11px] font-mono shrink-0"
                                style={{ color: 'var(--info)' }}
                                title="Vinculada a uma tarefa"
                            >
                                ↗ tarefa
                            </span>
                        )}

                        {/* Indicador de vínculo com meta */}
                        {note.linkedGoalId && (
                            <span
                                className="text-[11px] font-mono shrink-0"
                                style={{ color: 'var(--success)' }}
                                title="Vinculada a uma meta"
                            >
                                ↗ meta
                            </span>
                        )}

                        {/* Indicador de anexo (calculado externamente via prop, se necessário) */}
                        {note.archived && (
                            <span
                                className="text-[11px] font-mono shrink-0"
                                style={{ color: 'var(--text-muted)' }}
                            >
                                arquivada
                            </span>
                        )}

                        {/* Data de atualização (sempre à direita) */}
                        <span
                            className="text-[11px] font-mono ml-auto shrink-0"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            {new Date(note.updatedAt).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                            })}
                        </span>
                    </div>

                    {/* Preview do conteúdo (primeiras ~60 chars) */}
                    {note.content && (
                        <p
                            className="text-[11px] truncate mt-0.5 leading-relaxed"
                            style={{ color: 'var(--text-muted)' }}
                        >
                            {note.content.replace(/[#*`\n]/g, ' ').substring(0, 60)}
                        </p>
                    )}
                </div>
            </div>
        </button>
    );
}