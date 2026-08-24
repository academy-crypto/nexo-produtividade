/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Coluna esquerda — coleção de notas.
 * Compõe NotesToolbar + NotesFilters + NoteList.
 */

import React from 'react';
import { Note, NoteTemplate } from '../../types';
import { Category } from '../../types';
import { FilterLinked, SortBy } from './notesTypes';
import NotesToolbar from './NotesToolbar';
import NotesFilters from './NotesFilters';
import NoteList from './NoteList';

interface NotesCollectionPaneProps {
    notes: Note[];
    filteredNotes: Note[];
    selectedNoteId: string | null;
    search: string;
    onSearchChange: (val: string) => void;
    showTrash: boolean;
    onToggleTrash: () => void;
    showTemplateMenu: boolean;
    onToggleTemplateMenu: () => void;
    templates: NoteTemplate[];
    onCreateNote: () => void;
    onCreateFromTemplate: (template: NoteTemplate) => void;
    categoryFilter: Category | 'All';
    onCategoryChange: (cat: Category | 'All') => void;
    sortBy: SortBy;
    onSortByChange: (sort: SortBy) => void;
    filterLinked: FilterLinked;
    onFilterLinkedChange: (filter: FilterLinked) => void;
    isEmpty: boolean;
    onSelectNote: (note: Note) => void;
}

export default function NotesCollectionPane(props: NotesCollectionPaneProps) {
    const {
        notes,
        filteredNotes,
        selectedNoteId,
        search,
        onSearchChange,
        showTrash,
        onToggleTrash,
        showTemplateMenu,
        onToggleTemplateMenu,
        templates,
        onCreateNote,
        onCreateFromTemplate,
        categoryFilter,
        onCategoryChange,
        sortBy,
        onSortByChange,
        filterLinked,
        onFilterLinkedChange,
        isEmpty,
        onSelectNote,
    } = props;

    return (
        <div className="md:col-span-3 border-r notes-divider overflow-hidden flex flex-col min-h-0">
            <NotesToolbar
                search={search}
                onSearchChange={onSearchChange}
                showTrash={showTrash}
                onToggleTrash={onToggleTrash}
                showTemplateMenu={showTemplateMenu}
                onToggleTemplateMenu={onToggleTemplateMenu}
                templates={templates}
                onCreateNote={onCreateNote}
                onCreateFromTemplate={onCreateFromTemplate}
            />
            <NotesFilters
                categoryFilter={categoryFilter}
                onCategoryChange={onCategoryChange}
                sortBy={sortBy}
                onSortByChange={onSortByChange}
                filterLinked={filterLinked}
                onFilterLinkedChange={onFilterLinkedChange}
            />
            <NoteList
                notes={notes}
                filteredNotes={filteredNotes}
                selectedNoteId={selectedNoteId}
                showTrash={showTrash}
                isEmpty={isEmpty}
                onSelectNote={onSelectNote}
                onCreateNote={onCreateNote}
            />
        </div>
    );
}