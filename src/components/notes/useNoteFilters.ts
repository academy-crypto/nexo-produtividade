/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hook de filtros e coleção.
 * Portado do NotesView.tsx original (Restrição 3).
 * Responsabilidades: busca, categoria, ordenação, filtros por vínculo,
 * lixeira, arquivamento, tags, soft-delete, restauração.
 */

import { useState, useMemo } from 'react';
import { Note, Category, Attachment } from '../../types';
import type { FilterLinked, SortBy } from './notesTypes';

interface UseNoteFiltersProps {
    notes: Note[];
    setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
    attachments: Attachment[];
    onDeleteNote: (id: string) => void | Promise<void>;
    onRestoreNote?: (id: string) => void;
}

export function useNoteFilters({
    notes,
    setNotes,
    attachments,
    onDeleteNote,
    onRestoreNote,
}: UseNoteFiltersProps) {
    // ── Estado ────────────────────────────────────────────────────
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
    const [sortBy, setSortBy] = useState<SortBy>('updatedAt');
    const [filterLinked, setFilterLinked] = useState<FilterLinked>('All');
    const [showArchived, setShowArchived] = useState(false);
    const [showTrash, setShowTrash] = useState(false);
    const [showTemplateMenu, setShowTemplateMenu] = useState(false);
    const [tagInput, setTagInput] = useState('');
    const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);

    // ── Filtragem ─────────────────────────────────────────────────
    const filteredNotes = useMemo(() => {
        let result = [...notes];

        // Lixeira vs notas ativas
        if (showTrash) {
            result = result.filter(n => n.isDeleted);
        } else {
            result = result.filter(n => !n.isDeleted && !n.archived);
        }

        // Archived (mostrar se toggle ativo)
        if (showArchived && !showTrash) {
            result = [...result, ...notes.filter(n => n.archived && !n.isDeleted)];
        }

        // Busca textual
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter(n =>
                n.title.toLowerCase().includes(q) ||
                n.content.toLowerCase().includes(q) ||
                (n.tags && n.tags.some(t => t.toLowerCase().includes(q))),
            );
        }

        // Categoria
        if (categoryFilter !== 'All') {
            result = result.filter(n => n.category === categoryFilter);
        }

        // Filtro por vínculo
        switch (filterLinked) {
            case 'withTask':
                result = result.filter(n => !!n.linkedTaskId);
                break;
            case 'withGoal':
                result = result.filter(n => !!n.linkedGoalId);
                break;
            case 'noLink':
                result = result.filter(n => !n.linkedTaskId && !n.linkedGoalId);
                break;
            case 'withAttachment':
                result = result.filter(n => attachments.some(a => a.linkedNoteId === n.id));
                break;
        }

        // Ordenação
        result.sort((a, b) => {
            if (a.pinned && !b.pinned) return -1;
            if (!a.pinned && b.pinned) return 1;
            if (showTrash) {
                return new Date(b.deletedAt || b.updatedAt).getTime() - new Date(a.deletedAt || a.updatedAt).getTime();
            }
            if (a.archived && !b.archived) return 1;
            if (!a.archived && b.archived) return -1;
            switch (sortBy) {
                case 'createdAt':
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                case 'title':
                    return a.title.localeCompare(b.title, 'pt-BR');
                case 'updatedAt':
                default:
                    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
            }
        });

        return result;
    }, [notes, search, categoryFilter, filterLinked, sortBy, showArchived, showTrash, attachments]);

    // ── Notas recentes para contexto de IA ────────────────────────
    const recentNotesSummary = useMemo(() => {
        const activeNotes = notes.filter(n => !n.isDeleted && !n.archived);
        const recent = activeNotes.slice(0, 10);
        return recent.map(n => ({
            id: n.id,
            title: n.title,
            updatedAt: n.updatedAt,
            hasLinks: !!(n.linkedTaskId || n.linkedGoalId),
        }));
    }, [notes]);

    // ── Handlers de soft-delete/restauração ───────────────────────
    const handleDelete = (id: string) => {
        setDeletingNoteId(id);
    };

    const confirmDelete = async () => {
        if (!deletingNoteId) return;
        const noteToDelete = notes.find(n => n.id === deletingNoteId);
        if (!noteToDelete) return;

        const now = new Date().toISOString();
        setNotes(prev => prev.map(n =>
            n.id === deletingNoteId ? { ...n, isDeleted: true, deletedAt: now } : n,
        ));
        setDeletingNoteId(null);
        return { deletedNoteId: deletingNoteId };
    };

    const handleRestore = (id: string) => {
        if (onRestoreNote) {
            onRestoreNote(id);
        }
        setNotes(prev => prev.map(n =>
            n.id === id ? { ...n, isDeleted: false, deletedAt: undefined } : n,
        ));
    };

    const handlePermanentDelete = (id: string) => {
        onDeleteNote(id);
    };

    // ── Handlers de tags ──────────────────────────────────────────
    const addTag = (currentTags: string[], saveTags: (tags: string[]) => void) => {
        const tag = tagInput.trim();
        if (!tag || currentTags.includes(tag)) {
            setTagInput('');
            return;
        }
        const newTags = [...currentTags, tag];
        setTagInput('');
        saveTags(newTags);
    };

    const removeTag = (tag: string, currentTags: string[], saveTags: (tags: string[]) => void) => {
        const newTags = currentTags.filter(t => t !== tag);
        saveTags(newTags);
    };

    return {
        // Estado
        search,
        setSearch,
        categoryFilter,
        setCategoryFilter,
        sortBy,
        setSortBy,
        filterLinked,
        setFilterLinked,
        showArchived,
        setShowArchived,
        showTrash,
        setShowTrash,
        showTemplateMenu,
        setShowTemplateMenu,
        tagInput,
        setTagInput,
        deletingNoteId,
        setDeletingNoteId,
        // Derivados
        filteredNotes,
        recentNotesSummary,
        // Handlers
        handleDelete,
        confirmDelete,
        handleRestore,
        handlePermanentDelete,
        addTag,
        removeTag,
    };
}