/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AISession } from '../types';
import {
  Sparkles,
  SquarePen,
  Gem,
  Network,
  PlusCircle,
  Users,
  User,
  History,
  MessageSquare,
  Trash2,
  Circle,
} from 'lucide-react';

interface AssistantSidebarProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
  sessions: AISession[];
  currentSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
  onDeleteSession: (sessionId: string, e: React.MouseEvent) => void;
  usageCount?: number;
  creditsLeft?: number;
  /** Mobile: controla se o drawer está aberto */
  isOpen?: boolean;
  /** Mobile: callback para fechar o drawer */
  onClose?: () => void;
}

export default function AssistantSidebar({
  activeSection,
  setActiveSection,
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  usageCount = 24,
  creditsLeft = 1500,
  isOpen = false,
  onClose,
}: AssistantSidebarProps) {
  const isHome = activeSection === 'home' && !currentSessionId;

  const handleNavClick = (section: string) => {
    setActiveSection(section);
    onClose?.();
  };

  return (
    <>
      {/* Backdrop mobile — fecha ao clicar fora */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'bg-zinc-50 dark:bg-[#16161a] border-r border-zinc-200 dark:border-[#2a2a2a] h-full flex flex-col pt-5 pb-6 px-4 select-none flex-shrink-0',
          // Desktop (md+): largura fixa, estático no fluxo, sempre visível
          'md:w-[260px] md:relative md:translate-x-0 md:z-auto md:shadow-none',
          // Mobile (<md): drawer slide-in overlay. Uso max-md: para que o fixed
          // NUNCA seja aplicado em desktop (corrige texto cortado pela sidebar principal).
          'w-[260px] max-md:fixed max-md:top-0 max-md:left-0 max-md:bottom-0 max-md:z-50 max-md:shadow-2xl max-md:transition-transform max-md:duration-300',
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        ].join(' ')}
      >
        {/* Header — Fiel ao ClickUp reference: 'IA' baixado e com respiro + botão branco 'Criar' com lápis */}
        <div className="flex items-center justify-between mb-6 pl-1.5 pr-1 mt-2">
          <div className="text-xl font-bold text-zinc-900 dark:text-[#e2e2e8] tracking-tight">IA</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { onNewChat(); onClose?.(); }}
              className="bg-white hover:bg-zinc-100 dark:bg-white dark:hover:bg-zinc-100 text-zinc-900 text-xs font-semibold px-3 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer min-h-[44px]"
              title="Nova Conversa"
              aria-label="Nova conversa de IA"
            >
              <SquarePen className="w-3.5 h-3.5 text-zinc-900" />
              Criar
            </button>
            {/* Fechar drawer — só visível em mobile */}
            {onClose && (
              <button
                onClick={onClose}
                className="md:hidden text-zinc-500 dark:text-[#c2c6d7]/60 hover:text-zinc-700 dark:hover:text-[#e2e2e8] p-2 rounded-lg hover:bg-zinc-200 dark:hover:bg-[#282a2e] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Fechar menu IA"
              >
                <span className="text-lg leading-none">✕</span>
              </button>
            )}
          </div>
        </div>

        {/* Nav Content */}
        <nav className="flex-1 overflow-y-auto space-y-1 custom-scrollbar pr-1">
          {/* Main Group */}
          <button
            onClick={() => handleNavClick('home')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${isHome
                ? 'bg-blue-100 dark:bg-[#2a2a35] text-blue-700 dark:text-[#afc6ff]'
                : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
              }`}
            aria-current={isHome ? 'page' : undefined}
          >
            <Sparkles className={`w-4 h-4 ${isHome ? 'text-blue-600 dark:text-[#afc6ff]' : 'text-purple-500 dark:text-purple-400'}`} />
            <span>Pergunte ou crie</span>
          </button>

          <button
            onClick={() => handleNavClick('skills')}
            className={`w-full rounded-md font-medium flex items-center justify-between px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'skills'
                ? 'bg-blue-100 dark:bg-[#2a2a35] text-blue-700 dark:text-[#afc6ff]'
                : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
              }`}
            aria-current={activeSection === 'skills' ? 'page' : undefined}
          >
            <div className="flex items-center gap-3 truncate">
              <Gem className="w-4 h-4 text-cyan-500 dark:text-cyan-400 flex-shrink-0" />
              <span className="truncate">Skills</span>
            </div>
            <span className="text-xs bg-purple-600 dark:bg-[#5417be] text-purple-100 dark:text-[#c0a7ff] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider flex-shrink-0">
              Beta
            </span>
          </button>

          <button
            onClick={() => handleNavClick('connections')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'connections'
                ? 'bg-blue-100 dark:bg-[#2a2a35] text-blue-700 dark:text-[#afc6ff]'
                : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
              }`}
            aria-current={activeSection === 'connections' ? 'page' : undefined}
          >
            <Network className="w-4 h-4 text-amber-500 dark:text-amber-400" />
            <span>Conexões</span>
          </button>

          {/* Group: Superagentes */}
          <div className="pt-6 pb-2 px-3 text-[11px] font-semibold text-zinc-500 dark:text-[#c2c6d7]/40 uppercase tracking-wider">
            Superagentes
          </div>

          <button
            onClick={() => handleNavClick('create_agent')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'create_agent'
                ? 'bg-blue-100 dark:bg-[#2a2a35] text-blue-700 dark:text-[#afc6ff]'
                : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
              }`}
            aria-current={activeSection === 'create_agent' ? 'page' : undefined}
          >
            <PlusCircle className="w-4 h-4 text-rose-500 dark:text-rose-400" />
            <span>Criar agente</span>
          </button>

          <button
            onClick={() => handleNavClick('all_agents')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'all_agents'
                ? 'bg-blue-100 dark:bg-[#2a2a35] text-blue-700 dark:text-[#afc6ff]'
                : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
              }`}
            aria-current={activeSection === 'all_agents' ? 'page' : undefined}
          >
            <Users className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
            <span>Todos os agentes</span>
          </button>

          <button
            onClick={() => handleNavClick('my_agents')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'my_agents'
                ? 'bg-blue-100 dark:bg-[#2a2a35] text-blue-700 dark:text-[#afc6ff]'
                : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
              }`}
            aria-current={activeSection === 'my_agents' ? 'page' : undefined}
          >
            <User className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            <span>Meus agentes</span>
          </button>

          <button
            onClick={() => handleNavClick('activity')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'activity'
                ? 'bg-blue-100 dark:bg-[#2a2a35] text-blue-700 dark:text-[#afc6ff]'
                : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
              }`}
            aria-current={activeSection === 'activity' ? 'page' : undefined}
          >
            <History className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
            <span>Atividade</span>
          </button>

          {/* Group: Chats recentes */}
          <div className="pt-6 pb-2 px-3 text-[11px] font-semibold text-zinc-500 dark:text-[#c2c6d7]/40 uppercase tracking-wider flex items-center justify-between">
            <span>Chats recentes</span>
            {sessions.length > 0 && (
              <span className="text-[11px] bg-zinc-200 dark:bg-[#282a2e] text-zinc-600 dark:text-[#c2c6d7]/70 px-1.5 rounded font-normal">
                {sessions.length}
              </span>
            )}
          </div>

          {sessions.length === 0 ? (
            <div className="px-3 py-2 text-xs text-zinc-500 dark:text-[#c2c6d7]/50 italic">
              Nenhuma conversa recente.
            </div>
          ) : (
            <div className="space-y-0.5">
              {sessions.slice(0, 12).map(s => {
                const isSelected = currentSessionId === s.id;
                return (
                  <div
                    key={s.id}
                    onClick={() => { onSelectSession(s.id); onClose?.(); }}
                    className={`group relative w-full rounded-md flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer transition-colors min-h-[44px] ${isSelected
                        ? 'bg-blue-100 dark:bg-[#2a2a35] text-zinc-900 dark:text-[#e2e2e8] font-medium'
                        : 'text-zinc-700 dark:text-[#c2c6d7] hover:text-zinc-900 dark:hover:text-[#e2e2e8] hover:bg-zinc-200 dark:hover:bg-[#282a2e]'
                      }`}
                  >
                    <MessageSquare className={`w-4 h-4 flex-shrink-0 opacity-70 ${isSelected ? 'text-blue-600 dark:text-[#afc6ff]' : ''}`} />
                    <span className="truncate flex-1 text-sm">{s.title || 'Conversa sem título'}</span>
                    {/* AI-009: sempre visível em touch, hover-only em desktop */}
                    <button
                      onClick={(e) => onDeleteSession(s.id, e)}
                      className="opacity-50 md:opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-500 dark:hover:text-red-400 p-2 rounded transition-opacity flex-shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center"
                      title="Excluir conversa"
                      aria-label={`Excluir conversa ${s.title || 'sem título'}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* Footer Stats — Fiel à referência: Círculos verdes com números e texto secundário */}
        <div className="mt-auto pt-4 border-t border-zinc-200 dark:border-[#2a2a2a] grid grid-cols-2 gap-2 px-1">
          <div>
            <div className="flex items-center gap-1.5 text-emerald-500 dark:text-emerald-400 font-semibold text-sm">
              <Circle className="w-2 h-2 fill-emerald-500 dark:fill-emerald-400 text-emerald-500 dark:text-emerald-400" />
              <span>{usageCount}</span>
            </div>
            <div className="text-xs text-zinc-500 dark:text-[#c2c6d7]/60 mt-0.5 leading-tight">Usos da IA do NEXO AI</div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-emerald-500 dark:text-emerald-400 font-semibold text-sm">
              <Circle className="w-2 h-2 fill-emerald-500 dark:fill-emerald-400 text-emerald-500 dark:text-emerald-400" />
              <span>{creditsLeft >= 1000 ? `${(creditsLeft / 1000).toLocaleString('pt-BR')}k` : creditsLeft}</span>
            </div>
            <div className="text-xs text-zinc-500 dark:text-[#c2c6d7]/60 mt-0.5 leading-tight">Créditos restantes</div>
          </div>
        </div>
      </aside>
    </>
  );
}
