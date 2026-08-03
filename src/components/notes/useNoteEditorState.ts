/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hook de estado do editor de notas.
 * Portado do NotesView.tsx original (Restrição 3).
 * Responsabilidades: título, conteúdo, autosave, histórico de versões (undo/redo),
 * seleção de nota, vínculos, categoria, tags, pinned/archived.
 */

import { useState, useRef, useCallback } from 'react';
import { Note, Category } from '../../types';
import type { SaveStatus } from './notesTypes';

interface UseNoteEditorStateProps {
    notes: Note[];
    setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
}

export function useNoteEditorState({ notes, setNotes }: UseNoteEditorStateProps) {
    // ── Estado do editor ──────────────────────────────────────────
    const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [viewMode, setViewMode] = useState<'view' | 'edit'>('view'); // Modo de visualização ou edição
    const [isPreviewMode, setIsPreviewMode] = useState(false);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [linkedTaskId, setLinkedTaskId] = useState('');
    const [linkedGoalId, setLinkedGoalId] = useState('');
    const [noteCategory, setNoteCategory] = useState<Category | ''>('');
    const [noteTags, setNoteTags] = useState<string[]>([]);

    // P0 — Autosave status
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // P2 — Histórico de versões (snapshots locais)
    const [contentHistory, setContentHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);

    // ── Derivado ──────────────────────────────────────────────────
    const selectedNote = notes.find(n => n.id === selectedNoteId);

    // ── Handlers ──────────────────────────────────────────────────
    const handleSelectNote = useCallback((note: Note) => {
        setSelectedNoteId(note.id);
        setTitle(note.title);
        setContent(note.content);
        setLinkedTaskId(note.linkedTaskId || '');
        setLinkedGoalId(note.linkedGoalId || '');
        setNoteCategory(note.category || '');
        setNoteTags(note.tags || []);
        setIsEditing(true);
        setViewMode('view'); // Abrir sempre em modo visualização
        setIsPreviewMode(false);
        setSaveStatus('idle');
        setContentHistory([note.content]);
        setHistoryIndex(0);
    }, []);

    const handleCreateNote = useCallback((handlers?: { selectNote?: (note: Note) => void }) => {
        const now = new Date().toISOString();
        const newNote: Note = {
            id: 'note_' + Math.random().toString(36).substr(2, 9),
            title: 'Nova Anotação Sem Título',
            content: '',
            tags: [],
            pinned: false,
            archived: false,
            createdAt: now,
            updatedAt: now,
        };
        setNotes(prev => [newNote, ...prev]);
        if (handlers?.selectNote) {
            handlers.selectNote(newNote);
        } else {
            handleSelectNote(newNote);
        }
    }, [setNotes, handleSelectNote]);

    /** P0 — Autosave com debounce 800ms. */
    const handleSave = useCallback((overrides?: {
        title?: string;
        content?: string;
        linkedTaskId?: string;
        linkedGoalId?: string;
        category?: Category;
        tags?: string[];
        pinned?: boolean;
        archived?: boolean;
    }) => {
        if (!selectedNoteId) return;

        const nextTitle = overrides?.title !== undefined ? overrides.title : title;
        const nextContent = overrides?.content !== undefined ? overrides.content : content;
        const nextTaskId = overrides?.linkedTaskId !== undefined ? overrides.linkedTaskId : linkedTaskId;
        const nextGoalId = overrides?.linkedGoalId !== undefined ? overrides.linkedGoalId : linkedGoalId;
        const nextCategory = overrides?.category !== undefined ? overrides.category : noteCategory;
        const nextTags = overrides?.tags !== undefined ? overrides.tags : noteTags;

        setSaveStatus('saving');

        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
            setSaveStatus('saved');
            setTimeout(() => setSaveStatus('idle'), 2000);
        }, 800);

        setNotes(prev => prev.map(n => {
            if (n.id !== selectedNoteId) return n;
            return {
                ...n,
                title: nextTitle.trim() || 'Sem Título',
                content: nextContent,
                linkedTaskId: nextTaskId || undefined,
                linkedGoalId: nextGoalId || undefined,
                category: (nextCategory || undefined) as Category | undefined,
                tags: nextTags,
                pinned: overrides?.pinned !== undefined ? overrides.pinned : n.pinned,
                archived: overrides?.archived !== undefined ? overrides.archived : n.archived,
                updatedAt: new Date().toISOString(),
            };
        }));
    }, [selectedNoteId, title, content, linkedTaskId, linkedGoalId, noteCategory, noteTags, setNotes]);

    /** P2 — Snapshot de conteúdo para histórico local (Ctrl+Z / Ctrl+Y). */
    const pushHistory = useCallback((newContent: string) => {
        setContentHistory(prev => {
            const trimmed = prev.slice(0, historyIndex + 1);
            return [...trimmed, newContent];
        });
        setHistoryIndex(prev => prev + 1);
    }, [historyIndex]);

    const handleContentChange = useCallback((val: string) => {
        setContent(val);
        pushHistory(val);
        handleSave({ content: val });
    }, [pushHistory, handleSave]);

    const handleUndoContent = useCallback(() => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            setContent(contentHistory[newIndex]);
            handleSave({ content: contentHistory[newIndex] });
        }
    }, [historyIndex, contentHistory, handleSave]);

    const handleRedoContent = useCallback(() => {
        if (historyIndex < contentHistory.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            setContent(contentHistory[newIndex]);
            handleSave({ content: contentHistory[newIndex] });
        }
    }, [historyIndex, contentHistory, handleSave]);

    return {
        // Estado
        selectedNoteId,
        setSelectedNoteId,
        isEditing,
        setIsEditing,
        viewMode,
        setViewMode,
        isPreviewMode,
        setIsPreviewMode,
        title,
        setTitle,
        content,
        setContent,
        linkedTaskId,
        setLinkedTaskId,
        linkedGoalId,
        setLinkedGoalId,
        noteCategory,
        setNoteCategory,
        noteTags,
        setNoteTags,
        saveStatus,
        contentHistory,
        historyIndex,
        // Derivado
        selectedNote,
        // Handlers
        handleSelectNote,
        handleCreateNote,
        handleSave,
        handleContentChange,
        handleUndoContent,
        handleRedoContent,
    };
}