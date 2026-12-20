import type { Attempt, Question, Session, StudyState } from './types';

type SessionOptions = {
  mode: 'practice' | 'exam'; title: string;
  shuffleQuestions: boolean; shuffleChoices: boolean; minutes?: number;
};

const MAX_TIME = 8_640_000_000_000_000;
let sequence = 0;

function timestamp(now: number): number {
  if (!Number.isSafeInteger(now) || now < 0 || now > MAX_TIME) throw new RangeError('Invalid timestamp');
  return now;
}

/** Fisher–Yates over a copy; the caller can inject a deterministic random source. */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Random source must return [0, 1)');
    const j = Math.floor(value * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function uniqueQuestions(questions: Question[]): Question[] {
  const seen = new Set<string>();
  return questions.filter(q => {
    if (!q.id || seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });
}

export function createSession(questions: Question[], options: SessionOptions, now = Date.now()): Session {
  timestamp(now);
  if (options.minutes !== undefined && (!Number.isFinite(options.minutes) || options.minutes <= 0 || options.minutes > 1440)) {
    throw new RangeError('Duration must be greater than zero and at most 1440 minutes');
  }
  const selected = uniqueQuestions(questions);
  const ordered = options.shuffleQuestions ? shuffle(selected) : selected;
  const choiceOrder: Record<string, string[]> = {};
  for (const q of ordered) {
    if (q.type !== 'choice') continue;
    const ids = [...new Set((q.choices ?? []).map(c => c.id).filter(Boolean))];
    if (ids.length) Object.defineProperty(choiceOrder, q.id, {
      value: options.shuffleChoices ? shuffle(ids) : ids, enumerable: true, writable: true, configurable: true,
    });
  }
  const deadline = options.mode === 'exam' && options.minutes !== undefined
    ? timestamp(now + Math.round(options.minutes * 60_000)) : null;
  // randomUUID is for collision-free identifiers, not a client-side trust boundary.
  const id = globalThis.crypto?.randomUUID?.() ?? `session-${now.toString(36)}-${++sequence}-${Math.random().toString(36).slice(2)}`;
  return {
    id, mode: options.mode, title: options.title, questionIds: ordered.map(q => q.id),
    choiceOrder, answers: {}, checked: [], position: 0, deadline, submittedAt: null, contentVersion: '1',
  };
}

function validAnswer(q: Question, answer: string | undefined): string | undefined {
  if (typeof answer !== 'string') return undefined;
  if (q.type === 'choice') return q.choices?.some(c => c.id === answer) && answer.length > 0 ? answer : undefined;
  const normalized = answer.trim().normalize('NFC').toUpperCase().normalize('NFC');
  return normalized && Array.from(normalized).length <= 4 ? normalized : undefined;
}

export function gradeAnswer(q: Question, answer: string | undefined): boolean {
  const actual = validAnswer(q, answer);
  const expected = validAnswer(q, q.answer);
  return actual !== undefined && expected !== undefined && actual === expected;
}

/** Pure snapshot. Since answer timestamps are not stored, late recovery grades the saved snapshot. */
export function finishSession(session: Session, questions: Question[], now = Date.now()): Attempt {
  timestamp(now);
  const catalog = new Map(uniqueQuestions(questions).map(q => [q.id, q]));
  const questionIds = [...new Set(session.questionIds)].filter(id => catalog.has(id));
  const answers: Record<string, string> = {};
  let correct = 0;
  for (const id of questionIds) {
    const q = catalog.get(id)!;
    const answer = validAnswer(q, Object.hasOwn(session.answers, id) ? session.answers[id] : undefined);
    if (answer === undefined) continue;
    Object.defineProperty(answers, id, { value: answer, enumerable: true, writable: true, configurable: true });
    if (gradeAnswer(q, answer)) correct++;
  }
  const submittedAt = session.submittedAt === null ? now : timestamp(session.submittedAt);
  const endedAt = session.deadline === null ? submittedAt : Math.min(submittedAt, timestamp(session.deadline));
  return {
    id: session.id, title: session.title, mode: session.mode, endedAt, correct,
    answered: Object.keys(answers).length, total: questionIds.length, answers, questionIds,
  };
}

/** Idempotent submission: an existing history entry is authoritative and never regraded. */
export function commitSession(state: StudyState, session: Session, questions: Question[], now = Date.now()): StudyState {
  timestamp(now);
  const existing = state.history.find(a => a.id === session.id);
  const attempt = existing ?? finishSession(session, questions, now);
  const seen = new Set<string>();
  const history = [attempt, ...state.history].filter(a => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  }).sort((a, b) => b.endedAt - a.endedAt || a.id.localeCompare(b.id)).slice(0, 200)
    .map(a => ({ ...a, questionIds: [...a.questionIds], answers: { ...a.answers } }));
  let active = state.session;
  // Do not replace a different active session when syncing an older submission.
  if ((!active && !existing) || active?.id === session.id) {
    const source = active ?? session;
    const ids = new Set(attempt.questionIds);
    active = {
      ...source, title: attempt.title, mode: attempt.mode, submittedAt: attempt.endedAt,
      questionIds: [...attempt.questionIds], answers: { ...attempt.answers },
      choiceOrder: Object.fromEntries(Object.entries(source.choiceOrder).filter(([id]) => ids.has(id)).map(([id, order]) => [id, [...order]])),
      checked: source.checked.filter(id => ids.has(id)),
      position: Math.max(0, Math.min(source.position, attempt.total - 1)),
    };
  }
  return {
    ...state, settings: { ...state.settings }, completed: [...state.completed], bookmarks: [...state.bookmarks],
    notes: { ...state.notes }, session: active, history, updatedAt: existing ? state.updatedAt : Math.max(state.updatedAt, now),
  };
}
