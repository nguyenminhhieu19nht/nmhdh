export const LIMITS = Object.freeze({ feedbackMessage: 2000, feedbackPerHour: 5, eventsPerHour: 120, target: 100 });
export const CATEGORIES = ['content', 'bug', 'suggestion', 'other'];
export const EVENT_TYPES = ['page_view', 'lesson_open', 'lesson_complete', 'practice_start', 'practice_complete', 'exam_start', 'exam_complete', 'bookmark', 'question_answer', 'question_check'];
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,99}$/;
const personal = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:\d{1,3}\.){3}\d{1,3}\b|(?:\+?\d[ .()-]?){9,}|https?:\/\//i;

function record(value, allowed, required) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Dữ liệu phải là object.');
  if (Object.keys(value).some(key => !allowed.includes(key)) || required.some(key => !(key in value))) throw new Error('Trường dữ liệu không hợp lệ.');
}

export function validateFeedback(value) {
  record(value, ['category', 'message', 'questionId'], ['category', 'message']);
  if (!CATEGORIES.includes(value.category)) throw new Error('Nhóm góp ý không hợp lệ.');
  if (typeof value.message !== 'string') throw new Error('Nội dung góp ý không hợp lệ.');
  const message = value.message.trim();
  if (message.length < 10 || message.length > LIMITS.feedbackMessage || Buffer.byteLength(message, 'utf8') > 8000) throw new Error('Góp ý cần từ 10 đến 2.000 ký tự.');
  if (personal.test(message) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(message)) throw new Error('Không gửi email, số điện thoại, địa chỉ IP, URL hoặc dữ liệu cá nhân trong góp ý.');
  if (value.questionId !== undefined && (typeof value.questionId !== 'string' || !identifier.test(value.questionId) || personal.test(value.questionId))) throw new Error('ID câu hỏi không hợp lệ.');
  return { category: value.category, message, ...(value.questionId === undefined ? {} : { questionId: value.questionId }) };
}

export function validateEvent(value) {
  record(value, ['type', 'target', 'ownerDevice', 'consent'], ['type', 'target', 'ownerDevice', 'consent']);
  if (value.consent !== true) throw new Error('Cần sự đồng ý rõ ràng cho thống kê.');
  if (!EVENT_TYPES.includes(value.type)) throw new Error('Loại sự kiện không hợp lệ.');
  if (typeof value.target !== 'string' || !identifier.test(value.target) || personal.test(value.target)) throw new Error('Target chỉ được là ID nội dung, không phải URL hoặc dữ liệu cá nhân.');
  if (typeof value.ownerDevice !== 'boolean') throw new Error('ownerDevice phải là boolean.');
  return { type: value.type, target: value.target, ownerDevice: value.ownerDevice, consent: true };
}

// Pure fixed-window decision; its read and write must remain in one Firestore transaction.
export function nextRateLimit(previous, now, maximum, windowMs = 3_600_000) {
  const fresh = !previous || !Number.isFinite(previous.startedAt) || now - previous.startedAt >= windowMs || now < previous.startedAt;
  const startedAt = fresh ? now : previous.startedAt;
  const count = fresh ? 0 : previous.count;
  if (!Number.isInteger(count) || count < 0 || count >= maximum) return null;
  return { startedAt, count: count + 1 };
}
