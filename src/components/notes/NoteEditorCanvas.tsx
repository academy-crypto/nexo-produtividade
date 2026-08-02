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
    isPreviewMode: boolean;
    content: string;
    onContentChange: (value: string) => void;
}

export default function NoteEditorCanvas({
    isPreviewMode,
    content,
    onContentChange,
}: NoteEditorCanvasProps) {
    if (isPreviewMode) {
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
            <textarea
                value={content}
                onChange={(e) => onContentChange(e.target.value)}
                className="w-full h-full min-h-[300px] bg-transparent border-none outline-none resize-none font-dmsans leading-relaxed mx-auto block"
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