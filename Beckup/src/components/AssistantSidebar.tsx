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
}: AssistantSidebarProps) {
  const isHome = activeSection === 'home' && !currentSessionId;

  return (
    <aside className="w-[260px] bg-[#16161a] border-r border-[#2a2a2a] h-full flex flex-col pt-5 pb-6 px-4 select-none flex-shrink-0">
      {/* Header — Fiel ao ClickUp reference: 'IA' baixado e com respiro + botão branco 'Criar' com lápis */}
      <div className="flex items-center justify-between mb-6 pl-1.5 pr-1 mt-2">
        <div className="text-xl font-bold text-[#e2e2e8] tracking-tight">IA</div>
        <button
          onClick={onNewChat}
          className="bg-white hover:bg-zinc-100 text-zinc-900 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
          title="Nova Conversa"
        >
          <SquarePen className="w-3.5 h-3.5 text-zinc-900" />
          Criar
        </button>
      </div>

      {/* Nav Content */}
      <nav className="flex-1 overflow-y-auto space-y-1 custom-scrollbar pr-1">
        {/* Main Group */}
        <button
          onClick={() => setActiveSection('home')}
          className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
            isHome
              ? 'bg-[#2a2a35] text-[#afc6ff]'
              : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
          }`}
        >
          <Sparkles className={`w-4 h-4 ${isHome ? 'text-[#afc6ff]' : 'text-purple-400'}`} />
          <span>Pergunte ou crie</span>
        </button>

        <button
          onClick={() => setActiveSection('skills')}
          className={`w-full rounded-md font-medium flex items-center justify-between px-3 py-2 text-sm transition-colors cursor-pointer ${
            activeSection === 'skills'
              ? 'bg-[#2a2a35] text-[#afc6ff]'
              : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
          }`}
        >
          <div className="flex items-center gap-3 truncate">
            <Gem className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <span className="truncate">Skills</span>
          </div>
          <span className="text-[10px] bg-[#5417be] text-[#c0a7ff] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider flex-shrink-0">
            Beta
          </span>
        </button>

        <button
          onClick={() => setActiveSection('connections')}
          className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
            activeSection === 'connections'
              ? 'bg-[#2a2a35] text-[#afc6ff]'
              : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
          }`}
        >
          <Network className="w-4 h-4 text-amber-400" />
          <span>Conexões</span>
        </button>

        {/* Group: Superagentes */}
        <div className="pt-6 pb-2 px-3 text-[11px] font-semibold text-[#c2c6d7]/40 uppercase tracking-wider">
          Superagentes
        </div>

        <button
          onClick={() => setActiveSection('create_agent')}
          className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
            activeSection === 'create_agent'
              ? 'bg-[#2a2a35] text-[#afc6ff]'
              : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
          }`}
        >
          <PlusCircle className="w-4 h-4 text-rose-400" />
          <span>Criar agente</span>
        </button>

        <button
          onClick={() => setActiveSection('all_agents')}
          className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
            activeSection === 'all_agents'
              ? 'bg-[#2a2a35] text-[#afc6ff]'
              : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
          }`}
        >
          <Users className="w-4 h-4 text-indigo-400" />
          <span>Todos os agentes</span>
        </button>

        <button
          onClick={() => setActiveSection('my_agents')}
          className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
            activeSection === 'my_agents'
              ? 'bg-[#2a2a35] text-[#afc6ff]'
              : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
          }`}
        >
          <User className="w-4 h-4 text-emerald-400" />
          <span>Meus agentes</span>
        </button>

        <button
          onClick={() => setActiveSection('activity')}
          className={`w-full rounded-md font-medium flex items-center gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
            activeSection === 'activity'
              ? 'bg-[#2a2a35] text-[#afc6ff]'
              : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
          }`}
        >
          <History className="w-4 h-4 text-zinc-400" />
          <span>Atividade</span>
        </button>

        {/* Group: Chats recentes */}
        <div className="pt-6 pb-2 px-3 text-[11px] font-semibold text-[#c2c6d7]/40 uppercase tracking-wider flex items-center justify-between">
          <span>Chats recentes</span>
          {sessions.length > 0 && (
            <span className="text-[10px] bg-[#282a2e] text-[#c2c6d7]/70 px-1.5 rounded font-normal">
              {sessions.length}
            </span>
          )}
        </div>

        {sessions.length === 0 ? (
          <div className="px-3 py-2 text-xs text-[#c2c6d7]/50 italic">
            Nenhuma conversa recente.
          </div>
        ) : (
          <div className="space-y-0.5">
            {sessions.slice(0, 12).map(s => {
              const isSelected = currentSessionId === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => onSelectSession(s.id)}
                  className={`group relative w-full rounded-md flex items-center gap-3 px-3 py-2 text-sm cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#2a2a35] text-[#e2e2e8] font-medium'
                      : 'text-[#c2c6d7] hover:text-[#e2e2e8] hover:bg-[#282a2e]'
                  }`}
                >
                  <MessageSquare className={`w-4 h-4 flex-shrink-0 opacity-70 ${isSelected ? 'text-[#afc6ff]' : ''}`} />
                  <span className="truncate flex-1 text-sm">{s.title || 'Conversa sem título'}</span>
                  <button
                    onClick={(e) => onDeleteSession(s.id, e)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-red-400 p-0.5 rounded transition-opacity flex-shrink-0"
                    title="Excluir"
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
      <div className="mt-auto pt-4 border-t border-[#2a2a2a] grid grid-cols-2 gap-2 px-1">
        <div>
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-sm">
            <Circle className="w-2 h-2 fill-emerald-400 text-emerald-400" />
            <span>{usageCount}</span>
          </div>
          <div className="text-[10px] text-[#c2c6d7]/60 mt-0.5 leading-tight">Usos da IA do Brain</div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-sm">
            <Circle className="w-2 h-2 fill-emerald-400 text-emerald-400" />
            <span>{creditsLeft >= 1000 ? `${(creditsLeft / 1000).toLocaleString('pt-BR')}k` : creditsLeft}</span>
          </div>
          <div className="text-[10px] text-[#c2c6d7]/60 mt-0.5 leading-tight">Créditos restantes</div>
        </div>
      </div>
    </aside>
  );
}
