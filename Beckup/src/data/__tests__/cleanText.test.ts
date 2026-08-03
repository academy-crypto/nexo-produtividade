/**
 * Fase 7 — testes do sanitizador de marcadores internos da IA.
 * Garante que nenhum token técnico [[...]] chegue à resposta exibida.
 */

import { describe, it, expect } from 'vitest';
import { stripActionMarkers, stripMarkdownForPlainText } from '../cleanText';

describe('stripActionMarkers()', () => {
  it('remove marcador de ação no fim da resposta', () => {
    const text = 'Sugiro reagendar a tarefa.\n[[REAGENDAR_TAREFA id="t1" titulo="Estudar" novaData="2026-08-08"]]';
    expect(stripActionMarkers(text)).toBe('Sugiro reagendar a tarefa.');
  });

  it('remove marcador em lote', () => {
    const text = 'Analisei a semana.\n[[REAGENDAR_LOTE ids="t1,t2" titulos="A|B" novaData="2026-08-10"]]';
    expect(stripActionMarkers(text)).toBe('Analisei a semana.');
  });

  it('remove marcador no meio do texto (quando o modelo erra o formato)', () => {
    const text = 'Vou concluir [[CONCLUIR_TAREFA id="t1" titulo="X"]] e depois reviso.';
    expect(stripActionMarkers(text)).toBe('Vou concluir  e depois reviso.');
  });

  it('remove múltiplos marcadores residuais', () => {
    const text = '[[SUGERIR_TAREFA titulo="A" prioridade="low" categoria="Pessoal"]]\n[[FONTE nota="N"]]\nFim';
    expect(stripActionMarkers(text)).toBe('Fim');
  });

  it('não altera texto sem marcadores', () => {
    const text = 'Sua semana está equilibrada. Continue assim.';
    expect(stripActionMarkers(text)).toBe(text);
  });

  it('colapsa quebras de linha excessivas', () => {
    const text = 'Linha 1.\n\n\n\n\nLinha 2.';
    expect(stripActionMarkers(text)).toBe('Linha 1.\n\nLinha 2.');
  });

  it('limpa string vazia e de só marcadores', () => {
    expect(stripActionMarkers('')).toBe('');
    expect(stripActionMarkers('[[PROPOR_AUTOMACAO nome="r" gatilho="overdue" diasGatilho=2 acao="raise_priority"]]')).toBe('');
  });
});

describe('stripMarkdownForPlainText()', () => {
  it('remove negrito pareado para cópia', () => {
    expect(stripMarkdownForPlainText('**Resumo da análise**: muito bom.')).toBe('Resumo da análise: muito bom.');
  });

  it('remove itálico sublinhado e código inline', () => {
    expect(stripMarkdownForPlainText('Use o `app` e o __comando__ aqui.')).toBe('Use o app e o comando aqui.');
  });

  it('remove títulos de cabeçalho mantendo o texto', () => {
    expect(stripMarkdownForPlainText('## Tarefas afetadas\n- item')).toBe('Tarefas afetadas\n- item');
  });

  it('remove marcadores de ação junto com o markdown', () => {
    const text = '**Feito**\n[[CONCLUIR_TAREFA id="t1" titulo="X"]]';
    expect(stripMarkdownForPlainText(text)).toBe('Feito');
  });

  it('mantém bullets e texto simples intactos', () => {
    const text = '• Baixar app (prioridade alta, vence em 6 dias)';
    expect(stripMarkdownForPlainText(text)).toBe(text);
  });
});
