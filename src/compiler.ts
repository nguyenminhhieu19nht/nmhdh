export type CompilerLanguage = 'python' | 'c' | 'cpp' | 'java';
export type CompilerResult = { stdout: string; stderr: string; status: string };
const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;
const byteLength = (value: string) => new TextEncoder().encode(value).byteLength;

function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = () => reject(new DOMException('Đã hủy hoặc quá 15 giây chờ sandbox.', 'AbortError'));
    if (signal.aborted) { stop(); return; }
    signal.addEventListener('abort', stop, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
  });
}

export async function runCode(language: CompilerLanguage, code: string, stdin: string, signal: AbortSignal): Promise<CompilerResult> {
  if (signal.aborted) throw new DOMException('Đã hủy chạy mã.', 'AbortError');
  if (!['python', 'c', 'cpp', 'java'].includes(language)) throw new Error('Ngôn ngữ chưa được hỗ trợ.');
  if (typeof code !== 'string' || !code.trim() || byteLength(code) > 64_000) throw new Error('Mã nguồn cần từ 1 đến 64.000 byte UTF-8.');
  if (typeof stdin !== 'string' || byteLength(stdin) > 16_000) throw new Error('Đầu vào không được vượt 16.000 byte UTF-8.');
  const endpoint = env.VITE_COMPILER_ENDPOINT?.trim();
  if (!endpoint) throw new Error('Chưa cấu hình sandbox chạy mã. GitHub Pages không thể tự thực thi Python/C/C++/Java. Bạn vẫn có thể đọc và sao chép ví dụ.');
  let url: URL;
  try { url = new URL(endpoint); } catch { throw new Error('VITE_COMPILER_ENDPOINT phải là URL tuyệt đối.'); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.hash || url.search || (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))) throw new Error('Sandbox phải dùng HTTPS (HTTP chỉ dành cho loopback), không có thông tin đăng nhập/query/fragment trong URL.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 15_000);
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (env.VITE_COMPILER_AUTH_MODE === 'none') {
      if (!loopback) throw new Error('Chế độ compiler không xác thực chỉ được dùng ở loopback.');
    } else {
      const { getCompilerIdToken } = await abortable(import('./cloud'), controller.signal);
      headers.Authorization = `Bearer ${await abortable(getCompilerIdToken(), controller.signal)}`;
    }
    if (controller.signal.aborted) throw new DOMException('Đã hủy hoặc quá 15 giây chờ sandbox.', 'AbortError');
    const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ language, code, stdin }), signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!response.ok) { void response.body?.cancel(); throw new Error(`Sandbox từ chối yêu cầu (HTTP ${response.status}).`); }
    if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) { void response.body?.cancel(); throw new Error('Sandbox phải trả về JSON.'); }
    if (!response.body) throw new Error('Sandbox trả về phản hồi rỗng.');
    reader = response.body.getReader();
    const decoder = new TextDecoder();
    let body = '';
    let bytes = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 128_000) { controller.abort(); throw new Error('Phản hồi sandbox vượt 128.000 byte.'); }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
    let value: unknown;
    try { value = JSON.parse(body); } catch { throw new Error('Sandbox trả về JSON không hợp lệ.'); }
    if (!value || typeof value !== 'object' || !('stdout' in value) || !('stderr' in value) || !('status' in value) || typeof value.stdout !== 'string' || typeof value.stderr !== 'string' || typeof value.status !== 'string' || value.status.length > 120) throw new Error('Phản hồi cần có stdout, stderr và status dạng chuỗi.');
    return { stdout: value.stdout, stderr: value.stderr, status: value.status };
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
    if (reader) { try { await reader.cancel(); } catch { /* already aborted */ } reader.releaseLock(); }
  }
}
