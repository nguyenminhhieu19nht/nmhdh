import type { Attempt, Session, Settings, StudyState } from './types';

const STORAGE_KEY = 'nmhdh.502047.v1';
const MAX_ITEMS = 10_000;
const MAX_TIME = 8_640_000_000_000_000;
const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
type RecordValue = Record<string, unknown>;

export function defaults(): StudyState {
  return {
    schemaVersion: 1,
    settings: {
      theme: 'system', font: 'system', background: 'plain', fontSize: 16,
      reducedMotion: false, analytics: false, ownerDevice: false,
      shuffleQuestions: true, shuffleChoices: true,
    },
    completed: [], bookmarks: [], notes: {}, session: null, history: [], updatedAt: 0,
  };
}

function record(value: unknown): value is RecordValue {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function id(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 200
    && value.trim() === value && !/[\u0000-\u001f\u007f]/u.test(value) && !forbidden.has(value);
}

function text(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit;
}

function time(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= MAX_TIME;
}

function count(value: unknown, max = MAX_ITEMS): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max;
}

function ids(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter(id))].slice(0, MAX_ITEMS) : [];
}

function strictIds(value: unknown, nonempty = false): value is string[] {
  return Array.isArray(value) && value.length <= MAX_ITEMS && (!nonempty || value.length > 0)
    && value.every(id) && new Set(value).size === value.length;
}

function settings(input: unknown): Settings {
  const result = defaults().settings;
  if (!record(input)) return result;
  if (['system', 'light', 'dark', 'gray'].includes(input.theme as string)) result.theme = input.theme as Settings['theme'];
  if (['system', 'serif', 'humanist', 'mono'].includes(input.font as string)) result.font = input.font as Settings['font'];
  if (['plain', 'mist', 'grid'].includes(input.background as string)) result.background = input.background as Settings['background'];
  if (typeof input.fontSize === 'number' && Number.isFinite(input.fontSize) && input.fontSize >= 12 && input.fontSize <= 24) result.fontSize = input.fontSize;
  for (const name of ['reducedMotion', 'analytics', 'ownerDevice', 'shuffleQuestions', 'shuffleChoices'] as const) {
    if (typeof input[name] === 'boolean') result[name] = input[name];
  }
  return result;
}

function restoreSession(input: unknown): Session | null {
  if (!record(input) || !id(input.id) || (input.mode !== 'practice' && input.mode !== 'exam')
    || !strictIds(input.questionIds) || !text(input.title, 300)
    || (input.deadline !== null && !time(input.deadline))
    || (input.submittedAt !== null && !time(input.submittedAt))) return null;
  // Core identity/timer errors invalidate a session; optional nested fields recover independently.
  const allowed = new Set(input.questionIds);
  const choiceOrder: Record<string, string[]> = {};
  if (record(input.choiceOrder)) {
    for (const [key, value] of Object.entries(input.choiceOrder).slice(0, MAX_ITEMS)) {
      if (allowed.has(key) && strictIds(value, true)) choiceOrder[key] = [...value];
    }
  }
  const answers: Record<string, string> = {};
  if (record(input.answers)) {
    for (const [key, value] of Object.entries(input.answers).slice(0, MAX_ITEMS)) {
      if (allowed.has(key) && text(value, 200)) answers[key] = value;
    }
  }
  return {
    id: input.id, mode: input.mode, title: input.title, questionIds: [...input.questionIds], choiceOrder, answers,
    checked: ids(input.checked).filter(key => allowed.has(key)),
    position: count(input.position, Math.max(0, input.questionIds.length - 1)) ? input.position : 0,
    deadline: input.deadline, submittedAt: input.submittedAt,
    contentVersion: text(input.contentVersion, 100) && input.contentVersion.length > 0 ? input.contentVersion : '1',
  };
}

function restoreAttempt(input: unknown): Attempt | null {
  if (!record(input) || !id(input.id) || (input.mode !== 'practice' && input.mode !== 'exam')
    || !text(input.title, 300) || !time(input.endedAt) || !strictIds(input.questionIds)
    || !count(input.total) || input.total !== input.questionIds.length
    || !count(input.answered, input.total) || !count(input.correct, input.answered) || !record(input.answers)) return null;
  const allowed = new Set(input.questionIds);
  const answers: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.answers)) {
    if (!allowed.has(key) || !text(value, 200) || value.trim().length === 0) return null;
    answers[key] = value;
  }
  if (Object.keys(answers).length !== input.answered) return null;
  return {
    id: input.id, mode: input.mode, title: input.title, endedAt: input.endedAt,
    total: input.total, answered: input.answered, correct: input.correct,
    answers, questionIds: [...input.questionIds],
  };
}

function sanitize(input: unknown): StudyState {
  const result = defaults();
  if (!record(input) || (input.schemaVersion !== undefined && input.schemaVersion !== 1)) return result;
  result.settings = settings(input.settings);
  result.completed = ids(input.completed);
  result.bookmarks = ids(input.bookmarks);
  if (record(input.notes)) {
    for (const [key, value] of Object.entries(input.notes).slice(0, MAX_ITEMS)) {
      if (id(key) && typeof value === 'string') result.notes[key] = value.slice(0, 8000);
    }
  }
  result.session = restoreSession(input.session);
  if (Array.isArray(input.history)) {
    const seen = new Set<string>();
    for (const item of input.history.slice(0, MAX_ITEMS)) {
      const attempt = restoreAttempt(item);
      if (!attempt || seen.has(attempt.id)) continue;
      seen.add(attempt.id);
      result.history.push(attempt);
    }
    result.history.sort((a, b) => b.endedAt - a.endedAt || a.id.localeCompare(b.id));
    result.history = result.history.slice(0, 200);
  }
  result.updatedAt = time(input.updatedAt) ? input.updatedAt : 0;
  return result;
}

/** Data boundary: no coercions, no foreign keys, fresh objects throughout. */
export function sanitizeState(input: unknown): StudyState {
  try { return sanitize(input); } catch { return defaults(); }
}

export function loadState(): StudyState {
  try {
    const raw = globalThis.localStorage.getItem(STORAGE_KEY);
    return raw === null ? defaults() : sanitizeState(JSON.parse(raw));
  } catch { return defaults(); }
}

/** Persistence does not advance updatedAt: callers timestamp actual edits, not sync echoes. */
export function saveState(state: StudyState): boolean {
  try {
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeState(state)));
    return true;
  } catch { return false; }
}

/**
 * Latest whole-state settings/notes/session/bookmarks win; ties prefer local.
 * Completions/history are additive, history IDs immutable (newer state's copy wins).
 * Deliberately NOT a reset protocol: destructive reset must clear both stores or use
 * an external generation/tombstone before merging. A stale device may add completion/history.
 */
export function mergeStates(local: StudyState, remote: StudyState): StudyState {
  const a = sanitizeState(local);
  const b = sanitizeState(remote);
  const [newer, older] = a.updatedAt >= b.updatedAt ? [a, b] : [b, a];
  return sanitizeState({
    ...newer,
    completed: [...new Set([...newer.completed, ...older.completed])],
    history: [...newer.history, ...older.history],
  });
}
