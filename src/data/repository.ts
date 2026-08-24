/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * src/data/repository.ts
 *
 * Barrel file for backward compatibility.
 * Re-exports all repository functions so existing imports continue to work.
 * 
 * After modularization (Fase 6), this file simply delegates to specialized repositories.
 */

// ═══════════════════════════════════════════════════════════════════════
// Core Repository (main entities)
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchUserData,
  saveUserData,
  initUserData,
  fetchRecentPlanningEntries,
  type UserAppData
} from './repositories/core.repository';

// ═══════════════════════════════════════════════════════════════════════
// Preferences Repository (localStorage)
// ═══════════════════════════════════════════════════════════════════════

export {
  lsGet,
  lsSet,
  prefs
} from './repositories/preferences.repository';

// ═══════════════════════════════════════════════════════════════════════
// Activity Repository (audit log)
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchActivityLog,
  logActivity
} from './repositories/activity.repository';

// ═══════════════════════════════════════════════════════════════════════
// Attachments Repository (file storage)
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchAttachments,
  uploadAttachment,
  deleteAttachmentFile,
  unlinkAttachment,
  getAttachmentSignedUrl
} from './repositories/attachments.repository';

// ═══════════════════════════════════════════════════════════════════════
// Automations Repository (rules + notifications)
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchAutomationRules,
  createAutomationRule,
  updateAutomationRuleEnabled,
  deleteAutomationRule,
  recordAutomationRun,
  hasAutomationRunToday,
  fetchAutomationRuns,
  fetchNotificationPreferences,
  saveNotificationPreferences,
  type AutomationRun
} from './repositories/automations.repository';

// ═══════════════════════════════════════════════════════════════════════
// Account Repository (password, deletion)
// ═══════════════════════════════════════════════════════════════════════

export {
  changePassword,
  deleteAccount
} from './repositories/account.repository';

// ═══════════════════════════════════════════════════════════════════════
// Calendar Repository (Google Calendar integration)
// ═══════════════════════════════════════════════════════════════════════

export {
  saveGoogleRefreshToken,
  syncTaskToGoogleCalendar,
  deleteTaskFromGoogleCalendar,
  fetchCalendarSyncStatus,
  fetchGoogleCalendarEvents,
  type CalendarSyncResult,
  type CalendarLinkStatus,
  type GoogleCalendarEvent
} from './repositories/calendar.repository';

// ═══════════════════════════════════════════════════════════════════════
// AI Conversations Repository
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchAIConversation,
  saveAIConversation
} from './repositories/ai-conversations.repository';

// ═══════════════════════════════════════════════════════════════════════
// AI Sessions Repository
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchAISessions,
  createAISession,
  updateAISession,
  deleteAISession,
  fetchAISessionMessages,
  saveAISessionMessage
} from './repositories/ai-sessions.repository';

// ═══════════════════════════════════════════════════════════════════════
// AI Agents Repository
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchAIAgents,
  createAIAgent,
  deleteAIAgent
} from './repositories/ai-agents.repository';

// ═══════════════════════════════════════════════════════════════════════
// AI Activity Repository
// ═══════════════════════════════════════════════════════════════════════

export {
  fetchAIActivityLog,
  logAIActivity
} from './repositories/ai-activity.repository';

// ═══════════════════════════════════════════════════════════════════════
// AI Skills & Agents Constants
// ═══════════════════════════════════════════════════════════════════════

export {
  NATIVE_SKILLS,
  PRESET_AGENTS
} from './repositories/ai-skills-constants';
