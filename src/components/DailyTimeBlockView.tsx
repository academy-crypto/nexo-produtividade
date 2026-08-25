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
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center shadow-sm">
                <Clock className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Sem time blocks definidos</h3>
                <p className="text-xs text-zinc-400">Defina suas prioridades no planejamento diário e atribua horários a cada uma.</p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                        Timeline do Dia
                    </h3>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-500">
                    <span>{blockedPriorities.length} blocos alocados</span>
                    <span className="text-indigo-500">{unblockedPriorities.length} pendentes</span>
                </div>
            </div>

            <div className="relative">
                <div className="absolute left-[72px] top-0 bottom-0 w-0.5 bg-zinc-200 dark:bg-zinc-700" />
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
                                className={`flex items-start gap-3 min-h-[36px] py-1 px-2 rounded-md transition-colors ${isCurrentHour ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}`}
                            >
                                <div className="w-16 text-right shrink-0">
                                    <span className={`text-[11px] font-mono font-bold tabular-nums ${isCurrentHour ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-400 dark:text-zinc-500'}`}>
                                        {formatHour(hour)}
                                    </span>
                                </div>

                                <div className="relative flex items-center justify-center shrink-0" style={{ width: 20 }}>
                                    <div className={`w-2.5 h-2.5 rounded-full border-2 z-10 ${hasContent ? 'bg-indigo-500 border-indigo-300 dark:border-indigo-700' : isCurrentHour ? 'bg-amber-400 border-amber-200 dark:border-amber-800' : 'bg-white dark:bg-zinc-800 border-zinc-300 dark:border-zinc-600'}`} />
                                </div>

                                <div className="flex-1 flex flex-wrap gap-1.5 min-h-[24px] items-start">
                                    {blocked.map((p, pi) => {
                                        const linkedTask = p.taskId ? tasks.find(t => t.id === p.taskId) : null;
                                        return (
                                            <div key={pi} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-100 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/20 rounded-lg text-xs">
                                                <span className="w-4 h-4 rounded bg-indigo-500 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                                                    {pi + 1}
                                                </span>
                                                <span className="font-bold text-indigo-700 dark:text-indigo-300">{p.text}</span>
                                                {linkedTask && <span className="text-[11px] text-indigo-400 font-mono">🔗</span>}
                                                <span className="text-[11px] font-mono text-indigo-400">{p.timeSlot}</span>
                                                {onRemoveTimeSlot && (
                                                    <button onClick={() => onRemoveTimeSlot(pi)} className="text-zinc-400 hover:text-red-500 ml-1" title="Remover time block">×</button>
                                                )}
                                            </div>
                                        );
                                    })}
                                    {tasksAtHour.map(t => (
                                        <div key={t.id} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs">
                                            <Briefcase className="w-3 h-3 text-zinc-400" />
                                            <span className="text-zinc-600 dark:text-zinc-400">{t.title}</span>
                                            <span className="text-[11px] font-mono text-zinc-400">{t.dueTime}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {unblockedPriorities.length > 0 && (
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <p className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider font-mono mb-2">
                        Ainda não alocadas ({unblockedPriorities.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {unblockedPriorities.map((p, pi) => {
                            const originalIndex = priorities.indexOf(p);
                            return (
                                <div key={pi} className="flex items-center gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg text-xs">
                                        <span className="w-4 h-4 rounded bg-amber-400 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                                            {originalIndex + 1}
                                        </span>
                                        <span className="text-amber-700 dark:text-amber-300 font-medium">{p.text}</span>
                                        {onAddTimeSlot && (
                                            <select
                                                value=""
                                                onChange={(e) => { if (e.target.value) onAddTimeSlot(originalIndex, e.target.value); }}
                                                className="text-[11px] bg-amber-100 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded px-1 py-0.5 text-amber-700 dark:text-amber-300 cursor-pointer"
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

            <div className="flex items-center gap-4 text-[11px] text-zinc-400 font-mono pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" /> Prioridades</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-zinc-400 inline-block" /> Tarefas com hora</span>
                <span className="flex items-center gap-1 ml-auto"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Hora atual</span>
            </div>
        </div>
    );
}