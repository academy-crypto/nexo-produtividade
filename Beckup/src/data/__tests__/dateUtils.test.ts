/**
 * Tests for dateUtils.ts (E10/Q10)
 * Verifies that todayLocalStr() and toLocalDateStr() return correct
 * YYYY-MM-DD values in local time — not UTC, which is the bug they fix.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { todayLocalStr, toLocalDateStr, isoToLocalDateStr } from '../dateUtils';

describe('todayLocalStr()', () => {
  it('returns a string matching YYYY-MM-DD format', () => {
    const result = todayLocalStr();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('matches the local date components (not UTC)', () => {
    const now = new Date();
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(todayLocalStr()).toBe(expected);
  });
});

describe('toLocalDateStr()', () => {
  it('converts a date object to YYYY-MM-DD using local time', () => {
    const d = new Date(2025, 11, 31); // 31 Dec 2025 local
    expect(toLocalDateStr(d)).toBe('2025-12-31');
  });

  it('pads month and day with leading zeros', () => {
    const d = new Date(2025, 0, 5); // 5 Jan 2025 local
    expect(toLocalDateStr(d)).toBe('2025-01-05');
  });

  it('handles last day of month correctly', () => {
    const d = new Date(2024, 1, 29); // 29 Feb 2024 (leap year)
    expect(toLocalDateStr(d)).toBe('2024-02-29');
  });
});

describe('isoToLocalDateStr()', () => {
  it('converts an ISO timestamp to local date string', () => {
    // Use a fixed date in local time to avoid timezone dependency
    const d = new Date(2025, 5, 15, 10, 30, 0); // 15 Jun 2025 10:30 local
    expect(isoToLocalDateStr(d.toISOString())).toBe(toLocalDateStr(d));
  });
});
