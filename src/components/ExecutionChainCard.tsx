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
        <div className="bg-surface border border-default rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                <h3 className="text-xs font-bold text-ink-strong uppercase tracking-wider font-sans">
                    Cadeia de Execução Hoje
                </h3>
                <span className="text-micro text-ink-soft font-mono ml-auto">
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
                        <div key={task.id} className="flex items-center gap-2 p-3 bg-canvas border border-default rounded-lg">
                            {/* Plano → Meta → Tarefa */}
                            <div className="flex items-center gap-1.5 text-micro font-mono flex-wrap min-w-0 flex-1">
                                {plan && (
                                    <>
                                        <span className="badge badge-primary inline-flex">
                                            <Briefcase className="w-3 h-3" /> {plan.title}
                                        </span>
                                        <ArrowRight className="w-3 h-3 text-ink-soft shrink-0" />
                                    </>
                                )}
                                {derivedGoal && (
                                    <>
                                        <span className="badge badge-primary inline-flex">
                                            <Target className="w-3 h-3" /> {derivedGoal.title}
                                        </span>
                                        <ArrowRight className="w-3 h-3 text-ink-soft shrink-0" />
                                    </>
                                )}
                                <span className="badge badge-success inline-flex">
                                    <CheckSquare className="w-3 h-3" /> {task.title}
                                </span>
                            </div>

                            {/* Badge de conclusão */}
                            <span className="badge badge-success shrink-0">
                                ✓ Concluída
                            </span>
                        </div>
                    );
                })}
            </div>

            {allChainItems.length === 0 && (
                <p className="text-micro text-ink-soft italic text-center py-2">
                    Nenhuma tarefa concluída hoje com rastreamento de plano ou meta.
                </p>
            )}
        </div>
    );
}