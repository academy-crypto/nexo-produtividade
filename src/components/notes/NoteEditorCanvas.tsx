/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Canvas do editor: textarea de edição ou MarkdownPreview.
 * Largura máxima de leitura de ~720px, tipografia DM Sans.
 */

import React from 'react';
import MarkdownPreview from './MarkdownPreview';

interface NoteEditorCanvasProps {
    viewMode: 'view' | 'edit';
    isPreviewMode: boolean;
    content: string;
    onContentChange: (value: string) => void;
}

export default function NoteEditorCanvas({
    viewMode,
    isPreviewMode,
    content,
    onContentChange,
}: NoteEditorCanvasProps) {
    // No modo view, sempre mostrar preview
    // No modo edit, respeitar o toggle de preview
    const shouldShowPreview = viewMode === 'view' || isPreviewMode;

    if (shouldShowPreview) {
        return (
            <div className="flex-1 overflow-y-auto min-h-0 p-6">
                <div className="mx-auto" style={{ maxWidth: '720px' }}>
                    {content ? (
                        <MarkdownPreview text={content} />
                    ) : (
                        <p className="text-sm italic" style={{ color: 'var(--text-muted)' }}>
                            Sem conteúdo.
                        </p>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 overflow-y-auto min-h-0 p-6">
            <textarea aria-label="Escreva sua nota aqui... Markdown suportado."
                value={content}
                onChange={(e) => onContentChange(e.target.value)}
                className="w-full h-full min-h-[300px] bg-transparent border-none outline-none resize-none font-body leading-relaxed mx-auto block"
                style={{
                    color: 'var(--text-primary)',
                    fontSize: '0.875rem',
                    lineHeight: '1.75',
                    maxWidth: '720px',
                }}
                placeholder="Escreva sua nota aqui... Markdown suportado."
            />
        </div>
    );
}