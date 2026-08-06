/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/ai/context.ts
 *
 * Construção do snapshot do workspace para prompts contextuais.
 * Fase 2.1: RAG Pessoal Expandido (Notas, Tarefas, Metas, Hábitos).
 * Fase 2.3: Injeção de Contexto Temporal Dinâmico e Ritmo Circadiano.
 * Fase 3.1: Suporte a Nome do Usuário Logado.
 */

import { retrieveRelevantNotes } from '../../../src/data/noteSearch';
import { ChatContext } from '../../types/requests';

// ---------------------------------------------------------------------------
// Helpers de data & fuso horário
// ---------------------------------------------------------------------------

const WEEKDAYS_PT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

function weekdayPt(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return WEEKDAYS_PT[new Date(y, (m || 1) - 1, d || 1).getDay()];
}

function daysBetween(fromStr: string, toStr: string): number {
  const [fy, fm, fd] = fromStr.split('-').map(Number);
  const [ty, tm, td] = toStr.split('-').map(Number);
  const fromUtc = Date.UTC(fy, (fm || 1) - 1, fd || 1);
  const toUtc = Date.UTC(ty, (tm || 1) - 1, td || 1);
  return Math.round((toUtc - fromUtc) / 86400000);
}

function describeDueDate(dueDate: string | undefined, todayStr: string): string {
  if (!dueDate) return 'sem prazo';
  if (dueDate === todayStr) return 'vence hoje';
  const diff = daysBetween(dueDate, todayStr);
  if (diff > 0) return `ATRASADA há ${diff} dia${diff === 1 ? '' : 's'}`;
  const diasRestantes = -diff;
  return `vence em ${diasRestantes} dia${diasRestantes === 1 ? '' : 's'}`;
}

function getTimeOfDayPeriod(hour: number): { period: string; emoji: string; advice: string } {
  if (hour >= 5 && hour < 12) {
    return { period: 'Manhã', emoji: '🌅', advice: 'Período ideal para trabalho focado e tarefas de alta prioridade mental.' };
  } else if (hour >= 12 && hour < 18) {
    return { period: 'Tarde', emoji: '☀️', advice: 'Momento para execução contínua, reuniões e alinhamento de entregas do dia.' };
  } else if (hour >= 18 && hour < 23) {
    return { period: 'Noite', emoji: '🌙', advice: 'Período recomendado para desacelerar, registrar lições e organizar o dia de amanhã.' };
  } else {
    return { period: 'Madrugada', emoji: '🌌', advice: 'Horário de descanso. Evite planejar tarefas pesadas agora.' };
  }
}

// ---------------------------------------------------------------------------
// RAG Pessoal — Busca por palavras-chave em Tarefas e Metas (Fase 2.1)
// ---------------------------------------------------------------------------

function searchRelevantTasks(tasks: any[], query: string): any[] {
  if (!query || !tasks || tasks.length === 0) return [];
  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  if (terms.length === 0) return [];
  return tasks.filter(t => {
    const text = `${t.title} ${t.category || ''} ${t.description || ''}`.toLowerCase();
    return terms.some(term => text.includes(term));
  }).slice(0, 5);
}

function searchRelevantGoals(goals: any[], query: string): any[] {
  if (!query || !goals || goals.length === 0) return [];
  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  if (terms.length === 0) return [];
  return goals.filter(g => {
    const text = `${g.title} ${g.category || ''} ${g.description || ''}`.toLowerCase();
    return terms.some(term => text.includes(term));
  }).slice(0, 3);
}

// ---------------------------------------------------------------------------
// Snapshot do workspace
// ---------------------------------------------------------------------------

export function buildWorkspaceSnapshot(context: ChatContext, query?: string): string {
  const parts: string[] = [];

  const now = new Date();
  const todayStr = context.todayStr
    || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const currentHour = now.getHours();
  const circadiano = getTimeOfDayPeriod(currentHour);
  const userName = context.userName || 'Usuário';

  // Fase 2.3 & Fase 3.1: Contexto Temporal, Circadiano e Nome do Usuário
  let header = `USUÁRIO LOGADO: ${userName} | HOJE: ${todayStr} (${weekdayPt(todayStr)}) | PERÍODO: ${circadiano.emoji} ${circadiano.period} (${circadiano.advice})`;
  if (context.activeTab) {
    header += ` | TELA ATIVA NA UI: ${context.activeTab}`;
  }
  parts.push(header);

  // Diagnóstico de Carga de Trabalho
  const allTasks = context.tasks || [];
  const overdueCount = allTasks.filter(t => t.status !== 'completed' && t.dueDate && daysBetween(t.dueDate, todayStr) > 0).length;
  const todayCount = allTasks.filter(t => t.status !== 'completed' && t.dueDate === todayStr).length;

  let cargaAlert = '';
  if (overdueCount > 0) {
    cargaAlert += `⚠️ ALERTA: ${overdueCount} tarefa(s) atrasada(s). `;
  }
  if (todayCount >= 5) {
    cargaAlert += `🔥 Alta carga cognitiva para hoje (${todayCount} tarefas agendadas). `;
  }
  if (cargaAlert) {
    parts.push(`DIAGNÓSTICO EM TEMPO REAL: ${cargaAlert.trim()}`);
  }

  // Tarefas Pendentes (priorizadas por prazo)
  const pendingTasks = allTasks
    .filter(t => t.status !== 'completed')
    .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'))
    .slice(0, 15);

  if (pendingTasks.length > 0) {
    parts.push(
      'TAREFAS PENDENTES (ordenadas por prazo):\n' +
      pendingTasks
        .map(t => `- [id: ${t.id}] "${t.title}" [prioridade: ${t.priority || 'média'}, categoria: ${t.category || 'geral'}, prazo: ${describeDueDate(t.dueDate, todayStr)}]`)
        .join('\n')
    );
  }

  // Metas Ativas
  const activeGoals = (context.goals || []).filter(g => (g.progress ?? 0) < 100).slice(0, 10);
  if (activeGoals.length > 0) {
    parts.push(
      'METAS ATIVAS:\n' +
      activeGoals
        .map(g => `- [id: ${g.id}] "${g.title}" [progresso: ${g.progress ?? 0}%, prazo: ${g.targetDate || 'sem prazo'}, categoria: ${g.category || 'geral'}]`)
        .join('\n')
    );
  }

  // Hábitos e Streaks
  const habitsList = (context.habits || []).slice(0, 10);
  if (habitsList.length > 0) {
    parts.push(
      'HÁBITOS E SEQUÊNCIAS ATIVAS (STREAKS):\n' +
      habitsList
        .map(h => `- "${h.title}" [sequência atual: ${h.streak ?? 0} dias, categoria: ${h.category || 'geral'}]`)
        .join('\n')
    );
  }

  // Notas (lista de títulos)
  const notesList = (context.notes || []).slice(0, 8);
  if (notesList.length > 0) {
    parts.push(
      'NOTAS RECENTES (títulos):\n' +
      notesList.map(n => `- "${n.title || '(sem título)'}"`).join('\n')
    );
  }

  // Fase 2.1 — RAG Pessoal Expandido: conteúdo semântico por pergunta
  if (query) {
    // Notas relevantes (busca semântica local)
    if ((context.notes || []).length > 0) {
      const relevantNotes = retrieveRelevantNotes(context.notes || [], query, 4);
      if (relevantNotes.length > 0) {
        parts.push(
          'NOTAS RELEVANTES PARA A PERGUNTA (cite a fonte em suas respostas):\n' +
          relevantNotes
            .map(n => `- [FONTE: "${n.title || '(sem título)'}"]\n  Conteúdo: ${(n.content || '').trim().slice(0, 1500)}`)
            .join('\n')
        );
      }
    }

    // Tarefas relevantes por palavra-chave
    const relTasks = searchRelevantTasks(context.tasks || [], query);
    if (relTasks.length > 0) {
      parts.push(
        'TAREFAS DIRETAMENTE RELACIONADAS À PERGUNTA:\n' +
        relTasks.map(t => `- [id: ${t.id}] "${t.title}" [status: ${t.status || 'pendente'}, prazo: ${t.dueDate || 'sem prazo'}]`).join('\n')
      );
    }

    // Metas relevantes por palavra-chave
    const relGoals = searchRelevantGoals(context.goals || [], query);
    if (relGoals.length > 0) {
      parts.push(
        'METAS DIRETAMENTE RELACIONADAS À PERGUNTA:\n' +
        relGoals.map(g => `- [id: ${g.id}] "${g.title}" [progresso: ${g.progress ?? 0}%]`).join('\n')
      );
    }
  }

  // Planos Ativos
  const activePlans = (context.plans || []).filter(p => p.status !== 'archived').slice(0, 8);
  if (activePlans.length > 0) {
    parts.push(
      'PLANOS ATIVOS:\n' +
      activePlans
        .map(p => `- "${p.title}" [status: ${p.status || 'ativo'}, prazo: ${p.duration || 'n/d'}]`)
        .join('\n')
    );
  }

  // Planejamento Diário
  if (context.planning && context.planning.length > 0) {
    const todayPlan = context.planning.find(p => p.date === todayStr) || context.planning[0];
    if (todayPlan) {
      const prioritiesStr = (todayPlan.priorities || []).map((pr: any) => `  * ${pr.text}`).join('\n');
      parts.push(
        `PLANEJAMENTO DIÁRIO (${todayPlan.date === todayStr ? 'hoje' : todayPlan.date || 'recente'}):\n` +
        `Foco Principal: "${todayPlan.mainFocus || '(sem foco definido)'}"` +
        (prioritiesStr ? `\nPrioridades:\n${prioritiesStr}` : '')
      );
    }
  }

  // Última Revisão Semanal
  if (context.reviews && context.reviews.length > 0) {
    const latestReview = context.reviews[0];
    if (latestReview) {
      parts.push(
        `ÚLTIMA REVISÃO SEMANAL:\n` +
        `Aprendizados: "${latestReview.lessonsLearned || '(sem aprendizados registrados)'}"`
      );
    }
  }

  return parts.length > 0
    ? `\n\nCONTEXTO ATUAL DO WORKSPACE DO USUÁRIO:\n${parts.join('\n\n')}`
    : '';
}
