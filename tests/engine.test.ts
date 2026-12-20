import { describe, expect, it, vi } from 'vitest';
import { commitSession, createSession, finishSession, gradeAnswer, shuffle } from '../src/engine';
import { defaults } from '../src/storage';
import type { Question } from '../src/types';

const choice: Question = {
  id: 'q1', chapterId: 'c1', sectionId: 's1', scopes: ['midterm'], priority: 1,
  type: 'choice', prompt: 'Choose B', choices: [
    { id: 'a', text: 'A', feedback: '' }, { id: 'b', text: 'B', feedback: '' },
    { id: 'c', text: 'C', feedback: '' },
  ], answer: 'b', prerequisites: [], formula: '', steps: [], explanation: '',
  example: '', pitfall: '', check: '', sources: [], review: '',
};
const short: Question = { ...choice, id: 'q2', type: 'short', choices: undefined, answer: 'É' };
const options = { mode: 'exam' as const, title: 'Mock exam', shuffleQuestions: false, shuffleChoices: false, minutes: 1 };

describe('shuffle and session creation', () => {
  it('uses descending Fisher–Yates without mutating the input', () => {
    const input = Object.freeze([1, 2, 3, 4]);
    const random = vi.fn(() => 0);
    expect(shuffle(input as unknown as number[], random)).toEqual([2, 3, 4, 1]);
    expect(input).toEqual([1, 2, 3, 4]);
    expect(random).toHaveBeenCalledTimes(3);
  });
  it('returns independent arrays for empty and singleton inputs', () => {
    const input = [1];
    expect(shuffle([])).toEqual([]);
    expect(shuffle(input)).not.toBe(input);
    expect(shuffle(input)).toEqual([1]);
  });
  it('rejects invalid random values instead of corrupting the permutation', () => {
    expect(() => shuffle([1, 2], () => 1)).toThrow(RangeError);
    expect(() => shuffle([1, 2], () => Number.NaN)).toThrow(RangeError);
  });
  it('keeps question order and independent choice IDs when shuffle is disabled', () => {
    const session = createSession([choice, short], options, 1_000);
    expect(session.questionIds).toEqual(['q1', 'q2']);
    expect(session.choiceOrder).toEqual({ q1: ['a', 'b', 'c'] });
    expect(session.answers).toEqual({});
    expect(session.position).toBe(0);
    expect(session.deadline).toBe(61_000);
    expect(session.submittedAt).toBeNull();
    session.choiceOrder.q1!.reverse();
    expect(choice.choices!.map(c => c.id)).toEqual(['a', 'b', 'c']);
  });
  it('shuffles IDs while grading still uses the original correct choice', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const session = createSession([choice, short], { ...options, shuffleQuestions: true, shuffleChoices: true }, 0);
      expect(session.questionIds).toEqual(['q2', 'q1']);
      expect(session.choiceOrder.q1).toEqual(['b', 'c', 'a']);
      session.answers.q1 = 'b';
      expect(finishSession(session, [choice, short], 10).correct).toBe(1);
    } finally { random.mockRestore(); }
  });
  it('deduplicates questions and gives separate sessions unique IDs', () => {
    const first = createSession([choice, choice], options, 0);
    expect(first.questionIds).toEqual(['q1']);
    expect(createSession([choice], options, 0).id).not.toBe(first.id);
  });
  it('does not start a timer for practice or untimed exams', () => {
    expect(createSession([choice], { ...options, mode: 'practice' }, 0).deadline).toBeNull();
    expect(createSession([choice], { ...options, minutes: undefined }, 0).deadline).toBeNull();
  });
  it('rejects non-finite timestamps and invalid durations', () => {
    expect(() => createSession([choice], options, Infinity)).toThrow(RangeError);
    for (const minutes of [0, -1, NaN, Infinity, 1441]) {
      expect(() => createSession([choice], { ...options, minutes }, 0)).toThrow(RangeError);
    }
  });
});

describe('grading', () => {
  it('checks choice IDs rather than labels, positions or case-folded strings', () => {
    expect(gradeAnswer(choice, 'b')).toBe(true);
    for (const answer of ['B', '1', ' b ', 'a', '', undefined]) expect(gradeAnswer(choice, answer)).toBe(false);
  });
  it('rejects a correct-answer ID that does not exist among the choices', () => {
    expect(gradeAnswer({ ...choice, answer: 'missing' }, 'missing')).toBe(false);
    expect(gradeAnswer({ ...choice, choices: undefined }, 'b')).toBe(false);
  });
  it('normalizes Unicode, whitespace and case for short answers', () => {
    expect(gradeAnswer(short, '  e\u0301 \n')).toBe(true);
    expect(gradeAnswer({ ...short, answer: ' fifo ' }, 'FiFo')).toBe(true);
    expect(gradeAnswer({ ...short, answer: 'Ấ' }, 'a\u0302\u0301')).toBe(true);
  });
  it('rejects empty short answers and answers longer than four normalized characters', () => {
    expect(gradeAnswer({ ...short, answer: '' }, '')).toBe(false);
    expect(gradeAnswer(short, ' \n\t ')).toBe(false);
    expect(gradeAnswer(short, undefined)).toBe(false);
    expect(gradeAnswer({ ...short, answer: 'ABCDE' }, 'abcde')).toBe(false);
    expect(gradeAnswer({ ...short, answer: 'SSSSSS' }, 'ßßß')).toBe(false);
  });
  it('counts Unicode code points rather than UTF-16 code units', () => {
    expect(gradeAnswer({ ...short, answer: '😀😀😀😀' }, '😀😀😀😀')).toBe(true);
    expect(gradeAnswer({ ...short, answer: '😀😀😀😀😀' }, '😀😀😀😀😀')).toBe(false);
  });
});

describe('finishing and committing', () => {
  it('does not mutate the session and records only valid question IDs and answers', () => {
    const session = createSession([choice, short], options, 0);
    session.questionIds.push('removed', 'q1');
    session.answers = { q1: 'b', q2: ' e\u0301 ', removed: 'b', unrelated: 'x' };
    const before = JSON.stringify(session);
    const attempt = finishSession(session, [choice, short], 100);
    expect(attempt.questionIds).toEqual(['q1', 'q2']);
    expect(attempt.answers).toEqual({ q1: 'b', q2: 'É' });
    expect(attempt).toMatchObject({ id: session.id, total: 2, answered: 2, correct: 2, endedAt: 100 });
    expect(JSON.stringify(session)).toBe(before);
    attempt.answers.q1 = 'a';
    expect(session.answers.q1).toBe('b');
  });
  it('does not count invalid choices, whitespace or overlong short responses as answered', () => {
    const session = createSession([choice, short], options, 0);
    session.answers = { q1: 'unknown', q2: 'TOOLONG' };
    expect(finishSession(session, [choice, short], 0)).toMatchObject({ total: 2, answered: 0, correct: 0, answers: {} });
    session.answers.q2 = '  ';
    expect(finishSession(session, [choice, short], 0).answered).toBe(0);
  });
  it('counts valid but incorrect answers as answered', () => {
    const session = createSession([choice, short], options, 0);
    session.answers = { q1: 'a', q2: 'NO' };
    expect(finishSession(session, [choice, short], 0)).toMatchObject({ answered: 2, correct: 0 });
  });
  it('caps submission at the absolute deadline, including a restored late session', () => {
    const session = createSession([choice], options, 1_000);
    expect(finishSession(session, [choice], 61_000).endedAt).toBe(61_000);
    expect(finishSession(JSON.parse(JSON.stringify(session)), [choice], 900_000).endedAt).toBe(61_000);
    expect(session.deadline).toBe(61_000);
  });
  it('keeps an existing submission timestamp instead of moving it on re-finish', () => {
    const session = createSession([choice], options, 0);
    session.submittedAt = 500;
    expect(finishSession(session, [choice], 900).endedAt).toBe(500);
  });
  it('commits once and freezes the submitted answers against a later edited session', () => {
    const session = createSession([choice], options, 0);
    session.answers.q1 = 'b';
    const state = { ...defaults(), session };
    const committed = commitSession(state, session, [choice], 100);
    expect(state.history).toEqual([]);
    expect(state.session!.submittedAt).toBeNull();
    expect(committed.history).toHaveLength(1);
    expect(committed.session).toMatchObject({ submittedAt: 100, answers: { q1: 'b' } });
    const changed = { ...session, answers: { q1: 'a' } };
    const again = commitSession(committed, changed, [choice], 200);
    expect(again.history).toHaveLength(1);
    expect(again.history[0]).toMatchObject({ correct: 1, endedAt: 100, answers: { q1: 'b' } });
    expect(again.session!.answers).toEqual({ q1: 'b' });
    expect(again.updatedAt).toBe(committed.updatedAt);
  });
  it('preserves a newer active session while committing an older one', () => {
    const old = createSession([choice], options, 0);
    const active = createSession([short], options, 1);
    const result = commitSession({ ...defaults(), session: active }, old, [choice], 10);
    expect(result.session).toEqual(active);
    expect(result.history[0]!.id).toBe(old.id);
  });
  it('does not resurrect a dismissed submitted session on a duplicate commit', () => {
    const session = createSession([choice], options, 0);
    const committed = commitSession(defaults(), session, [choice], 10);
    const dismissed = { ...committed, session: null };
    const duplicate = commitSession(dismissed, session, [choice], 20);
    expect(duplicate.session).toBeNull();
    expect(duplicate.history).toEqual(committed.history);
    expect(duplicate.updatedAt).toBe(10);
  });
  it('bounds history at the latest 200 distinct attempts', () => {
    let state = defaults();
    for (let i = 0; i < 205; i++) state = commitSession(state, createSession([], options, i), [], i);
    expect(state.history).toHaveLength(200);
    expect(state.history[0]!.endedAt).toBe(204);
    expect(state.history[199]!.endedAt).toBe(5);
  });
});
