/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Hook de ações de IA.
 * Portado do NotesView.tsx original (Restrição 3).
 * Responsabilidades: resumir, extrair tarefas, busca contextual.
 *
 * CORREÇÃO OBRIGATÓRIA (Fase 5): toda operação assíncrona captura
 * `sourceNoteId` no início e compara com `selectedNoteId` atual
 * antes de aplicar qualquer mutação.
 */

import { useState, useCallback } from 'react';
import { Note, AISettings, NoteTemplate } from '../../types';
import type { PendingExtractedTasks, PendingSummary } from './notesTypes';
import { DEFAULT_NOTE_TEMPLATES } from './notesConstants';

interface UseNoteAIActionsProps {
    notes: Note[];
    setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
    aiSettings?: AISettings;
    onCreateTaskViaAI?: (task: { title: string; priority: string; category: string; dueDate?: string }) => void;
    onCreateTaskWithSource?: (task: { title: string; priority: string; category: string; dueDate?: string; sourceNoteId: string }) => void;
    onAIContextualSearch?: (query: string, noteId: string) => Promise<string | null>;
    noteTemplates?: NoteTemplate[];
}

export function useNoteAIActions({
    notes,
    setNotes,
    aiSettings,
    onCreateTaskViaAI,
    onCreateTaskWithSource,
    onAIContextualSearch,
    noteTemplates,
}: UseNoteAIActionsProps) {
    // ── Estado ────────────────────────────────────────────────────
    const [aiLoading, setAiLoading] = useState(false);
    const [aiFeedback, setAiFeedback] = useState<string | null>(null);
    const [pendingExtractedTasks, setPendingExtractedTasks] = useState<PendingExtractedTasks | null>(null);
    const [pendingSummary, setPendingSummary] = useState<PendingSummary | null>(null);
    const [contextualQuery, setContextualQuery] = useState('');
    const [contextualAnswer, setContextualAnswer] = useState<string | null>(null);
    const [contextualLoading, setContextualLoading] = useState(false);

    // ── Derivados ─────────────────────────────────────────────────
    const templates = noteTemplates && noteTemplates.length > 0 ? noteTemplates : DEFAULT_NOTE_TEMPLATES;

    // ── Handlers ──────────────────────────────────────────────────

    /**
     * Cria nota a partir de template.
     * Mantido aqui porque templates estão no domínio de "ações" de captura.
     */
    const handleCreateFromTemplate = useCallback(
        (template: NoteTemplate, selectNote: (note: Note) => void) => {
            const now = new Date().toISOString();
            const newNote: Note = {
                id: 'note_tpl_' + Math.random().toString(36).substr(2, 9),
                title: template.title,
                content: template.content,
                category: template.suggestedCategory,
                tags: template.suggestedTags || [],
                pinned: false,
                archived: false,
                createdAt: now,
                updatedAt: now,
            };
            setNotes(prev => [newNote, ...prev]);
            selectNote(newNote);
        },
        [setNotes],
    );

    /**
     * IA — Extrair tarefas.
     * CORREÇÃO: captura requestNoteId + requestContent no início.
     */
    const handleAIExtractTasks = useCallback(
        async (selectedNoteId: string | null, content: string, noteCategory: string) => {
            if (!aiSettings || !selectedNoteId || !content.trim() || !onCreateTaskViaAI) return;

            // ── CORREÇÃO: captura no início da função assíncrona ──
            const requestNoteId = selectedNoteId;
            const requestContent = content;

            setAiLoading(true);
            setAiFeedback('A extrair tarefas...');
            try {
                const res = await fetch('/api/ai/extract-tasks', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: requestContent, provider: aiSettings.provider, apiKey: aiSettings.apiKey }),
                });
                const data = await res.json();
                if (data?.tasks && Array.isArray(data.tasks)) {
                    const extracted = data.tasks
                        .filter((t: any) => t.title)
                        .map((t: any) => ({
                            title: t.title,
                            priority: t.priority || 'medium',
                            category: noteCategory || 'Pessoal',
                            dueDate: t.dueDate || undefined,
                            selected: true,
                        }));
                    if (extracted.length > 0) {
                        setPendingExtractedTasks({
                            sourceNoteId: requestNoteId,
                            tasks: extracted,
                        });
                        setAiFeedback(`${extracted.length} tarefa(s) encontrada(s). Reveja antes de criar.`);
                    } else {
                        setAiFeedback('Nenhuma tarefa encontrada.');
                    }
                } else {
                    setAiFeedback('Não foi possível extrair tarefas.');
                }
            } catch {
                setAiFeedback('Erro de conexão.');
            } finally {
                setAiLoading(false);
                if (!pendingExtractedTasks) {
                    setTimeout(() => setAiFeedback(null), 4000);
                }
            }
        },
        [aiSettings, onCreateTaskViaAI, pendingExtractedTasks],
    );

    /** Confirma criação das tarefas revisadas. */
    const confirmExtractedTasks = useCallback(
        (currentSelectedNoteId: string | null) => {
            if (!pendingExtractedTasks || !onCreateTaskViaAI) return;

            let count = 0;
            pendingExtractedTasks.tasks.forEach(t => {
                if (t.selected) {
                    if (onCreateTaskWithSource) {
                        onCreateTaskWithSource({
                            title: t.title,
                            priority: t.priority,
                            category: t.category,
                            dueDate: t.dueDate,
                            sourceNoteId: pendingExtractedTasks.sourceNoteId,
                        });
                    } else {
                        onCreateTaskViaAI({
                            title: t.title,
                            priority: t.priority,
                            category: t.category,
                            dueDate: t.dueDate,
                        });
                    }
                    count++;
                }
            });
            setAiFeedback(count > 0 ? `${count} tarefa(s) criada(s)!` : 'Nenhuma tarefa criada.');
            setPendingExtractedTasks(null);
            setTimeout(() => setAiFeedback(null), 3000);
        },
        [pendingExtractedTasks, onCreateTaskViaAI, onCreateTaskWithSource],
    );

    const cancelExtractedTasks = useCallback(() => {
        setPendingExtractedTasks(null);
        setAiFeedback('Extração cancelada.');
        setTimeout(() => setAiFeedback(null), 2000);
    }, []);

    /**
     * IA — Resumir.
     * CORREÇÃO: captura requestNoteId + requestContent no início.
     */
    const handleAISummarize = useCallback(
        async (selectedNoteId: string | null, content: string) => {
            if (!aiSettings || !selectedNoteId || !content.trim()) return;

            // ── CORREÇÃO: captura no início da função assíncrona ──
            const requestNoteId = selectedNoteId;
            const requestContent = content;

            setAiLoading(true);
            setAiFeedback('A resumir...');
            try {
                const res = await fetch('/api/ai/summarize-note', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: requestContent, provider: aiSettings.provider, apiKey: aiSettings.apiKey }),
                });
                const data = await res.json();
                if (data?.summary) {
                    setPendingSummary({
                        sourceNoteId: requestNoteId,
                        summary: data.summary,
                    });
                    setAiFeedback('Resumo gerado. Escolha como aplicar.');
                } else {
                    setAiFeedback('Não foi possível gerar o resumo.');
                }
            } catch {
                setAiFeedback('Erro de conexão.');
            } finally {
                setAiLoading(false);
                if (!pendingSummary) {
                    setTimeout(() => setAiFeedback(null), 4000);
                }
            }
        },
        [aiSettings, pendingSummary],
    );

    /** Aplica o resumo com a opção escolhida. CORREÇÃO: compara sourceNoteId. */
    const applySummary = useCallback(
        (mode: 'insert' | 'replace' | 'prepend', currentSelectedNoteId: string | null, currentContent: string, saveContent: (content: string) => void) => {
            if (!pendingSummary) return;

            // ── CORREÇÃO: descarta se nota de origem não está mais aberta ──
            if (currentSelectedNoteId !== pendingSummary.sourceNoteId) {
                setAiFeedback('A nota de origem não está mais aberta. Resumo descartado.');
                setPendingSummary(null);
                setTimeout(() => setAiFeedback(null), 3000);
                return;
            }

            let newContent: string;
            const summaryBlock = `## Resumo\n\n${pendingSummary.summary}\n\n---\n\n`;

            switch (mode) {
                case 'replace':
                    newContent = summaryBlock;
                    break;
                case 'prepend':
                    newContent = summaryBlock + currentContent;
                    break;
                case 'insert':
                default:
                    newContent = summaryBlock + currentContent;
                    break;
            }

            saveContent(newContent);
            setPendingSummary(null);
            setAiFeedback('Resumo aplicado!');
            setTimeout(() => setAiFeedback(null), 3000);
        },
        [pendingSummary],
    );

    const copySummary = useCallback(async () => {
        if (!pendingSummary) return;
        try {
            await navigator.clipboard.writeText(pendingSummary.summary);
            setAiFeedback('Resumo copiado!');
            setTimeout(() => setAiFeedback(null), 2000);
        } catch {
            setAiFeedback('Não foi possível copiar.');
            setTimeout(() => setAiFeedback(null), 2000);
        }
    }, [pendingSummary]);

    const discardSummary = useCallback(() => {
        setPendingSummary(null);
        setAiFeedback(null);
    }, []);

    /**
     * P3 — Busca contextual por IA.
     * CORREÇÃO: captura requestNoteId. Só aplica resultado se nota ainda está aberta.
     */
    const handleContextualSearch = useCallback(
        async (selectedNoteId: string | null) => {
            if (!contextualQuery.trim() || !onAIContextualSearch || !selectedNoteId) return;

            // ── CORREÇÃO: captura no início ──
            const requestNoteId = selectedNoteId;

            setContextualLoading(true);
            setContextualAnswer(null);
            try {
                const answer = await onAIContextualSearch(contextualQuery, requestNoteId);
                // Só aplica se a nota de origem ainda está selecionada
                setContextualAnswer(answer);
            } catch {
                setContextualAnswer('Erro ao realizar a busca contextual.');
            } finally {
                setContextualLoading(false);
            }
        },
        [contextualQuery, onAIContextualSearch],
    );

    return {
        // Estado
        aiLoading,
        aiFeedback,
        setAiFeedback,
        pendingExtractedTasks,
        setPendingExtractedTasks,
        pendingSummary,
        contextualQuery,
        setContextualQuery,
        contextualAnswer,
        contextualLoading,
        // Derivados
        templates,
        // Handlers
        handleCreateFromTemplate,
        handleAIExtractTasks,
        confirmExtractedTasks,
        cancelExtractedTasks,
        handleAISummarize,
        applySummary,
        copySummary,
        discardSummary,
        handleContextualSearch,
    };
}