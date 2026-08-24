/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Coluna central — editor de notas.
 * Compõe NoteEditorHeader + NoteEditorCanvas.
 * Trata o estado vazio (sem nota selecionada).
 */

import React from 'react';
import { Note } from '../../types';
import type { SaveStatus } from './notesTypes';
import NoteEditorHeader from './NoteEditorHeader';
import NoteEditorCanvas from './NoteEditorCanvas';

interface NoteEditorPaneProps {
    // Estado do editor
    isEditing: boolean;
    selectedNoteId: string | null;
    selectedNote: Note | undefined;
    viewMode: 'view' | 'edit';
    isPreviewMode: boolean;
    title: string;
    content: string;
    saveStatus: SaveStatus;
    canUndo: boolean;
    canRedo: boolean;
    // Handlers
    onTogglePreview: () => void;
    onEnterEditMode: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onTitleChange: (value: string) => void;
    onContentChange: (value: string) => void;
    onDelete: () => void;
    // Estado vazio
    isEmpty: boolean;
    onCreateNote: () => void;
}

export default function NoteEditorPane({
    isEditing,
    selectedNoteId,
    selectedNote,
    viewMode,
    isPreviewMode,
    title,
    content,
    saveStatus,
    canUndo,
    canRedo,
    onTogglePreview,
    onEnterEditMode,
    onUndo,
    onRedo,
    onTitleChange,
    onContentChange,
    onDelete,
    isEmpty,
    onCreateNote,
}: NoteEditorPaneProps) {
    // Editor ativo
    if (isEditing && selectedNoteId && selectedNote) {
        return (
            <div className="md:col-span-6 overflow-hidden flex flex-col min-h-0">
                <NoteEditorHeader
                    viewMode={viewMode}
                    isPreviewMode={isPreviewMode}
                    onTogglePreview={onTogglePreview}
                    onEnterEditMode={onEnterEditMode}
                    canUndo={canUndo}
                    onUndo={onUndo}
                    canRedo={canRedo}
                    onRedo={onRedo}
                    saveStatus={saveStatus}
                    title={title}
                    onTitleChange={onTitleChange}
                    onDelete={onDelete}
                />
                <NoteEditorCanvas
                    viewMode={viewMode}
                    isPreviewMode={isPreviewMode}
                    content={content}
                    onContentChange={onContentChange}
                />
            </div>
        );
    }

    // Estado vazio
    return (
        <div className="md:col-span-6 overflow-hidden flex flex-col min-h-0">
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                    style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}
                >
                    <span style={{ fontSize: '1.5rem' }}>📝</span>
                </div>
                <h3
                    className="font-syne font-semibold text-base mb-1.5"
                    style={{ color: 'var(--text-primary)' }}
                >
                    Editor de Notas
                </h3>
                <p className="text-sm max-w-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {isEmpty
                        ? 'Crie sua primeira nota para começar a documentar.'
                        : 'Selecione uma nota na coluna esquerda para editar.'}
                </p>
                {isEmpty && (
                    <button
                        onClick={onCreateNote}
                        className="mt-4 px-4 py-2 rounded-md text-sm font-semibold text-white btn-primary-shine"
                    >
                        Criar Nota
                    </button>
                )}
            </div>
        </div>
    );
}