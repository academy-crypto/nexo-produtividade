/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FASE 3 — Refatoração SLR: DailyPlanningSection extraída do PlanningView.
 * Responsabilidade única: formulário de planejamento diário (foco, prioridades, água, humor).
 */
import React, { useState } from 'react';
import {
    CheckSquare,
    Calendar,
    Droplet,
    Smile,
    AlertCircle,
    FileText,
    Save,
    Check,
    Edit3,
    Bot,
    Sparkles,
    Compass,
    Trash2,
} from 'lucide-react';
import { DailyPlanning, PriorityItem, Task, Plan, Goal } from '../../types';
import { usePlanningTemplates } from '../../hooks/usePlanningTemplates';

interface DailyPlanningSectionProps {
    planning: DailyPlanning;
    setPlanning: React.Dispatch<React.SetStateAction<DailyPlanning>>;
    tasks: Task[];
    plans?: Plan[];
    goals?: Goal[];
}

export default function DailyPlanningSection({
    planning,
    setPlanning,
    tasks,
    plans = [],
    goals = [],
}: DailyPlanningSectionProps) {
    const [mainFocus, setMainFocus] = useState(planning.mainFocus);
    const [p1, setP1] = useState<PriorityItem>(planning.priorities[0] || { text: '' });
    const [p2, setP2] = useState<PriorityItem>(planning.priorities[1] || { text: '' });
    const [p3, setP3] = useState<PriorityItem>(planning.priorities[2] || { text: '' });
    const [quickNotes, setQuickNotes] = useState(planning.quickNotes || '');
    const [showSavedFeedback, setShowSavedFeedback] = useState(false);
    const { templates: planningTemplates, saveAsTemplate, renameTemplate, deleteTemplate, applyTemplate } = usePlanningTemplates();
    const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);
    const [isGeneratingSuggestion, setIsGeneratingSuggestion] = useState(false);
    const [suggestedByAI, setSuggestedByAI] = useState(false);

    const hasPlanningForToday = Boolean(planning.mainFocus.trim() || planning.priorities.some(p => p.text.trim()));
    const [isEditing, setIsEditing] = useState(!hasPlanningForToday);

    React.useEffect(() => {
        setMainFocus(planning.mainFocus);
        setP1(planning.priorities[0] || { text: '' });
        setP2(planning.priorities[1] || { text: '' });
        setP3(planning.priorities[2] || { text: '' });
        setQuickNotes(planning.quickNotes || '');
        if (planning.mainFocus.trim() || planning.priorities.some(p => p.text.trim())) {
            setIsEditing(false);
        }
    }, [planning]);

    const pendingTasks = tasks.filter(t => t.status !== 'completed').slice(0, 50);

    const handleLinkTask = (setter: React.Dispatch<React.SetStateAction<PriorityItem>>, taskId: string) => {
        if (!taskId) {
            setter(prev => ({ text: prev.text, taskId: undefined }));
            return;
        }
        const task = tasks.find(t => t.id === taskId);
        setter({ text: task ? task.title : '', taskId });
    };

    const handleGenerateSuggestion = () => {
        setIsGeneratingSuggestion(true);
        setTimeout(() => {
            const todayStr = new Date().toLocaleDateString('sv-SE');
            const overdueTasks = tasks.filter(t => {
                const d = t.dueDate?.includes('T') ? t.dueDate.split('T')[0] : t.dueDate;
                return t.status !== 'completed' && d && d < todayStr;
            });
            const todayTasks = tasks.filter(t => {
                const d = t.dueDate?.includes('T') ? t.dueDate.split('T')[0] : t.dueDate;
                return t.status !== 'completed' && d === todayStr;
            });
            const activePlans = plans.filter(p => p.status === 'active');
            const urgentMetas = goals.filter(g => (g.status ?? 'active') === 'active' && g.progress < 50 && g.targetDate && g.targetDate <= todayStr);

            let focus = '';
            const priorities: PriorityItem[] = [];

            if (overdueTasks.length >= 2) {
                focus = `Resolver ${overdueTasks.length} tarefas atrasadas e retomar o controle do dia`;
                priorities.push({ text: overdueTasks[0]?.title || 'Resolver tarefa atrasada mais urgente', taskId: overdueTasks[0]?.id });
                if (overdueTasks[1]) priorities.push({ text: overdueTasks[1].title, taskId: overdueTasks[1].id });
            } else if (activePlans.length > 0) {
                const plan = activePlans[0];
                focus = `Avançar no plano "${plan.title}"`;
                if (plan.milestones) {
                    const nextMilestone = plan.milestones.find(m => !m.completed);
                    if (nextMilestone) priorities.push({ text: `Etapa: ${nextMilestone.title}` });
                }
                if (!priorities.length) priorities.push({ text: `Reservar 30min para o plano "${plan.title}"` });
            } else if (urgentMetas.length > 0) {
                const meta = urgentMetas[0];
                focus = `Recuperar o progresso da meta "${meta.title}" (${meta.progress}%)`;
                priorities.push({ text: `Ação urgente para a meta "${meta.title}"` });
            }

            if (todayTasks.length > 0 && priorities.length < 3) {
                priorities.push({ text: todayTasks[0].title, taskId: todayTasks[0].id });
            }

            if (priorities.length === 0) {
                focus = 'Definir 3 prioridades de alto impacto para hoje';
                priorities.push({ text: 'Revisar tarefas pendentes e escolher a mais importante' });
                priorities.push({ text: 'Bloquear 1h de deep work na agenda' });
                priorities.push({ text: 'Verificar progresso das metas ativas' });
            }

            setMainFocus(focus);
            if (priorities[0]) setP1(priorities[0]);
            if (priorities[1]) setP2(priorities[1]);
            if (priorities[2]) setP3(priorities[2]);
            setSuggestedByAI(true);
            setIsGeneratingSuggestion(false);
            setIsEditing(true);
        }, 800);
    };

    const handleSave = () => {
        const localDate = new Date().toLocaleDateString('sv-SE');
        setPlanning({
            date: localDate,
            mainFocus,
            priorities: [p1, p2, p3]
                .map(p => ({ text: p.text.trim(), taskId: p.taskId }))
                .filter(p => p.text.length > 0),
            quickNotes,
            waterIntake: planning.waterIntake,
            mood: planning.mood,
        });
        setShowSavedFeedback(true);
        setIsEditing(false);
        setTimeout(() => setShowSavedFeedback(false), 2500);
    };

    const handleWaterChange = (amount: number) => {
        const updated = Math.min(Math.max(0, amount), 10);
        setPlanning(prev => ({ ...prev, waterIntake: updated }));
    };

    const handleMoodSelect = (mood: DailyPlanning['mood']) => {
        setPlanning(prev => ({ ...prev, mood }));
    };

    const moodLabels: Record<DailyPlanning['mood'], { label: string; emoji: string; style: string }> = {
        productive: { label: 'Produtivo', emoji: '⚡', style: 'bg-success-soft text-success border-[color:var(--color-success)]/30' },
        focused: { label: 'Focado', emoji: '🎯', style: 'bg-primary text-on-primary border-primary' },
        balanced: { label: 'Equilibrado', emoji: '🍃', style: 'bg-info-soft text-info border-[color:var(--color-info)]/30' },
        tired: { label: 'Cansado', emoji: '💤', style: 'bg-warning-soft text-warning border-[color:var(--color-warning)]/30' },
        stressed: { label: 'Estressado', emoji: '🤯', style: 'bg-error-soft text-error border-[color:var(--color-error)]/30' },
        happy: { label: 'Alegre', emoji: '☀️', style: 'bg-warning-soft text-warning border-[color:var(--color-warning)]/30' },
    };

    // ── 1. Estado vazio: Assistente Virtual de IA ──
    if (!hasPlanningForToday && !isEditing) {
        return (
            <div className="bg-primary-softer border border-[color:var(--color-primary)]/30 rounded-2xl p-8 text-center shadow-xl space-y-6 animate-fade-in relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-primary-soft rounded-full blur-3xl pointer-events-none" />
                <div className="w-16 h-16 bg-primary-soft border border-[color:var(--color-primary)]/40 rounded-2xl flex items-center justify-center mx-auto text-primary shadow-inner">
                    <Bot className="w-8 h-8 text-primary animate-bounce" />
                </div>
                <div className="max-w-xl mx-auto space-y-2">
                    <h3 className="text-xl font-display font-bold text-ink-strong flex items-center justify-center gap-2">
                        Assistente Virtual Organiza
                        <Sparkles className="w-4 h-4 text-warning" />
                    </h3>
                    <p className="text-xs text-ink-soft leading-relaxed">
                        Olá! Notei que ainda não definiste a tua intenção e as prioridades inegociáveis para o dia de hoje.
                        Um dia sem intenção clara consome energia em tarefas dispersas. Vamos planejar o teu dia em menos de 1 minuto?
                    </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                        onClick={handleGenerateSuggestion}
                        disabled={isGeneratingSuggestion}
                        className="btn btn-md btn-primary"
                    >
                        {isGeneratingSuggestion ? (
                            <>Analisando tarefas e planos...</>
                        ) : (
                            <>
                                <Sparkles className="w-4 h-4" />
                                Gerar sugestão com IA
                            </>
                        )}
                    </button>
                    <button
                        onClick={() => { setSuggestedByAI(false); setIsEditing(true); }}
                        className="btn btn-md btn-secondary"
                    >
                        <Compass className="w-4 h-4" />
                        Criar manualmente
                    </button>
                </div>
                {(tasks.filter(t => t.status !== 'completed' && (t.dueDate || '').split('T')[0] < new Date().toLocaleDateString('sv-SE')).length > 0 || plans.filter(p => p.status === 'active').length > 0) && (
                    <div className="flex flex-wrap items-center justify-center gap-2 text-micro text-ink-soft font-mono pt-1">
                        <span>{tasks.filter(t => t.status !== 'completed').length} tarefas pendentes</span>
                        <span>•</span>
                        <span>{plans.filter(p => p.status === 'active').length} planos ativos</span>
                        <span>•</span>
                        <span>{goals.filter(g => (g.status ?? 'active') === 'active').length} metas ativas</span>
                    </div>
                )}
            </div>
        );
    }

    // ── 2. Dashboard executivo (leitura) ──
    if (hasPlanningForToday && !isEditing) {
        return (
            <div className="space-y-6 animate-fade-in">
                <div className="bg-primary-soft border border-[color:var(--color-primary)]/30 rounded-xl p-5 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                        <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-warning" />
                            <span className="text-micro font-bold text-primary uppercase tracking-wider font-mono">
                                Intenção Executiva do Dia
                            </span>
                        </div>
                        <h3 className="text-base font-bold text-ink-strong leading-snug">
                            {planning.mainFocus || 'Intenção do dia não especificada.'}
                        </h3>
                    </div>
                    <button
                        onClick={() => setIsEditing(true)}
                        className="btn btn-sm btn-secondary shrink-0"
                    >
                        <Edit3 className="w-3.5 h-3.5" />
                        Ajustar Planejamento
                    </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-surface border border-default rounded-xl p-5 shadow-sm space-y-4">
                        <h4 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans flex items-center gap-2">
                            <CheckSquare className="w-4 h-4 text-primary" />
                            As 3 Prioridades Inegociáveis do Dia
                        </h4>
                        <div className="space-y-2.5">
                            {planning.priorities.map((priority, index) => {
                                if (!priority.text) return null;
                                const linkedTask = priority.taskId ? tasks.find(t => t.id === priority.taskId) : null;
                                const isCompleted = linkedTask?.status === 'completed';
                                return (
                                    <div
                                        key={index}
                                        className={`flex items-center justify-between p-3 rounded-lg border transition-all ${isCompleted
                                            ? 'bg-success-soft border-[color:var(--color-success)]/30 text-ink-soft'
                                            : 'bg-canvas border-default text-ink-strong'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="w-6 h-6 rounded-md bg-primary-soft text-primary font-mono text-xs font-bold flex items-center justify-center shrink-0">
                                                {index + 1}
                                            </span>
                                            <span className={`text-xs font-bold ${isCompleted ? 'line-through opacity-60' : ''}`}>
                                                {priority.text}
                                            </span>
                                        </div>
                                        {linkedTask && (
                                            <span className={`text-micro font-mono font-semibold px-2 py-0.5 rounded-full ${isCompleted ? 'bg-success-soft text-success' : 'bg-primary-soft text-primary'}`}>
                                                {isCompleted ? 'Concluída' : 'Em andamento'}
                                            </span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        {planning.quickNotes && (
                            <div className="pt-4 border-t border-soft space-y-1.5">
                                <span className="text-micro font-bold text-ink-soft uppercase tracking-wider font-mono">
                                    Anotações Rápidas do Dia:
                                </span>
                                <p className="text-xs text-ink-muted bg-canvas p-3 rounded-lg border border-default italic">
                                    "{planning.quickNotes}"
                                </p>
                            </div>
                        )}
                    </div>
                    <div className="space-y-6">
                        <div className="bg-surface border border-default rounded-xl p-4 shadow-sm space-y-3">
                            <div className="flex items-center justify-between pb-2 border-b border-soft">
                                <span className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
                                    Estado de Espírito
                                </span>
                                <span className="text-sm">
                                    {moodLabels[planning.mood]?.emoji} {moodLabels[planning.mood]?.label}
                                </span>
                            </div>
                        </div>
                        <div className="bg-surface border border-default rounded-xl p-4 shadow-sm space-y-3">
                            <div className="flex items-center justify-between pb-2 border-b border-soft">
                                <div className="flex items-center gap-2">
                                    <Droplet className="w-4 h-4 text-info fill-[var(--color-info)]/10" />
                                    <span className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
                                        Hidratação
                                    </span>
                                </div>
                                <span className="text-xs font-bold font-mono text-info">
                                    {planning.waterIntake} / 8 Copos
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-2 justify-center py-1">
                                {Array.from({ length: 8 }).map((_, idx) => {
                                    const isFilled = idx < planning.waterIntake;
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => handleWaterChange(isFilled ? idx : idx + 1)}
                                            className={`w-7 h-10 border rounded-b-lg rounded-t-sm flex flex-col justify-end overflow-hidden transition-all cursor-pointer relative ${isFilled
                                                ? 'border-primary bg-primary-soft'
                                                : 'border-strong hover-border-primary bg-transparent'
                                                }`}
                                        >
                                            {isFilled && (
                                                <div className="w-full bg-primary-graphic h-2/3 animate-pulse shrink-0 relative" />
                                            )}
                                            <div className="absolute inset-0 flex items-center justify-center text-micro font-bold text-ink-soft select-none">
                                                {idx + 1}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ── 3. Formulário de Edição ──
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                {hasPlanningForToday && (
                    <button
                        onClick={() => setIsEditing(false)}
                        className="btn btn-sm btn-secondary"
                    >
                        ← Voltar para a Visão Geral
                    </button>
                )}
                <button
                    id="btn-save-planning"
                    onClick={handleSave}
                    className="btn btn-sm btn-primary ml-auto"
                >
                    {showSavedFeedback ? (
                        <>
                            <Check className="w-4 h-4 text-on-primary" />
                            Planejamento Salvo!
                        </>
                    ) : (
                        <>
                            <Save className="w-4 h-4" />
                            Salvar Planejamento
                        </>
                    )}
                </button>

                <div className="flex items-center gap-2">
                    {(mainFocus.trim() || p1.text.trim()) && (
                        <button
                            type="button"
                            onClick={() => {
                                const tpl = saveAsTemplate({
                                    date: '', mainFocus,
                                    priorities: [p1, p2, p3].filter(p => p.text.trim()),
                                    quickNotes, waterIntake: planning.waterIntake, mood: planning.mood,
                                });
                                const name = prompt('Nome do template:', tpl.title);
                                if (name) renameTemplate(tpl.id, name);
                                setShowTemplateDropdown(false);
                            }}
                            className="px-2 py-1 text-micro font-medium border border-default text-ink-muted hover-text-primary rounded-md transition-colors"
                            title="Salvar planejamento atual como template"
                        >
                            + Template
                        </button>
                    )}
                    {planningTemplates.length > 0 && (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowTemplateDropdown(!showTemplateDropdown)}
                                className="btn btn-sm btn-secondary"
                            >
                                Usar Template ▾
                            </button>
                            {showTemplateDropdown && (
                                <div className="absolute right-0 mt-1 w-56 bg-surface border border-default rounded-lg shadow-lg z-50 py-1 max-h-48 overflow-y-auto">
                                    {planningTemplates.map(tpl => (
                                        <div key={tpl.id} className="flex items-center justify-between px-3 py-1.5 hover-bg-sunken group">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const applied = applyTemplate(tpl);
                                                    setMainFocus(applied.mainFocus);
                                                    setP1(applied.priorities[0] || { text: '' });
                                                    setP2(applied.priorities[1] || { text: '' });
                                                    setP3(applied.priorities[2] || { text: '' });
                                                    setQuickNotes(applied.quickNotes || '');
                                                    setPlanning(prev => ({ ...prev, waterIntake: applied.waterIntake, mood: applied.mood }));
                                                    setShowTemplateDropdown(false);
                                                }}
                                                className="text-xs text-ink text-left flex-1 truncate"
                                            >
                                                {tpl.title}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); deleteTemplate(tpl.id); }}
                                                className="opacity-0 group-hover:opacity-100 text-ink-soft hover-text-error transition-opacity shrink-0"
                                                title="Remover template"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-surface border border-default rounded-lg p-4 shadow-sm space-y-2.5">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-surface-sunken rounded-md text-primary shrink-0">
                                <Calendar className="w-4 h-4" />
                            </div>
                            <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider font-sans">
                                Foco Principal do Dia
                            </h3>
                        </div>
                        <input
                            id="planning-focus-input"
                            type="text"
                            value={mainFocus}
                            onChange={(e) => setMainFocus(e.target.value)}
                            placeholder="Qual é a única coisa que tornará o dia de hoje um sucesso?"
                            className="input w-full"
                        />
                    </div>

                    <div className="bg-surface border border-default rounded-lg p-4 shadow-sm space-y-3.5">
                        <div className="flex items-center gap-2 pb-2 border-b border-soft">
                            <div className="p-1.5 bg-surface-sunken rounded-md text-primary shrink-0">
                                <CheckSquare className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider font-sans">
                                    As 3 Prioridades Inegociáveis
                                </h3>
                                <span className="text-micro text-ink-soft mt-0.5 block font-medium">
                                    Bloqueie tempo na sua agenda para focar exclusivamente nestes 3 itens de alto impacto hoje.
                                </span>
                            </div>
                        </div>
                        <div className="space-y-2.5">
                            {([setP1, setP2, setP3] as const).map((setter, i) => {
                                const value = [p1, p2, p3][i];
                                const colors = ['bg-primary', 'bg-[var(--color-ink-soft)]', 'bg-border'];
                                const textColors = ['text-on-primary', 'text-on-primary', 'text-ink'];
                                return (
                                    <div key={i} className="flex gap-2.5 items-center">
                                        <div className={`w-5.5 h-5.5 rounded ${colors[i]} ${textColors[i]} font-mono text-xs font-bold flex items-center justify-center shrink-0`}>
                                            {i + 1}
                                        </div>
                                        <input
                                            id={`planning-p${i + 1}-input`}
                                            type="text"
                                            value={value.text}
                                            onChange={(e) => setter(prev => ({ ...prev, text: e.target.value }))}
                                            placeholder={`${['Primeira', 'Segunda', 'Terceira'][i]} prioridade...`}
                                            className="input flex-1"
                                        />
                                        <select
                                            id={`planning-p${i + 1}-link`}
                                            value={value.taskId || ''}
                                            onChange={(e) => handleLinkTask(setter, e.target.value)}
                                            title="Vincular a uma tarefa"
                                            className="select shrink-0 w-9 px-1 bg-none"
                                        >
                                            <option value="">🔗</option>
                                            {pendingTasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                                        </select>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="bg-surface border border-default rounded-lg p-4 shadow-sm space-y-2.5">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-surface-sunken rounded-md text-primary shrink-0">
                                <FileText className="w-4 h-4" />
                            </div>
                            <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider font-sans">
                                Anotações e Insights Rápidos
                            </h3>
                        </div>
                        <textarea
                            id="planning-notes-input"
                            rows={4}
                            value={quickNotes}
                            onChange={(e) => setQuickNotes(e.target.value)}
                            placeholder="Idéias, telefones rápidos, lembretes de amanhã ou notas mentais..."
                            className="textarea w-full"
                        />
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-surface border border-default rounded-lg p-4 shadow-sm space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-soft">
                            <div className="p-1.5 bg-surface-sunken rounded-md text-primary shrink-0">
                                <Smile className="w-4 h-4" />
                            </div>
                            <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider font-sans">
                                Estado de Espírito (Mood)
                            </h3>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                            {(Object.keys(moodLabels) as Array<DailyPlanning['mood']>).map((mKey) => {
                                const config = moodLabels[mKey];
                                const isSelected = planning.mood === mKey;
                                return (
                                    <button
                                        key={mKey}
                                        id={`mood-btn-${mKey}`}
                                        type="button"
                                        onClick={() => handleMoodSelect(mKey)}
                                        className={`flex items-center gap-2 p-2 rounded-md border text-xs font-medium transition-all cursor-pointer ${isSelected
                                            ? config.style + ' shadow-inner ring-1 ring-current'
                                            : 'border-strong bg-surface hover-bg-sunken text-ink-muted'
                                            }`}
                                    >
                                        <span className="text-sm">{config.emoji}</span>
                                        <span>{config.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="bg-surface border border-default rounded-lg p-4 shadow-sm space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-soft">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-surface-sunken rounded-md text-primary shrink-0">
                                    <Droplet className="w-4 h-4 text-info fill-[var(--color-info)]/10" />
                                </div>
                                <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider font-sans">
                                    Controle de Hidratação
                                </h3>
                            </div>
                            <span className="text-xs font-bold font-mono text-info">
                                {planning.waterIntake} / 8 Copos
                            </span>
                        </div>
                        <p className="text-micro text-ink-muted leading-normal">
                            Beba pelo menos 2 litros (8 copos) de água diariamente para manter o cérebro afiado e o corpo saudável.
                        </p>
                        <div className="flex flex-wrap gap-2 justify-center py-1">
                            {Array.from({ length: 8 }).map((_, idx) => {
                                const isFilled = idx < planning.waterIntake;
                                return (
                                    <button
                                        key={idx}
                                        id={`water-cup-${idx}`}
                                        type="button"
                                        onClick={() => handleWaterChange(isFilled ? idx : idx + 1)}
                                        className={`w-7 h-10 border rounded-b-lg rounded-t-sm flex flex-col justify-end overflow-hidden transition-all cursor-pointer relative ${isFilled
                                            ? 'border-primary bg-primary-soft'
                                            : 'border-strong hover-border-primary bg-transparent'
                                            }`}
                                    >
                                        {isFilled && (
                                            <div className="w-full bg-primary h-2/3 animate-pulse shrink-0 relative">
                                                <div className="absolute inset-0 bg-[var(--color-primary)]/50 mix-blend-overlay" />
                                            </div>
                                        )}
                                        <div className="absolute inset-0 flex items-center justify-center text-micro font-bold text-ink-soft select-none">
                                            {idx + 1}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="flex justify-between items-center gap-2 pt-1">
                            <button id="btn-sub-water" type="button" onClick={() => handleWaterChange(planning.waterIntake - 1)}
                                className="px-2.5 py-1 text-micro font-bold border border-default rounded-md hover-bg-sunken transition-colors"
                            >
                                - Copo
                            </button>
                            <button id="btn-add-water" type="button" onClick={() => handleWaterChange(planning.waterIntake + 1)}
                                className="btn btn-sm btn-primary"
                            >
                                + Copo
                            </button>
                        </div>
                    </div>

                    {!showSavedFeedback && (
                        <div className="bg-surface-sunken rounded-lg p-3 border border-default flex items-start gap-2.5">
                            <AlertCircle className="w-4 h-4 text-ink shrink-0 mt-0.5" />
                            <p className="text-micro text-ink-muted leading-normal">
                                <strong>Dica de Produtividade:</strong> Lembre-se de clicar em <strong>Salvar Planejamento</strong> no topo para persistir suas prioridades e notas. Seus copos de água e estado de humor são salvos instantaneamente.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}