/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shell do módulo Notas e Documentos.
 * Layout de 3 colunas (coleção | editor | contexto).
 * Conecta os 4 hooks de domínio e distribui para subcomponentes.
 */

import React, { useMemo } from 'react';
import { Note, Task, Goal, Attachment, AISettings, NoteTemplate, Category } from '../../types';
import { useNoteEditorState } from './useNoteEditorState';
import { useNoteAIActions } from './useNoteAIActions';
import { useNoteAttachments } from './useNoteAttachments';
import { useNoteFilters } from './useNoteFilters';

import NotesCollectionPane from './NotesCollectionPane';
import NoteEditorPane from './NoteEditorPane';
import NoteMetadataCard from './NoteMetadataCard';
import NoteLinksCard from './NoteLinksCard';
import NoteAIActionsCard from './NoteAIActionsCard';
import NoteAttachmentsCard from './NoteAttachmentsCard';
import AISuggestionReviewPanel from './AISuggestionReviewPanel';

// ══════════════════════════════════════════════════════════════════
// Props — idênticas a NotesViewProps (Restrição 2)
// ══════════════════════════════════════════════════════════════════

interface NotesShellProps {
    notes: Note[];
    setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
    tasks: Task[];
    goals: Goal[];
    attachments: Attachment[];
    onUploadAttachment: (file: File, linked: { taskId?: string; noteId?: string }) => Promise<Attachment | null | undefined>;
    onDeleteAttachment: (attachment: Attachment) => Promise<boolean | undefined>;
    onDeleteNote: (id: string) => void | Promise<void>;
    onRestoreNote?: (id: string) => void;
    onCreateTaskWithSource?: (task: { title: string; priority: string; category: string; dueDate?: string; sourceNoteId: string }) => void;
    onAIContextualSearch?: (query: string, noteId: string) => Promise<string | null>;
    aiSettings?: AISettings;
    onCreateTaskViaAI?: (task: { title: string; priority: string; category: string; dueDate?: string }) => void;
    noteTemplates?: NoteTemplate[];
}

// ══════════════════════════════════════════════════════════════════
// Componente
// ══════════════════════════════════════════════════════════════════

export default function NotesShell(props: NotesShellProps) {
    const {
        notes,
        setNotes,
        tasks,
        goals,
        attachments,
        onUploadAttachment,
        onDeleteAttachment,
        onDeleteNote,
        onRestoreNote,
        onCreateTaskWithSource,
        onAIContextualSearch,
        aiSettings,
        onCreateTaskViaAI,
        noteTemplates,
    } = props;

    // ── Hooks ──────────────────────────────────────────────────────
    const editor = useNoteEditorState({ notes, setNotes });
    const ai = useNoteAIActions({
        notes,
        setNotes,
        aiSettings,
        onCreateTaskViaAI,
        onCreateTaskWithSource,
        onAIContextualSearch,
        noteTemplates,
    });
    const att = useNoteAttachments({ onUploadAttachment, onDeleteAttachment });
    const filters = useNoteFilters({
        notes,
        setNotes,
        attachments,
        onDeleteNote,
        onRestoreNote,
    });

    // ── Derivados ──────────────────────────────────────────────────
    const selectedNote = editor.selectedNote;

    const relatedNotes = useMemo(() => {
        if (!selectedNote) return [];
        return notes.filter(n =>
            n.id !== selectedNote.id &&
            !n.isDeleted &&
            ((selectedNote.linkedTaskId && n.linkedTaskId === selectedNote.linkedTaskId) ||
                (selectedNote.linkedGoalId && n.linkedGoalId === selectedNote.linkedGoalId)),
        );
    }, [notes, selectedNote]);

    const linkedTask = useMemo(
        () => (selectedNote?.linkedTaskId ? tasks.find(t => t.id === selectedNote.linkedTaskId) : undefined),
        [tasks, selectedNote],
    );

    const linkedGoal = useMemo(
        () => (selectedNote?.linkedGoalId ? goals.find(g => g.id === selectedNote.linkedGoalId) : undefined),
        [goals, selectedNote],
    );

    const noteAttachments = useMemo(
        () => (selectedNote ? attachments.filter(a => a.linkedNoteId === selectedNote.id) : []),
        [attachments, selectedNote],
    );

    // ── Handlers compostos ─────────────────────────────────────────
    const handleSelectNote = (note: Note) => {
        editor.handleSelectNote(note);
    };

    const handleCreateNote = () => {
        editor.handleCreateNote({ selectNote: handleSelectNote });
    };

    const handleCreateFromTemplate = (template: NoteTemplate) => {
        ai.handleCreateFromTemplate(template, handleSelectNote);
        filters.setShowTemplateMenu(false);
    };

    // ════════════════════════════════════════════════════════════════
    // RENDER
    // ════════════════════════════════════════════════════════════════

    // Estado vazio inicial (sem nota selecionada e coleção vazia)
    const isEmpty = notes.length === 0 && !editor.selectedNoteId;

    // Responsividade mobile: toggle de visibilidade das colunas
    const [showCollectionMobile, setShowCollectionMobile] = React.useState(true);
    const [showContextMobile, setShowContextMobile] = React.useState(false);

    return (
        <div className="notes-shell h-full min-h-0">
            {/* Barra de navegação mobile (apenas < md) */}
            <div className="flex md:hidden items-center border-b notes-divider px-3 py-2 gap-2">
                <button
                    onClick={() => { setShowCollectionMobile(!showCollectionMobile); if (!showCollectionMobile) setShowContextMobile(false); }}
                    className="flex-1 px-3 py-1.5 rounded text-micro font-semibold transition-colors"
                    style={{
                        backgroundColor: showCollectionMobile ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                        color: showCollectionMobile ? 'var(--accent-ink)' : 'var(--text-muted)',
                        border: `1px solid ${showCollectionMobile ? 'color-mix(in srgb, var(--color-primary) 25%, transparent)' : 'var(--border-subtle)'}`,
                    }}
                >
                    📚 Coleção
                </button>
                <button
                    onClick={() => { setShowContextMobile(!showContextMobile); if (!showContextMobile) setShowCollectionMobile(false); }}
                    className="flex-1 px-3 py-1.5 rounded text-micro font-semibold transition-colors"
                    style={{
                        backgroundColor: showContextMobile ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                        color: showContextMobile ? 'var(--accent-ink)' : 'var(--text-muted)',
                        border: `1px solid ${showContextMobile ? 'color-mix(in srgb, var(--color-primary) 25%, transparent)' : 'var(--border-subtle)'}`,
                    }}
                >
                    📋 Contexto
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-0 h-full min-h-0">
                {/* COLUNA 1 — Coleção (3 colunas) */}
                <div className={`md:col-span-3 ${showCollectionMobile ? 'block' : 'hidden'} md:block`}>
                    <NotesCollectionPane
                        notes={notes}
                        filteredNotes={filters.filteredNotes}
                        selectedNoteId={editor.selectedNoteId}
                        search={filters.search}
                        onSearchChange={filters.setSearch}
                        showTrash={filters.showTrash}
                        onToggleTrash={() => { filters.setShowTrash(!filters.showTrash); filters.setShowArchived(false); }}
                        showTemplateMenu={filters.showTemplateMenu}
                        onToggleTemplateMenu={() => filters.setShowTemplateMenu(!filters.showTemplateMenu)}
                        templates={ai.templates}
                        onCreateNote={handleCreateNote}
                        onCreateFromTemplate={handleCreateFromTemplate}
                        categoryFilter={filters.categoryFilter}
                        onCategoryChange={filters.setCategoryFilter}
                        sortBy={filters.sortBy}
                        onSortByChange={filters.setSortBy}
                        filterLinked={filters.filterLinked}
                        onFilterLinkedChange={filters.setFilterLinked}
                        isEmpty={isEmpty}
                        onSelectNote={handleSelectNote}
                    />
                </div>

                {/* COLUNA 2 — Editor (6 colunas) */}
                <NoteEditorPane
                    isEditing={editor.isEditing}
                    selectedNoteId={editor.selectedNoteId}
                    selectedNote={selectedNote}
                    viewMode={editor.viewMode}
                    isPreviewMode={editor.isPreviewMode}
                    title={editor.title}
                    content={editor.content}
                    saveStatus={editor.saveStatus}
                    canUndo={editor.historyIndex > 0}
                    canRedo={editor.historyIndex < editor.contentHistory.length - 1}
                    onTogglePreview={() => editor.setIsPreviewMode(!editor.isPreviewMode)}
                    onEnterEditMode={() => editor.setViewMode('edit')}
                    onUndo={editor.handleUndoContent}
                    onRedo={editor.handleRedoContent}
                    onTitleChange={(val) => { editor.setTitle(val); editor.handleSave({ title: val }); }}
                    onContentChange={editor.handleContentChange}
                    onDelete={() => filters.handleDelete(editor.selectedNoteId!)}
                    isEmpty={isEmpty}
                    onCreateNote={handleCreateNote}
                />

                {/* COLUNA 3 — Contexto (3 colunas) */}
                <div className={`md:col-span-3 border-l notes-divider overflow-y-auto min-h-0 ${showContextMobile ? 'block' : 'hidden'} md:block`}>
                    {editor.isEditing && selectedNote ? (
                        <div className="p-3 space-y-4">
                            {/* Metadados sempre visíveis, mas editáveis apenas em modo edit */}
                            <NoteMetadataCard
                                createdAt={selectedNote.createdAt}
                                updatedAt={selectedNote.updatedAt}
                                noteCategory={editor.noteCategory as Category | ''}
                                onCategoryChange={editor.viewMode === 'edit' ? (val) => {
                                    editor.setNoteCategory(val);
                                    editor.handleSave({ category: val as Category });
                                } : undefined}
                                noteTags={editor.noteTags}
                                tagInput={filters.tagInput}
                                onTagInputChange={editor.viewMode === 'edit' ? filters.setTagInput : undefined}
                                onAddTag={editor.viewMode === 'edit' ? () => filters.addTag(editor.noteTags, (newTags) => {
                                    editor.setNoteTags(newTags);
                                    editor.handleSave({ tags: newTags });
                                }) : undefined}
                                onRemoveTag={editor.viewMode === 'edit' ? (tag) => filters.removeTag(tag, editor.noteTags, (newTags) => {
                                    editor.setNoteTags(newTags);
                                    editor.handleSave({ tags: newTags });
                                }) : undefined}
                                readOnly={editor.viewMode === 'view'}
                            />
                            <NoteLinksCard
                                linkedTaskId={editor.linkedTaskId}
                                onLinkedTaskChange={editor.viewMode === 'edit' ? (id) => { editor.setLinkedTaskId(id); editor.handleSave({ linkedTaskId: id }); } : undefined}
                                linkedGoalId={editor.linkedGoalId}
                                onLinkedGoalChange={editor.viewMode === 'edit' ? (id) => { editor.setLinkedGoalId(id); editor.handleSave({ linkedGoalId: id }); } : undefined}
                                tasks={tasks}
                                goals={goals}
                                relatedNotes={relatedNotes}
                                onSelectNote={handleSelectNote}
                                readOnly={editor.viewMode === 'view'}
                            />
                            
                            {/* Ações de IA e anexos apenas no modo edit */}
                            {editor.viewMode === 'edit' && (
                                <>
                                    {aiSettings && !selectedNote.isDeleted && (
                                        <NoteAIActionsCard
                                            hasAI={true}
                                            aiLoading={ai.aiLoading}
                                            hasContent={!!editor.content.trim()}
                                            canExtractTasks={!!onCreateTaskViaAI}
                                            onExtractTasks={() => ai.handleAIExtractTasks(editor.selectedNoteId, editor.content, editor.noteCategory || '')}
                                            onSummarize={() => ai.handleAISummarize(editor.selectedNoteId, editor.content)}
                                            aiFeedback={ai.aiFeedback}
                                            contextualQuery={ai.contextualQuery}
                                            onContextualQueryChange={ai.setContextualQuery}
                                            onContextualSearch={() => ai.handleContextualSearch(editor.selectedNoteId)}
                                            contextualLoading={ai.contextualLoading}
                                            contextualAnswer={ai.contextualAnswer}
                                            hasContextualSearch={!!onAIContextualSearch}
                                            reviewPanelSlot={
                                                <AISuggestionReviewPanel
                                                    pendingExtractedTasks={ai.pendingExtractedTasks}
                                                    onToggleTaskSelection={(i) => {
                                                        if (ai.pendingExtractedTasks) {
                                                            const updated = {
                                                                ...ai.pendingExtractedTasks,
                                                                tasks: ai.pendingExtractedTasks.tasks.map((pt, pi) =>
                                                                    pi === i ? { ...pt, selected: !pt.selected } : pt
                                                                ),
                                                            };
                                                            ai.setPendingExtractedTasks(updated);
                                                        }
                                                    }}
                                                    onConfirmExtractedTasks={() => ai.confirmExtractedTasks(editor.selectedNoteId)}
                                                    onCancelExtractedTasks={ai.cancelExtractedTasks}
                                                    pendingSummary={ai.pendingSummary}
                                                    onApplySummary={(mode) =>
                                                        ai.applySummary(mode, editor.selectedNoteId, editor.content, (newContent) => {
                                                            editor.setContent(newContent);
                                                            editor.handleSave({ content: newContent });
                                                        })
                                                    }
                                                    onCopySummary={ai.copySummary}
                                                    onDiscardSummary={ai.discardSummary}
                                                />
                                            }
                                        />
                                    )}
                                    <NoteAttachmentsCard
                                        attachments={noteAttachments}
                                        isUploading={att.isUploadingAttachment}
                                        downloadingId={att.downloadingAttachmentId}
                                        uploadFeedback={att.uploadFeedback}
                                        onDownload={att.handleDownloadAttachment}
                                        onDeleteConfirm={att.handleDeleteAttachmentConfirm}
                                        onFileSelected={(e) => att.handleFileSelected(e, editor.selectedNoteId)}
                                        formatFileSize={att.formatFileSize}
                                    />
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center p-6 text-center h-full">
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {editor.selectedNoteId
                                    ? 'Selecione uma nota para ver o contexto.'
                                    : 'O painel contextual mostra metadados, vínculos e ações da nota selecionada.'}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
