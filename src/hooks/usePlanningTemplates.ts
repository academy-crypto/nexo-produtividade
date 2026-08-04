/**
 * FASE 2.3 — Templates de planejamento diário (localStorage).
 * Single Level Responsibility: só templates de planejamento, nada de planos.
 */
import { useState, useCallback } from 'react';
import { PlanningTemplate, DailyPlanning, PriorityItem } from '../types';

const STORAGE_KEY = 'orga_planning_templates';

function loadTemplates(): PlanningTemplate[] {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function saveTemplates(templates: PlanningTemplate[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
}

export function usePlanningTemplates() {
    const [templates, setTemplates] = useState<PlanningTemplate[]>(loadTemplates);

    const saveAsTemplate = useCallback((planning: DailyPlanning) => {
        const tpl: PlanningTemplate = {
            id: 'pt_' + Math.random().toString(36).substr(2, 9),
            title: `Template ${new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`,
            mainFocus: planning.mainFocus,
            priorities: planning.priorities.filter(p => p.text.trim()),
            quickNotes: planning.quickNotes,
            waterTarget: planning.waterIntake,
            mood: planning.mood,
            createdAt: new Date().toISOString(),
        };
        const updated = [tpl, ...templates];
        setTemplates(updated);
        saveTemplates(updated);
        return tpl;
    }, [templates]);

    const renameTemplate = useCallback((id: string, title: string) => {
        const updated = templates.map(t => t.id === id ? { ...t, title } : t);
        setTemplates(updated);
        saveTemplates(updated);
    }, [templates]);

    const deleteTemplate = useCallback((id: string) => {
        const updated = templates.filter(t => t.id !== id);
        setTemplates(updated);
        saveTemplates(updated);
    }, [templates]);

    const applyTemplate = useCallback((template: PlanningTemplate): DailyPlanning => ({
        date: new Date().toLocaleDateString('sv-SE'),
        mainFocus: template.mainFocus,
        priorities: template.priorities.map(p => ({ text: p.text, taskId: undefined })),
        quickNotes: template.quickNotes,
        waterIntake: template.waterTarget,
        mood: template.mood,
    }), []);

    return { templates, saveAsTemplate, renameTemplate, deleteTemplate, applyTemplate };
}