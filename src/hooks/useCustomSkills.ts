/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { AISkill } from '../types';
import { NATIVE_SKILLS } from '../data/repository';

const STORAGE_KEY = 'custom_ai_skills';
const EVENT_KEY = 'custom_ai_skills_updated';

function getCustomSkillsFromStorage(): AISkill[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* ignore parse error */ }
  return [];
}

export function useCustomSkills() {
  const [allSkills, setAllSkills] = useState<AISkill[]>(() => [
    ...NATIVE_SKILLS,
    ...getCustomSkillsFromStorage(),
  ]);

  const refreshSkills = useCallback(() => {
    setAllSkills([...NATIVE_SKILLS, ...getCustomSkillsFromStorage()]);
  }, []);

  useEffect(() => {
    const handleCustomEvent = () => refreshSkills();
    window.addEventListener(EVENT_KEY, handleCustomEvent);
    window.addEventListener('storage', handleCustomEvent);

    return () => {
      window.removeEventListener(EVENT_KEY, handleCustomEvent);
      window.removeEventListener('storage', handleCustomEvent);
    };
  }, [refreshSkills]);

  const addCustomSkill = useCallback((skillData: {
    name: string;
    description: string;
    systemPrompt: string;
    defaultContextScope?: string;
  }): AISkill => {
    const slug = skillData.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const customSkill: AISkill = {
      id: 'custom_' + Date.now(),
      slug,
      name: skillData.name.trim(),
      description: skillData.description.trim(),
      icon: 'summarize',
      systemPrompt: skillData.systemPrompt.trim(),
      defaultContextScope: skillData.defaultContextScope || 'all',
      enabled: true,
      isBeta: false,
    };

    const currentCustoms = getCustomSkillsFromStorage();
    const updatedCustoms = [customSkill, ...currentCustoms];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedCustoms));

    window.dispatchEvent(new Event(EVENT_KEY));
    return customSkill;
  }, []);

  return {
    allSkills,
    addCustomSkill,
    refreshSkills,
  };
}
