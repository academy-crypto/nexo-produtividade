/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Barra de filtros da coleção: chips de categoria, ordenação, filtro por vínculo.
 */

import React from 'react';
import { Category } from '../../types';
import { FilterLinked, SortBy } from './notesTypes';
import { NOTES_CATEGORIES } from './notesConstants';

interface NotesFiltersProps {
    categoryFilter: Category | 'All';
    onCategoryChange: (cat: Category | 'All') => void;
    sortBy: SortBy;
    onSortByChange: (sort: SortBy) => void;
    filterLinked: FilterLinked;
    onFilterLinkedChange: (filter: FilterLinked) => void;
}

export default function NotesFilters({
    categoryFilter,
    onCategoryChange,
    sortBy,
    onSortByChange,
    filterLinked,
    onFilterLinkedChange,
}: NotesFiltersProps) {
    return (
        <div className="px-3 py-2 border-b notes-divider space-y-1.5">
            {/* Categorias — chips */}
            <div className="flex flex-wrap gap-1">
                {NOTES_CATEGORIES.map(cat => (
                    <button
                        key={cat}
                        onClick={() => onCategoryChange(cat)}
                        className="px-2 py-0.5 rounded text-micro font-mono font-medium transition-colors"
                        style={{
                            backgroundColor: categoryFilter === cat ? 'var(--accent-soft)' : 'transparent',
                            color: categoryFilter === cat ? 'var(--accent-ink)' : 'var(--text-muted)',
                            border: `1px solid ${categoryFilter === cat ? 'color-mix(in srgb, var(--color-primary) 25%, transparent)' : 'transparent'}`,
                        }}
                    >
                        {cat === 'All' ? 'Todas' : cat}
                    </button>
                ))}
            </div>

            {/* Ordenação + Filtro vínculo */}
            <div className="flex items-center gap-2">
                <select aria-label="Ordenar notas"
                    value={sortBy}
                    onChange={(e) => onSortByChange(e.target.value as SortBy)}
                    className="notes-input text-micro py-1 px-2 flex-1"
                    style={{ fontSize: '12px' }}
                >
                    <option value="updatedAt">Mais recentes</option>
                    <option value="createdAt">Criação</option>
                    <option value="title">Título A-Z</option>
                </select>

                <select aria-label="Filtrar por vínculo"
                    value={filterLinked}
                    onChange={(e) => onFilterLinkedChange(e.target.value as FilterLinked)}
                    className="notes-input text-micro py-1 px-2 flex-1"
                    style={{ fontSize: '12px' }}
                >
                    <option value="All">Todos vínculos</option>
                    <option value="withTask">Com tarefa</option>
                    <option value="withGoal">Com meta</option>
                    <option value="noLink">Sem vínculo</option>
                    <option value="withAttachment">Com anexo</option>
                </select>
            </div>
        </div>
    );
}