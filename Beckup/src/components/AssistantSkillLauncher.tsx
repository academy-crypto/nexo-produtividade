/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AISkill, Task, Goal, Habit, CompositeReviewAction } from '../types';
import { NATIVE_SKILLS } from '../data/repository';
import {
  Compass,
  Sparkles,
  ArrowRight,
  Flag,
  Activity,
  Calendar,
  BookOpen,
  Zap,
  BarChart2,
  CheckCircle2,
  Plus,
  Play,
  ArrowLeft,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  Check,
  X,
  FileCode,
  Info,
} from 'lucide-react';

interface AssistantSkillLauncherProps {
  onLaunchSkillPrompt: (promptText: string) => void;
  tasks?: Task[];
  goals?: Goal[];
  habits?: Habit[];
  onQuickCreateTask?: (title: string, priority?: string, category?: string, dueDate?: string, goalId?: string) => void;
  onSaveReviewDraft?: (action: CompositeReviewAction) => void;
  onCreateGoalWithTasks?: (goal: any, tasks: any[]) => void;
}

function getIcon(iconName: string, className = 'w-5 h-5') {
  switch (iconName) {
    case 'summarize': return <Sparkles className={`${className} text-[#afc6ff]`} />;
    case 'flag': return <Flag className={`${className} text-emerald-400`} />;
    case 'monitoring': return <Activity className={`${className} text-purple-400`} />;
    case 'today': return <Calendar className={`${className} text-amber-400`} />;
    case 'auto_stories': return <BookOpen className={`${className} text-cyan-400`} />;
    case 'bolt': return <Zap className={`${className} text-rose-400`} />;
    case 'bar_chart': return <BarChart2 className={`${className} text-indigo-400`} />;
    default: return <Compass className={`${className} text-[#afc6ff]`} />;
  }
}

export default function AssistantSkillLauncher({
  onLaunchSkillPrompt,
  tasks = [],
  goals = [],
  habits = [],
  onQuickCreateTask,
  onSaveReviewDraft,
  onCreateGoalWithTasks,
}: AssistantSkillLauncherProps) {
  const [skillsList, setSkillsList] = useState<AISkill[]>(() => {
    const saved = localStorage.getItem('custom_ai_skills');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return [...NATIVE_SKILLS, ...parsed];
      } catch {
        return NATIVE_SKILLS;
      }
    }
    return NATIVE_SKILLS;
  });

  const [selectedSkill, setSelectedSkill] = useState<AISkill | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategory, setGoalCategory] = useState<'Trabalho' | 'Pessoal' | 'Saúde' | 'Finanças' | 'Estudos'>('Trabalho');
  const [executedSuccess, setExecutedSuccess] = useState<string | null>(null);

  // Modal para Criar Nova Skill
  const [isCreatingSkill, setIsCreatingSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('Usar quando...');
  const [newSkillPrompt, setNewSkillPrompt] = useState('');
  const [newSkillScope, setNewSkillScope] = useState('all');

  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const completedTasks = tasks.filter(t => t.status === 'completed');
  const overdueTasks = tasks.filter(t => t.status !== 'completed' && t.dueDate && t.dueDate < new Date().toISOString().split('T')[0]);

  const handleCreateCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim() || !newSkillPrompt.trim()) return;

    const slug = newSkillName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const customSkill: AISkill = {
      id: 'custom_' + Date.now(),
      slug,
      name: newSkillName.trim(),
      description: newSkillDesc.trim(),
      icon: 'summarize',
      systemPrompt: newSkillPrompt.trim(),
      defaultContextScope: newSkillScope,
      enabled: true,
      isBeta: false,
    };

    const currentCustoms = JSON.parse(localStorage.getItem('custom_ai_skills') || '[]');
    const updatedCustoms = [customSkill, ...currentCustoms];
    localStorage.setItem('custom_ai_skills', JSON.stringify(updatedCustoms));

    setSkillsList([...NATIVE_SKILLS, ...updatedCustoms]);
    setIsCreatingSkill(false);
    setNewSkillName('');
    setNewSkillDesc('Usar quando...');
    setNewSkillPrompt('');
    setExecutedSuccess(`Skill "${customSkill.name}" criada com sucesso!`);
  };

  const handleExecuteSkillAction = (skillId: string) => {
    if (skillId === 'weekly_review') {
      if (onSaveReviewDraft) {
        onSaveReviewDraft({
          type: 'save_weekly_review',
          weekStartDate: new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0],
          weekEndDate: new Date().toISOString().split('T')[0],
          lessonsLearned: 'Semana focada em organização de tarefas e acompanhamento de metas.',
          wellbeingScore: 8,
          focusNextWeek: [
            { text: 'Concluir tarefas de alta prioridade' },
            { text: 'Revisar progresso das metas mensais' },
          ],
        });
        setExecutedSuccess('Revisão Semanal salva com sucesso no sistema!');
      }
    } else if (skillId === 'guided_goal') {
      if (goalTitle.trim() && onCreateGoalWithTasks) {
        onCreateGoalWithTasks(
          {
            title: goalTitle.trim(),
            category: goalCategory,
            timeFrame: 'quarterly',
            targetDate: new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0],
            milestones: ['Definir escopo do projeto', 'Executar fase inicial', 'Validar resultados'],
          },
          [
            { title: `Iniciar ${goalTitle.trim()}`, priority: 'high', category: goalCategory, dueDate: new Date().toISOString().split('T')[0] },
            { title: `Revisão de marcos de ${goalTitle.trim()}`, priority: 'medium', category: goalCategory, dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0] },
          ]
        );
        setExecutedSuccess(`Meta "${goalTitle.trim()}" e tarefas criadas no workspace!`);
        setGoalTitle('');
      } else {
        onLaunchSkillPrompt(`Quero criar uma meta guiada com o título: ${goalTitle || 'Nova Meta'}`);
      }
    } else if (skillId === 'daily_planner') {
      if (onQuickCreateTask) {
        onQuickCreateTask('Foco Principal do Dia — Definido via IA', 'high', 'Trabalho');
        setExecutedSuccess('Tarefa de Foco Diário criada com sucesso!');
      }
    } else if (skillId === 'pattern_detection') {
      if (overdueTasks.length > 0 && onQuickCreateTask) {
        onQuickCreateTask('Reorganizar tarefas atrasadas identificadas no diagnóstico', 'high', 'Trabalho');
        setExecutedSuccess(`Diagnóstico concluído! Tarefa de ajuste criada para ${overdueTasks.length} itens atrasados.`);
      } else {
        setExecutedSuccess('Nenhum gargalo crítico detectado. Workspace está em dia!');
      }
    } else {
      const promptText = selectedSkill?.systemPrompt || `Executar skill ${selectedSkill?.name}: ${selectedSkill?.description}`;
      onLaunchSkillPrompt(promptText);
    }
  };

  return (
    <div className="flex-1 p-6 md:p-8 bg-[#111317] text-[#e2e2e8] overflow-y-auto custom-scrollbar select-none">
      <div className="max-w-4xl mx-auto">

        {/* Selected Skill Execution View */}
        {selectedSkill ? (
          <div className="space-y-6">
            <button
              onClick={() => { setSelectedSkill(null); setExecutedSuccess(null); }}
              className="text-xs text-[#8c90a0] hover:text-[#e2e2e8] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Galeria de Skills
            </button>

            {/* Skill Header */}
            <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#282a2e] border border-[#424754]/40 flex items-center justify-center flex-shrink-0">
                {getIcon(selectedSkill.icon, 'w-6 h-6')}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-[#e2e2e8]">{selectedSkill.name}</h2>
                  <span className="text-[10px] font-bold bg-[#5417be]/40 text-[#d0bcff] border border-[#5417be]/40 px-2 py-0.5 rounded uppercase">
                    Funcionalidade Ativa
                  </span>
                </div>
                <p className="text-xs text-[#8c90a0] leading-relaxed">{selectedSkill.description}</p>
              </div>
            </div>

            {/* Success Alert */}
            {executedSuccess && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{executedSuccess}</span>
              </div>
            )}

            {/* Live Interactive Skill Workflows */}
            {selectedSkill.slug === 'weekly-review' && (
              <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-semibold text-[#e2e2e8] flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-[#afc6ff]" />
                  Diagnóstico Automático da Semana
                </h3>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-[#111317] p-3 rounded-xl border border-[#282a2e]">
                    <div className="text-lg font-bold text-emerald-400">{completedTasks.length}</div>
                    <div className="text-[10px] text-[#8c90a0]">Tarefas Concluídas</div>
                  </div>
                  <div className="bg-[#111317] p-3 rounded-xl border border-[#282a2e]">
                    <div className="text-lg font-bold text-[#afc6ff]">{pendingTasks.length}</div>
                    <div className="text-[10px] text-[#8c90a0]">Tarefas Pendentes</div>
                  </div>
                  <div className="bg-[#111317] p-3 rounded-xl border border-[#282a2e]">
                    <div className="text-lg font-bold text-amber-400">{goals.length}</div>
                    <div className="text-[10px] text-[#8c90a0]">Metas Ativas</div>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => handleExecuteSkillAction('weekly_review')}
                    className="flex-1 bg-[#528dff] hover:bg-[#6ba3ff] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Salvar Rascunho de Revisão Semanal no Sistema
                  </button>
                  <button
                    onClick={() => onLaunchSkillPrompt('Faça uma análise detalhada da minha semana em formato de chat.')}
                    className="bg-[#282a2e] hover:bg-[#333539] text-[#e2e2e8] text-xs font-semibold px-4 py-2.5 rounded-xl border border-[#424754]/60 transition-colors cursor-pointer"
                  >
                    Analisar via Chat →
                  </button>
                </div>
              </div>
            )}

            {selectedSkill.slug === 'guided-goal' && (
              <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-semibold text-[#e2e2e8] flex items-center gap-2">
                  <Flag className="w-4 h-4 text-emerald-400" />
                  Gerador Interativo de Metas com Marcos
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#c2c6d7] font-medium mb-1">Título da Meta</label>
                    <input
                      type="text"
                      value={goalTitle}
                      onChange={e => setGoalTitle(e.target.value)}
                      placeholder="Ex: Lançar novo portfólio profissional em 90 dias"
                      className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#c2c6d7] font-medium mb-1">Categoria</label>
                    <select
                      value={goalCategory}
                      onChange={e => setGoalCategory(e.target.value as any)}
                      className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3 py-2 text-xs text-[#e2e2e8] focus:outline-none"
                    >
                      <option value="Trabalho">Trabalho</option>
                      <option value="Pessoal">Pessoal</option>
                      <option value="Saúde">Saúde</option>
                      <option value="Finanças">Finanças</option>
                      <option value="Estudos">Estudos</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={() => handleExecuteSkillAction('guided_goal')}
                  disabled={!goalTitle.trim()}
                  className={`w-full text-xs font-semibold px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    goalTitle.trim()
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
                      : 'bg-[#282a2e] text-[#8c90a0] cursor-not-allowed'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  Criar Meta e Tarefas Associadas no Banco de Dados
                </button>
              </div>
            )}

            {selectedSkill.slug === 'pattern-detection' && (
              <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-semibold text-[#e2e2e8] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-purple-400" />
                  Scanner de Gargalos do Workspace
                </h3>

                <div className="p-4 bg-[#111317] rounded-xl border border-[#282a2e] text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8c90a0]">Tarefas Atrasadas:</span>
                    <span className="font-bold text-amber-400">{overdueTasks.length} pendentes</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#8c90a0]">Hábitos Ativos:</span>
                    <span className="font-bold text-emerald-400">{habits.length} em acompanhamento</span>
                  </div>
                </div>

                <button
                  onClick={() => handleExecuteSkillAction('pattern_detection')}
                  className="w-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  Executar Resolução Automática de Gargalos
                </button>
              </div>
            )}

            {/* Fallback for custom skills */}
            {['weekly-review', 'guided-goal', 'pattern-detection'].indexOf(selectedSkill.slug) === -1 && (
              <div className="bg-[#1e2024] border border-[#282a2e] rounded-2xl p-6 space-y-4">
                <div className="p-4 bg-[#111317] border border-[#282a2e] rounded-xl text-xs space-y-2">
                  <span className="font-semibold text-[#afc6ff] block">Instruções do Skill:</span>
                  <pre className="text-[11px] text-[#c2c6d7] font-mono whitespace-pre-wrap leading-relaxed">
                    {selectedSkill.systemPrompt}
                  </pre>
                </div>

                <button
                  onClick={() => handleExecuteSkillAction(selectedSkill.id)}
                  className="w-full bg-[#528dff] hover:bg-[#6ba3ff] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Executar Skill com o Assistente
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Main Skills Catalog */
          <div>
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#5417be]/20 border border-[#5417be]/30 flex items-center justify-center flex-shrink-0">
                  <Compass className="w-5 h-5 text-[#d0bcff]" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <h2 className="text-xl font-bold text-[#e2e2e8]">Galeria de Skills da IA</h2>
                    <span className="text-[10px] font-bold bg-[#5417be]/40 text-[#d0bcff] border border-[#5417be]/40 px-2 py-0.5 rounded uppercase">
                      Padrão TDD
                    </span>
                  </div>
                  <p className="text-sm text-[#8c90a0]">
                    Skills especializadas com instruções e contexto controlado para o assistente.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsCreatingSkill(true)}
                className="bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                Criar Nova Skill
              </button>
            </div>

            {executedSuccess && (
              <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{executedSuccess}</span>
              </div>
            )}

            {/* Grid of Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {skillsList.map(skill => (
                <div
                  key={skill.id}
                  onClick={() => setSelectedSkill(skill)}
                  className="bg-[#1e2024] border border-[#282a2e] hover:border-[#424754] rounded-2xl p-5 flex flex-col justify-between transition-all group cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-[#282a2e] border border-[#424754]/40 flex items-center justify-center flex-shrink-0 group-hover:border-[#afc6ff]/30 transition-colors">
                        {getIcon(skill.icon)}
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#8c90a0] group-hover:text-[#afc6ff] group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <h3 className="text-sm font-semibold text-[#e2e2e8] group-hover:text-[#afc6ff] transition-colors mb-1">
                      {skill.name}
                    </h3>
                    <p className="text-xs text-[#8c90a0] leading-relaxed line-clamp-2">{skill.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#282a2e] flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#afc6ff] group-hover:underline">
                      Abrir Skill →
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full">
                      {skill.id.startsWith('custom_') ? 'Personalizada' : 'Nativa'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* === Modal de Criar Nova Skill (Writing-Skills standard) === */}
      {isCreatingSkill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <form
            onSubmit={handleCreateCustomSkill}
            className="bg-[#1e2024] border border-[#424754] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-[#282a2e]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#5417be]/20 border border-[#5417be]/40 flex items-center justify-center">
                  <FileCode className="w-5 h-5 text-[#d0bcff]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#e2e2e8]">Criar Nova Skill de IA</h3>
                  <p className="text-xs text-[#8c90a0]">Conforme padrão writing-skills / TDD</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatingSkill(false)}
                className="text-[#8c90a0] hover:text-[#e2e2e8] p-1.5 rounded-lg hover:bg-[#282a2e] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar">
              {/* Info banner */}
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-xs text-[#afc6ff] flex items-start gap-2">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Uma skill orienta a IA com instruções claras de conduta e gatilhos de acionamento específicos.
                </p>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">
                  Nome da Skill <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={newSkillName}
                  onChange={e => setNewSkillName(e.target.value)}
                  placeholder="Ex: Gerador de Planos de Estudo"
                  required
                  className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none"
                />
              </div>

              {/* Description (Gatilho de uso) */}
              <div>
                <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">
                  Condição de Ativação (Description / Gatilho) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={newSkillDesc}
                  onChange={e => setNewSkillDesc(e.target.value)}
                  placeholder="Usar quando o usuário solicitar um plano de estudos com etapas..."
                  required
                  className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none"
                />
                <p className="text-[11px] text-[#8c90a0] mt-1">
                  Deve começar com "Usar quando..." especificando os sintomas e gatilhos.
                </p>
              </div>

              {/* System Prompt / Instructions */}
              <div>
                <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">
                  Prompt de Instruções (System Prompt) <span className="text-rose-400">*</span>
                </label>
                <textarea
                  value={newSkillPrompt}
                  onChange={e => setNewSkillPrompt(e.target.value)}
                  placeholder="Você é um especialista em educação. Divida o tema do usuário em 4 semanas com objetivos claros..."
                  rows={4}
                  required
                  className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3.5 py-2.5 text-xs text-[#e2e2e8] placeholder:text-[#8c90a0]/40 focus:outline-none font-mono resize-none leading-relaxed"
                />
              </div>

              {/* Context Scope */}
              <div>
                <label className="block text-xs font-semibold text-[#c2c6d7] mb-1">Escopo do Contexto</label>
                <select
                  value={newSkillScope}
                  onChange={e => setNewSkillScope(e.target.value)}
                  className="w-full bg-[#111317] border border-[#282a2e] focus:border-[#528dff] rounded-xl px-3 py-2 text-xs text-[#e2e2e8] focus:outline-none"
                >
                  <option value="all">Todo o Workspace (Tarefas, Metas, Hábitos)</option>
                  <option value="tasks">Apenas Tarefas</option>
                  <option value="goals">Apenas Metas</option>
                  <option value="habits">Apenas Hábitos</option>
                </select>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#282a2e]">
                <button
                  type="button"
                  onClick={() => setIsCreatingSkill(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[#8c90a0] hover:text-[#e2e2e8] hover:bg-[#282a2e] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-[#528dff] hover:bg-[#6ba3ff] text-white text-xs font-semibold px-5 py-2 rounded-xl transition-all shadow-md shadow-blue-600/20 flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Salvar & Adicionar Skill
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
