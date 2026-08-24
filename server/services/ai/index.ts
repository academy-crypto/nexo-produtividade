/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * server/services/ai/index.ts
 * 
 * Barrel file para services/AI.
 * Centraliza exports de todo o módulo de serviços de IA.
 */

// Context (workspace snapshot)
export {
  buildWorkspaceSnapshot,
} from './context';

// Extractors (ações estruturadas)
export {
  extractSuggestedTask,
  extractCompositeReview,
  extractConfirmableAction,
  extractProposedAutomation,
  stripRawActionMarkers,
  createMarkerSafeChunkFilter,
} from './extractors';

export type {
  SuggestedTask,
  CompositeReviewAction,
  ConfirmableAction,
  ProposedAutomation,
} from './extractors';

// Prompts (system prompts)
export {
  buildChatSystemPrompt,
  buildReviewPrompt,
  buildSuggestTaskPrompt,
  buildDetectPatternsPrompt,
  buildOnboardingPlanPrompt,
  SUMMARIZE_SYSTEM_PROMPT,
  REVIEW_SYSTEM_PROMPT,
  SUGGEST_TASK_SYSTEM_PROMPT,
  DETECT_PATTERNS_SYSTEM_PROMPT,
  ONBOARDING_PLAN_SYSTEM_PROMPT,
} from './prompts';

// Telemetry (observabilidade)
export {
  recordTelemetry,
  recordFeedback,
  getTelemetry,
  getFeedback,
  getTelemetryStats,
} from './telemetry';

export type {
  TelemetryRecord,
  FeedbackRecord,
} from './telemetry';

// Chat (orquestração streaming)
export {
  processChatStream,
} from './chat';
