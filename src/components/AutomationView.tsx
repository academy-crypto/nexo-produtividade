/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 3.2 — Motor de Automação.
 *
 * Tela de gestão das regras (criar, editar, ativar/desativar, apagar). O motor em
 * si — a avaliação das regras contra as tarefas e a aplicação da ação —
 * roda no App.tsx, num efeito que observa `tasks` e `automationRules`.
 * Esta view é só a interface; não avalia nada sozinha.
 *
 * E1 (Fase 11.1): editar regra existente.
 * E2 (Fase 11.1): ação `reschedule` que move `dueDate` N dias pra frente.
 * D4: Templates prontos no estado vazio para acelerar adoção.
 */

import { useState } from 'react';
import { todayLocalStr } from '../data/dateUtils';
import { Zap, Plus, Trash2, TrendingUp, ArrowRightCircle, Edit3, Clock } from 'lucide-react';
import { AutomationRule, AutomationActionType, AutomationTriggerType, TaskStatus, Task } from '../types';

interface AutomationViewProps {
  rules: AutomationRule[];
  tasks?: Task[];
  onCreateRule: (rule: { name: string; enabled: boolean; triggerType: AutomationTriggerType; triggerDays: number; actionType: AutomationActionType; actionValue?: TaskStatus }) => void;
  onUpdateRule: (ruleId: string, updates: Partial<AutomationRule>) => void;
  onToggleRule: (ruleId: string, enabled: boolean) => void;
  onDeleteRule: (ruleId: string) => void;
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'A Fazer',
  in_progress: 'Em Andamento',
  completed: 'Concluído',
  postponed: 'Adiado',
};

// D4 — templates de regra oferecidos quando não há regras nem formulário aberto
const TEMPLATES = [
  {
    name: 'Escalar tarefas esquecidas',
    triggerType: 'overdue' as AutomationTriggerType,
    triggerDays: 3,
    actionType: 'raise_priority' as AutomationActionType,
  },
  {
    name: 'Adiar o que passou de 7 dias',
    triggerType: 'overdue' as AutomationTriggerType,
    triggerDays: 7,
    actionType: 'reschedule' as AutomationActionType,
  },
  {
    name: 'Destravar presas em Andamento',
    triggerType: 'stale_in_progress' as AutomationTriggerType,
    triggerDays: 5,
    actionType: 'raise_priority' as AutomationActionType,
  },
];

export default function AutomationView({ rules, tasks = [], onCreateRule, onUpdateRule, onToggleRule, onDeleteRule }: AutomationViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState<AutomationTriggerType>('overdue');
  const [triggerDays, setTriggerDays] = useState(2);
  const [actionType, setActionType] = useState<AutomationActionType>('raise_priority');
  const [actionValue, setActionValue] = useState<TaskStatus>('postponed');

  const resetForm = () => {
    setName('');
    setTriggerType('overdue');
    setTriggerDays(2);
    setActionType('raise_priority');
    setActionValue('postponed');
    setShowForm(false);
    setEditingRuleId(null);
  };

  const openEditForm = (rule: AutomationRule) => {
    setName(rule.name);
    setTriggerType(rule.triggerType);
    setTriggerDays(rule.triggerDays);
    setActionType(rule.actionType);
    setActionValue(rule.actionValue || 'postponed');
    setEditingRuleId(rule.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim() || triggerDays < 1) return;

    if (editingRuleId) {
      onUpdateRule(editingRuleId, {
        name: name.trim(),
        triggerType,
        triggerDays,
        actionType,
        actionValue: actionType === 'set_status' ? actionValue : undefined,
      });
    } else {
      onCreateRule({
        name: name.trim(),
        enabled: true,
        triggerType,
        triggerDays,
        actionType,
        actionValue: actionType === 'set_status' ? actionValue : undefined,
      });
    }
    resetForm();
  };

  const loadTemplate = (template: typeof TEMPLATES[number]) => {
    setName(template.name);
    setTriggerType(template.triggerType);
    setTriggerDays(template.triggerDays);
    setActionType(template.actionType);
    setShowForm(true);
  };

  const describeRule = (rule: AutomationRule) => {
    const trigger = (rule.triggerType || 'overdue') === 'stale_in_progress'
      ? `ficar "Em Andamento" há ${rule.triggerDays} dia${rule.triggerDays === 1 ? '' : 's'} sem concluir`
      : `atrasar ${rule.triggerDays} dia${rule.triggerDays === 1 ? '' : 's'}`;
    let action: string;
    switch (rule.actionType) {
      case 'raise_priority':
        action = 'elevar a prioridade';
        break;
      case 'reschedule':
        action = `reagendar para daqui a ${rule.triggerDays} dia${rule.triggerDays === 1 ? '' : 's'}`;
        break;
      default:
        action = `mudar o status pra "${STATUS_LABEL[rule.actionValue || 'postponed']}"`;
    }
    return `Se a tarefa ${trigger} → ${action}`;
  };

  // D4: pré-visualização de impacto — conta diferente conforme o gatilho escolhido.
  const impactCount = triggerType === 'stale_in_progress'
    ? tasks.filter(t => {
      if (t.status !== 'in_progress') return false;
      const created = t.createdAt ? t.createdAt.slice(0, 10) : null;
      if (!created) return false;
      const daysSince = Math.floor((new Date(todayLocalStr() + 'T12:00:00').getTime() - new Date(created + 'T12:00:00').getTime()) / 86400000);
      return daysSince >= triggerDays;
    }).length
    : tasks.filter(t => t.status !== 'completed' && t.dueDate < todayLocalStr()).length;

  return (
    <div className="space-y-5" id="automation-view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Automação</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Regras que agem sozinhas sobre tarefas atrasadas. Rodam sempre que uma tarefa muda.
          </p>
        </div>
        <button
          id="automation-new-rule-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nova regra
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              {editingRuleId ? 'Editar regra' : 'Nova regra'}
            </h3>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">Nome da regra</label>
            <input
              id="automation-rule-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='Ex.: "Escalar prioridade de tarefas esquecidas"'
              className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">Gatilho</label>
              <select
                id="automation-rule-trigger-type"
                value={triggerType}
                onChange={(e) => setTriggerType(e.target.value as AutomationTriggerType)}
                className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="overdue">Tarefa atrasada (prazo vencido)</option>
                <option value="stale_in_progress">Presa em "Em Andamento" há N dias</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">
                {triggerType === 'stale_in_progress' ? 'Dias parada' : 'Dias de atraso'}
              </label>
              <input
                id="automation-rule-days"
                type="number"
                min={1}
                value={triggerDays}
                onChange={(e) => setTriggerDays(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">Então...</label>
              <select
                id="automation-rule-action-type"
                value={actionType}
                onChange={(e) => setActionType(e.target.value as AutomationActionType)}
                className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="raise_priority">Elevar prioridade</option>
                <option value="set_status">Mudar status</option>
                <option value="reschedule">Reagendar (adiar)</option>
              </select>
            </div>

            {actionType === 'set_status' && (
              <div>
                <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">Novo status</label>
                <select
                  id="automation-rule-action-value"
                  value={actionValue}
                  onChange={(e) => setActionValue(e.target.value as TaskStatus)}
                  className="w-full text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                >
                  <option value="postponed">Adiado</option>
                  <option value="in_progress">Em Andamento</option>
                </select>
              </div>
            )}

            {actionType === 'reschedule' && (
              <div>
                <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1 block">Reagendar para</label>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 pt-1.5">
                  <Clock className="w-3.5 h-3.5 inline mr-1" />
                  {triggerDays} dia{triggerDays === 1 ? '' : 's'} à frente
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  A tarefa será reagendada para hoje + {triggerDays} dias.
                </p>
              </div>
            )}
          </div>

          {/* D4: Pré-visualização de Impacto */}
          <div className="text-xs text-indigo-600 dark:text-indigo-400 font-mono bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-md border border-indigo-100 dark:border-indigo-900/30">
            ℹ️ Esta regra afetaria {impactCount} {triggerType === 'stale_in_progress' ? 'tarefas presas em "Em Andamento" hoje' : 'tarefas atrasadas hoje'}.
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              id="automation-rule-save-btn"
              onClick={handleSubmit}
              disabled={!name.trim()}
              className="text-sm font-semibold px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
            >
              {editingRuleId ? 'Guardar alterações' : 'Criar regra'}
            </button>
            <button
              onClick={resetForm}
              className="text-sm font-medium px-3.5 py-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {rules.length === 0 && !showForm && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="flex flex-col items-center py-10 text-center px-4">
              <Zap className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mb-2" />
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                Nenhuma regra ainda. Cria a primeira ou usa um template:
              </p>

              {/* D4: Templates de regra no estado vazio */}
              <div className="space-y-2 w-full max-w-md">
                {TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    onClick={() => loadTemplate(tpl)}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{tpl.name}</p>
                      <p className="text-xs text-zinc-500">{describeRule(tpl as any)}</p>
                    </div>
                    <Plus className="w-4 h-4 text-zinc-400 shrink-0 ml-auto" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {rules.map(rule => {
          const ActionIcon = rule.actionType === 'raise_priority' ? TrendingUp
            : rule.actionType === 'reschedule' ? Clock
              : ArrowRightCircle;
          return (
            <div
              key={rule.id}
              id={`automation-rule-${rule.id}`}
              className={`flex items-center gap-3 bg-white dark:bg-zinc-900 border rounded-xl px-4 py-3 transition-colors ${rule.enabled ? 'border-zinc-200 dark:border-zinc-800' : 'border-zinc-100 dark:border-zinc-900 opacity-60'
                }`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${rule.enabled ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'
                }`}>
                <ActionIcon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 truncate">{rule.name}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-500 truncate">{describeRule(rule)}</p>
              </div>

              {/* E1: Botão de editar regra */}
              <button
                onClick={() => openEditForm(rule)}
                className="p-1.5 text-zinc-300 hover:text-zinc-500 dark:text-zinc-700 dark:hover:text-zinc-400 transition-colors shrink-0"
                title="Editar regra"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => onToggleRule(rule.id, !rule.enabled)}
                className={`relative w-9 h-5 rounded-full shrink-0 transition-colors ${rule.enabled ? 'bg-indigo-600' : 'bg-zinc-300 dark:bg-zinc-700'}`}
                title={rule.enabled ? 'Desativar regra' : 'Ativar regra'}
              >
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${rule.enabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
              </button>

              <button
                onClick={() => onDeleteRule(rule.id)}
                className="p-1.5 text-zinc-300 hover:text-red-500 dark:text-zinc-700 dark:hover:text-red-400 transition-colors shrink-0"
                title="Apagar regra"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}