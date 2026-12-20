import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFeedback, validateEvent, nextRateLimit } from '../src/validators.js';

test('feedback accepts only explicit fields and bounded, trimmed text', () => {
  assert.deepEqual(validateFeedback({ category: 'content', message: '  Câu hỏi này cần giải thích rõ hơn.  ', questionId: 'cpu-01' }), { category: 'content', message: 'Câu hỏi này cần giải thích rõ hơn.', questionId: 'cpu-01' });
  for (const data of [null, [], {}, { category: 'oops', message: 'Một nội dung hợp lệ' }, { category: 'bug', message: 'ngắn' }, { category: 'bug', message: 'x'.repeat(2001) }, { category: 'bug', message: 'Một nội dung hợp lệ', uid: 'injected' }, { category: 'bug', message: 'Liên hệ foo@example.com' }, { category: 'bug', message: 'Địa chỉ là 192.168.1.1' }, { category: 'bug', message: 'Gọi số 0901234567' }, { category: 'bug', message: 'Nội dung hợp lệ nhé', questionId: '<script>' }]) assert.throws(() => validateFeedback(data));
});

test('events require explicit consent and allowlisted semantics', () => {
  const event = { type: 'lesson_open', target: 'chapter-1', ownerDevice: false, consent: true };
  assert.deepEqual(validateEvent(event), event);
  for (const patch of [{ consent: false }, { consent: undefined }, { type: 'raw_code' }, { target: 'https://example.com' }, { target: 'a@b.com' }, { target: '192.168.1.1' }, { target: 'x'.repeat(101) }, { ownerDevice: 'false' }, { userAgent: 'raw' }]) assert.throws(() => validateEvent({ ...event, ...patch }));
});

test('rate window accepts exact allowance, rejects overflow and resets', () => {
  assert.deepEqual(nextRateLimit(null, 1000, 2), { startedAt: 1000, count: 1 });
  assert.deepEqual(nextRateLimit({ startedAt: 1000, count: 1 }, 1001, 2), { startedAt: 1000, count: 2 });
  assert.equal(nextRateLimit({ startedAt: 1000, count: 2 }, 1001, 2), null);
  assert.deepEqual(nextRateLimit({ startedAt: 1000, count: 2 }, 3_601_000, 2), { startedAt: 3_601_000, count: 1 });
  assert.equal(nextRateLimit({ startedAt: 1000, count: -1 }, 1001, 2), null);
});
