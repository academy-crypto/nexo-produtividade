/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { getAuthenticatedUserId } from '../middleware/auth';
import { buildDailyBriefing, DailyBriefingData } from '../services/notification.service';
import { callLLM } from '../integrations/llm/router';
import { extractSuggestedTask } from '../services/ai/extractors';

export async function getTodayBriefingHandler(req: Request, res: Response): Promise<void> {
  if (!supabaseAdmin) {
    res.status(501).json({ error: 'Servidor sem acesso à base de dados.' });
    return;
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    return;
  }

  const todayParam = (req.query.todayStr as string | undefined) || '';
  const todayStr = /^\d{4}-\d{2}-\d{2}$/.test(todayParam)
    ? todayParam
    : new Date().toISOString().slice(0, 10);

  try {
    const briefing = await buildDailyBriefing(userId, todayStr);
    if (!briefing) {
      res.status(500).json({ error: 'Não foi possível obter o briefing.' });
      return;
    }
    res.json(briefing);
  } catch (error) {
    console.error('[digest/today] Erro ao obter briefing:', error);
    res.status(500).json({ error: 'Erro ao obter o briefing.' });
  }
}

export async function aiTouchBriefingHandler(req: Request, res: Response): Promise<void> {
  // S2 (auditoria Rodada 2): auth obrigatório em todos os caminhos — antes o
  // handler pulava a verificação quando o cliente fornecia um briefing no
  // corpo, permitindo queimar tokens LLM com dados arbitrários sem identidade.
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    return;
  }

  const { userApiKey, userProvider, userModel, briefing } = req.body as {
    userApiKey?: string;
    userProvider?: string;
    userModel?: string;
    briefing?: DailyBriefingData;
  };

  const clientBriefing = briefing && typeof briefing.todayStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(briefing.todayStr)
    ? {
      todayStr: briefing.todayStr,
      dueToday: Array.isArray(briefing.dueToday) ? briefing.dueToday.slice(0, 50) : [],
      overdue: Array.isArray(briefing.overdue) ? briefing.overdue.slice(0, 50) : [],
      habitsAtRisk: Array.isArray(briefing.habitsAtRisk) ? briefing.habitsAtRisk.slice(0, 50) : [],
    }
    : null;

  try {
    let briefingData: DailyBriefingData | null = clientBriefing;
    if (!briefingData) {
      if (!supabaseAdmin) {
        res.status(501).json({ error: 'Servidor sem acesso à base de dados.' });
        return;
      }
      briefingData = await buildDailyBriefing(userId, new Date().toISOString().slice(0, 10));
      if (!briefingData) {
        res.status(500).json({ error: 'Não foi possível obter o briefing.' });
        return;
      }
    }

    const todayStr = briefingData.todayStr;
    const dueTodayStr = briefingData.dueToday.map(t => `- "${t.title}" [prioridade: ${t.priority}]`).join('\n') || 'nenhuma';
    const overdueStr = briefingData.overdue.map(t => `- "${t.title}" (atrasada ${t.dueDate})`).join('\n') || 'nenhuma';
    const atRiskStr = briefingData.habitsAtRisk.map(h => `- "${h.title}" (sequência de ${h.streak} dias)`).join('\n') || 'nenhum';

    const prompt = `Hoje é ${todayStr}. Dados do dia do usuário:

TAREFAS PARA HOJE:
${dueTodayStr}

TAREFAS ATRASADAS:
${overdueStr}

HÁBITOS EM RISCO DE QUEBRAR A SEQUÊNCIA:
${atRiskStr}

Escreva uma saudação curta e calorosa (2-4 frases, português brasileiro) que ajude o usuário a priorizar o dia. Se houver atrasadas, sugira lidar com elas primeiro; se houver hábitos em risco, dê um empurrão motivacional. Não invente dados que não estão listados. Se fizer sentido sugerir UMA tarefa nova e concreta que ele poderia criar agora, termine com uma linha exata: [[SUGERIR_TAREFA titulo="..." prioridade="low|medium|high|critical" categoria="Trabalho|Pessoal|Saúde|Finanças|Estudos"]]`;

    const systemPrompt = 'Você é o "NEXO AI", assistente pessoal de produtividade. Responda em português brasileiro, caloroso e prático. Se incluir o marcador de sugestão de tarefa, deve ser a ÚLTIMA linha e nada depois dela.';

    const result = await callLLM(prompt, systemPrompt, userApiKey, userProvider, userModel);
    const { reply, suggestedTask } = extractSuggestedTask(result.text);

    res.json({ message: reply, suggestedTask, provider: result.provider });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[digest/today/ai-touch] Erro:', error);
    res.status(500).json({ error: message });
  }
}
