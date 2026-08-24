/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/controllers/legacy.controller.ts
 * 
 * Controllers para endpoints legacy de IA (geração de review, sugestões, etc.).
 * Mantidos separados dos controllers principais para facilitar deprecação futura.
 */

import { Request, Response } from 'express';
import { callLLM } from '../integrations/llm/router';
import { getAuthenticatedUserId } from '../middleware/auth';
import {
  buildReviewPrompt,
  buildSuggestTaskPrompt,
  buildDetectPatternsPrompt,
  buildOnboardingPlanPrompt,
  REVIEW_SYSTEM_PROMPT,
  SUGGEST_TASK_SYSTEM_PROMPT,
  DETECT_PATTERNS_SYSTEM_PROMPT,
  ONBOARDING_PLAN_SYSTEM_PROMPT,
} from '../services/ai';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ReviewRequestBody {
  tasks?: Array<{ title: string; status: string; priority: string; category: string }>;
  goals?: Array<{ title: string; category: string; progress: number; targetDate: string }>;
  habits?: Array<{ title: string; streak: number; category: string }>;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

interface SuggestTaskRequestBody {
  title?: string;
  recentTasks?: Array<{ title: string; category: string; priority: string }>;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

interface DetectPatternsRequestBody {
  habits?: Array<{ id: string; title: string; streak: number; category: string; history?: string[] }>;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

interface OnboardingPlanRequestBody {
  area?: string;
  horizonte?: string;
  todayStr?: string;
  userApiKey?: string;
  userProvider?: string;
  userModel?: string;
}

// ---------------------------------------------------------------------------
// Validation sets (movidos de server.ts)
// ---------------------------------------------------------------------------

const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'critical']);
const VALID_CATEGORIES = new Set(['Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos']);
const VALID_TIMEFRAMES = new Set(['short', 'medium', 'long']);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Soma dias a uma data YYYY-MM-DD sem depender de fuso — usa meio-dia UTC
 * pra evitar o clássico bug de virar o dia errado perto da meia-noite.
 */
function addDaysToDateStr(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Extrai JSON de resposta do LLM (remove markdown se presente).
 */
function extractJSON(text: string): any {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Invalid JSON response from LLM');
  return JSON.parse(jsonMatch[0]);
}

// ---------------------------------------------------------------------------
// POST /api/gemini/generate-review — Generate Weekly Review
// ---------------------------------------------------------------------------

export async function generateReviewHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { tasks = [], goals = [], habits = [], userApiKey, userProvider, userModel } = req.body as ReviewRequestBody;

    const taskSummary = tasks
      .map(t => `Task: "${t.title}" | Status: ${t.status} | Priority: ${t.priority} | Category: ${t.category}`)
      .join('\n');

    const goalSummary = goals
      .map(g => `Goal: "${g.title}" | Category: ${g.category} | Progress: ${g.progress}% | Target: ${g.targetDate}`)
      .join('\n');

    const habitSummary = habits
      .map(h => `Habit: "${h.title}" | Streak: ${h.streak} days | Category: ${h.category}`)
      .join('\n');

    const prompt = buildReviewPrompt({ taskSummary, goalSummary, habitSummary });
    const resultText = await callLLM(prompt, REVIEW_SYSTEM_PROMPT, userApiKey, userProvider, userModel);
    const parsed = extractJSON(resultText.text);

    res.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[generate-review] Error:', error);
    res.status(500).json({ error: message });
  }
}

// ---------------------------------------------------------------------------
// POST /api/gemini/suggest-task — Suggest Category and Priority
// ---------------------------------------------------------------------------

export async function suggestTaskHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { title, recentTasks = [], userApiKey, userProvider, userModel } = req.body as SuggestTaskRequestBody;

    if (!title?.trim()) {
      return res.status(400).json({ error: 'Title is required.' });
    }

    const prompt = buildSuggestTaskPrompt({ title: title.trim(), recentTasks });
    const resultText = await callLLM(prompt, SUGGEST_TASK_SYSTEM_PROMPT, userApiKey, userProvider, userModel);
    const parsed = extractJSON(resultText.text);

    res.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[suggest-task] Error:', error);
    res.status(500).json({ error: message });
  }
}

// ---------------------------------------------------------------------------
// POST /api/gemini/detect-patterns — Detect Habits Patterns
// ---------------------------------------------------------------------------

export async function detectPatternsHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { habits = [], userApiKey, userProvider, userModel } = req.body as DetectPatternsRequestBody;

    const prompt = buildDetectPatternsPrompt({ habits });
    const resultText = await callLLM(prompt, DETECT_PATTERNS_SYSTEM_PROMPT, userApiKey, userProvider, userModel);
    const parsed = extractJSON(resultText.text);

    res.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[detect-patterns] Error:', error);
    res.status(500).json({ error: message });
  }
}

// ---------------------------------------------------------------------------
// POST /api/gemini/onboarding-plan — Onboarding guiado (Fase 19)
// ---------------------------------------------------------------------------

export async function onboardingPlanHandler(req: Request, res: Response) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { area, horizonte, todayStr, userApiKey, userProvider, userModel } = req.body as OnboardingPlanRequestBody;

    if (!area?.trim()) {
      return res.status(400).json({ error: 'A área de foco é obrigatória.' });
    }

    const today = todayStr && /^\d{4}-\d{2}-\d{2}$/.test(todayStr) ? todayStr : new Date().toISOString().slice(0, 10);

    const prompt = buildOnboardingPlanPrompt({ area: area.trim(), horizonte: horizonte?.trim() || 'médio prazo', todayStr: today });
    const resultText = await callLLM(prompt, ONBOARDING_PLAN_SYSTEM_PROMPT, userApiKey, userProvider, userModel);
    const parsed = extractJSON(resultText.text) as {
      goal?: { title?: string; category?: string; timeFrame?: string; targetDate?: string; milestones?: string[] };
      tasks?: Array<{ title?: string; priority?: string; category?: string; dueDate?: string }>;
    };

    // Diferente dos outros três endpoints (que só repassam o JSON adiante e
    // deixam o frontend lidar com o formulário/<select> como rede de
    // segurança), aqui o resultado vai direto virar um Goal + Tasks reais no
    // estado do app assim que o usuário confirmar — sem um <select> no meio
    // pra barrar um valor de enum inválido. Por isso valida e aplica
    // fallback aqui, em vez de confiar cegamente no que o modelo devolveu.
    const fallbackTargetDate = addDaysToDateStr(today, 90);
    const goalTitle = parsed.goal?.title?.trim() || `Avançar em: ${area.trim()}`;
    
    // Marcos (milestones) vêm como string[] do modelo; são sanitizados aqui
    // (trim + filtro de vazios + máximo 5) e repassados ao frontend, que os
    // mostra na prévia antes de o usuário confirmar a criação da meta.
    const milestones = (parsed.goal?.milestones || [])
      .map(m => (typeof m === 'string' ? m.trim() : ''))
      .filter(Boolean)
      .slice(0, 5);
    
    const goal = {
      title: goalTitle,
      category: VALID_CATEGORIES.has(parsed.goal?.category || '') ? parsed.goal!.category! : 'Pessoal',
      timeFrame: VALID_TIMEFRAMES.has(parsed.goal?.timeFrame || '') ? parsed.goal!.timeFrame! : 'medium',
      targetDate: parsed.goal?.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.goal.targetDate) && parsed.goal.targetDate >= today
        ? parsed.goal.targetDate
        : fallbackTargetDate,
      milestones,
    };

    const tasks = (parsed.tasks || [])
      .filter(t => t.title?.trim())
      .slice(0, 5)
      .map(t => ({
        title: t.title!.trim(),
        priority: VALID_PRIORITIES.has(t.priority || '') ? t.priority! : 'medium',
        category: VALID_CATEGORIES.has(t.category || '') ? t.category! : goal.category,
        dueDate: t.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate) && t.dueDate >= today ? t.dueDate : addDaysToDateStr(today, 7),
      }));

    if (tasks.length === 0) {
      throw new Error('A IA não gerou nenhuma tarefa válida. Tente descrever a área de foco de outro jeito.');
    }

    res.json({ goal, tasks });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('[onboarding-plan] Error:', error);
    res.status(500).json({ error: message });
  }
}
