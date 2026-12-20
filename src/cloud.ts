import type { StudyState } from './types';

type CloudUser = { uid: string; displayName: string; admin: boolean };
type Feedback = { category: string; message: string; questionId?: string };
type Event = { type: string; target: string; ownerDevice: boolean };
const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim(),
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() || 'nmhdhtdtu',
  appId: env.VITE_FIREBASE_APP_ID?.trim(),
};
const configured = Boolean(config.apiKey && config.authDomain && config.appId);
let analyticsConsent = false;
let consentRevision = 0;

export function cloudStatus(): string {
  if (!configured) return 'Chưa cấu hình Firebase: tiến độ chỉ được lưu trên thiết bị này.';
  if (!env.VITE_FIREBASE_APP_CHECK_SITE_KEY) return 'Đã có cấu hình Firebase; chưa cấu hình App Check cho góp ý và thống kê production.';
  return 'Đã có cấu hình Firebase; đăng nhập để đồng bộ. Kết nối và quyền truy cập chưa được xác minh.';
}

async function initialize() {
  if (!configured) throw new Error('Chưa cấu hình Firebase. Hãy dùng chế độ lưu trên thiết bị.');
  const [appSdk, authSdk, storeSdk, functionsSdk, checkSdk] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/firestore'), import('firebase/functions'), import('firebase/app-check'),
  ]);
  const app = appSdk.getApps().find(item => item.name === 'course-web') ?? appSdk.initializeApp(config, 'course-web');
  if (env.VITE_FIREBASE_APP_CHECK_SITE_KEY) {
    checkSdk.initializeAppCheck(app, { provider: new checkSdk.ReCaptchaV3Provider(env.VITE_FIREBASE_APP_CHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
  }
  return { authSdk, storeSdk, functionsSdk, auth: authSdk.getAuth(app), db: storeSdk.getFirestore(app), functions: functionsSdk.getFunctions(app, 'asia-southeast1') };
}
let pending: ReturnType<typeof initialize> | undefined;
function sdk() {
  pending ??= initialize().catch(error => { pending = undefined; throw error; });
  return pending;
}

export async function signIn(): Promise<void> {
  const { authSdk, auth } = await sdk();
  await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
}

export async function signOutUser(): Promise<void> {
  setAnalyticsConsent(false);
  const { authSdk, auth } = await sdk();
  await authSdk.signOut(auth);
}

export function subscribeAuth(callback: (user: CloudUser | null) => void): () => void {
  let active = true;
  let revision = 0;
  let unsubscribe: (() => void) | undefined;
  if (!configured) { queueMicrotask(() => { if (active) callback(null); }); return () => { active = false; }; }
  void sdk().then(({ authSdk, auth }) => {
    if (!active) return;
    unsubscribe = authSdk.onIdTokenChanged(auth, user => {
      const current = ++revision;
      if (!user) { setAnalyticsConsent(false); callback(null); return; }
      void user.getIdTokenResult().then(token => {
        if (active && current === revision) callback({ uid: user.uid, displayName: user.displayName || 'Người học', admin: token.claims.admin === true });
      }).catch(() => { if (active && current === revision) callback(null); });
    }, () => { if (active) callback(null); });
  }).catch(() => { if (active) callback(null); });
  return () => { active = false; revision++; unsubscribe?.(); };
}

async function authenticated() {
  const services = await sdk();
  await services.auth.authStateReady();
  const user = services.auth.currentUser;
  if (!user) throw new Error('Hãy đăng nhập để sử dụng tính năng đám mây.');
  return { ...services, user };
}

const object = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, max = 4000): value is string => typeof value === 'string' && value.length <= max;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const id = (value: unknown): value is string => text(value, 100) && /^[\w.:-]+$/.test(value) && !['__proto__', 'constructor', 'prototype'].includes(value);
const ids = (value: unknown, max = 1000): value is string[] => Array.isArray(value) && value.length <= max && value.every(id);
const map = (value: unknown, max: number, validate: (item: unknown) => boolean) => object(value) && Object.keys(value).length <= max && Object.entries(value).every(([key, item]) => id(key) && validate(item));
const oneOf = (value: unknown, values: unknown[]) => values.includes(value);

function isStudyState(value: unknown): value is StudyState {
  if (!object(value) || value.schemaVersion !== 1 || !finite(value.updatedAt) || !ids(value.completed) || !ids(value.bookmarks) || !map(value.notes, 500, item => text(item,8000)) || !Array.isArray(value.history) || value.history.length > 200) return false;
  const s = value.settings;
  if (!object(s) || !oneOf(s.theme, ['system', 'light', 'dark', 'gray']) || !oneOf(s.font, ['system', 'serif', 'humanist', 'mono']) || !oneOf(s.background, ['plain', 'mist', 'grid']) || !finite(s.fontSize) || s.fontSize < 10 || s.fontSize > 40 || !['reducedMotion', 'analytics', 'ownerDevice', 'shuffleQuestions', 'shuffleChoices'].every(key => typeof s[key] === 'boolean')) return false;
  if (!value.history.every(a => object(a) && id(a.id) && text(a.title, 300) && oneOf(a.mode, ['practice', 'exam']) && finite(a.endedAt) && [a.correct, a.answered, a.total].every(n => finite(n) && Number.isInteger(n) && n <= 500) && Number(a.correct) <= Number(a.answered) && Number(a.answered) <= Number(a.total) && map(a.answers, 500, item => text(item)) && ids(a.questionIds, 500))) return false;
  const session = value.session;
  return session === null || (object(session) && id(session.id) && text(session.title, 300) && oneOf(session.mode, ['practice', 'exam']) && ids(session.questionIds, 500) && map(session.choiceOrder, 500, item => ids(item, 100)) && map(session.answers, 500, item => text(item)) && ids(session.checked, 500) && finite(session.position) && Number.isInteger(session.position) && session.position <= session.questionIds.length && (session.deadline === null || finite(session.deadline)) && (session.submittedAt === null || finite(session.submittedAt)) && text(session.contentVersion, 100));
}

export async function saveProgress(state: StudyState): Promise<void> {
  if (!isStudyState(state)) throw new Error('Tiến độ không đúng định dạng hoặc vượt giới hạn lưu trữ.');
  const payload = JSON.stringify(state);
  if (new TextEncoder().encode(payload).byteLength > 180_000) throw new Error('Tiến độ vượt 180 KB. Hãy xuất bản sao và giảm lịch sử/ghi chú trước khi đồng bộ.');
  const { user, db, storeSdk } = await authenticated();
  await storeSdk.setDoc(storeSdk.doc(db, 'progress', user.uid), { schemaVersion: 1, payload, updatedAt: storeSdk.serverTimestamp() });
}

export async function loadProgress(): Promise<StudyState | null> {
  const { user, db, storeSdk } = await authenticated();
  const snapshot = await storeSdk.getDoc(storeSdk.doc(db, 'progress', user.uid));
  if (!snapshot.exists()) return null;
  const payload: unknown = snapshot.data().payload;
  if (typeof payload !== 'string' || new TextEncoder().encode(payload).byteLength > 180_000) throw new Error('Tiến độ đám mây không hợp lệ. Dữ liệu trên thiết bị chưa bị thay đổi.');
  let value: unknown;
  try { value = JSON.parse(payload); } catch { throw new Error('Không đọc được định dạng tiến độ đám mây.'); }
  if (!isStudyState(value)) throw new Error('Tiến độ đám mây không tương thích. Dữ liệu trên thiết bị chưa bị thay đổi.');
  // Loading stored preferences does not itself grant analytics consent.
  return value;
}

async function callable(name: string, data: unknown): Promise<unknown> {
  if (!env.VITE_FIREBASE_APP_CHECK_SITE_KEY) throw new Error('Chưa cấu hình App Check; chưa thể gửi dữ liệu tới máy chủ production.');
  const { functionsSdk, functions } = await authenticated();
  return (await functionsSdk.httpsCallable(functions, name, { timeout: 20_000 })(data)).data;
}

export async function sendFeedback(data: Feedback): Promise<string> {
  const result = await callable('submitFeedback', data);
  if (!object(result) || !text(result.id, 100)) throw new Error('Máy chủ trả về mã góp ý không hợp lệ.');
  return result.id;
}

/** UI calls this only after displaying the optional analytics choice. Default is false. */
export function setAnalyticsConsent(consent: boolean): void { const next=consent===true;if(next!==analyticsConsent){analyticsConsent=next;consentRevision++;} }

export async function sendEvent(data: Event): Promise<void> {
  if (!analyticsConsent) return;
  const revision = consentRevision;
  if (!env.VITE_FIREBASE_APP_CHECK_SITE_KEY) throw new Error('Chưa cấu hình App Check cho thống kê production.');
  const { functionsSdk, functions } = await authenticated();
  // A withdrawal while SDK/Auth was loading must prevent this queued event.
  if (!analyticsConsent || revision !== consentRevision) return;
  await functionsSdk.httpsCallable(functions, 'recordEvent', { timeout: 20_000 })({ type: data.type, target: data.target, ownerDevice: data.ownerDevice, consent: true });
}

export async function getAdminData(): Promise<{ feedback: unknown[]; events: unknown[] }> {
  const { user, db, storeSdk } = await authenticated();
  if ((await user.getIdTokenResult()).claims.admin !== true) throw new Error('Tài khoản này không có quyền quản trị.');
  const fetchCollection = async (name: string) => {
    const result = await storeSdk.getDocs(storeSdk.query(storeSdk.collection(db, name), storeSdk.orderBy('createdAt', 'desc'), storeSdk.limit(100)));
    return result.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  };
  const [feedback, events] = await Promise.all([fetchCollection('feedback'), fetchCollection('events')]);
  return { feedback, events };
}

/** Token is sent only to the explicitly configured compiler endpoint, never persisted/logged. */
export async function getCompilerIdToken(): Promise<string> {
  const { user } = await authenticated();
  return user.getIdToken();
}
