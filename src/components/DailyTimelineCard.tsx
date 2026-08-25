/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * DailyTimelineCard.tsx — Item 11 da Auditoria.
 * SRP: renderizar timeline visual das tarefas do dia com indicador de carga.
 */

import { Clock, AlertTriangle } from 'lucide-react';
import { Task } from '../types';
import { isSameDay } from '../data/dateUtils';

function getHour(dateStr?: string): number | null {
    if (!dateStr) return null;
    const parts = dateStr.split(':');
    const h = parseInt(parts[0], 10);
    return isNaN(h) || h < 0 || h > 23 ? null : h;
}

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6);
const MAX_VISIBLE = 6;

interface DailyTimelineCardProps {
    tasks: Task[];
    todayStr: string;
    collapsed?: boolean;
    onToggle?: () => void;
}

export default function DailyTimelineCard({ tasks, todayStr, collapsed, onToggle }: DailyTimelineCardProps) {
    // T2 (auditoria Rodada 2): comparação normalizada — `t.dueDate === todayStr`
    // falhava com dueDate timestamptz (hora embutida no timestamp).
    const todayTasks = tasks.filter(t => t.status !== 'completed' && isSameDay(t.dueDate, todayStr)).slice(0, MAX_VISIBLE);
    const totalMin = todayTasks.reduce((s, t) => s + (t.estimateMinutes || 0), 0);
    const totalH = totalMin / 60;
    const loadClr = totalH < 4 ? 'bg-emerald-500' : totalH < 6 ? 'bg-amber-500' : 'bg-red-500';
    const loadLbl = totalH < 4 ? 'Leve' : totalH < 6 ? 'Moderado' : 'Pesado';

    return (
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800/80 mb-3">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400"><Clock className="w-4 h-4" /></div>
                    <h3 className="text-[11px] uppercase font-bold text-gray-500 dark:text-zinc-400 tracking-wider font-sans">Timeline do Dia</h3>
                </div>
                <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-mono font-bold ${totalH >= 4 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>{loadLbl} ({totalH.toFixed(1)}h)</span>
                    {onToggle && <button onClick={onToggle} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold">{collapsed ? 'Expandir' : 'Recolher'}</button>}
                </div>
            </div>

            {collapsed ? (
                <div className="flex items-center gap-3 py-1">
                    <div className="flex-1 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden"><div className={`h-full rounded-full ${loadClr}`} style={{ width: `${Math.min(totalH / 8 * 100, 100)}%` }} /></div>
                    <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 shrink-0">{todayTasks.length} tarefa{todayTasks.length !== 1 ? 's' : ''}</span>
                </div>
            ) : (
                <div className="space-y-2">
                    {todayTasks.length === 0 && <div className="text-center py-3 text-xs text-zinc-400 dark:text-zinc-500 italic">Nenhuma tarefa agendada para hoje.</div>}
                    <div className="flex items-end gap-0.5 h-6 mb-1 px-1">
                        {HOURS.map(h => (
                            <div key={h} className="flex-1 flex flex-col items-center">
                                <div className="w-px h-1.5 bg-zinc-200 dark:bg-zinc-700" />
                                {h % 3 === 0 && <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 mt-0.5">{h}h</span>}
                            </div>
                        ))}
                    </div>
                    {todayTasks.map(task => {
                        const hour = getHour(task.dueTime);
                        const pct = hour != null ? ((hour - 6) / 16) * 100 : null;
                        return (
                            <div key={task.id} className="flex items-center gap-2 text-xs group">
                                <span className="w-10 text-right shrink-0 text-[11px] font-mono text-zinc-400 dark:text-zinc-500 tabular-nums">{task.dueTime || '--:--'}</span>
                                <div className="flex-1 relative h-5">{pct != null && <div className="absolute top-1/2 -translate-y-1/2 h-1 rounded-full opacity-40" style={{ left: `${pct}%`, width: '4px', backgroundColor: task.priority === 'critical' ? '#ef4444' : '#6366f1' }} />}</div>
                                <span className={`font-semibold truncate max-w-[200px] ${task.priority === 'critical' ? 'text-red-700 dark:text-red-400' : 'text-zinc-700 dark:text-zinc-300'}`}>
                                    {task.priority === 'critical' && <AlertTriangle className="w-3 h-3 inline mr-1 text-red-500" />}{task.title}
                                </span>
                                {task.estimateMinutes && <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 shrink-0 tabular-nums">{task.estimateMinutes >= 60 ? `${Math.round(task.estimateMinutes / 60)}h` : `${task.estimateMinutes}m`}</span>}
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-2">
                <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Carga</span>
                <div className="flex-1 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden"><div className={`h-full rounded-full ${loadClr}`} style={{ width: `${Math.min(totalH / 8 * 100, 100)}%` }} /></div>
                <span className={`text-[11px] font-mono font-bold ${totalH >= 6 ? 'text-red-600 dark:text-red-400' : 'text-zinc-400 dark:text-zinc-500'}`}>{totalMin}m</span>
            </div>
        </div>
    );
}