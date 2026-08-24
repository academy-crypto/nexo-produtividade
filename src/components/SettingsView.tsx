/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LayoutGrid, Settings2, type LucideIcon } from 'lucide-react';
import { AISettings, ActiveTab, Task, Habit, Note, NotificationPreferences } from '../types';
import AccountOverview from './AccountOverview';
import AccountSettingsTab from './AccountSettingsTab';

/* -------------------------------------------------------------------------- */
/*  Constantes de módulo (não recriadas a cada render)                         */
/* -------------------------------------------------------------------------- */

type ProfileSection = 'overview' | 'settings';

const SECTION_STORAGE_KEY = 'organiza:account:section';

interface TabDef {
  id: ProfileSection;
  label: string;
  icon: LucideIcon;
  /** Subtítulo contextual mostrado quando a aba está ativa. */
  hint: string;
}

const TABS: readonly TabDef[] = [
  {
    id: 'overview',
    label: 'Visão Geral',
    icon: LayoutGrid,
    hint: 'Resumo do teu perfil e da atividade acumulada na conta.',
  },
  {
    id: 'settings',
    label: 'Configurações',
    icon: Settings2,
    hint: 'Perfil, assistente de IA, notificações, backups e segurança.',
  },
] as const;

const isProfileSection = (value: unknown): value is ProfileSection =>
  value === 'overview' || value === 'settings';

/** Lê a última aba usada. Nunca lança em SSR ou com storage bloqueado. */
function readStoredSection(fallback: ProfileSection): ProfileSection {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SECTION_STORAGE_KEY);
    return isProfileSection(raw) ? raw : fallback;
  } catch {
    return fallback;
  }
}

/* -------------------------------------------------------------------------- */
/*  Props                                                                     */
/* -------------------------------------------------------------------------- */

interface SettingsViewProps {
  userName: string;
  setUserName: (name: string) => void;
  userEmail: string;
  setUserEmail: (email: string) => void;
  onClearAllData: () => void;
  onLoadExampleData: () => void;
  onImportData: (jsonData: string) => boolean;
  onExportData: () => string;
  onExportCSV: () => string;
  aiSettings: AISettings;
  setAiSettings: (s: AISettings) => void;
  notificationPrefs: NotificationPreferences;
  onSaveNotificationPrefs: (prefs: NotificationPreferences) => void;
  onLogout: () => void | Promise<void>;
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
  setActiveTab: (tab: ActiveTab) => void;
  /** Permite abrir diretamente numa aba (ex.: deep link "rever segurança"). */
  initialSection?: ProfileSection;
}

/* -------------------------------------------------------------------------- */
/*  View                                                                      */
/* -------------------------------------------------------------------------- */

export default function SettingsView({
  userName,
  setUserName,
  userEmail,
  setUserEmail,
  onClearAllData,
  onLoadExampleData,
  onImportData,
  onExportData,
  onExportCSV,
  aiSettings,
  setAiSettings,
  notificationPrefs,
  onSaveNotificationPrefs,
  onLogout,
  tasks,
  habits,
  notes,
  setActiveTab,
  initialSection,
}: SettingsViewProps) {
  const [section, setSection] = useState<ProfileSection>(() =>
    initialSection ?? readStoredSection('overview'),
  );

  /**
   * Abas já visitadas. O painel só é montado na primeira visita, mas depois
   * permanece montado (apenas oculto). Isto evita pagar o custo de montar o
   * painel de Configurações em quem só quer ver a Visão Geral, e ao mesmo tempo
   * garante que trocar de aba NÃO destrói alterações de formulário não salvas.
   */
  const [mounted, setMounted] = useState<ProfileSection[]>(() => [section]);

  const tabRefs = useRef<Partial<Record<ProfileSection, HTMLButtonElement | null>>>({});

  const selectSection = useCallback((next: ProfileSection) => {
    setSection(next);
    setMounted(prev => (prev.includes(next) ? prev : [...prev, next]));
  }, []);

  // Persiste a última aba usada, para o utilizador voltar onde estava.
  useEffect(() => {
    try {
      window.localStorage.setItem(SECTION_STORAGE_KEY, section);
    } catch {
      /* storage indisponível — degradação silenciosa é aceitável aqui */
    }
  }, [section]);

  // Respeita mudanças de deep link vindas do exterior.
  useEffect(() => {
    if (initialSection) selectSection(initialSection);
  }, [initialSection, selectSection]);

  /** Navegação por teclado exigida pelo padrão ARIA de tablist. */
  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TABS.findIndex(tab => tab.id === section);
    let nextIndex = -1;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (currentIndex + 1) % TABS.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = TABS.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextId = TABS[nextIndex].id;
    selectSection(nextId);
    tabRefs.current[nextId]?.focus();
  };

  const activeTabDef = TABS.find(tab => tab.id === section) ?? TABS[0];

  return (
    <div className="space-y-5 max-w-4xl">
      {/* ---------------------------------------------------------------- */}
      {/* Header — título estável, subtítulo contextual à aba ativa        */}
      {/* ---------------------------------------------------------------- */}
      <header>
        <h2 className="text-lg font-bold text-zinc-950 dark:text-white leading-none">
          Conta e Configurações
        </h2>
        <p
          className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5"
          aria-live="polite"
        >
          {activeTabDef.hint}
        </p>
      </header>

      {/* ---------------------------------------------------------------- */}
      {/* Navegação em pílulas — tablist ARIA completo                     */}
      {/* ---------------------------------------------------------------- */}
      <div
        role="tablist"
        aria-label="Secções da conta"
        onKeyDown={handleTabKeyDown}
        className="inline-flex items-center gap-1 p-1 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map(tab => {
          const isActive = tab.id === section;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              ref={node => {
                tabRefs.current[tab.id] = node;
              }}
              id={`account-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`account-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectSection(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 focus-visible:ring-offset-zinc-100 dark:focus-visible:ring-offset-zinc-900 ${isActive
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
                }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Painéis — montados sob demanda, preservados após montagem        */}
      {/* ---------------------------------------------------------------- */}
      {TABS.map(tab => {
        if (!mounted.includes(tab.id)) return null;

        return (
          <div
            key={tab.id}
            id={`account-panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`account-tab-${tab.id}`}
            hidden={tab.id !== section}
          >
            {tab.id === 'overview' ? (
              <AccountOverview
                userName={userName}
                userEmail={userEmail}
                tasks={tasks}
                habits={habits}
                notes={notes}
                onGoToHistory={() => setActiveTab('history')}
              />
            ) : (
              <AccountSettingsTab
                userName={userName}
                setUserName={setUserName}
                userEmail={userEmail}
                setUserEmail={setUserEmail}
                onClearAllData={onClearAllData}
                onLoadExampleData={onLoadExampleData}
                onImportData={onImportData}
                onExportData={onExportData}
                onExportCSV={onExportCSV}
                aiSettings={aiSettings}
                setAiSettings={setAiSettings}
                notificationPrefs={notificationPrefs}
                onSaveNotificationPrefs={onSaveNotificationPrefs}
                onLogout={onLogout}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
