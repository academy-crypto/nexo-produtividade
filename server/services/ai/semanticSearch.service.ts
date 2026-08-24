/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/ai/semanticSearch.service.ts — Item 10 da Auditoria.
 * SRP: avaliar relevancia semantica de itens contra uma query usando LLM.
 */

import { callLLM } from '../../integrations/llm/router';

export interface SemanticSearchItem {
    type: 'task' | 'goal' | 'habit' | 'note' | 'plan';
    id: string;
    title: string;
    snippet: string;
}

export interface SemanticSearchResult {
    item: SemanticSearchItem;
    relevanceScore: number;
    explanation: string;
}

export interface SemanticSearchParams {
    query: string;
    items: SemanticSearchItem[];
    userApiKey?: string;
    userProvider?: string;
    userModel?: string;
}

const MAX_ITEMS = 30;
const MAX_RESULTS = 5;

export async function semanticSearch(params: SemanticSearchParams): Promise<SemanticSearchResult[]> {
    const { query, items, userApiKey, userProvider, userModel } = params;
    if (!query.trim() || items.length === 0) return [];
    const truncated = items.slice(0, MAX_ITEMS);

    const itemsList = truncated.map((item, i) =>
        `[${i}] {tipo:"${item.type}", id:"${item.id}", titulo:"${item.title}", descricao:"${item.snippet}"}`
    ).join('\n');

    const systemPrompt = `Voce e um motor de busca semantica. Recebe uma query em portugues e uma lista de itens do workspace. Sua tarefa: avaliar quais itens sao semanticamente relevantes para a query. Retorne APENAS JSON: [{"index":0,"score":85,"explanation":"..."}]. Regras: index=numero do item, score=0-100, max 5 itens, score minimo 40. Array vazio se nada relevante.`;

    const userPrompt = `Query: "${query}"\n\nItens:\n${itemsList}`;

    try {
        const result = await callLLM(userPrompt, systemPrompt, userApiKey, userProvider, userModel);
        const match = result.text.match(/\[[\s\S]*\]/);
        if (!match) return [];
        const scored: { index: number; score: number; explanation: string }[] = JSON.parse(match[0]);
        return scored
            .filter(s => s.score >= 40 && s.index >= 0 && s.index < truncated.length)
            .sort((a, b) => b.score - a.score)
            .slice(0, MAX_RESULTS)
            .map(s => ({ item: truncated[s.index], relevanceScore: s.score, explanation: s.explanation }));
    } catch { return []; }
}