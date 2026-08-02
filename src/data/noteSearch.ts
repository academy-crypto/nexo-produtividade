/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Fase 6.4 — Q&A sobre notas.
 *
 * Funções puras e isoladas (sem dependência de React/Supabase) para:
 *  1. `retrieveRelevantNotes` — recuperação lexical ("retrieval simples")
 *     sobre o conteúdo das notas: tokeniza a pergunta do utilizador, dá peso
 *     extra a correspondências no título e devolve as N notas mais relevantes
 *     com o conteúdo completo. Provider-agnóstico e sem custo de API — não
 *     depende de um serviço de embeddings, que nem todos os providers da
 *     cascata garantem.
 *  2. `extractSources` — extrai os marcadores [[FONTE nota="..."]] que o
 *     modelo emite quando a resposta se baseia numa nota, devolvendo o texto
 *     limpo + a lista de fontes citadas para renderização no frontend.
 *
 * Partilhado entre `server.ts` (injeta notas relevantes no prompt e extrai as
 * fontes da resposta) e os testes (`vitest`).
 */

import type { ChatSource } from '../types';

export interface SearchableNote {
  id?: string;
  title?: string;
  content?: string;
}

export interface RetrievedNote extends SearchableNote {}

const STOPWORDS = new Set([
  'para', 'como', 'sobre', 'quando', 'onde', 'porque', 'ainda', 'também', 'tambem',
  'então', 'entao', 'depois', 'agora', 'antes', 'sempre', 'nunca', 'muito', 'mais',
  'menos', 'entre', 'através', 'pode', 'podem', 'poder', 'dever', 'deve',
  'ser', 'está', 'esta', 'estão', 'estao', 'têm', 'tem', 'fazer', 'faz', 'quero',
  'preciso', 'precisa', 'vou', 'posso', 'meu', 'minha', 'meus', 'minhas',
  'teu', 'tua', 'seu', 'sua', 'seus', 'suas', 'nosso', 'nossa', 'esses', 'essas',
  'aquele', 'aquela', 'isso', 'isto', 'aquilo', 'qual', 'quais', 'quem',
  'nome', 'título', 'titulo', 'nota', 'conteúdo', 'conteudo', 'dizer', 'fala',
  'saber', 'dar', 'acho', 'ver', 'olhar', 'contar', 'ler',
]);

function tokenize(text: string): string[] {
  return (text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter(Boolean);
}

function isMeaningfulToken(token: string): boolean {
  return token.length >= 3 && !STOPWORDS.has(token);
}

/**
 * Recupera até `limit` notas cujo conteúdo/título corresponde à pergunta.
 * Pontuação lexical simples: presença do token no título vale 4, no conteúdo
 * vale 1. Devolve apenas notas com conteúdo não vazio, ordenadas por
 * relevância. Devolve [] se a pergunta não tiver tokens significativos (ex.:
 * "oi", "obrigado") — nesse caso o prompt cai de volta na lista de títulos.
 */
export function retrieveRelevantNotes(
  notes: SearchableNote[],
  query: string,
  limit = 4
): RetrievedNote[] {
  const queryTokens = tokenize(query).filter(isMeaningfulToken);
  if (queryTokens.length === 0) return [];

  const scored: { note: SearchableNote; score: number }[] = [];
  for (const note of notes) {
    const title = (note.title || '').toLowerCase();
    const content = (note.content || '').toLowerCase();
    if (!content.trim()) continue;

    let score = 0;
    for (const token of queryTokens) {
      if (title.includes(token)) score += 4;
      if (content.includes(token)) score += 1;
    }
    if (score > 0) scored.push({ note, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ note }) => ({ id: note.id, title: note.title, content: note.content }));
}

const FONTE_MARKER_RE = /\[\[FONTE\s+nota="([^"]*)"\]\]/g;

/**
 * Extrai os marcadores [[FONTE nota="Título"]] (pode haver mais que um) e
 * devolve o texto limpo + a lista de fontes. O marcador é removido do texto,
 * nunca mostrado cru ao utilizador.
 */
export function extractSources(text: string): { cleanText: string; sources: ChatSource[] } {
  const sources: ChatSource[] = [];
  const cleanText = (text || '').replace(FONTE_MARKER_RE, (_, title: string) => {
    const trimmed = title.trim();
    if (trimmed) sources.push({ title: trimmed });
    return '';
  });

  return {
    cleanText: cleanText.replace(/\n{3,}/g, '\n\n').trim(),
    sources,
  };
}
