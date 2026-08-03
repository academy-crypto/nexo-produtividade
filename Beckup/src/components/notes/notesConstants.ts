/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Category, NoteTemplate } from '../../types';

/** Categorias disponíveis para filtro de notas. */
export const NOTES_CATEGORIES: (Category | 'All')[] = ['All', 'Trabalho', 'Pessoal', 'Saúde', 'Finanças', 'Estudos'];

/** Templates padrão para notas. Usado quando `noteTemplates` prop não é fornecida. */
export const DEFAULT_NOTE_TEMPLATES: NoteTemplate[] = [
    {
        id: 'tpl_reuniao',
        title: 'Registro de Reunião',
        content: `# Reunião: [Título]\n\n**Data:** [Data]\n**Participantes:** \n\n## Pauta\n\n- \n\n## Decisões\n\n- \n\n## Ações\n\n- [ ] \n\n## Próxima Reunião\n\n`,
        suggestedCategory: 'Trabalho',
        suggestedTags: ['reunião'],
        icon: '📋',
    },
    {
        id: 'tpl_revisao_semanal',
        title: 'Revisão Semanal',
        content: `# Revisão da Semana\n\n## Conquistas\n\n- \n\n## Pendências\n\n- \n\n## Lições Aprendidas\n\n- \n\n## Foco da Próxima Semana\n\n1. \n2. \n3. \n`,
        suggestedCategory: 'Pessoal',
        suggestedTags: ['revisão', 'semanal'],
        icon: '📊',
    },
    {
        id: 'tpl_estudo',
        title: 'Notas de Estudo',
        content: `# [Tema de Estudo]\n\n## Resumo\n\n\n## Conceitos-Chave\n\n- **:** \n\n## Referências\n\n- \n`,
        suggestedCategory: 'Estudos',
        suggestedTags: ['estudo'],
        icon: '📚',
    },
    {
        id: 'tpl_decisao',
        title: 'Registro de Decisão',
        content: `# Decisão: [Título]\n\n**Data:** \n**Contexto:** \n\n## Opções Consideradas\n\n| Opção | Prós | Contras |\n|-------|------|--------|\n| | | |\n\n## Decisão Final\n\n\n## Próximos Passos\n\n- \n`,
        suggestedCategory: 'Trabalho',
        suggestedTags: ['decisão'],
        icon: '✅',
    },
];