/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Card de metadados: datas de criação/atualização, categoria, tags.
 */

import React from 'react';
import { Category } from '../../types';
import { NOTES_CATEGORIES } from './notesConstants';

interface NoteMetadataCardProps {
    createdAt: string;
    updatedAt: string;
    noteCategory: Category | '';
    onCategoryChange?: (val: Category | '') => void;
    noteTags: string[];
    tagInput: string;
    onTagInputChange?: (val: string) => void;
    onAddTag?: () => void;
    onRemoveTag?: (tag: string) => void;
    readOnly?: boolean;
}

export default function NoteMetadataCard({
    createdAt,
    updatedAt,
    noteCategory,
    onCategoryChange,
    noteTags,
    tagInput,
    onTagInputChange,
    onAddTag,
    onRemoveTag,
    readOnly = false,
}: NoteMetadataCardProps) {
    return (
        <div className="space-y-2">
            <h4
                className="font-display text-micro font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
            >
                Metadados
            </h4>

            {/* Datas */}
            <div className="space-y-1.5 text-micro font-mono">
                <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Criado</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                        {new Date(createdAt).toLocaleDateString('pt-BR')}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span style={{ color: 'var(--text-muted)' }}>Atualizado</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                        {new Date(updatedAt).toLocaleDateString('pt-BR')}
                    </span>
                </div>
            </div>

            {/* Categoria */}
            <div className="pt-1">
                {readOnly ? (
                    <div className="text-micro py-1 px-2 rounded" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                        {noteCategory || 'Sem categoria'}
                    </div>
                ) : (
                    <select aria-label="Categoria da nota"
                        value={noteCategory || ''}
                        onChange={(e) => onCategoryChange?.(e.target.value as Category | '')}
                        className="notes-input w-full text-micro py-1"
                        style={{ fontSize: '12px' }}
                    >
                        <option value="">Sem categoria</option>
                        {NOTES_CATEGORIES.filter(c => c !== 'All').map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                )}
            </div>

            {/* Tags */}
            <div className="space-y-1">
                <div className="flex flex-wrap gap-1">
                    {noteTags.length > 0 ? (
                        noteTags.map(tag => (
                            <span key={tag} className="notes-chip inline-flex items-center gap-1">
                                {tag}
                                {!readOnly && (
                                    <button
                                        onClick={() => onRemoveTag?.(tag)}
                                        className="hover-text-error transition-colors"
                                        style={{ fontSize: '12px' }}
                                        title={`Remover tag "${tag}"`}
                                    >
                                        ✕
                                    </button>
                                )}
                            </span>
                        ))
                    ) : (
                        <span className="text-micro" style={{ color: 'var(--text-muted)' }}>Sem tags</span>
                    )}
                </div>
                {!readOnly && (
                    <div className="flex gap-1">
                        <input aria-label="Nova tag"
                            type="text"
                            value={tagInput}
                            onChange={(e) => onTagInputChange?.(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    onAddTag?.();
                                }
                            }}
                            placeholder="Nova tag..."
                            className="notes-input flex-1 text-micro py-0.5"
                            style={{ fontSize: '12px' }}
                        />
                        <button
                            onClick={onAddTag}
                            className="btn btn-sm btn-primary px-2"
                        >
                            +
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}