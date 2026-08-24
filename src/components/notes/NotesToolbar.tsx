/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Toolbar da coleção: título, busca, botão nova nota com dropdown de templates,
 * botão lixeira.
 */

import React from 'react';
import { NoteTemplate } from '../../types';

interface NotesToolbarProps {
    search: string;
    onSearchChange: (value: string) => void;
    showTrash: boolean;
    onToggleTrash: () => void;
    showTemplateMenu: boolean;
    onToggleTemplateMenu: () => void;
    templates: NoteTemplate[];
    onCreateNote: () => void;
    onCreateFromTemplate: (template: NoteTemplate) => void;
}

export default function NotesToolbar({
    search,
    onSearchChange,
    showTrash,
    onToggleTrash,
    showTemplateMenu,
    onToggleTemplateMenu,
    templates,
    onCreateNote,
    onCreateFromTemplate,
}: NotesToolbarProps) {
    return (
        <div className="p-3 space-y-2 border-b notes-divider">
            {/* Linha 1: Título + botões */}
            <div className="flex items-center justify-between">
                <h3 className="font-syne font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                    Base de Conhecimento
                </h3>

                <div className="flex items-center gap-1">
                    {/* Botão Lixeira */}
                    <button
                        onClick={onToggleTrash}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold transition-colors"
                        style={{
                            backgroundColor: showTrash ? 'rgba(239,107,107,0.15)' : 'var(--bg-elevated)',
                            color: showTrash ? 'var(--danger)' : 'var(--text-muted)',
                            border: `1px solid ${showTrash ? 'rgba(239,107,107,0.25)' : 'var(--border-subtle)'}`,
                        }}
                        title={showTrash ? 'Voltar às notas ativas' : 'Lixeira'}
                    >
                        {showTrash ? '🗑 Lixeira' : '🗑'}
                    </button>

                    {/* Botão Nova Nota (com dropdown de templates) */}
                    <div className="relative flex">
                        <button
                            onClick={onCreateNote}
                            className="btn-primary-shine inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-white font-semibold rounded-md text-xs rounded-r-none"
                            title="Nova nota em branco"
                        >
                            + Nova
                        </button>
                        <button
                            onClick={onToggleTemplateMenu}
                            className="btn-primary-shine inline-flex items-center justify-center px-1.5 py-1.5 text-white font-semibold rounded-md text-xs rounded-l-none border-l border-white/20"
                            title="Novo a partir de template"
                        >
                            <span style={{ fontSize: '10px' }}>&#9662;</span>
                        </button>

                        {/* Dropdown de templates */}
                        {showTemplateMenu && (
                            <div
                                className="absolute right-0 top-full mt-1 w-56 rounded-lg border shadow-lg z-50 py-1"
                                style={{ backgroundColor: 'var(--surface-container-high)', borderColor: 'var(--border-strong)' }}
                            >
                                {templates.map(tpl => (
                                    <button
                                        key={tpl.id}
                                        onClick={() => onCreateFromTemplate(tpl)}
                                        className="w-full text-left px-3 py-2 text-xs hover:bg-white/5 flex items-center gap-2 transition-colors"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        <span>{tpl.icon || '📄'}</span>
                                        <span>{tpl.title}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Linha 2: Busca */}
            <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Pesquisar na base..."
                className="notes-input w-full text-xs"
            />
        </div>
    );
}