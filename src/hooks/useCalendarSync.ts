/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Task } from '../types';
import {
  syncTaskToGoogleCalendar,
  deleteTaskFromGoogleCalendar,
  fetchCalendarSyncStatus,
} from '../data/repository';

interface UseCalendarSyncOptions {
  tasks: Task[];
  session: Session | null;
  isDataLoaded: boolean;
}

/**
 * Gere a sincronização bidirecional de tarefas com o Google Calendar.
 *
 * Fase 8: toda task com dueDate vira um evento; se a data mudar, o evento é
 * actualizado; se a task for apagada, o evento também é.
 *
 * O vínculo task↔evento (googleEventId, última data sincronizada) vive só no
 * backend (tabela task_calendar_links). O cache local (lastSeenDueDateRef) é
 * apenas uma optimização para não bater na rede à toa — se se perder (reload),
 * o backend responde sem duplicar nada.
 *
 * NOTA: Este hook encapsula exactamente 4 refs e 1 useEffect de sync (L429-499
 * do App.tsx original). Não altera nenhuma lógica interna.
 */
export function useCalendarSync({ tasks, session, isDataLoaded }: UseCalendarSyncOptions) {
  // ── 4 refs de controlo de estado de sincronização ──────────────────────────
  const lastSeenDueDateRef    = useRef<Map<string, string>>(new Map());
  const prevTaskIdsRef        = useRef<Set<string>>(new Set());
  const syncingTaskIdsRef     = useRef<Set<string>>(new Set());
  const checkedStatusTaskIdsRef = useRef<Set<string>>(new Set());

  // ── Estado real de sincronização (E14/S11) ──────────────────────────────────
  const [calendarLinks, setCalendarLinks]       = useState<Record<string, string>>({});
  const [calendarSyncErrors, setCalendarSyncErrors] = useState<Record<string, string>>({});

  const refreshCalendarStatus = useCallback((taskIds: string[]) => {
    if (taskIds.length === 0) return;
    fetchCalendarSyncStatus(taskIds).then(links => {
      setCalendarLinks(prev => {
        const next = { ...prev };
        links.forEach(l => { next[l.taskId] = l.syncedDueDate; });
        return next;
      });
    });
  }, []);

  const retryCalendarSync = useCallback((
    task: { id: string; title: string; description?: string; dueDate: string },
  ) => {
    if (syncingTaskIdsRef.current.has(task.id)) return;
    syncingTaskIdsRef.current.add(task.id);
    syncTaskToGoogleCalendar(task).then(result => {
      syncingTaskIdsRef.current.delete(task.id);
      if (result.success) {
        lastSeenDueDateRef.current.set(task.id, task.dueDate);
        setCalendarSyncErrors(prev => {
          if (!(task.id in prev)) return prev;
          const { [task.id]: _removed, ...rest } = prev;
          return rest;
        });
        refreshCalendarStatus([task.id]);
      } else {
        setCalendarSyncErrors(prev => ({ ...prev, [task.id]: result.error || 'Falha ao sincronizar.' }));
      }
    });
  }, [refreshCalendarStatus]);

  // ── Único useEffect de sync bidirecional (L429-499 do App.tsx original) ─────
  useEffect(() => {
    if (!session?.user?.id || !isDataLoaded) return;

    // Verifica status só para tasks ainda não verificadas
    const uncheckedTaskIds = tasks
      .filter(t => t.dueDate && !checkedStatusTaskIdsRef.current.has(t.id))
      .map(t => t.id);

    if (uncheckedTaskIds.length > 0) {
      uncheckedTaskIds.forEach(id => checkedStatusTaskIdsRef.current.add(id));
      refreshCalendarStatus(uncheckedTaskIds);
    }

    const timeoutId = setTimeout(async () => {
      const currentIds = new Set(tasks.map(t => t.id));

      // Tasks que sumiram → avisa backend para apagar o evento (sequencial)
      for (const taskId of prevTaskIdsRef.current) {
        if (!currentIds.has(taskId)) {
          deleteTaskFromGoogleCalendar(taskId);
          lastSeenDueDateRef.current.delete(taskId);
          checkedStatusTaskIdsRef.current.delete(taskId);
          setCalendarSyncErrors(prev => {
            if (!(taskId in prev)) return prev;
            const { [taskId]: _removed, ...rest } = prev;
            return rest;
          });
          // Pequeno intervalo entre deletes consecutivos
          await new Promise(r => setTimeout(r, 150));
        }
      }

      // Tasks novas ou com dueDate alterada → sincroniza (sequencial)
      const toSync = tasks.filter(task => {
        const needsSync = task.dueDate && lastSeenDueDateRef.current.get(task.id) !== task.dueDate;
        return needsSync && !syncingTaskIdsRef.current.has(task.id);
      });

      for (const task of toSync) {
        syncingTaskIdsRef.current.add(task.id);
        // Marca a data como vista para evitar loop em caso de falha/429
        lastSeenDueDateRef.current.set(task.id, task.dueDate);

        try {
          const result = await syncTaskToGoogleCalendar({
            id: task.id,
            title: task.title,
            description: task.description,
            dueDate: task.dueDate,
          });
          syncingTaskIdsRef.current.delete(task.id);
          if (result.success) {
            setCalendarSyncErrors(prev => {
              if (!(task.id in prev)) return prev;
              const { [task.id]: _removed, ...rest } = prev;
              return rest;
            });
          } else {
            setCalendarSyncErrors(prev => ({
              ...prev,
              [task.id]: result.error || 'Falha ao sincronizar.',
            }));
          }
        } catch (_err) {
          syncingTaskIdsRef.current.delete(task.id);
        }

        // Intervalo entre chamadas consecutivas para não saturar o rate limiter
        // 300ms → ~11 tarefas demoram ~3.3s, bem abaixo dos 600/h
        await new Promise(r => setTimeout(r, 300));
      }

      if (toSync.length > 0) {
        // Respiro para o backend terminar antes de reconsultar o estado
        setTimeout(() => refreshCalendarStatus(toSync.map(t => t.id)), 2000);
      }

      prevTaskIdsRef.current = currentIds;
    }, 1500);

    return () => clearTimeout(timeoutId);
  }, [tasks, session, isDataLoaded, refreshCalendarStatus]);

  return { calendarLinks, calendarSyncErrors, retryCalendarSync };
}
