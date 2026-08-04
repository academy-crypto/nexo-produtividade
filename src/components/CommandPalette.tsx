/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * CommandPalette.tsx — Shell de UI da paleta de comandos (Item 6 da Auditoria).
 *
 * Responsabilidade UNICA: renderizar o modal com input, lista de resultados e footer.
 * Toda a logica de estado, busca, recentes e teclado fica no hook useCommandPalette.
 *
 * Padrao: mesmo do AIAssistant (que extrai AIChatMessages, AIChatComposer, AIChatProvider).
 */

import { Search, X, CornerDownLeft } from 'lucide-react';
import { ActiveTab } from '../types';
import { GlobalSearchSources } from '../data/search';
import { useCommandPalette, CommandItem } from '../hooks/useCommandPalette.jsx';

// ─── Props ───────────────────────────────────────────────────────────────────

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
    activeTab: ActiveTab;
    setActiveTab: (tab: ActiveTab) => void;
    setSelectedTaskId?: (id: string | null) => void;
    onOpenQuickCapture?: () => void;
    onOpenAIAssistant?: () => void;
    searchSources: GlobalSearchSources;
}

// ─── Sub-componentes (privados, mantidos no mesmo arquivo por simplicidade) ──

function CommandItemRow({
    item, isSelected, index, onSelect, onHover,
}: {
    item: CommandItem; isSelected: boolean; index: number;
    onSelect: () => void; onHover: (idx: number) => void;
}) {
    return (
        <button
            role="option"
            aria-selected={isSelected}
            onClick={onSelect}
            onMouseEnter={() => onHover(index)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${isSelected
                ? 'bg-indigo-50 dark:bg-indigo-950/40'
                : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                }`}
        >
            {/* Icon */}
            <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${item.iconBg || ''}`}>
                {item.icon}
            </div>

            {/* Label + Subtitle */}
            <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-zinc-800 dark:text-zinc-200 truncate block">
                    {item.label}
                </span>
                {item.subtitle && (
                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate block">
                        {item.subtitle}
                    </span>
                )}
            </div>

            {/* Enter hint */}
            {isSelected && (
                <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500 flex items-center gap-1 shrink-0">
                    <CornerDownLeft className="w-3 h-3" />
                </span>
            )}
        </button>
    );
}

function CommandSection({
    label, items, startIndex, selectedIndex, onHover,
}: {
    label: string; items: CommandItem[]; startIndex: number;
    selectedIndex: number; onHover: (idx: number) => void;
}) {
    return (
        <div className="mb-1">
            <div className="px-2 py-1.5 text-[10px] font-bold font-mono uppercase text-zinc-400 dark:text-zinc-500 tracking-wider">
                {label}
            </div>
            {items.map((item, i) => {
                const idx = startIndex + i;
                return (
                    <CommandItemRow
                        key={item.id}
                        item={item}
                        isSelected={idx === selectedIndex}
                        index={idx}
                        onSelect={item.onSelect}
                        onHover={onHover}
                    />
                );
            })}
        </div>
    );
}

// ─── Componente principal (shell) ────────────────────────────────────────────

export default function CommandPalette(props: CommandPaletteProps) {
    if (!props.isOpen) return null;

    return <CommandPaletteInner {...props} />;
}

function CommandPaletteInner({
    isOpen: _isOpen, onClose, activeTab, setActiveTab, setSelectedTaskId,
    onOpenQuickCapture, onOpenAIAssistant, searchSources,
}: CommandPaletteProps) {
    const {
        query, setQuery,
        items, sections,
        sel, setSel, safe,
        inputRef, listRef, panelRef,
    } = useCommandPalette({
        activeTab, setActiveTab, setSelectedTaskId,
        onOpenQuickCapture, onOpenAIAssistant, searchSources, onClose,
    });

    let globalIdx = 0;

    return (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            {/* Panel */}
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Paleta de comandos"
                className="relative w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl overflow-hidden"
            >
                {/* Search Input */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
                    <Search className="w-5 h-5 text-zinc-400 dark:text-zinc-500 shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setSel(0); }}
                        placeholder="Navegar, buscar ou executar uma acao..."
                        className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none"
                    />
                    <button
                        onClick={onClose}
                        className="p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 dark:text-zinc-500 cursor-pointer"
                        aria-label="Fechar paleta"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Results List */}
                <div ref={listRef} className="max-h-[380px] overflow-y-auto p-2" role="listbox">
                    {items.length === 0 ? (
                        <div className="p-6 text-center text-sm text-zinc-400 dark:text-zinc-500">
                            <Search className="w-8 h-8 mx-auto mb-2 text-zinc-300 dark:text-zinc-700" />
                            Nenhum resultado encontrado
                        </div>
                    ) : (
                        sections.map((section) => {
                            const startIdx = globalIdx;
                            globalIdx += section.items.length;
                            return (
                                <CommandSection
                                    key={section.s}
                                    label={section.label}
                                    items={section.items}
                                    startIndex={startIdx}
                                    selectedIndex={safe}
                                    onHover={setSel}
                                />
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-4 text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
                    <span>↑↓ Navegar</span>
                    <span>↵ Selecionar</span>
                    <span>Esc Fechar</span>
                </div>
            </div>
        </div>
    );
}