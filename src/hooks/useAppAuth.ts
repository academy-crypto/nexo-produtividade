/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../supabaseClient';
import type { Session } from '@supabase/supabase-js';
import { prefs, saveGoogleRefreshToken } from '../data/repository';

export function useAppAuth() {
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [userName, setUserName] = useState<string>(() => prefs.getUserName());
  const [userEmail, setUserEmail] = useState<string>(() => prefs.getUserEmail());

  // Só tenta guardar o refresh_token do Google quando ele MUDAR. O supabase-js
  // re-dispara SIGNED_IN a cada renovação de sessão (ex.: quando a aba volta a
  // ficar visível — _recoverAndRefresh/_onVisibilityChanged), e sem este guard
  // cada renovação reenvia o mesmo token ao backend, gerando spam de warns
  // quando o endpoint está indisponível no deploy.
  const lastStoredRefreshToken = useRef<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);

      if (event === 'SIGNED_IN' && session?.user) {
        const googleName = session.user.user_metadata?.full_name as string | undefined;
        prefs.setLastUserId(session.user.id);
        setUserName(googleName || session.user.email?.split('@')[0] || '');
        setUserEmail(session.user.email || '');

        const providerRefreshToken = (session as unknown as { provider_refresh_token?: string })
          .provider_refresh_token;
        if (
          providerRefreshToken &&
          session.access_token &&
          providerRefreshToken !== lastStoredRefreshToken.current
        ) {
          lastStoredRefreshToken.current = providerRefreshToken;
          saveGoogleRefreshToken(session.access_token, providerRefreshToken).then(ok => {
            if (!ok) {
              console.warn(
                '[useAppAuth] Não foi possível guardar o refresh_token do Google no servidor ' +
                '(verifique se SUPABASE_SERVICE_ROLE_KEY está configurada no deploy).'
              );
            }
          });
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user?.email && !userEmail) {
      setUserEmail(session.user.email);
    }
  }, [session, userEmail]);

  useEffect(() => { prefs.setUserName(userName); }, [userName]);
  useEffect(() => { prefs.setUserEmail(userEmail); }, [userEmail]);

  const handleLogout = useCallback(async () => {
    // S5 (auditoria Rodada 2): limpa TODOS os dados locais do usuário para
    // evitar vazamento entre contas no mesmo navegador. Cobre os prefixos
    // usados pela camada de dados e módulos que ainda usam localStorage direto.
    const PREFIXES = [
      'orga_app_',      // preferences + módulos legados (layout, workload, plannings, palette, etc.)
      'organiza:',      // SettingsView (aba da conta)
      'custom_ai_',     // skills customizadas (useCustomSkills)
      'habit_insights_cache_', // cache de insights por usuário
      'organiza_hub_',  // agentes (ai-agents.repository)
      'read_notification_ids', // notificações lidas (Header)
    ];
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && PREFIXES.some(p => key.startsWith(p))) keysToRemove.push(key);
      }
      keysToRemove.forEach(k => window.localStorage.removeItem(k));
    } catch (e) {
      console.warn('[useAppAuth] Falha ao limpar dados locais no logout:', e);
    }

    prefs.setUserName('');
    prefs.setUserEmail('');
    prefs.setLastUserId('');
    setUserName('');
    setUserEmail('');
    await supabase.auth.signOut();
  }, []);

  const enterApp = useCallback((mode: 'login' | 'register' = 'login') => {
    // Navigate to login page with mode parameter
    const params = new URLSearchParams();
    if (mode === 'register') {
      params.set('mode', 'register');
    }
    const query = params.toString();
    window.location.href = `/entrar${query ? '?' + query : ''}`;
  }, []);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);

    const originalPushState = window.history.pushState;
    window.history.pushState = function (...args) {
      originalPushState.apply(this, args);
      handleLocationChange();
    };

    const originalReplaceState = window.history.replaceState;
    window.history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      handleLocationChange();
    };

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, []);

  const handleOfflineLogin = useCallback(() => {
    // S4 (auditoria Rodada 2): login offline com id de dev só é permitido em
    // desenvolvimento — nunca em produção (evita backdoor admin).
    if (!import.meta.env.DEV) {
      console.warn('[useAppAuth] Login offline bloqueado fora do ambiente de desenvolvimento.');
      return;
    }
    const mockSession = {
      access_token: 'mock-offline-token',
      token_type: 'bearer',
      user: {
        id: 'offline-dev-admin',
        email: 'admin23@local.dev',
        user_metadata: { full_name: 'Admin Dev' },
        app_metadata: {},
        aud: 'authenticated',
        created_at: new Date().toISOString(),
      },
      expires_in: 3600,
    } as unknown as Session;

    prefs.setLastUserId('offline-dev-admin');
    setUserName('Admin Dev');
    setUserEmail('admin23@local.dev');
    setSession(mockSession);
    setAuthLoading(false);
  }, []);

  return {
    currentPath,
    session,
    authLoading,
    authMode,
    enterApp,
    userName,
    setUserName,
    userEmail,
    setUserEmail,
    handleLogout,
    handleOfflineLogin,
  };
}
