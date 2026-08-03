/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/ai/context.ts
 * 
 * Construção do snapshot do workspace para prompts contextuais.
 * Move de server.ts sem alterações — lógica de formatação crítica.
 */

import { retrieveRelevantNotes } from '../../../src/data/noteSearch';
import { ChatContext } from '../../types/requests';

// ---------------------------------------------------------------------------
// Helpers de data (movidos de server.ts)
// ---------------------------------------------------------------------------

const WEEKDAYS_PT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

function weekdayPt(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return WEEKDAYS_PT[new Date(y, (m || 1) - 1, d || 1).getDay()];
}

/**
 * Diferença em dias entre duas datas YYYY-MM-DD, calculada em UTC pra não
 * sofrer deslocamento de fuso horário (só a contagem de dias importa aqui).
 */
function daysBetween(fromStr: string, toStr: string): number {
  const [fy, fm, fd] = fromStr.split('-').map(Number);
  const [ty, tm, td] = toStr.split('-').map(Number);
  const fromUtc = Date.UTC(fy, (fm || 1) - 1, fd || 1);
  const toUtc = Date.UTC(ty, (tm || 1) - 1, td || 1);
  return Math.round((toUtc - fromUtc) / 86400000);
}

/**
 * Traduz uma dueDate crua num estado que o modelo consegue raciocinar sobre,
 * em vez de uma string de data isolada sem significado ("2026-07-25").
 */
function describeDueDate(dueDate: string | undefined, todayStr: string): string {
  if (!dueDate) return 'sem prazo';
  if (dueDate === todayStr) return 'vence hoje';
  const diff = daysBetween(dueDate, todayStr); // > 0 se dueDate é no passado
  if (diff > 0) return `ATRASADA há ${diff} dia${diff === 1 ? '' : 's'}`;
  const diasRestantes = -diff;
  return `vence em ${diasRestantes} dia${diasRestantes === 1 ? '' : 's'}`;
}

// ---------------------------------------------------------------------------
// Snapshot do workspace
// ---------------------------------------------------------------------------

/**
 * Fase 5.4 — Snapshot real do workspace para a IA contextual
 * Antes disto, o endpoint só enviava contagens ("3 tarefas"), então o modelo
 * não tinha nenhuma informação real para priorizar ou responder com precisão.
 */
export function buildWorkspaceSnapshot(context: ChatContext, query?: string): string {
  const parts: string[] = [];

  // Fallback defensivo: se o cliente ainda não enviar todayStr (ex.: cache de
  // frontend antigo), usa a data do próprio servidor — menos preciso perto da
  // meia-noite por causa do fuso, mas nunca deixa o campo "hoje" vazio.
  const now = new Date();
  const todayStr = context.todayStr
    || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  parts.push(`HOJE: ${todayStr} (${weekdayPt(todayStr)})${context.activeTab ? ` | TELA ATIVA: ${context.activeTab}` : ''}`);

  const pendingTasks = (context.tasks || [])
    .filter(t => t.status !== 'completed')
    .sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'))
    .slice(0, 15);

  if (pendingTasks.length > 0) {
    parts.push(
      'TAREFAS PENDENTES (ordenadas por prazo):\n' +
      pendingTasks
        .map(t => `- [id: ${t.id}] "${t.title}" [prioridade: ${t.priority || 'n/d'}, categoria: ${t.category || 'n/d'}, prazo: ${describeDueDate(t.dueDate, todayStr)}]`)
        .join('\n')
    );
  }

  const activeGoals = (context.goals || []).filter(g => (g.progress ?? 0) < 100).slice(0, 10);
  if (activeGoals.length > 0) {
    parts.push(
      'METAS ATIVAS:\n' +
      activeGoals
        .map(g => `- [id: ${g.id}] "${g.title}" [progresso: ${g.progress ?? 0}%, prazo: ${g.targetDate || 'sem prazo'}, categoria: ${g.category || 'n/d'}]`)
        .join('\n')
    );
  }

  const habitsList = (context.habits || []).slice(0, 10);
  if (habitsList.length > 0) {
    parts.push(
      'HÁBITOS E SEQUÊNCIAS ATIVAS (STREAKS):\n' +
      habitsList
        .map(h => `- "${h.title}" [sequência atual: ${h.streak ?? 0} dias, categoria: ${h.category || 'n/d'}]`)
        .join('\n')
    );
  }

  // Fase 6.4 — Q&A sobre notas: além da lista de títulos, recupera as notas
  // mais relevantes para a pergunta do utilizador e injeta o CONTEÚDO delas,
  // com uma etiqueta de fonte que o modelo usa para citar ([[FONTE ...]]).
  const notesList = (context.notes || []).slice(0, 8);
  if (notesList.length > 0) {
    parts.push(
      'NOTAS RECENTES (títulos):\n' +
      notesList.map(n => `- "${n.title || '(sem título)'}"`).join('\n')
    );
  }

  if (query && (context.notes || []).length > 0) {
    const relevantNotes = retrieveRelevantNotes(context.notes || [], query, 4);
    if (relevantNotes.length > 0) {
      parts.push(
        'NOTAS RELEVANTES PARA A PERGUNTA (conteúdo — use-as para responder perguntas sobre as notas; cada uma tem uma etiqueta de fonte que você deve citar):\n' +
        relevantNotes
          .map(n => `- [FONTE: "${n.title || '(sem título)'}"]\n  Conteúdo: ${(n.content || '').trim().slice(0, 1500)}`)
          .join('\n')
      );
    }
  }

  const activePlans = (context.plans || []).filter(p => p.status !== 'archived').slice(0, 8);
  if (activePlans.length > 0) {
    parts.push(
      'PLANOS ATIVOS:\n' +
      activePlans
        .map(p => `- "${p.title}" [status: ${p.status || 'n/d'}, prazo: ${p.duration || 'n/d'}, categoria: ${p.category || 'n/d'}]`)
        .join('\n')
    );
  }

  const attachmentsList = (context.attachments || []).slice(0, 8);
  if (attachmentsList.length > 0) {
    parts.push(
      'ANEXOS RECENTES (nomes de ficheiro):\n' +
      attachmentsList.map(a => `- "${a.fileName}"`).join('\n')
    );
  }

  const templatesList = (context.templates || []).slice(0, 8);
  if (templatesList.length > 0) {
    parts.push(
      'MODELOS DE TAREFA DISPONÍVEIS:\n' +
      templatesList.map(t => `- "${t.title}"`).join('\n')
    );
  }

  if (context.planning && context.planning.length > 0) {
    const todayPlan = context.planning.find(p => p.date === todayStr) || context.planning[0];
    if (todayPlan) {
      const prioritiesStr = (todayPlan.priorities || []).map(pr => `  * ${pr.text}`).join('\n');
      parts.push(
        `PLANEJAMENTO DIÁRIO (${todayPlan.date === todayStr ? 'hoje' : todayPlan.date || 'recente'}):\n` +
        `Foco Principal: "${todayPlan.mainFocus || '(sem foco definido)'}"` +
        (prioritiesStr ? `\nPrioridades:\n${prioritiesStr}` : '')
      );
    }
  }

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

