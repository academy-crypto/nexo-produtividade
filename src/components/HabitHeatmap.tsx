/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { todayLocalStr } from '../data/dateUtils';

interface HabitHeatmapProps {
  history: string[]; // dates 'YYYY-MM-DD'
  title?: string;
  colorClass?: 'indigo' | 'emerald' | 'orange';
}

export default function HabitHeatmap({ 
  history, 
  title = "Mapa de Consistência",
  colorClass = "indigo" 
}: HabitHeatmapProps) {
  // Generate dates for the past 18 weeks (126 days) leading up to today
  const today = new Date();
  
  // Find the Monday of the current week
  const currentDay = today.getDay();
  const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
  const startMonday = new Date(today);
  startMonday.setDate(today.getDate() + distanceToMonday);

  // We want to generate 18 columns. Each column is a week from Monday to Sunday.
  const startDate = new Date(startMonday);
  startDate.setDate(startDate.getDate() - 17 * 7);

  const columns = [];
  const weekDayLabels = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  const monthsList = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  
  // Track month headers and where they appear
  const monthHeaders: { label: string; colIndex: number }[] = [];
  let lastMonth = -1;

  for (let w = 0; w < 18; w++) {
    const weekDays = [];
    const refDay = new Date(startDate);
    refDay.setDate(startDate.getDate() + w * 7);
    
    const currentMonthNum = refDay.getMonth();
    if (currentMonthNum !== lastMonth) {
      monthHeaders.push({
        label: monthsList[currentMonthNum],
        colIndex: w
      });
      lastMonth = currentMonthNum;
    }

    for (let d = 0; d < 7; d++) {
      const dayDate = new Date(refDay);
      dayDate.setDate(refDay.getDate() + d);
      
      const year = dayDate.getFullYear();
      const month = String(dayDate.getMonth() + 1).padStart(2, '0');
      const dateVal = String(dayDate.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${dateVal}`;
      
      weekDays.push({
        dateStr,
        label: dayDate.getDate(),
        month: dayDate.getMonth()
      });
    }
    columns.push(weekDays);
  }

  // Count completions in history
  const countCompletions = (dateStr: string) => {
    return history.filter(d => d === dateStr).length;
  };

  const getIntensityClass = (count: number) => {
    if (count === 0) return 'bg-zinc-100 dark:bg-zinc-800/60';
    if (colorClass === 'indigo') {
      if (count === 1) return 'bg-indigo-200 dark:bg-indigo-950';
      if (count === 2) return 'bg-indigo-400 dark:bg-indigo-800';
      if (count === 3) return 'bg-indigo-500 dark:bg-indigo-600';
      return 'bg-indigo-600 dark:bg-indigo-500';
    }
    if (colorClass === 'emerald') {
      if (count === 1) return 'bg-emerald-200 dark:bg-emerald-950/60';
      if (count === 2) return 'bg-emerald-400 dark:bg-emerald-800/80';
      return 'bg-emerald-600 dark:bg-emerald-500';
    }
    // orange
    if (count === 1) return 'bg-orange-200 dark:bg-orange-950/60';
    if (count === 2) return 'bg-orange-400 dark:bg-orange-800/80';
    return 'bg-orange-500 dark:bg-orange-400';
  };

  const getTooltip = (dateStr: string, count: number) => {
    try {
      const parts = dateStr.split('-');
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
      const formatted = d.toLocaleDateString('pt-BR', options);
      return `${formatted}: ${count} ${count === 1 ? 'conclusão' : 'conclusões'}`;
    } catch {
      return `${dateStr}: ${count}`;
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider font-mono">
          {title}
        </h4>
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 font-mono">
          <span>Menos</span>
          <div className="w-2.5 h-2.5 rounded-xs bg-zinc-100 dark:bg-zinc-800" />
          <div className={`w-2.5 h-2.5 rounded-xs ${colorClass === 'indigo' ? 'bg-indigo-200 dark:bg-indigo-950' : colorClass === 'emerald' ? 'bg-emerald-200 dark:bg-emerald-950/60' : 'bg-orange-200 dark:bg-orange-950/60'}`} />
          <div className={`w-2.5 h-2.5 rounded-xs ${colorClass === 'indigo' ? 'bg-indigo-400 dark:bg-indigo-800' : colorClass === 'emerald' ? 'bg-emerald-400 dark:bg-emerald-800/80' : 'bg-orange-400 dark:bg-orange-800/80'}`} />
          <div className={`w-2.5 h-2.5 rounded-xs ${colorClass === 'indigo' ? 'bg-indigo-600 dark:bg-indigo-500' : colorClass === 'emerald' ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-orange-500 dark:bg-orange-400'}`} />
          <span>Mais</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1 select-none">
        <div className="min-w-[360px] flex gap-2">
          {/* Day of week labels */}
          <div className="grid grid-rows-7 gap-1 pt-4 text-[11px] text-zinc-400 dark:text-zinc-500 font-bold font-mono w-3 shrink-0 leading-none">
            {weekDayLabels.map((l, idx) => (
              <div key={idx} className="flex items-center justify-center h-2.5">
                {idx % 2 === 0 ? l : ''}
              </div>
            ))}
          </div>

          {/* Grid columns */}
          <div className="flex-1 flex flex-col">
            {/* Month headers row */}
            <div className="h-4 relative text-[11px] text-zinc-400 dark:text-zinc-500 font-bold font-mono">
              {monthHeaders.map((m, idx) => {
                // Cell is w-2.5 (10px) + gap-1 (4px) = 14px
                const leftOffset = m.colIndex * 14;
                return (
                  <span 
                    key={idx} 
                    className="absolute"
                    style={{ left: `${leftOffset}px` }}
                  >
                    {m.label}
                  </span>
                );
              })}
            </div>

            {/* Grid cells */}
            <div className="flex gap-1">
              {columns.map((week, colIdx) => (
                <div key={colIdx} className="grid grid-rows-7 gap-1">
                  {week.map((day) => {
                    const completions = countCompletions(day.dateStr);
                    const cellBg = getIntensityClass(completions);
                    const isToday = day.dateStr === todayLocalStr();
                    return (
                      <div
                        key={day.dateStr}
                        className={`w-2.5 h-2.5 rounded-xs transition-all duration-250 relative group ${cellBg} ${
                          isToday ? 'ring-1 ring-indigo-500 ring-offset-1 dark:ring-offset-zinc-900' : ''
                        }`}
                        title={getTooltip(day.dateStr, completions)}
                      >
                        {/* Tooltip hover popover */}
                        <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block z-10 bg-zinc-900 text-white text-[11px] font-medium font-mono px-1.5 py-0.5 rounded shadow-xs whitespace-nowrap">
                          {getTooltip(day.dateStr, completions)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
