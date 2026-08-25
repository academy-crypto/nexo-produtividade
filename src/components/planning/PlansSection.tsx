/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * FASE 3 — Refatoração SLR: PlansSection extraída do PlanningView.
 * Responsabilidade única: CRUD de planos estratégicos (cards, criação, edição, exclusão).
 */
import React, { useState } from 'react';
import {
    Plus,
    Trash2,
    Edit3,
    Briefcase,
    X,
    Target,
    CalendarDays,
} from 'lucide-react';
import { Plan, PlanCategory, PlanDuration, PlanStatus, Goal, Milestone } from '../../types';
import ConfirmDialog from '../ConfirmDialog';

interface PlansSectionProps {
    plans: Plan[];
    setPlans: React.Dispatch<React.SetStateAction<Plan[]>>;
    goals: Goal[];
}

export default function PlansSection({ plans, setPlans, goals }: PlansSectionProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
    const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<PlanCategory>('Profissional');
    const [duration, setDuration] = useState<PlanDuration>('Médio Prazo');
    const [status, setStatus] = useState<PlanStatus>('active');
    const [goalId, setGoalId] = useState<string>('');
    const [startDate, setStartDate] = useState<string>('');
    const [targetDate, setTargetDate] = useState<string>('');
    const [milestones, setMilestones] = useState<Milestone[]>([]);
    const [newMilestoneTitle, setNewMilestoneTitle] = useState('');

    const handleOpenCreateModal = () => {
        setEditingPlan(null);
        setTitle(''); setDescription(''); setCategory('Profissional');
        setDuration('Médio Prazo'); setStatus('active'); setGoalId('');
        setStartDate(''); setTargetDate(''); setMilestones([]);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (plan: Plan) => {
        setEditingPlan(plan);
        setTitle(plan.title); setDescription(plan.description);
        setCategory(plan.category); setDuration(plan.duration);
        setStatus(plan.status); setGoalId(plan.goalId || '');
        setStartDate(plan.startDate || ''); setTargetDate(plan.targetDate || '');
        setMilestones(plan.milestones || []);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => { setIsModalOpen(false); setEditingPlan(null); };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;
        const planData = {
            title, description, category, duration, status,
            goalId: goalId || undefined,
            startDate: startDate || undefined,
            targetDate: targetDate || undefined,
            milestones: milestones.length > 0 ? milestones : undefined,
        };
        if (editingPlan) {
            setPlans(prev => prev.map(p => p.id === editingPlan.id ? { ...p, ...planData } : p));
        } else {
            const newPlan: Plan = {
                id: 'p_' + Math.random().toString(36).substr(2, 9),
                ...planData,
                createdAt: new Date().toISOString(),
            };
            setPlans(prev => [newPlan, ...prev]);
        }
        handleCloseModal();
    };

    const handleAddMilestone = () => {
        if (!newMilestoneTitle.trim()) return;
        setMilestones(prev => [...prev, { id: 'ms_' + Math.random().toString(36).substr(2, 9), title: newMilestoneTitle.trim(), completed: false }]);
        setNewMilestoneTitle('');
    };
    const handleToggleMilestone = (id: string) => {
        setMilestones(prev => prev.map(m => m.id === id ? { ...m, completed: !m.completed } : m));
    };
    const handleRemoveMilestone = (id: string) => {
        setMilestones(prev => prev.filter(m => m.id !== id));
    };
    const milestoneProgress = milestones.length > 0 ? Math.round((milestones.filter(m => m.completed).length / milestones.length) * 100) : 0;

    const handleDelete = (id: string) => {
        setDeletingPlanId(id);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-end">
                <button
                    id="btn-new-plan"
                    onClick={handleOpenCreateModal}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                >
                    <Plus className="w-4 h-4" />
                    Novo Plano
                </button>
            </div>

            {plans.length === 0 ? (
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-12 text-center shadow-sm">
                    <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Briefcase className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">Nenhum plano cadastrado</h3>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto mb-6">
                        Comece a organizar suas ideias e projetos de longo prazo criando seu primeiro plano.
                    </p>
                    <button onClick={handleOpenCreateModal}
                        className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Criar meu primeiro plano
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {plans.map(plan => (
                        <div key={plan.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col group">
                            <div className="flex justify-between items-start mb-3">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium uppercase tracking-wider bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400">
                                    {plan.category}
                                </span>
                                <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleOpenEditModal(plan)}
                                        className="p-1.5 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                        title="Editar plano"
                                    >
                                        <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(plan.id)}
                                        className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                        title="Excluir plano"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-2 leading-tight">{plan.title}</h3>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-3 mb-4 flex-1">
                                {plan.description || <span className="italic opacity-50">Sem descrição...</span>}
                            </p>

                            {plan.goalId && (
                                <div className="flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mb-3 -mt-2">
                                    <Target className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{goals.find(g => g.id === plan.goalId)?.title || 'Meta removida'}</span>
                                </div>
                            )}

                            {(plan.startDate || plan.targetDate) && (
                                <div className="flex items-center gap-2 text-[11px] text-zinc-400 dark:text-zinc-500 font-mono mb-3 -mt-1">
                                    <CalendarDays className="w-3 h-3 shrink-0" />
                                    <span>
                                        {plan.startDate ? new Date(plan.startDate + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                        {' → '}
                                        {plan.targetDate ? new Date(plan.targetDate + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                    </span>
                                </div>
                            )}

                            {plan.milestones && plan.milestones.length > 0 && (
                                <div className="mb-3 space-y-1.5">
                                    <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                                        <span>{plan.milestones.filter(m => m.completed).length}/{plan.milestones.length} etapas</span>
                                        <span>{Math.round((plan.milestones.filter(m => m.completed).length / plan.milestones.length) * 100)}%</span>
                                    </div>
                                    <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-1 rounded-full overflow-hidden">
                                        <div className="h-full bg-emerald-500 transition-all rounded-full" style={{ width: `${Math.round((plan.milestones.filter(m => m.completed).length / plan.milestones.length) * 100)}%` }} />
                                    </div>
                                    <div className="space-y-0.5 max-h-20 overflow-y-auto">
                                        {plan.milestones.slice(0, 3).map(m => (
                                            <div key={m.id} className="flex items-center gap-1.5 text-[11px]">
                                                <span className={`w-3 h-3 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold ${m.completed ? 'bg-emerald-500 text-white' : 'border border-zinc-300 dark:border-zinc-600'}`}>
                                                    {m.completed ? '✓' : ''}
                                                </span>
                                                <span className={`truncate ${m.completed ? 'line-through text-zinc-400' : 'text-zinc-600 dark:text-zinc-400'}`}>{m.title}</span>
                                            </div>
                                        ))}
                                        {plan.milestones.length > 3 && (
                                            <span className="text-[11px] text-zinc-400 italic">+{plan.milestones.length - 3} mais...</span>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
                                <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                                    <CalendarDays className="w-3.5 h-3.5" />
                                    {plan.duration}
                                </div>
                                <div className={`text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${plan.status === 'completed' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' :
                                    plan.status === 'archived' ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400' :
                                        'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                    }`}>
                                    {plan.status === 'completed' ? 'Concluído' : plan.status === 'archived' ? 'Arquivado' : 'Em Andamento'}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal de criação/edição */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
                    <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-zinc-200 dark:border-zinc-800">
                        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-zinc-100 dark:border-zinc-800">
                            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                                {editingPlan ? 'Editar Plano' : 'Novo Plano'}
                            </h3>
                            <button onClick={handleCloseModal}
                                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                    Título do Plano <span className="text-red-500">*</span>
                                </label>
                                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Ex: Transição de Carreira..."
                                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                                    Descrição e Objetivos
                                </label>
                                <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Detalhe o que você quer alcançar com este plano..."
                                    rows={3}
                                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow resize-none"
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Categoria</label>
                                    <select value={category} onChange={(e) => setCategory(e.target.value as PlanCategory)}
                                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="Pessoal">Pessoal</option>
                                        <option value="Familiar">Familiar</option>
                                        <option value="Profissional">Profissional</option>
                                        <option value="Financeiro">Financeiro</option>
                                        <option value="Saúde">Saúde</option>
                                        <option value="Estudos">Estudos</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Prazo</label>
                                    <select value={duration} onChange={(e) => setDuration(e.target.value as PlanDuration)}
                                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="Curto Prazo">Curto Prazo</option>
                                        <option value="Médio Prazo">Médio Prazo</option>
                                        <option value="Longo Prazo">Longo Prazo</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Meta Vinculada (opcional)</label>
                                <select value={goalId} onChange={(e) => setGoalId(e.target.value)}
                                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="">Nenhuma</option>
                                    {goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Status</label>
                                <select value={status} onChange={(e) => setStatus(e.target.value as PlanStatus)}
                                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="active">Em Andamento</option>
                                    <option value="completed">Concluído</option>
                                    <option value="archived">Arquivado</option>
                                </select>
                            </div>
                            {/* Datas do plano */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Data de Início</label>
                                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Data Alvo</label>
                                    <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)}
                                        className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>
                            {/* Milestones */}
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Etapas (Milestones)</label>
                                {milestones.length > 0 && (
                                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                        {milestones.map(m => (
                                            <div key={m.id} className="flex items-center gap-2 p-2 rounded-md bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800">
                                                <button type="button" onClick={() => handleToggleMilestone(m.id)}
                                                    className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${m.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-zinc-300 dark:border-zinc-600'}`}
                                                >
                                                    {m.completed && <span className="text-[11px] font-bold">✓</span>}
                                                </button>
                                                <span className={`text-xs flex-1 ${m.completed ? 'line-through text-zinc-400' : 'text-zinc-700 dark:text-zinc-300'}`}>{m.title}</span>
                                                <button type="button" onClick={() => handleRemoveMilestone(m.id)} className="text-zinc-400 hover:text-red-500 shrink-0">
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {milestones.length > 0 && (
                                    <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-1 rounded-full overflow-hidden">
                                        <div className="h-full bg-emerald-500 transition-all rounded-full" style={{ width: `${milestoneProgress}%` }} />
                                    </div>
                                )}
                                <div className="flex gap-2">
                                    <input type="text" value={newMilestoneTitle} onChange={(e) => setNewMilestoneTitle(e.target.value)}
                                        placeholder="Nova etapa..."
                                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddMilestone(); } }}
                                        className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                    <button type="button" onClick={handleAddMilestone} disabled={!newMilestoneTitle.trim()}
                                        className="px-3 py-1.5 text-xs font-medium bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 rounded-lg hover:bg-indigo-200 dark:hover:bg-indigo-500/30 disabled:opacity-40 transition-colors"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800 mt-2">
                                <button type="button" onClick={handleCloseModal}
                                    className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button type="submit" disabled={!title.trim()}
                                    className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                                >
                                    {editingPlan ? 'Salvar Alterações' : 'Criar Plano'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!deletingPlanId}
                title="Excluir Plano Estratégico"
                message="Tem certeza de que deseja excluir este plano? Esta ação não pode ser desfeita."
                confirmLabel="Excluir"
                variant="danger"
                onConfirm={() => {
                    if (deletingPlanId) {
                        setPlans(prev => prev.filter(p => p.id !== deletingPlanId));
                    }
                    setDeletingPlanId(null);
                }}
                onCancel={() => setDeletingPlanId(null)}
            />
        </div>
    );
}