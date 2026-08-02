/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card de vínculos: links para tarefa e meta, notas relacionadas navegáveis.
 */

import React from 'react';
import { Task, Goal, Note } from '../../types';

interface NoteLinksCardProps {
    linkedTaskId: string;
    onLinkedTaskChange: (id: string) => void;
    linkedGoalId: string;
    onLinkedGoalChange: (id: string) => void;
    tasks: Task[];
    goals: Goal[];
    relatedNotes: Note[];
    onSelectNote: (note: Note) => void;
}

export default function NoteLinksCard({
    linkedTaskId,
    onLinkedTaskChange,
    linkedGoalId,
    onLinkedGoalChange,
    tasks,
    goals,
    relatedNotes,
    onSelectNote,
}: NoteLinksCardProps) {
    return (
        <div className="space-y-2">
            <h4
                className="font-syne text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
            >
                Vínculos
            </h4>

            {/* Link para Tarefa */}
            <div>
                <label
                    className="text-[9px] font-mono"
                    style={{ color: 'var(--text-muted)' }}
                >
                    Tarefa
                </label>
                <select
                    value={linkedTaskId}
                    onChange={(e) => onLinkedTaskChange(e.target.value)}
                    className="notes-input w-full text-[10px] py-1 mt-0.5"
                    style={{ fontSize: '10px' }}
                >
                    <option value="">Nenhuma</option>
                    {tasks.filter(t => t.status !== 'completed').map(t => (
                        <option key={t.id} value={t.id}>
                            {t.title}
                        </option>
                    ))}
                </select>
            </div>

            {/* Link para Meta */}
            <div>
                <label
                    className="text-[9px] font-mono"
                    style={{ color: 'var(--text-muted)' }}
                >
                    Meta
                </label>
                <select
                    value={linkedGoalId}
                    onChange={(e) => onLinkedGoalChange(e.target.value)}
                    className="notes-input w-full text-[10px] py-1 mt-0.5"
                    style={{ fontSize: '10px' }}
                >
                    <option value="">Nenhuma</option>
                    {goals.filter(g => g.status !== 'completed' && g.status !== 'archived').map(g => (
                        <option key={g.id} value={g.id}>
                            {g.title}
                        </option>
                    ))}
                </select>
            </div>

            {/* Notas relacionadas (por vínculo compartilhado) */}
            {relatedNotes.length > 0 && (
                <div className="pt-1">
                    <p
                        className="text-[9px] font-mono mb-1"
                        style={{ color: 'var(--text-muted)' }}
                    >
                        Notas relacionadas ({relatedNotes.length})
                    </p>
                    <div className="space-y-0.5">
                        {relatedNotes.map(rn => (
                            <button
                                key={rn.id}
                                onClick={() => onSelectNote(rn)}
                                className="w-full text-left px-2 py-1 rounded text-[10px] hover:bg-white/5 transition-colors truncate"
                                style={{ color: 'var(--text-secondary)' }}
                                title={rn.title}
                            >
                                {rn.title || 'Sem Título'}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}