/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repositories/preferences.repository.ts
 *
 * LocalStorage-based preferences repository.
 * Handles UI preferences that are NOT synced to Supabase (client-side only).
 */

const LS_PREFIX = 'orga_app_';

/**
 * Generic localStorage getter with fallback.
 */
export function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${LS_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Generic localStorage setter with error handling.
 */
export function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
  } catch (e) {
    console.error(`[preferences] localStorage.setItem failed for key "${key}"`, e);
  }
}

/**
 * Preferences object — wrapper around localStorage for common UI preferences.
 * Maintains backward compatibility with existing code.
 */
export const prefs = {
  // ═══ User Identity ═══
  getLastUserId(): string {
    return lsGet<string>('last_user_id', '');
  },
  setLastUserId(userId: string): void {
    lsSet('last_user_id', userId);
  },
  getUserName(): string {
    return lsGet<string>('user_name', '');
  },
  setUserName(name: string): void {
    lsSet('user_name', name);
  },
  getUserEmail(): string {
    return lsGet<string>('user_email', '');
  },
  setUserEmail(email: string): void {
    lsSet('user_email', email);
  },

  // ═══ App State ═══
  getHasEnteredApp(): boolean {
    if (lsGet<boolean>('has_entered_app', false)) return true;
    // Legacy key check (backwards compatible)
    return !!(
      localStorage.getItem('orga_app_tasks') ||
      localStorage.getItem('orga_app_habits') ||
      localStorage.getItem('orga_app_goals')
    );
  },
  setHasEnteredApp(): void {
    lsSet('has_entered_app', true);
  },
  getActiveTab<T extends string = string>(): T | null {
    return lsGet<T | null>('active_tab', null);
  },
  setActiveTab(tab: string): void {
    lsSet('active_tab', tab);
  },

  // ═══ UI & Debug ═══
  getShowDebug(): boolean {
    return lsGet<boolean>('show_debug', false);
  },
  setShowDebug(value: boolean): void {
    lsSet('show_debug', value);
  },

  // ═══ AI Mode ═══
  getAiMode(): 'chat' | 'actions' {
    return lsGet<'chat' | 'actions'>('ai_mode', 'chat');
  },
  setAiMode(mode: 'chat' | 'actions'): void {
    lsSet('ai_mode', mode);
  },

  // ═══ Theme & Appearance ═══
  getTheme(): 'light' | 'dark' | 'system' {
    return lsGet<'light' | 'dark' | 'system'>('theme', 'system');
  },
  setTheme(theme: 'light' | 'dark' | 'system'): void {
    lsSet('theme', theme);
  },
  getDarkMode(): boolean {
    const theme = lsGet<'light' | 'dark' | 'system'>('theme', 'system');
    if (theme === 'system') {
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return theme === 'dark';
  },
  setDarkMode(value: boolean): void {
    lsSet('dark_mode', value);
    lsSet('theme', value ? 'dark' : 'light');
  },

  // ═══ Layout ═══
  getSidebarCollapsed(): boolean {
    return lsGet<boolean>('sidebar_collapsed', false);
  },
  setSidebarCollapsed(value: boolean): void {
    lsSet('sidebar_collapsed', value);
  },

  // ═══ Region Settings ═══
  getTimezone(): string {
    return lsGet<string>('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone);
  },
  setTimezone(tz: string): void {
    lsSet('timezone', tz);
  },
  getWeekStartsOn(): 0 | 1 {
    return lsGet<0 | 1>('week_starts_on', 1);
  },
  setWeekStartsOn(day: 0 | 1): void {
    lsSet('week_starts_on', day);
  },

  // ═══ AI Settings ═══
  getAiSettings(): any {
    return lsGet<any>('ai_settings', {
      provider: 'integrated',
      apiKey: '',
    });
  },
  setAiSettings(settings: any): void {
    lsSet('ai_settings', settings);
  },

  // ═══ Notification Preferences ═══
  getAlertaTarefasCriticas(): boolean {
    return lsGet<boolean>('pref_alerta_tarefas_criticas', true);
  },
  setAlertaTarefasCriticas(value: boolean): void {
    lsSet('pref_alerta_tarefas_criticas', value);
  },
  getSequenciaHabitos(): boolean {
    return lsGet<boolean>('pref_sequencia_habitos', true);
  },
  setSequenciaHabitos(value: boolean): void {
    lsSet('pref_sequencia_habitos', value);
  },
  getLembreteHidratacao(): boolean {
    return lsGet<boolean>('pref_lembrete_hidratacao', true);
  },
  setLembreteHidratacao(value: boolean): void {
    lsSet('pref_lembrete_hidratacao', value);
  },

  // ═══ Recent Searches (memória de buscas — LRD 1.2 compliant) ═══
  getRecentSearches(): string[] {
    return lsGet<string[]>('recent_searches', []);
  },
  addRecentSearch(query: string): void {
    const trimmed = query.trim();
    if (!trimmed) return;
    const current = this.getRecentSearches();
    // Deduplicação: remove se já existe para mover ao topo
    const filtered = current.filter(q => q.toLowerCase() !== trimmed.toLowerCase());
    // LRU: máximo 5, adiciona no início
    lsSet('recent_searches', [trimmed, ...filtered].slice(0, 5));
  },
  clearRecentSearches(): void {
    lsSet('recent_searches', []);
  },

  // ═══ Habit Insights Cache (C6) ═══
  getHabitInsightsCache<T>(userId: string): T | null {
    const key = `habit_insights_cache_${userId}`;
    const saved = localStorage.getItem(key);
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      // TTL de 24h: se expirou, limpa e retorna null
      if (parsed.savedAt && Date.now() - parsed.savedAt > 24 * 60 * 60 * 1000) {
        localStorage.removeItem(key);
        return null;
      }
      return parsed as T;
    } catch {
      return null;
    }
  },
  setHabitInsightsCache<T>(userId: string, data: T): void {
    const key = `habit_insights_cache_${userId}`;
    localStorage.setItem(key, JSON.stringify(data));
  },
  clearHabitInsightsCache(userId?: string): void {
    if (userId) {
      localStorage.removeItem(`habit_insights_cache_${userId}`);
    } else {
      // Fallback: limpa chaves legado (sem userId) e todas com prefixo
      localStorage.removeItem('orga_app_habit_insights');
      Object.keys(localStorage)
        .filter(k => k.startsWith('habit_insights_cache_'))
        .forEach(k => localStorage.removeItem(k));
    }
  },
} as const;

