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
          className="fixed inset-0 bg-overlay z-40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'bg-surface-sunken border-r border-default h-full flex flex-col pt-5 pb-6 px-4 select-none flex-shrink-0',
          // Desktop: largura fixa, sempre visível
          'md:w-[260px] md:relative md:translate-x-0 md:z-auto md:shadow-none',
          // Mobile: drawer slide-in overlay
          'w-[260px] fixed top-0 left-0 bottom-0 z-50 shadow-2xl transition-transform duration-300',
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        ].join(' ')}
      >
        {/* Header — Fiel ao ClickUp reference: 'IA' baixado e com respiro + botão branco 'Criar' com lápis */}
        <div className="flex items-center justify-between mb-6 pl-1.5 pr-1 mt-2">
          <div className="text-xl font-bold text-ink-strong tracking-tight">IA</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { onNewChat(); onClose?.(); }}
              className="bg-surface hover-bg-sunken text-ink-strong text-xs font-semibold px-3 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer min-h-[44px]"
              title="Nova Conversa"
              aria-label="Nova conversa de IA"
            >
              <SquarePen className="w-3.5 h-3.5 text-ink-strong" />
              Criar
            </button>
            {/* Fechar drawer — só visível em mobile */}
            {onClose && (
              <button
                onClick={onClose}
                className="md:hidden text-ink-muted hover-text-ink p-2 rounded-lg hover-bg-border transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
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
                ? 'bg-info-soft text-info'
                : 'text-ink hover-text-ink-strong hover-bg-border'
              }`}
            aria-current={isHome ? 'page' : undefined}
          >
            <Sparkles className={`w-4 h-4 ${isHome ? 'text-info' : 'text-primary'}`} />
            <span>Pergunte ou crie</span>
          </button>

          <button
            onClick={() => handleNavClick('skills')}
            className={`w-full rounded-md font-medium flex items-center justify-between px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'skills'
                ? 'bg-info-soft text-info'
                : 'text-ink hover-text-ink-strong hover-bg-border'
              }`}
            aria-current={activeSection === 'skills' ? 'page' : undefined}
          >
            <div className="flex items-center gap-3 truncate">
              <Gem className="w-4 h-4 text-info flex-shrink-0" />
              <span className="truncate">Skills</span>
            </div>
            <span className="text-xs bg-primary text-primary px-1.5 py-0.5 rounded font-bold uppercase tracking-wider flex-shrink-0">
              Beta
            </span>
          </button>

          <button
            onClick={() => handleNavClick('connections')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'connections'
                ? 'bg-info-soft text-info'
                : 'text-ink hover-text-ink-strong hover-bg-border'
              }`}
            aria-current={activeSection === 'connections' ? 'page' : undefined}
          >
            <Network className="w-4 h-4 text-warning" />
            <span>Conexões</span>
          </button>

          {/* Group: Superagentes */}
          <div className="pt-6 pb-2 px-3 text-micro font-semibold text-ink-muted uppercase tracking-wider">
            Superagentes
          </div>

          <button
            onClick={() => handleNavClick('create_agent')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'create_agent'
                ? 'bg-info-soft text-info'
                : 'text-ink hover-text-ink-strong hover-bg-border'
              }`}
            aria-current={activeSection === 'create_agent' ? 'page' : undefined}
          >
            <PlusCircle className="w-4 h-4 text-error" />
            <span>Criar agente</span>
          </button>

          <button
            onClick={() => handleNavClick('all_agents')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'all_agents'
                ? 'bg-info-soft text-info'
                : 'text-ink hover-text-ink-strong hover-bg-border'
              }`}
            aria-current={activeSection === 'all_agents' ? 'page' : undefined}
          >
            <Users className="w-4 h-4 text-primary" />
            <span>Todos os agentes</span>
          </button>

          <button
            onClick={() => handleNavClick('my_agents')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'my_agents'
                ? 'bg-info-soft text-info'
                : 'text-ink hover-text-ink-strong hover-bg-border'
              }`}
            aria-current={activeSection === 'my_agents' ? 'page' : undefined}
          >
            <User className="w-4 h-4 text-success" />
            <span>Meus agentes</span>
          </button>

          <button
            onClick={() => handleNavClick('activity')}
            className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2.5 text-sm transition-colors cursor-pointer min-h-[44px] ${activeSection === 'activity'
                ? 'bg-info-soft text-info'
                : 'text-ink hover-text-ink-strong hover-bg-border'
              }`}
            aria-current={activeSection === 'activity' ? 'page' : undefined}
          >
            <History className="w-4 h-4 text-ink-muted" />
            <span>Atividade</span>
          </button>

          {/* Group: Chats recentes */}
          <div className="pt-6 pb-2 px-3 text-micro font-semibold text-ink-muted uppercase tracking-wider flex items-center justify-between">
            <span>Chats recentes</span>
            {sessions.length > 0 && (
              <span className="text-micro bg-border text-ink-muted px-1.5 rounded font-normal">
                {sessions.length}
              </span>
            )}
          </div>

          {sessions.length === 0 ? (
            <div className="px-3 py-2 text-xs text-ink-muted italic">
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
                        ? 'bg-info-soft text-ink-strong font-medium'
                        : 'text-ink hover-text-ink-strong hover-bg-border'
                      }`}
                  >
                    <MessageSquare className={`w-4 h-4 flex-shrink-0 opacity-70 ${isSelected ? 'text-info' : ''}`} />
                    <span className="truncate flex-1 text-sm">{s.title || 'Conversa sem título'}</span>
                    {/* AI-009: sempre visível em touch, hover-only em desktop */}
                    <button
                      onClick={(e) => onDeleteSession(s.id, e)}
                      className="opacity-50 md:opacity-0 group-hover:opacity-100 text-ink-muted hover-text-error p-2 rounded transition-opacity flex-shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center"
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
        <div className="mt-auto pt-4 border-t border-default grid grid-cols-2 gap-2 px-1">
          <div>
            <div className="flex items-center gap-1.5 text-success font-semibold text-sm">
              <Circle className="w-2 h-2 fill-[var(--color-success)] text-success" />
              <span>{usageCount}</span>
            </div>
            <div className="text-xs text-ink-muted mt-0.5 leading-tight">Usos da IA do NEXO AI</div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-success font-semibold text-sm">
              <Circle className="w-2 h-2 fill-[var(--color-success)] text-success" />
              <span>{creditsLeft >= 1000 ? `${(creditsLeft / 1000).toLocaleString('pt-BR')}k` : creditsLeft}</span>
            </div>
            <div className="text-xs text-ink-muted mt-0.5 leading-tight">Créditos restantes</div>
          </div>
        </div>
      </aside>
    </>
  );
}
