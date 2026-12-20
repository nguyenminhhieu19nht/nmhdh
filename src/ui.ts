export function escape(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]!));
}
const paths: Record<string,string> = {
  book:'M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4z M20 4h-4a3 3 0 0 0-3 3v14a4 4 0 0 1 4-3h3z',
  practice:'m13 2-9 12h7l-1 8 10-13h-7z',
  pencil:'m15 4 5 5M4 20l4-1L21 6l-4-4L4 15z',
  library:'M4 4v16M9 4v16M14 4v16m3-15 4 14',
  exam:'M8 4H5v17h14V4h-3 M8 2h8v5H8z M8 12h8 M8 16h5',
  chart:'M4 3v17h17 M8 16v-4 M13 16V7 M18 16v-7',
  settings:'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  arrow:'M5 12h14m-6-6 6 6-6 6', search:'m20 20-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  check:'m5 12 4 4L19 6', clock:'M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  code:'m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-3 18', close:'m6 6 12 12M6 18 18 6',
  cloud:'M6 18a4 4 0 1 1-1-8 7 7 0 0 1 13-2 5 5 0 0 1 0 10z',
  leaf:'M20 3C9 2 3 7 5 14s12 6 15-11Z M5 20 15 8',
  chevron:'m9 5 7 7-7 7', info:'M12 11v6m0-10v.1 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  star:'m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0'
};
export const icon = (name:string, cls='') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.book}"/></svg>`;
export function toast(message:string) { const el=document.querySelector('#toast')!; el.textContent=message; el.classList.add('visible'); setTimeout(()=>el.classList.remove('visible'),4500); }
export const pill = (text:string, tone='neutral') => `<span class="pill ${tone}">${escape(text)}</span>`;
export const priorityLabels = ['Có thể bỏ qua','Thấp','Trung bình','Cao','Trọng tâm'];
export function list(items:string[]) { return `<ul class="text-list">${items.map(t=>`<li>${escape(t)}</li>`).join('')}</ul>`; }
