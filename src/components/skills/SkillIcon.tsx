/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Compass, Sparkles, Flag, Activity, Calendar, BookOpen, Zap, BarChart2 } from 'lucide-react';

export function getSkillIcon(iconName: string, className = 'w-5 h-5') {
  switch (iconName) {
    case 'summarize':    return <Sparkles  className={`${className} text-primary`} />;
    case 'flag':         return <Flag      className={`${className} text-success`} />;
    case 'monitoring':   return <Activity  className={`${className} text-primary`} />;
    case 'today':        return <Calendar  className={`${className} text-warning`} />;
    case 'auto_stories': return <BookOpen  className={`${className} text-info`} />;
    case 'bolt':         return <Zap       className={`${className} text-error`} />;
    case 'bar_chart':    return <BarChart2 className={`${className} text-primary`} />;
    default:             return <Compass   className={`${className} text-primary`} />;
  }
}
