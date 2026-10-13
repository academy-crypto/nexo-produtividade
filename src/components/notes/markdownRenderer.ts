/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Renderizador markdown do módulo Notas e Documentos.
 * Extraído do NotesView.tsx original (Restrição 3: portar, não reconstruir).
 *
 * Usa React.createElement exclusivamente para evitar problemas de
 * auto-formatação com JSX inline.
 */

import React from 'react';

/** Renderiza texto simples com quebras de linha. */
export function PlainTextView({ text }: { text: string }): React.ReactElement {
    return React.createElement('div', {
        className: 'text-xs leading-relaxed whitespace-pre-wrap',
        style: { color: 'var(--text-secondary)' },
    }, text);
}

/** Renderiza inline markdown: negrito, itálico, código, links, imagens. */
export function renderInlineMarkdown(text: string): React.ReactNode {
    const parts = text.split(/(!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
    return parts.map((part, i) => {
        if (/^!\[[^\]]*\]\([^)]+\)$/.test(part)) {
            const m = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
            if (m) {
                return React.createElement('img', { key: i, src: m[2], alt: m[1], className: 'max-w-full rounded my-1' });
            }
        }
        if (/^\[[^\]]+\]\([^)]+\)$/.test(part)) {
            const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
            if (m) {
                return React.createElement('a', {
                    key: i,
                    href: m[2],
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    className: 'underline hover:no-underline font-medium transition-colors',
                    style: { color: 'var(--accent-ink)' },
                }, m[1]);
            }
        }
        if (part.startsWith('**') && part.endsWith('**')) {
            return React.createElement('strong', { key: i, className: 'font-semibold' }, part.slice(2, -2));
        }
        if (part.startsWith('*') && part.endsWith('*')) {
            return React.createElement('em', { key: i, className: 'italic' }, part.slice(1, -1));
        }
        if (part.startsWith('`') && part.endsWith('`')) {
            return React.createElement('code', {
                key: i,
                className: 'px-1.5 py-0.5 rounded text-micro font-mono',
                style: { 
                    backgroundColor: 'var(--accent-soft)', 
                    color: 'var(--accent-ink)',
                    border: '1px solid var(--border-subtle)',
                },
            }, part.slice(1, -1));
        }
        return part;
    });
}

/** Detecta se o texto tem sintaxe markdown. */
export function hasMarkdownSyntax(text: string): boolean {
    return /^#{1,6}\s|[*-]\s|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|^>\s|^\|.*\|/m.test(text);
}