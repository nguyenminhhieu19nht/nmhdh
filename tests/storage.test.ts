import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaults, loadState, mergeStates, sanitizeState, saveState } from '../src/storage';
import type { Attempt, Session } from '../src/types';

const key = 'nmhdh.502047.v1';
const session: Session = {
  id: 'session-1', mode: 'exam', title: 'Mock', questionIds: ['q1', 'q2'],
  choiceOrder: { q1: ['a', 'b'] }, answers: { q1: 'b' }, checked: ['q1'],
  position: 1, deadline: 60_000, submittedAt: null, contentVersion: '1',
};
const attempt: Attempt = {
  id: 'attempt-1', mode: 'exam', title: 'Mock', endedAt: 50_000, total: 2,
  answered: 1, correct: 1, answers: { q1: 'b' }, questionIds: ['q1', 'q2'],
};

afterEach(() => { vi.unstubAllGlobals(); });

describe('strict partial recovery', () => {
  it('returns fresh defaults for absent, primitive, array and unsupported-version roots', () => {
    for (const input of [undefined, null, false, 7, 'bad', [], { schemaVersion: 2, bookmarks: ['q1'] }]) {
      expect(sanitizeState(input)).toEqual(defaults());
    }
    const first = defaults();
    first.bookmarks.push('q1');
    first.settings.analytics = true;
    expect(defaults().bookmarks).toEqual([]);
    expect(defaults().settings.analytics).toBe(false);
  });
  it('keeps valid settings while rejecting wrong types, enum values and non-finite numbers', () => {
    const state = sanitizeState({ settings: {
      theme: 'dark', font: 'comic', background: 'grid', fontSize: Infinity,
      analytics: 'true', ownerDevice: 1, reducedMotion: true, shuffleChoices: false,
    }, updatedAt: Infinity });
    expect(state.settings).toMatchObject({ theme: 'dark', font: 'system', background: 'grid',
      fontSize: defaults().settings.fontSize, analytics: false, ownerDevice: false,
      reducedMotion: true, shuffleChoices: false });
    expect(state.updatedAt).toBe(0);
  });
  it('does not coerce numeric strings or accept out-of-range font sizes', () => {
    for (const fontSize of ['18', NaN, -1, 200]) {
      expect(sanitizeState({ settings: { fontSize } }).settings.fontSize).toBe(defaults().settings.fontSize);
    }
    expect(sanitizeState({ settings: { fontSize: 18 } }).settings.fontSize).toBe(18);
  });
  it('recovers valid collection members without retaining duplicates or objects', () => {
    const state = sanitizeState({ completed: ['s1', null, 's1', ''], bookmarks: ['q1', {}, 12, 'q2'] });
    expect(state.completed).toEqual(['s1']);
    expect(state.bookmarks).toEqual(['q1', 'q2']);
  });
  it('keeps string notes, including explicit empty notes, and bounds each note at 8000 characters', () => {
    const state = sanitizeState({ notes: { s1: 'x'.repeat(9000), s2: '', bad: 42, nested: { text: 'no' } } });
    expect(state.notes.s1).toHaveLength(8000);
    expect(state.notes.s2).toBe('');
    expect(state.notes).not.toHaveProperty('bad');
    expect(state.notes).not.toHaveProperty('nested');
  });
  it('ignores prototype-bearing keys without modifying Object.prototype', () => {
    const state = sanitizeState(JSON.parse('{"notes":{"__proto__":"x","constructor":"x","ok":"safe"},"bookmarks":["__proto__","ok"]}'));
    expect(Object.keys(state.notes)).toEqual(['ok']);
    expect(state.bookmarks).toEqual(['ok']);
    expect({}).not.toHaveProperty('polluted');
  });
  it('restores valid session ordering without rerandomizing or changing absolute deadline', () => {
    const restored = sanitizeState({ session }).session!;
    expect(restored).toEqual(session);
    restored.choiceOrder.q1!.reverse();
    restored.answers.q1 = 'a';
    expect(session.choiceOrder.q1).toEqual(['a', 'b']);
    expect(session.answers.q1).toBe('b');
  });
  it('drops invalid nested orders and unknown question keys instead of accepting arbitrary objects', () => {
    const restored = sanitizeState({ session: { ...session, choiceOrder: {
      q1: ['a', 'a'], q2: [], alien: ['a'], object: { a: true },
    }, answers: { q1: 'b', q2: { value: 'a' }, alien: 'x' }, checked: ['q1', 'alien', 'q1'] } }).session!;
    expect(restored.choiceOrder).toEqual({});
    expect(restored.answers).toEqual({ q1: 'b' });
    expect(restored.checked).toEqual(['q1']);
  });
  it('rejects an entire choice order containing even one invalid ID', () => {
    for (const order of [['a', 2], ['a', ''], ['a', 'a'], 'ab', {}]) {
      expect(sanitizeState({ session: { ...session, choiceOrder: { q1: order } } }).session!.choiceOrder).toEqual({});
    }
  });
  it('bounds positions and rejects unsafe session identities or question lists', () => {
    for (const position of [-1, Infinity, 1.2, 20]) {
      expect(sanitizeState({ session: { ...session, position } }).session!.position).toBe(0);
    }
    for (const override of [{ id: '' }, { mode: 'admin' }, { questionIds: ['q1', 2] }, { questionIds: ['q1', 'q1'] }]) {
      expect(sanitizeState({ session: { ...session, ...override } }).session).toBeNull();
    }
  });
  it('does not turn invalid deadlines into unlimited exams or accept invalid submission times', () => {
    for (const override of [{ deadline: Infinity }, { deadline: '60000' }, { deadline: -1 }, { submittedAt: NaN }]) {
      expect(sanitizeState({ session: { ...session, ...override } }).session).toBeNull();
    }
    expect(sanitizeState({ session: { ...session, deadline: null } }).session!.deadline).toBeNull();
  });
  it('rejects inconsistent history counters and nested answers, recovers valid neighbors', () => {
    const invalids = [
      { ...attempt, id: 'bad-1', correct: 2 },
      { ...attempt, id: 'bad-2', total: 3 },
      { ...attempt, id: 'bad-3', endedAt: Infinity },
      { ...attempt, id: 'bad-4', answers: { q1: { value: 'b' } } },
      { ...attempt, id: 'bad-5', answered: 1.5 },
    ];
    expect(sanitizeState({ history: [...invalids, attempt] }).history).toEqual([attempt]);
  });
  it('deduplicates history IDs, retains the original submission, sorts and caps the latest 200', () => {
    const history = Array.from({ length: 205 }, (_, i) => ({ ...attempt, id: `a-${i}`, endedAt: i }));
    const state = sanitizeState({ history: [attempt, { ...attempt, correct: 0 }, ...history] });
    expect(state.history).toHaveLength(200);
    expect(state.history[0]).toEqual(attempt);
    expect(state.history[199]!.endedAt).toBe(6);
    expect(state.history.filter(a => a.id === attempt.id)).toHaveLength(1);
  });
});

describe('storage boundary', () => {
  it('loads defaults without throwing when localStorage is missing or denied', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadState()).toEqual(defaults());
    expect(saveState(defaults())).toBe(false);
    vi.stubGlobal('localStorage', { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('denied'); } });
    expect(loadState()).toEqual(defaults());
    expect(saveState(defaults())).toBe(false);
  });
  it('loads defaults for invalid JSON and sanitizes valid JSON field by field', () => {
    vi.stubGlobal('localStorage', { getItem: () => '{broken' });
    expect(loadState()).toEqual(defaults());
    vi.stubGlobal('localStorage', { getItem: () => '{"settings":{"theme":"dark","analytics":"yes"},"bookmarks":["q1",3]}' });
    expect(loadState()).toMatchObject({ bookmarks: ['q1'], settings: { theme: 'dark', analytics: false } });
  });
  it('handles a SecurityError thrown while accessing localStorage itself', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
    try {
      expect(loadState()).toEqual(defaults());
      expect(saveState(defaults())).toBe(false);
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
      else Reflect.deleteProperty(globalThis, 'localStorage');
    }
  });
  it('round trips a sanitized snapshot in the exact course namespace', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => values.get(name) ?? null,
      setItem: (name: string, value: string) => { values.set(name, value); },
    });
    const state = { ...defaults(), session, history: [attempt], updatedAt: 100 };
    expect(saveState(state)).toBe(true);
    expect([...values.keys()]).toEqual([key]);
    expect(loadState()).toEqual(state);
  });
  it('reports quota failures without losing the caller state', () => {
    vi.stubGlobal('localStorage', { setItem() { throw new Error('QuotaExceededError'); } });
    const state = defaults();
    const before = JSON.stringify(state);
    expect(saveState(state)).toBe(false);
    expect(JSON.stringify(state)).toBe(before);
  });
});

describe('merge policy', () => {
  it('uses newer settings, notes, bookmarks and session without resurrecting deleted bookmarks', () => {
    const local = { ...defaults(), bookmarks: [], notes: {}, session: null, updatedAt: 200 };
    local.settings.theme = 'dark';
    const remote = { ...defaults(), bookmarks: ['old'], notes: { s1: 'stale' }, session, updatedAt: 100 };
    const result = mergeStates(local, remote);
    expect(result).toMatchObject({ bookmarks: [], notes: {}, session: null, settings: { theme: 'dark' }, updatedAt: 200 });
    expect(mergeStates(remote, local)).toEqual(result);
  });
  it('unions completions and history while keeping the newer side of duplicate attempt IDs', () => {
    const local = { ...defaults(), completed: ['s1'], history: [attempt], updatedAt: 200 };
    const remote = { ...defaults(), completed: ['s2', 's1'], history: [{ ...attempt, correct: 0 }, { ...attempt, id: 'another' }], updatedAt: 100 };
    const result = mergeStates(local, remote);
    expect(result.completed).toEqual(['s1', 's2']);
    expect(result.history).toHaveLength(2);
    expect(result.history.find(a => a.id === attempt.id)!.correct).toBe(1);
    result.settings.theme = 'gray';
    result.history[0]!.answers.q1 = 'a';
    expect(local.settings.theme).toBe('system');
    expect(local.history[0]!.answers.q1).toBe('b');
  });
  it('gives local state tie precedence and is idempotent', () => {
    const local = { ...defaults(), bookmarks: ['local'], updatedAt: 10 };
    const remote = { ...defaults(), bookmarks: ['remote'], updatedAt: 10 };
    const merged = mergeStates(local, remote);
    expect(merged.bookmarks).toEqual(['local']);
    expect(mergeStates(merged, merged)).toEqual(merged);
  });
});
