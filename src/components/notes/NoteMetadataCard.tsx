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
                className="font-syne text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
            >
                Metadados
            </h4>

            {/* Datas */}
            <div className="space-y-1.5 text-[11px] font-mono">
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
                    <div className="text-[11px] py-1 px-2 rounded" style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>
                        {noteCategory || 'Sem categoria'}
                    </div>
                ) : (
                    <select
                        value={noteCategory || ''}
                        onChange={(e) => onCategoryChange?.(e.target.value as Category | '')}
                        className="notes-input w-full text-[10px] py-1"
                        style={{ fontSize: '10px' }}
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
                                        className="hover:text-red-400 transition-colors"
                                        style={{ fontSize: '8px' }}
                                        title={`Remover tag "${tag}"`}
                                    >
                                        ✕
                                    </button>
                                )}
                            </span>
                        ))
                    ) : (
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Sem tags</span>
                    )}
                </div>
                {!readOnly && (
                    <div className="flex gap-1">
                        <input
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
                            className="notes-input flex-1 text-[10px] py-0.5"
                            style={{ fontSize: '10px' }}
                        />
                        <button
                            onClick={onAddTag}
                            className="px-2 py-0.5 rounded text-[10px] font-semibold text-white btn-primary-shine"
                        >
                            +
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}