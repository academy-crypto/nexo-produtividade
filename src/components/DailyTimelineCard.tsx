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
    const todayTasks = tasks.filter(t => t.status !== 'completed' && t.dueDate === todayStr).slice(0, MAX_VISIBLE);
    const totalMin = todayTasks.reduce((s, t) => s + (t.estimateMinutes || 0), 0);
    const totalH = totalMin / 60;
    const loadClr = totalH < 4 ? 'bg-success' : totalH < 6 ? 'bg-warning' : 'bg-error';
    const loadLbl = totalH < 4 ? 'Leve' : totalH < 6 ? 'Moderado' : 'Pesado';

    return (
        <div className="bg-surface border border-default rounded-lg p-4 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-soft mb-3">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-md bg-info-soft text-info"><Clock className="w-4 h-4" /></div>
                    <h3 className="text-micro uppercase font-bold text-ink-muted tracking-wider font-sans">Timeline do Dia</h3>
                </div>
                <div className="flex items-center gap-2">
                    <span className={`text-micro font-mono font-bold ${totalH >= 4 ? 'text-error' : 'text-success'}`}>{loadLbl} ({totalH.toFixed(1)}h)</span>
                    {onToggle && <button onClick={onToggle} className="text-micro text-primary hover:underline font-semibold">{collapsed ? 'Expandir' : 'Recolher'}</button>}
                </div>
            </div>

            {collapsed ? (
                <div className="flex items-center gap-3 py-1">
                    <div className="flex-1 h-1.5 rounded-full bg-surface-sunken overflow-hidden"><div className={`h-full rounded-full ${loadClr}`} style={{ width: `${Math.min(totalH / 8 * 100, 100)}%` }} /></div>
                    <span className="text-micro font-mono text-ink-soft shrink-0">{todayTasks.length} tarefa{todayTasks.length !== 1 ? 's' : ''}</span>
                </div>
            ) : (
                <div className="space-y-2">
                    {todayTasks.length === 0 && <div className="text-center py-3 text-xs text-ink-soft italic">Nenhuma tarefa agendada para hoje.</div>}
                    <div className="flex items-end gap-0.5 h-6 mb-1 px-1">
                        {HOURS.map(h => (
                            <div key={h} className="flex-1 flex flex-col items-center">
                                <div className="w-px h-1.5 bg-border" />
                                {h % 3 === 0 && <span className="text-micro font-mono text-ink-soft mt-0.5">{h}h</span>}
                            </div>
                        ))}
                    </div>
                    {todayTasks.map(task => {
                        const hour = getHour(task.dueTime);
                        const pct = hour != null ? ((hour - 6) / 16) * 100 : null;
                        return (
                            <div key={task.id} className="flex items-center gap-2 text-xs group">
                                <span className="w-10 text-right shrink-0 text-micro font-mono text-ink-soft tabular-nums">{task.dueTime || '--:--'}</span>
                                <div className="flex-1 relative h-5">{pct != null && <div className="absolute top-1/2 -translate-y-1/2 h-1 rounded-full opacity-40" style={{ left: `${pct}%`, width: '4px', backgroundColor: task.priority === 'critical' ? 'var(--color-error)' : 'var(--color-primary)' }} />}</div>
                                <span className={`font-semibold truncate max-w-[200px] ${task.priority === 'critical' ? 'text-error' : 'text-ink'}`}>
                                    {task.priority === 'critical' && <AlertTriangle className="w-3 h-3 inline mr-1 text-error" />}{task.title}
                                </span>
                                {task.estimateMinutes && <span className="text-micro font-mono text-ink-soft shrink-0 tabular-nums">{task.estimateMinutes >= 60 ? `${Math.round(task.estimateMinutes / 60)}h` : `${task.estimateMinutes}m`}</span>}
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="mt-3 pt-2 border-t border-soft flex items-center gap-2">
                <span className="text-micro font-mono text-ink-soft uppercase tracking-wider">Carga</span>
                <div className="flex-1 h-1.5 rounded-full bg-surface-sunken overflow-hidden"><div className={`h-full rounded-full ${loadClr}`} style={{ width: `${Math.min(totalH / 8 * 100, 100)}%` }} /></div>
                <span className={`text-micro font-mono font-bold ${totalH >= 6 ? 'text-error' : 'text-ink-soft'}`}>{totalMin}m</span>
            </div>
        </div>
    );
}