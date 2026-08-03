/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Category } from '../../types';

/** Status de salvamento do editor. */
export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

/** Filtro de vínculo da nota com tarefa/meta/anexo. */
export type FilterLinked = 'All' | 'withTask' | 'withGoal' | 'noLink' | 'withAttachment';

/** Critério de ordenação da lista de notas. */
export type SortBy = 'updatedAt' | 'createdAt' | 'title';

/** Tarefa pendente de revisão extraída pela IA. */
export interface PendingExtractedTask {
    title: string;
    priority: string;
    category: string;
    dueDate?: string;
    selected: boolean;
}

/** Conjunto de tarefas extraídas pendentes, com sourceNoteId para rastreabilidade. */
export interface PendingExtractedTasks {
    /** ID da nota da qual as tarefas foram extraídas (capturado no início da operação assíncrona). */
    sourceNoteId: string;
    tasks: PendingExtractedTask[];
}

/** Resumo pendente com sourceNoteId para evitar aplicação na nota errada. */
export interface PendingSummary {
    /** ID da nota da qual o resumo foi gerado (capturado no início da operação assíncrona). */
    sourceNoteId: string;
    /** Conteúdo do resumo gerado pela IA. */
    summary: string;
}

/** Modo de aplicação do resumo. */
export type SummaryMode = 'insert' | 'replace' | 'prepend';

/** Estado agrupado para o hook useNoteEditorState. */
export interface NoteEditorState {
    selectedNoteId: string | null;
    isEditing: boolean;
    isPreviewMode: boolean;
    title: string;
    content: string;
    linkedTaskId: string;
    linkedGoalId: string;
    noteCategory: Category | '';
    noteTags: string[];
    saveStatus: SaveStatus;
    /** Histórico local de conteúdo (Ctrl+Z / Ctrl+Y). */
    contentHistory: string[];
    historyIndex: number;
}

/** Estado agrupado para o hook useNoteAIActions. */
export interface NoteAIState {
    aiLoading: boolean;
    aiFeedback: string | null;
    pendingExtractedTasks: PendingExtractedTasks | null;
    pendingSummary: PendingSummary | null;
    contextualQuery: string;
    contextualAnswer: string | null;
    contextualLoading: boolean;
}

/** Estado agrupado para o hook useNoteAttachments. */
export interface NoteAttachmentState {
    isUploadingAttachment: boolean;
    downloadingAttachmentId: string | null;
    deletingAttachmentId: string | null;
    uploadFeedback: string | null;
}

/** Estado agrupado para o hook useNoteFilters. */
export interface NoteFiltersState {
    search: string;
    categoryFilter: Category | 'All';
    sortBy: SortBy;
    filterLinked: FilterLinked;
    showArchived: boolean;
    showTrash: boolean;
    showTemplateMenu: boolean;
    tagInput: string;
    deletingNoteId: string | null;
}

/** Função de callback para salvar conteúdo do editor. */
export type SaveContentFn = (content: string) => void;

/** Função de callback para salvar tags. */
export type SaveTagsFn = (tags: string[]) => void;
