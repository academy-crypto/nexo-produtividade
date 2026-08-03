/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Compass, Sparkles, Flag, Activity, Calendar, BookOpen, Zap, BarChart2 } from 'lucide-react';

export function getSkillIcon(iconName: string, className = 'w-5 h-5') {
  switch (iconName) {
    case 'summarize':    return <Sparkles  className={`${className} text-[#afc6ff]`} />;
    case 'flag':         return <Flag      className={`${className} text-emerald-400`} />;
    case 'monitoring':   return <Activity  className={`${className} text-purple-400`} />;
    case 'today':        return <Calendar  className={`${className} text-amber-400`} />;
    case 'auto_stories': return <BookOpen  className={`${className} text-cyan-400`} />;
    case 'bolt':         return <Zap       className={`${className} text-rose-400`} />;
    case 'bar_chart':    return <BarChart2 className={`${className} text-indigo-400`} />;
    default:             return <Compass   className={`${className} text-[#afc6ff]`} />;
  }
}
