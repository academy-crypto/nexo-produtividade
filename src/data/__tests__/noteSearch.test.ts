/**
 * Tests for noteSearch.ts (F6.4 — Q&A sobre notas)
 * Cobre a recuperação lexical de notas relevantes e a extração dos marcadores
 * [[FONTE nota="..."]] da resposta da IA.
 */

import { describe, it, expect } from 'vitest';
import { retrieveRelevantNotes, extractSources } from '../noteSearch';

const makeNote = (id: string, title: string, content: string) => ({ id, title, content });

describe('retrieveRelevantNotes()', () => {
  it('devolve [] para pergunta vazia ou sem tokens significativos', () => {
    expect(retrieveRelevantNotes([makeNote('n1', 'Viagem', 'roteiro de Lisboa')], '')).toEqual([]);
    expect(retrieveRelevantNotes([makeNote('n1', 'Viagem', 'roteiro de Lisboa')], 'oi tudo bem')).toEqual([]);
  });

  it('encontra nota pelo conteúdo quando o título não bate', () => {
    const notes = [
      makeNote('n1', 'Ideias soltas', 'a proposta para o cliente Beta está quase pronta'),
      makeNote('n2', 'Lista de compras', 'arroz, feijão e frutas'),
    ];
    const result = retrieveRelevantNotes(notes, 'o que está quase pronto sobre o cliente Beta?', 4);
    expect(result.map(r => r.id)).toEqual(['n1']);
  });

  it('dá peso ao título: nota com título correspondente vence sobre a que só bate no corpo', () => {
    const notes = [
      makeNote('n1', 'Plano de vendas do Q3', 'metas de receita para o trimestre'),
      makeNote('n2', 'Relatório financeiro', 'analisar as vendas do trimestre em detalhe'),
    ];
    const result = retrieveRelevantNotes(notes, 'vendas', 4);
    expect(result[0].id).toBe('n1'); // "vendas" no título (peso 4) > só no corpo (peso 1)
  });

  it('ignora notas sem conteúdo', () => {
    const notes = [
      makeNote('n1', 'Plano de treino', ''),
      makeNote('n2', 'Ideias', 'treino de pernas às segundas'),
    ];
    const result = retrieveRelevantNotes(notes, 'treino', 4);
    expect(result.map(r => r.id)).toEqual(['n2']);
  });

  it('corta pelos `limit` e ordena por relevância', () => {
    const notes = [
      makeNote('n1', 'Projeto Alfa', 'nada a ver'),
      makeNote('n2', 'Projeto Alfa - especificações', 'aqui fala de migração para o novo banco'),
      makeNote('n3', 'Projeto Alfa - decisões', 'aqui também fala de migração para o novo banco e de cache'),
    ];
    const result = retrieveRelevantNotes(notes, 'migração banco', 2);
    expect(result.length).toBe(2);
    expect(result[0].id).not.toBe('n1'); // sem correspondência
  });
});

describe('extractSources()', () => {
  it('remove o marcador e devolve a fonte com o título', () => {
    const result = extractSources('A resposta baseada na nota.\n\n[[FONTE nota="Plano de treino"]]');
    expect(result.sources).toEqual([{ title: 'Plano de treino' }]);
    expect(result.cleanText).toBe('A resposta baseada na nota.');
  });

  it('suporta várias fontes numa resposta', () => {
    const result = extractSources('Texto com duas fontes.\n[[FONTE nota="Nota A"]]\n[[FONTE nota="Nota B"]]');
    expect(result.sources).toEqual([{ title: 'Nota A' }, { title: 'Nota B' }]);
    expect(result.cleanText).toBe('Texto com duas fontes.');
  });

  it('ignora marcador com título vazio', () => {
    const result = extractSources('Texto.\n[[FONTE nota=""]]');
    expect(result.sources).toEqual([]);
    expect(result.cleanText).toBe('Texto.');
  });

  it('devolve lista vazia e texto intacto quando não há fontes', () => {
    const result = extractSources('Só texto normal, sem marcações.');
    expect(result.sources).toEqual([]);
    expect(result.cleanText).toBe('Só texto normal, sem marcações.');
  });
});
