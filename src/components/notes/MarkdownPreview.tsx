/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Renderizador completo de Markdown para modo leitura.
 * Extraído do NotesView.tsx original (Restrição 3: portar, não reconstruir).
 * 
 * Suporta: títulos H1-H6, negrito, itálico, código inline,
 * blocos de código, links, imagens, listas ordenadas/não ordenadas,
 * citações, regra horizontal e tabelas.
 *
 * Agora usa tipografia editorial (.notes-prose) e identidade da Landing.
 */

import React from 'react';
import { renderInlineMarkdown } from './markdownRenderer';

interface MarkdownPreviewProps {
    text: string;
}

export default function MarkdownPreview({ text }: MarkdownPreviewProps): React.ReactElement {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let i = 0;
    let keyCounter = 0;

    const nextKey = (): string => String(keyCounter++);

    while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        // Bloco de código (``` ... ```)
        if (trimmed.startsWith('```')) {
            const codeLines: string[] = [];
            const lang = trimmed.slice(3).trim();
            i++;
            while (i < lines.length && !lines[i].trim().startsWith('```')) {
                codeLines.push(lines[i]);
                i++;
            }
            i++; // skip closing ```

            const children: React.ReactNode[] = [];
            if (lang) {
                children.push(React.createElement('div', {
                    key: nextKey(),
                    className: 'text-[9px] font-mono mb-1',
                    style: { color: 'var(--text-muted)' },
                }, lang));
            }
            children.push(React.createElement('code', {
                key: nextKey(),
                className: 'text-[11px] font-mono whitespace-pre',
                style: { color: 'var(--text-primary)' },
            }, codeLines.join('\n')));

            elements.push(React.createElement('pre', {
                key: nextKey(),
                className: 'rounded-lg p-3 my-2 overflow-x-auto',
                style: { backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' },
            }, ...children));
            continue;
        }

        // Regra horizontal
        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            elements.push(React.createElement('hr', {
                key: nextKey(),
                className: 'my-3',
                style: { borderColor: 'var(--border-subtle)' },
            }));
            i++;
            continue;
        }

        // Títulos H1-H6
        const headingMatch = trimmed.match(/^(#{1,6})\s(.+)$/);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const headingText = headingMatch[2];
            const sizes: Record<number, string> = {
                1: 'text-lg',
                2: 'text-base',
                3: 'text-sm',
                4: 'text-xs',
                5: 'text-[11px]',
                6: 'text-[10px]',
            };
            const className = `${sizes[level] || 'text-[10px]'} font-bold mt-3 mb-1`;
            const style: React.CSSProperties = { color: 'var(--text-primary)' };
            const tag = level <= 3 ? `h${level + 2}` : 'h6'; // mapeia H1→h3, H2→h4, etc.

            elements.push(React.createElement(
                tag,
                { key: nextKey(), className, style },
                renderInlineMarkdown(headingText),
            ));
            i++;
            continue;
        }

        // Citação (> texto)
        if (trimmed.startsWith('> ')) {
            const quoteLines: React.ReactNode[] = [];
            while (i < lines.length && lines[i].trim().startsWith('> ')) {
                quoteLines.push(React.createElement('p', {
                    key: i,
                    className: 'text-xs italic',
                    style: { color: 'var(--text-secondary)' },
                }, renderInlineMarkdown(lines[i].trim().slice(2))));
                i++;
            }
            elements.push(React.createElement('blockquote', {
                key: nextKey(),
                className: 'border-l-3 pl-3 my-2 space-y-0.5',
                style: { borderColor: 'var(--border-strong)' },
            }, ...quoteLines));
            continue;
        }

        // Tabela
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            const tableRows: string[][] = [];
            while (i < lines.length && lines[i].trim().startsWith('|')) {
                const cells = lines[i].trim().split('|').filter(c => c.length > 0).map(c => c.trim());
                tableRows.push(cells);
                i++;
            }
            const headerRow = tableRows[0];
            const dataRows = tableRows.filter((_, idx) => idx !== 0 && !/^[-:| ]+$/.test(tableRows[idx]?.join('') || ''));

            const tableChildren: React.ReactNode[] = [];

            if (headerRow) {
                tableChildren.push(React.createElement('thead', { key: nextKey() },
                    React.createElement('tr', {
                        className: '',
                        style: { backgroundColor: 'var(--bg-elevated)' },
                    }, ...headerRow.map((cell, ci) =>
                        React.createElement('th', {
                            key: ci,
                            className: 'border px-2 py-1 text-left font-semibold',
                            style: { borderColor: 'var(--border-subtle)', color: 'var(--text-primary)', fontSize: '10px' },
                        }, renderInlineMarkdown(cell)),
                    )),
                ));
            }

            tableChildren.push(React.createElement('tbody', { key: nextKey() },
                ...dataRows.map((row, ri) =>
                    React.createElement('tr', {
                        key: ri,
                        style: { backgroundColor: ri % 2 === 0 ? 'var(--surface)' : 'var(--bg-elevated)' },
                    }, ...row.map((cell, ci) =>
                        React.createElement('td', {
                            key: ci,
                            className: 'border px-2 py-1',
                            style: { borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)', fontSize: '10px' },
                        }, renderInlineMarkdown(cell)),
                    )),
                ),
            ));

            elements.push(React.createElement('div', { key: nextKey(), className: 'overflow-x-auto my-2' },
                React.createElement('table', { className: 'w-full text-[10px] border-collapse' }, ...tableChildren),
            ));
            continue;
        }

        // Lista ordenada
        if (trimmed.match(/^\d+\.\s/)) {
            const listItems: React.ReactNode[] = [];
            let counter = 1;
            while (i < lines.length && lines[i].trim().match(/^\d+\.\s/)) {
                const itemLine = lines[i].trim().replace(/^\d+\.\s/, '');
                listItems.push(React.createElement('li', { key: i, className: 'flex gap-1.5 text-xs', style: { color: 'var(--text-primary)' } },
                    React.createElement('span', { className: 'font-mono min-w-[16px]', style: { color: 'var(--text-muted)' } }, `${counter}.`),
                    React.createElement('span', null, renderInlineMarkdown(itemLine)),
                ));
                counter++;
                i++;
            }
            elements.push(React.createElement('ol', { key: nextKey(), className: 'space-y-0.5 mt-1 mb-1 pl-1' }, ...listItems));
            continue;
        }

        // Lista não ordenada
        if (trimmed.match(/^[-*]\s/)) {
            const listItems: React.ReactNode[] = [];
            while (i < lines.length && lines[i].trim().match(/^[-*]\s/)) {
                const itemLine = lines[i].trim().replace(/^[-*]\s/, '');
                listItems.push(React.createElement('li', { key: i, className: 'flex gap-1.5 text-xs', style: { color: 'var(--text-primary)' } },
                    React.createElement('span', { style: { color: 'var(--text-muted)' } }, '\u2022'),
                    React.createElement('span', null, renderInlineMarkdown(itemLine)),
                ));
                i++;
            }
            elements.push(React.createElement('ul', { key: nextKey(), className: 'space-y-0.5 mt-1 mb-1' }, ...listItems));
            continue;
        }

        // Linha em branco
        if (trimmed === '') {
            elements.push(React.createElement('div', { key: nextKey(), className: 'h-2' }));
            i++;
            continue;
        }

        // Parágrafo normal
        elements.push(React.createElement('p', {
            key: nextKey(),
            className: 'text-xs leading-relaxed',
            style: { color: 'var(--text-primary)' },
        }, renderInlineMarkdown(trimmed)));
        i++;
    }

    if (elements.length === 0) {
        return React.createElement('div', { className: 'min-h-0' },
            React.createElement('span', { className: 'text-xs italic', style: { color: 'var(--text-muted)' } }, 'Sem conteúdo.'),
        );
    }

    return React.createElement('div', { className: 'notes-prose min-h-0' }, ...elements);
}