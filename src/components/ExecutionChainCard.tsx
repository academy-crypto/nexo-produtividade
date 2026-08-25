/**
 * FASE 3.2 — Workflow Plano → Meta → Tarefa → Planejamento.
 * Card que mostra a cadeia de execução completa para tarefas concluídas hoje
 * que estão vinculadas a um Plano e/ou Meta.
 */
import React from 'react';
import { Task, Goal, Plan, DailyPlanning } from '../types';
import { Briefcase, Target, CheckSquare, ArrowRight, Layers, Calendar } from 'lucide-react';

interface ExecutionChainCardProps {
    tasks: Task[];
    goals: Goal[];
    plans: Plan[];
    planning: DailyPlanning;
}

export default function ExecutionChainCard({ tasks, goals, plans, planning }: ExecutionChainCardProps) {
    const todayStr = new Date().toLocaleDateString('sv-SE');

    // Tarefas concluídas hoje que têm planId ou goalId
    const completedToday = tasks.filter(t => {
        const completedDate = t.completedAt?.split('T')[0] || (t.status === 'completed' ? todayStr : null);
        return completedDate === todayStr && (t.planId || t.goalId);
    });

    // Tarefas da prioridade do planejamento diário que estão vinculadas a planos
    const plannedPriorities = planning.priorities
        .filter(p => p.taskId)
        .map(p => tasks.find(t => t.id === p.taskId))
        .filter((t): t is Task => !!t && (!!t.planId || !!t.goalId))
        .filter(t => t.status === 'completed');

    // União: concluídas hoje + prioridades planejadas concluídas
    const allChainItems = [...new Map([...completedToday, ...plannedPriorities].map(t => [t.id, t])).values()];

    if (allChainItems.length === 0) return null;

    return (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-500" />
                <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider font-sans">
                    Cadeia de Execução Hoje
                </h3>
                <span className="text-[11px] text-zinc-400 font-mono ml-auto">
                    {allChainItems.length} conclusões rastreadas
                </span>
            </div>

            <div className="space-y-3">
                {allChainItems.slice(0, 5).map(task => {
                    const plan = task.planId ? plans.find(p => p.id === task.planId) : null;
                    const goal = task.goalId ? goals.find(g => g.id === task.goalId) : null;
                    // Se a tarefa tem planId, usa a meta vinculada ao plano; senão, usa goalId direto
                    const derivedGoal = goal || (plan?.goalId ? goals.find(g => g.id === plan.goalId) : null);

                    return (
                        <div key={task.id} className="flex items-center gap-2 p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                            {/* Plano → Meta → Tarefa */}
                            <div className="flex items-center gap-1.5 text-[11px] font-mono flex-wrap min-w-0 flex-1">
                                {plan && (
                                    <>
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 rounded font-bold">
                                            <Briefcase className="w-3 h-3" /> {plan.title}
                                        </span>
                                        <ArrowRight className="w-3 h-3 text-zinc-300 dark:text-zinc-600 shrink-0" />
                                    </>
                                )}
                                {derivedGoal && (
                                    <>
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-purple-100 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 rounded font-bold">
                                            <Target className="w-3 h-3" /> {derivedGoal.title}
                                        </span>
                                        <ArrowRight className="w-3 h-3 text-zinc-300 dark:text-zinc-600 shrink-0" />
                                    </>
                                )}
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded font-bold line-through opacity-80">
                                    <CheckSquare className="w-3 h-3" /> {task.title}
                                </span>
                            </div>

                            {/* Badge de conclusão */}
                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full shrink-0">
                                ✓ Concluída
                            </span>
                        </div>
                    );
                })}
            </div>

            {allChainItems.length === 0 && (
                <p className="text-[11px] text-zinc-400 italic text-center py-2">
                    Nenhuma tarefa concluída hoje com rastreamento de plano ou meta.
                </p>
            )}
        </div>
    );
}