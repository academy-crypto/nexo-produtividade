import { LayoutDashboard, CalendarDays, Flame, Target, ClipboardCheck } from 'lucide-react';

export const QUICK_PROMPTS = [
  { icon: LayoutDashboard, label: 'PRIORIZAR', text: 'Qual tarefa devo focar hoje com base nas minhas metas e prazos?' },
  { icon: CalendarDays, label: 'PLANEJAR', text: 'Monte um planejamento para minha semana com base no que está em aberto.' },
  { icon: Flame, label: 'HÁBITOS', text: 'Como estão meus hábitos este mês? O que posso melhorar?' },
  { icon: Target, label: 'METAS', text: 'Analise o progresso das minhas metas e sugira os próximos passos.' },
  { icon: ClipboardCheck, label: 'REVISÃO', text: 'Rascunhe minha revisão semanal completa com base nos dados desta semana.' },
];
