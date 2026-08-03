/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/ai/extractors.ts
 * 
 * Extratores de ações estruturadas das respostas da IA.
 * Regex sensível — movido linha por linha sem alterações.
 * 
 * CÓDIGO CRÍTICO: qualquer mudança nos regex pode quebrar detecção de ações.
 */

// ---------------------------------------------------------------------------
// Validações de enums (usados pelos extractors)
// ---------------------------------------------------------------------------

const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'critical']);
const VALID_CATEGORIES = new Set(['Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos']);
const VALID_TRIGGER_TYPES = new Set(['overdue', 'stale_in_progress']);
const VALID_AUTOMATION_ACTIONS = new Set(['raise_priority', 'set_status']);
const VALID_TASK_STATUSES = new Set(['todo', 'in_progress', 'completed', 'postponed']);

// ---------------------------------------------------------------------------
// Tipos de retorno
// ---------------------------------------------------------------------------

export interface SuggestedTask {
  title: string;
  priority: string;
  category: string;
  dueDate?: string;
  goalId?: string;
}

export interface CompositeReviewAction {
  type: 'save_weekly_review';
  weekStartDate: string;
  weekEndDate: string;
  lessonsLearned: string;
  wellbeingScore: number;
  focusNextWeek: { text: string }[];
}

export type ConfirmableAction =
  | { type: 'complete_task'; taskId: string; taskTitle: string }
  | { type: 'reschedule_task'; taskId: string; taskTitle: string; newDueDate: string }
  | { type: 'link_task_goal'; taskId: string; taskTitle: string; goalId: string; goalTitle: string }
  | { type: 'reschedule_batch'; taskIds: string[]; taskTitles: string[]; newDueDate: string }
  | { type: 'complete_batch'; taskIds: string[]; taskTitles: string[] };

export interface ProposedAutomation {
  name: string;
  triggerType: string;
  triggerDays: number;
  actionType: string;
  actionValue?: string;
}

// ---------------------------------------------------------------------------
// Extratores (movidos de server.ts sem alterações)
// ---------------------------------------------------------------------------

/**
 * Extrai marcador [[SUGERIR_TAREFA ...]] do fim da resposta.
 * Usado no chat contextual quando o modelo sugere criar uma nova tarefa.
 */
export function extractSuggestedTask(rawReply: string): {
  reply: string;
  suggestedTask: SuggestedTask | null;
} {
  const markerRegex = /\[\[SUGERIR_TAREFA\s+titulo="([^"]*)"\s+prioridade="([^"]*)"\s+categoria="([^"]*)"(?:\s+dataLimite="([^"]*)")?(?:\s+metaId="([^"]*)")?\]\]\s*$/;
  const match = rawReply.match(markerRegex);

  if (!match) {
    return { reply: rawReply.trim(), suggestedTask: null };
  }

  const [, titulo, prioridade, categoria, dataLimite, metaId] = match;
  const cleanedReply = rawReply.replace(markerRegex, '').trim();

  if (!titulo.trim()) {
    return { reply: cleanedReply, suggestedTask: null };
  }

  const result: SuggestedTask = {
    title: titulo.trim(),
    priority: VALID_PRIORITIES.has(prioridade) ? prioridade : 'medium',
    category: VALID_CATEGORIES.has(categoria) ? categoria : 'Pessoal',
  };

  if (dataLimite && /^\d{4}-\d{2}-\d{2}$/.test(dataLimite)) {
    result.dueDate = dataLimite;
  }

  if (metaId && metaId.trim()) {
    result.goalId = metaId.trim();
  }

  return { reply: cleanedReply, suggestedTask: result };
}

/**
 * Fase 3 — Copiloto de Ações Compostas: extrai [[CRIAR_REVISÃO ...]] do fim
 * da resposta da IA. Essa marcação só é emitida quando o usuário pede
 * explicitamente para a IA rascunhar a revisão semanal completa com base nos dados.
 */
export function extractCompositeReview(text: string): {
  cleanText: string;
  compositeAction: CompositeReviewAction | null;
} {
  const markerRegex = /\[\[CRIAR_REVISÃO\s+inicio="([^"]*)"\s+fim="([^"]*)"\s+pontuacao=(\d+)\s+aprendizados="([^"]*)"\s+focos="([^"]*)"\]\]\s*$/s;
  const match = text.match(markerRegex);
  if (!match) return { cleanText: text.trim(), compositeAction: null };

  const [, inicio, fim, pontuacaoStr, aprendizados, focosStr] = match;
  const cleanText = text.replace(markerRegex, '').trim();
  const pontuacao = Math.min(5, Math.max(1, parseInt(pontuacaoStr, 10) || 3));
  const focos = focosStr
    .split('|')
    .map(f => f.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map(text => ({ text }));

  return {
    cleanText,
    compositeAction: {
      type: 'save_weekly_review',
      weekStartDate: inicio,
      weekEndDate: fim,
      lessonsLearned: aprendizados,
      wellbeingScore: pontuacao,
      focusNextWeek: focos,
    },
  };
}

/**
 * Fase 18 — Ações confirmáveis da IA (fase 1 do roadmap de médio prazo):
 * concluir tarefa, reagendar tarefa, ligar tarefa a uma meta. Ao contrário do
 * [[SUGERIR_TAREFA ...]] (que cria algo novo), estas três mutam uma entidade
 * EXISTENTE — por isso a marcação carrega um `id` que só pode ter vindo do
 * snapshot do workspace (buildWorkspaceSnapshot lista `[id: ...]` em cada
 * tarefa/meta). Não há validação aqui de que o id realmente existe: essa
 * checagem fica pro frontend, no momento em que o usuário confirma a ação e
 * o handler procura a tarefa pelo id recebido — se não achar, simplesmente
 * não faz nada. Isso é intencional: o backend não tem acesso aos dados reais
 * do usuário (só ao que foi enviado no snapshot), então "validar" aqui seria
 * só confiar de novo no que o próprio modelo devolveu.
 */
export function extractConfirmableAction(text: string): {
  cleanText: string;
  confirmableAction: ConfirmableAction | null;
} {
  // Fase 4.1 — Ações em lote (verificadas primeiro para não confundir com ações singulares)
  const rescheduleBatchRegex = /\[\[REAGENDAR_LOTE\s+ids="([^"]*)"\s+titulos="([^"]*)"\s+novaData="([^"]*)"\]\]\s*$/;
  const rescheduleBatchMatch = text.match(rescheduleBatchRegex);
  if (rescheduleBatchMatch) {
    const [, idsStr, titulosStr, novaData] = rescheduleBatchMatch;
    const ids = idsStr.split(',').map(s => s.trim()).filter(Boolean);
    const titulos = titulosStr.split('|').map(s => s.trim()).filter(Boolean);
    if (ids.length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(novaData)) {
      return { cleanText: text.replace(rescheduleBatchRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(rescheduleBatchRegex, '').trim(),
      confirmableAction: { type: 'reschedule_batch', taskIds: ids, taskTitles: titulos, newDueDate: novaData },
    };
  }

  const completeBatchRegex = /\[\[CONCLUIR_LOTE\s+ids="([^"]*)"\s+titulos="([^"]*)"\]\]\s*$/;
  const completeBatchMatch = text.match(completeBatchRegex);
  if (completeBatchMatch) {
    const [, idsStr, titulosStr] = completeBatchMatch;
    const ids = idsStr.split(',').map(s => s.trim()).filter(Boolean);
    const titulos = titulosStr.split('|').map(s => s.trim()).filter(Boolean);
    if (ids.length === 0) {
      return { cleanText: text.replace(completeBatchRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(completeBatchRegex, '').trim(),
      confirmableAction: { type: 'complete_batch', taskIds: ids, taskTitles: titulos },
    };
  }

  const completeRegex = /\[\[CONCLUIR_TAREFA\s+id="([^"]*)"\s+titulo="([^"]*)"\]\]\s*$/;
  const completeMatch = text.match(completeRegex);
  if (completeMatch) {
    const [, id, titulo] = completeMatch;
    if (!id.trim() || !titulo.trim()) return { cleanText: text.replace(completeRegex, '').trim(), confirmableAction: null };
    return {
      cleanText: text.replace(completeRegex, '').trim(),
      confirmableAction: { type: 'complete_task', taskId: id, taskTitle: titulo },
    };
  }

  const rescheduleRegex = /\[\[REAGENDAR_TAREFA\s+id="([^"]*)"\s+titulo="([^"]*)"\s+novaData="([^"]*)"\]\]\s*$/;
  const rescheduleMatch = text.match(rescheduleRegex);
  if (rescheduleMatch) {
    const [, id, titulo, novaData] = rescheduleMatch;
    if (!id.trim() || !titulo.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(novaData)) {
      return { cleanText: text.replace(rescheduleRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(rescheduleRegex, '').trim(),
      confirmableAction: { type: 'reschedule_task', taskId: id, taskTitle: titulo, newDueDate: novaData },
    };
  }

  const linkGoalRegex = /\[\[LIGAR_META\s+id="([^"]*)"\s+titulo="([^"]*)"\s+metaId="([^"]*)"\s+metaTitulo="([^"]*)"\]\]\s*$/;
  const linkGoalMatch = text.match(linkGoalRegex);
  if (linkGoalMatch) {
    const [, id, titulo, metaId, metaTitulo] = linkGoalMatch;
    if (!id.trim() || !titulo.trim() || !metaId.trim() || !metaTitulo.trim()) {
      return { cleanText: text.replace(linkGoalRegex, '').trim(), confirmableAction: null };
    }
    return {
      cleanText: text.replace(linkGoalRegex, '').trim(),
      confirmableAction: { type: 'link_task_goal', taskId: id, taskTitle: titulo, goalId: metaId, goalTitle: metaTitulo },
    };
  }

  return { cleanText: text.trim(), confirmableAction: null };
}

/**
 * Fase 6.1 — Automação proposta pela IA. A resposta termina com o marcador
 * [[PROPOR_AUTOMACAO ...]] quando o usuário descreve um padrão repetitivo que
 * poderia virar regra automática. Segue o mesmo molde dos outros extractors:
 * valida os enums reais do app e devolve o objeto estruturado (ou null).
 */
export function extractProposedAutomation(text: string): {
  cleanText: string;
  proposedAutomation: ProposedAutomation | null;
} {
  const markerRegex = /\[\[PROPOR_AUTOMACAO\s+nome="([^"]*)"\s+gatilho="([^"]*)"\s+diasGatilho=(\d+)\s+acao="([^"]*)"(?:\s+valorAcao="([^"]*)")?\]\]\s*$/;
  const match = text.match(markerRegex);
  if (!match) return { cleanText: text.trim(), proposedAutomation: null };

  const [, nome, gatilho, diasGatilhoStr, acao, valorAcao] = match;
  const cleanText = text.replace(markerRegex, '').trim();
  const triggerDays = parseInt(diasGatilhoStr, 10);

  if (!nome.trim() || !VALID_TRIGGER_TYPES.has(gatilho) || !VALID_AUTOMATION_ACTIONS.has(acao) || triggerDays < 1) {
    return { cleanText, proposedAutomation: null };
  }

  const result: ProposedAutomation = {
    name: nome.trim(),
    triggerType: gatilho,
    triggerDays,
    actionType: acao,
  };

  if (acao === 'set_status' && valorAcao && VALID_TASK_STATUSES.has(valorAcao)) {
    result.actionValue = valorAcao;
  }

  return { cleanText, proposedAutomation: result };
}

/**
 * Defesa em profundidade (Fase 7 — formato de resposta premium): remove
 * QUALQUER marcador interno residual `[[...]]` que porventura escape da
 * extração estruturada (ex.: quando o modelo não segue o formato exato e
 * coloca a marcação no meio do texto, ou adiciona conteúdo depois dela). É
 * a última barreira garantindo que o usuário nunca veja tokens técnicos.
 */
export function stripRawActionMarkers(text: string): string {
  return text.replace(/\[\[[^\]]*\]\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * O systemPrompt do chat instrui a IA a terminar a resposta com uma marcação
 * crua tipo `[[SUGERIR_TAREFA titulo="..." ...]]` ou `[[CRIAR_REVISÃO ...]]`,
 * que o backend sempre removeu antes de mostrar a resposta (extractSuggestedTask/
 * extractCompositeReview). Em streaming isso quebraria: sem esse filtro, o
 * usuário veria a sintaxe da marcação sendo digitada, caractere a caractere,
 * antes dela sumir no fim. Como as marcações só aparecem numa linha própria
 * no FIM da resposta (nunca no meio de uma frase), a regra é simples e segura:
 * assim que "[[" aparece no texto acumulado, para de liberar chunks pro
 * cliente e passa a só reter — o texto retido é processado depois, junto com
 * o fullText completo, no evento "done".
 */
export function createMarkerSafeChunkFilter(onSafeChunk: (text: string) => void): (rawChunk: string) => void {
  let pending = '';
  let markerDetected = false;

  const KNOWN_MARKERS = /\[\[(?:SUGERIR_TAREFA|CONCLUIR_TAREFA|REAGENDAR_TAREFA|LIGAR_META|REAGENDAR_LOTE|CONCLUIR_LOTE|CRIAR_REVISÃO|PROPOR_AUTOMACAO|FONTE)\b/;

  return (rawChunk: string) => {
    if (markerDetected) return;

    pending += rawChunk;
    const markerStart = pending.search(KNOWN_MARKERS);

    if (markerStart === -1) {
      // Nenhum "[[" visível ainda. Libera tudo exceto o último caractere,
      // porque um "[" sozinho no fim do buffer pode ser a primeira metade de
      // um "[[" que só vai chegar no próximo chunk de rede.
      const safeLen = Math.max(0, pending.length - 1);
      if (safeLen > 0) {
        onSafeChunk(pending.slice(0, safeLen));
        pending = pending.slice(safeLen);
      }
    } else {
      // Achou o início de uma marcação: libera só o que vem antes dela e
      // entra em modo retenção pro resto da stream.
      if (markerStart > 0) onSafeChunk(pending.slice(0, markerStart));
      markerDetected = true;
    }
  };
}

