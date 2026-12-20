import { initializeApp } from 'firebase-admin/app';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { LIMITS, nextRateLimit, validateEvent, validateFeedback } from './validators.js';

initializeApp();
const db = getFirestore();
// Only the Functions emulator disables App Check. No deploy-time bypass switch.
const options = { region: 'asia-southeast1', enforceAppCheck: process.env.FUNCTIONS_EMULATOR !== 'true', maxInstances: 10, timeoutSeconds: 20, memory: '256MiB' };

async function accept(request, kind, validate, maximum) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Hãy đăng nhập trước.');
  let value;
  try { value = validate(request.data); }
  catch (error) { throw new HttpsError('invalid-argument', error instanceof Error ? error.message : 'Dữ liệu không hợp lệ.'); }
  const now = Date.now();
  const rate = db.collection('_rateLimits').doc(`${kind}_${request.auth.uid}`);
  const destination = db.collection(kind).doc();
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(rate);
    const next = nextRateLimit(snapshot.exists ? snapshot.data() : null, now, maximum);
    if (!next) throw new HttpsError('resource-exhausted', 'Đã đạt giới hạn trong giờ này. Vui lòng thử lại sau.');
    transaction.set(rate, { ...next, expiresAt: Timestamp.fromMillis(now + 86_400_000) });
    // No uid, IP, raw User-Agent, source code, access token or request metadata.
    transaction.create(destination, { ...value, createdAt: FieldValue.serverTimestamp() });
  });
  return { id: destination.id };
}

export const submitFeedback = onCall(options, request => accept(request, 'feedback', validateFeedback, LIMITS.feedbackPerHour));
export const recordEvent = onCall(options, request => accept(request, 'events', validateEvent, LIMITS.eventsPerHour));
