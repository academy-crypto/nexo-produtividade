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
                    className: 'text-micro font-mono mb-2 px-1 py-0.5 inline-block rounded',
                    style: { color: 'var(--accent-ink)', backgroundColor: 'var(--accent-soft)' },
                }, lang));
            }
            children.push(React.createElement('code', {
                key: nextKey(),
                className: 'text-[12px] font-mono whitespace-pre block',
                style: { color: 'var(--text-primary)', lineHeight: '1.6' },
            }, codeLines.join('\n')));

            elements.push(React.createElement('pre', {
                key: nextKey(),
                className: 'rounded-lg p-4 my-4 overflow-x-auto',
                style: { backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' },
            }, ...children));
            continue;
        }

        // Regra horizontal
        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
            elements.push(React.createElement('hr', {
                key: nextKey(),
                className: 'my-6',
                style: { borderColor: 'var(--border-subtle)', borderWidth: '1px' },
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
                1: 'text-2xl',
                2: 'text-xl',
                3: 'text-lg',
                4: 'text-base',
                5: 'text-sm',
                6: 'text-xs',
            };
            const margins: Record<number, string> = {
                1: 'mt-6 mb-4',
                2: 'mt-5 mb-3',
                3: 'mt-4 mb-3',
                4: 'mt-4 mb-2',
                5: 'mt-3 mb-2',
                6: 'mt-3 mb-2',
            };
            const className = `${sizes[level] || 'text-xs'} ${margins[level] || 'mt-3 mb-2'} font-bold font-display`;
            const style: React.CSSProperties = { 
                color: 'var(--text-primary)',
                letterSpacing: level <= 2 ? '-0.02em' : '0',
            };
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
                    className: 'text-sm italic leading-relaxed',
                    style: { color: 'var(--text-secondary)' },
                }, renderInlineMarkdown(lines[i].trim().slice(2))));
                i++;
            }
            elements.push(React.createElement('blockquote', {
                key: nextKey(),
                className: 'border-l-4 pl-4 py-2 my-4 space-y-2 rounded-r',
                style: { 
                    borderColor: 'var(--accent)',
                    backgroundColor: 'var(--accent-soft)',
                },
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
                            style: { borderColor: 'var(--border-subtle)', color: 'var(--text-primary)', fontSize: '12px' },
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
                            style: { borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)', fontSize: '12px' },
                        }, renderInlineMarkdown(cell)),
                    )),
                ),
            ));

            elements.push(React.createElement('div', { key: nextKey(), className: 'overflow-x-auto my-2' },
                React.createElement('table', { className: 'w-full text-micro border-collapse' }, ...tableChildren),
            ));
            continue;
        }

        // Lista ordenada
        if (trimmed.match(/^\d+\.\s/)) {
            const listItems: React.ReactNode[] = [];
            let counter = 1;
            while (i < lines.length && lines[i].trim().match(/^\d+\.\s/)) {
                const itemLine = lines[i].trim().replace(/^\d+\.\s/, '');
                listItems.push(React.createElement('li', { key: i, className: 'flex gap-2 text-sm leading-relaxed mb-2', style: { color: 'var(--text-primary)' } },
                    React.createElement('span', { className: 'font-mono font-semibold min-w-[20px]', style: { color: 'var(--accent-ink)' } }, `${counter}.`),
                    React.createElement('span', { className: 'flex-1' }, renderInlineMarkdown(itemLine)),
                ));
                counter++;
                i++;
            }
            elements.push(React.createElement('ol', { key: nextKey(), className: 'space-y-1 my-3 pl-1' }, ...listItems));
            continue;
        }

        // Lista não ordenada
        if (trimmed.match(/^[-*]\s/)) {
            const listItems: React.ReactNode[] = [];
            while (i < lines.length && lines[i].trim().match(/^[-*]\s/)) {
                const itemLine = lines[i].trim().replace(/^[-*]\s/, '');
                listItems.push(React.createElement('li', { key: i, className: 'flex gap-2 text-sm leading-relaxed mb-2', style: { color: 'var(--text-primary)' } },
                    React.createElement('span', { className: 'font-semibold min-w-[16px]', style: { color: 'var(--accent-ink)' } }, '•'),
                    React.createElement('span', { className: 'flex-1' }, renderInlineMarkdown(itemLine)),
                ));
                i++;
            }
            elements.push(React.createElement('ul', { key: nextKey(), className: 'space-y-1 my-3' }, ...listItems));
            continue;
        }

        // Linha em branco
        if (trimmed === '') {
            elements.push(React.createElement('div', { key: nextKey(), className: 'h-4' }));
            i++;
            continue;
        }

        // Parágrafo normal
        elements.push(React.createElement('p', {
            key: nextKey(),
            className: 'text-sm leading-loose mb-3',
            style: { color: 'var(--text-primary)' },
        }, renderInlineMarkdown(trimmed)));
        i++;
    }

    if (elements.length === 0) {
        return React.createElement('div', { className: 'min-h-0' },
            React.createElement('span', { className: 'text-sm italic', style: { color: 'var(--text-muted)' } }, 'Sem conteúdo.'),
        );
    }

    return React.createElement('div', { className: 'notes-prose min-h-0 py-2' }, ...elements);
}