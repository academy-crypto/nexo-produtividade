/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lista de notas com agrupamentos visuais: Fixadas, Recentes e o restante.
 * Estados vazios tratados: lixeira vazia, coleção vazia, sem resultados de busca.
 */

import React from 'react';
import { Note } from '../../types';
import NoteListItem from './NoteListItem';

interface NoteListProps {
    notes: Note[];
    filteredNotes: Note[];
    selectedNoteId: string | null;
    showTrash: boolean;
    isEmpty: boolean;
    onSelectNote: (note: Note) => void;
    onCreateNote: () => void;
}

export default function NoteList({
    notes,
    filteredNotes,
    selectedNoteId,
    showTrash,
    isEmpty,
    onSelectNote,
    onCreateNote,
}: NoteListProps) {
    // Estado vazio
    if (filteredNotes.length === 0) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center min-h-0">
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                    {showTrash ? 'Lixeira vazia.' : isEmpty ? 'Nenhuma nota ainda.' : 'Nenhum resultado.'}
                </p>
                {isEmpty && !showTrash && (
                    <button
                        onClick={onCreateNote}
                        className="px-3 py-1.5 rounded-md text-xs font-semibold text-white btn-primary-shine"
                    >
                        Criar primeira nota
                    </button>
                )}
            </div>
        );
    }

    // Agrupamentos
    const pinnedNotes = filteredNotes.filter(n => n.pinned && !n.archived);
    const recentNotes = filteredNotes.filter(n => {
        if (n.pinned || n.archived) return false;
        const days = (Date.now() - new Date(n.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
        return days <= 7;
    });
    const otherNotes = filteredNotes.filter(n => !pinnedNotes.includes(n) && !recentNotes.includes(n));

    const sections: { title: string; items: Note[] }[] = [];
    if (pinnedNotes.length > 0) sections.push({ title: 'Fixadas', items: pinnedNotes });
    if (recentNotes.length > 0) sections.push({ title: 'Recentes', items: recentNotes });
    if (otherNotes.length > 0) sections.push({ title: 'Notas', items: otherNotes });

    return (
        <div className="flex-1 overflow-y-auto min-h-0">
            {sections.map((section, si) => (
                <div key={section.title}>
                    {/* Título da seção */}
                    {sections.length > 1 && (
                        <div className="px-3 pt-2 pb-1">
                            <p className="text-[11px] font-mono font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                                {section.title} ({section.items.length})
                            </p>
                        </div>
                    )}
                    {/* Itens */}
                    <div className={si < sections.length - 1 ? 'divide-y notes-divider border-b notes-divider' : 'divide-y notes-divider'}>
                        {section.items.map(note => (
                            <NoteListItem
                                key={note.id}
                                note={note}
                                isActive={selectedNoteId === note.id}
                                onSelect={onSelectNote}
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}