/**
 * FASE 3.3 — Time Blocking: visão de timeline do planejamento diário.
 * Mostra as prioridades do dia como blocos de tempo numa linha do tempo visual.
 */
import React from 'react';
import { DailyPlanning, Task } from '../types';
import { Clock, Calendar, Briefcase } from 'lucide-react';

interface DailyTimeBlockViewProps {
    planning: DailyPlanning;
    tasks: Task[];
    onAddTimeSlot?: (priorityIndex: number, time: string) => void;
    onRemoveTimeSlot?: (priorityIndex: number) => void;
}

const HOUR_SLOTS = Array.from({ length: 17 }, (_, i) => i + 6);

function formatHour(h: number): string {
    return `${String(h).padStart(2, '0')}:00`;
}

export default function DailyTimeBlockView({ planning, tasks, onAddTimeSlot, onRemoveTimeSlot }: DailyTimeBlockViewProps) {
    const priorities = planning.priorities.filter(p => p.text.trim());
    const todayStr = new Date().toLocaleDateString('sv-SE');
    const todayTasks = tasks.filter(t => {
        const d = t.dueDate?.includes('T') ? t.dueDate.split('T')[0] : t.dueDate;
        return t.status !== 'completed' && d === todayStr;
    });

    const blockedPriorities = priorities.filter(p => p.timeSlot);
    const unblockedPriorities = priorities.filter(p => !p.timeSlot);

    if (priorities.length === 0 && todayTasks.length === 0) {
        return (
            <div className="bg-surface border border-default rounded-xl p-8 text-center shadow-sm">
                <Clock className="w-10 h-10 text-ink-soft mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-ink-muted mb-1">Sem time blocks definidos</h3>
                <p className="text-xs text-ink-soft">Defina suas prioridades no planejamento diário e atribua horários a cada uma.</p>
            </div>
        );
    }

    return (
        <div className="bg-surface border border-default rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
                        Timeline do Dia
                    </h3>
                </div>
                <div className="flex items-center gap-3 text-micro font-mono text-ink-muted">
                    <span>{blockedPriorities.length} blocos alocados</span>
                    <span className="text-primary">{unblockedPriorities.length} pendentes</span>
                </div>
            </div>

            <div className="relative">
                <div className="absolute left-[72px] top-0 bottom-0 w-0.5 bg-border" />
                <div className="space-y-1">
                    {HOUR_SLOTS.map(hour => {
                        const blocked = blockedPriorities.filter(p => {
                            const h = parseInt((p.timeSlot || '').split(':')[0]);
                            return h === hour;
                        });
                        const tasksAtHour = todayTasks.filter(t => {
                            const h = t.dueTime ? parseInt(t.dueTime.split(':')[0]) : null;
                            return h === hour;
                        });
                        const hasContent = blocked.length > 0 || tasksAtHour.length > 0;
                        const isCurrentHour = new Date().getHours() === hour;

                        return (
                            <div
                                key={hour}
                                className={`flex items-start gap-3 min-h-[36px] py-1 px-2 rounded-md transition-colors ${isCurrentHour ? 'bg-primary-soft' : ''}`}
                            >
                                <div className="w-16 text-right shrink-0">
                                    <span className={`text-micro font-mono font-bold tabular-nums ${isCurrentHour ? 'text-primary' : 'text-ink-soft'}`}>
                                        {formatHour(hour)}
                                    </span>
                                </div>

                                <div className="relative flex items-center justify-center shrink-0" style={{ width: 20 }}>
                                    <div className={`w-2.5 h-2.5 rounded-full border-2 z-10 ${hasContent ? 'bg-primary-graphic border-[color:var(--color-primary)]/30' : isCurrentHour ? 'bg-warning border-[color:var(--color-warning)]/30' : 'bg-surface border-strong'}`} />
                                </div>

                                <div className="flex-1 flex flex-wrap gap-1.5 min-h-[24px] items-start">
                                    {blocked.map((p, pi) => {
                                        const linkedTask = p.taskId ? tasks.find(t => t.id === p.taskId) : null;
                                        return (
                                            <div key={pi} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-primary-soft border border-[color:var(--color-primary)]/30 rounded-lg text-xs">
                                                <span className="w-4 h-4 rounded bg-primary text-on-primary flex items-center justify-center text-micro font-bold shrink-0">
                                                    {pi + 1}
                                                </span>
                                                <span className="font-bold text-primary">{p.text}</span>
                                                {linkedTask && <span className="text-micro text-primary font-mono">🔗</span>}
                                                <span className="text-micro font-mono text-primary">{p.timeSlot}</span>
                                                {onRemoveTimeSlot && (
                                                    <button onClick={() => onRemoveTimeSlot(pi)} className="text-ink-soft hover-text-error ml-1" title="Remover time block">×</button>
                                                )}
                                            </div>
                                        );
                                    })}
                                    {tasksAtHour.map(t => (
                                        <div key={t.id} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-surface-sunken border border-default rounded-lg text-xs">
                                            <Briefcase className="w-3 h-3 text-ink-soft" />
                                            <span className="text-ink-muted">{t.title}</span>
                                            <span className="text-micro font-mono text-ink-soft">{t.dueTime}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {unblockedPriorities.length > 0 && (
                <div className="pt-3 border-t border-soft">
                    <p className="text-micro font-bold text-ink-soft uppercase tracking-wider font-mono mb-2">
                        Ainda não alocadas ({unblockedPriorities.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {unblockedPriorities.map((p, pi) => {
                            const originalIndex = priorities.indexOf(p);
                            return (
                                <div key={pi} className="flex items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-warning-soft border border-[color:var(--color-warning)]/30 rounded-lg text-xs">
                                        <span className="w-4 h-4 rounded bg-warning text-on-primary flex items-center justify-center text-micro font-bold shrink-0">
                                            {originalIndex + 1}
                                        </span>
                                        <span className="text-warning font-medium">{p.text}</span>
                                        {onAddTimeSlot && (
                                            <select aria-label="Adicionar horário"
                                                value=""
                                                onChange={(e) => { if (e.target.value) onAddTimeSlot(originalIndex, e.target.value); }}
                                                className="select cursor-pointer"
                                            >
                                                <option value="">+ horário</option>
                                                {HOUR_SLOTS.map(h => <option key={h} value={formatHour(h)}>{formatHour(h)}</option>)}
                                            </select>
                                        )}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="flex items-center gap-4 text-micro text-ink-soft font-mono pt-2 border-t border-soft">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary-graphic inline-block" /> Prioridades</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[var(--color-ink-faint)] inline-block" /> Tarefas com hora</span>
                <span className="flex items-center gap-1 ml-auto"><span className="w-2 h-2 rounded-full bg-warning inline-block" /> Hora atual</span>
            </div>
        </div>
    );
}