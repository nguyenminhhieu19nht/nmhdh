import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { gradeAnswer } from '../src/engine';
import type { Chapter, ContentPack, Question, Scope, SourceRef } from '../src/types';

const root = new URL('../', import.meta.url);
const readJson = (path: string): unknown => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const packs = readdirSync(new URL('content/', root)).filter(file => file.endsWith('.json')).sort()
  .map(file => ({ file, pack: readJson(`content/${file}`) as ContentPack }));
const chapters = packs.flatMap(({ pack }) => pack.chapters);
const questions = packs.flatMap(({ pack }) => pack.questions);
const sections = chapters.flatMap(chapter => chapter.sections.map(section => ({ chapter, section })));
const chapterById = new Map(chapters.map(chapter => [chapter.id, chapter]));
const sectionById = new Map(sections.map(entry => [entry.section.id, entry]));
const sourceOwners = [...chapters, ...questions];
const audit = readFileSync(new URL('docs/sources-audit.md', root), 'utf8');
// The public audit provides a source whitelist and bounds without redistributing slides.
const auditedSlides = new Map([...audit.matchAll(/^\|\s*(\d+)\s*\|[^|]+\|\s*(\d+)\s*\|\s*`(sha256-[a-f0-9]+)\//gm)]
  .map(match => [Number(match[1]), { count: Number(match[2]), sourceId: match[3]! }]));
const privateIndexPath = new URL('private/source-index.json', root);
const hasPrivateIndex = existsSync(privateIndexPath);
interface IndexedSource {
  source_id: string;
  unit_count: number | null;
  release_decision: string;
  units: { slide?: number; page?: number; text_file: string; characters: number; empty: boolean }[];
}
const privateIndex = hasPrivateIndex
  ? readJson('private/source-index.json') as Record<string, IndexedSource> : {};

function text(value: unknown, label: string): asserts value is string {
  expect(typeof value, label).toBe('string');
  expect((value as string).trim().length, label).toBeGreaterThan(0);
}

function textList(value: unknown, label: string, allowEmpty = false): asserts value is string[] {
  expect(Array.isArray(value), label).toBe(true);
  const items = value as unknown[];
  if (!allowEmpty) expect(items.length, label).toBeGreaterThan(0);
  items.forEach((item, index) => text(item, `${label}[${index}]`));
  expect(new Set(items).size, `${label}: duplicate values`).toBe(items.length);
}

function keys(value: object, required: string[], optional: string[] = []): void {
  expect(value).not.toBeNull();
  for (const key of required) expect(Object.hasOwn(value, key), `missing ${key}`).toBe(true);
  expect(Object.keys(value).filter(key => ![...required, ...optional].includes(key)), 'unknown fields').toEqual([]);
}

function id(value: unknown, label: string): asserts value is string {
  text(value, label);
  expect(value, label).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
}

function scopes(value: Scope[], label: string): void {
  textList(value, label);
  for (const scope of value) expect(['midterm', 'final'], label).toContain(scope);
}

function normalizedPrompt(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase('vi')
    .replace(/^\s*\[tự soạn[^\]]*\]\s*/u, '')
    .replace(/[\p{P}\p{S}\s]+/gu, ' ').trim();
}

/** Parse every explicit Slide clause, not arbitrary numbers in commentary/section IDs. */
function slideNumbers(locator: string): number[] {
  const numbers: number[] = [];
  const clauses = locator.matchAll(/\bslides?\s+(\d+(?:\s*[–—-]\s*\d+)?(?:\s*,\s*\d+(?:\s*[–—-]\s*\d+)?)*)/gi);
  for (const clause of clauses) {
    for (const part of clause[1]!.split(',')) {
      const range = part.trim().split(/\s*[–—-]\s*/).map(Number);
      const start = range[0]!;
      const end = range[1] ?? start;
      expect(start, locator).toBeGreaterThan(0);
      expect(end, locator).toBeGreaterThanOrEqual(start);
      // Bound allocation even when an editor accidentally types an enormous range.
      expect(end, locator).toBeLessThanOrEqual(1000);
      for (let number = start; number <= end; number++) numbers.push(number);
    }
  }
  expect(numbers.length, `missing concrete slide locator: ${locator}`).toBeGreaterThan(0);
  return [...new Set(numbers)];
}

function sourceChapter(source: SourceRef): number {
  keys(source, ['file', 'locator', 'kind']);
  text(source.file, 'source.file');
  text(source.locator, 'source.locator');
  expect(['adapted', 'original', 'authored']).toContain(source.kind);
  // Current content uses the regular Elib slides, not an unverified PDF or online variant.
  expect(source.file).toMatch(/^502047_NhapmonHedieuhanh_Chuong(?:[1-9]|1[0-3])\.pptx$/);
  return Number(source.file.match(/Chuong(\d+)\.pptx$/)![1]);
}

function prerequisites(owner: Chapter | Question): void {
  textList(owner.prerequisites, `${owner.id}.prerequisites`, true);
  const chapter = 'chapterId' in owner ? chapterById.get(owner.chapterId)! : owner;
  for (const prerequisite of owner.prerequisites) {
    const target = chapterById.get(prerequisite) ?? sectionById.get(prerequisite)?.chapter;
    // The introductory chapter explicitly lists prose-based general knowledge.
    if (!target) {
      expect(chapter.number, `${owner.id}: unresolved prerequisite ${prerequisite}`).toBe(1);
      expect(owner.id).toBe('ch01');
      expect(prerequisite).not.toMatch(/^ch\d/);
      continue;
    }
    expect(target.number, `${owner.id}: forward/cyclic chapter prerequisite ${prerequisite}`)
      .toBeLessThanOrEqual(chapter.number);
    if (!('chapterId' in owner)) expect(target.number).toBeLessThan(chapter.number);
  }
}

describe('content validation helper regression checks', () => {
  it('expands disjoint ranges and repeated slide clauses without parsing commentary numbers', () => {
    expect(slideNumbers('Slide 5–7, 11: ch03-item; slide 17–18: ví dụ 999')).toEqual([5, 6, 7, 11, 17, 18]);
    expect(slideNumbers('slides 1-2, 4—5')).toEqual([1, 2, 4, 5]);
  });
  it('rejects missing, zero, reversed and implausibly large slide locators', () => {
    for (const locator of ['ch01-section', 'Slide 0', 'Slide 9–2', 'Slide 1–100000']) {
      expect(() => slideNumbers(locator), locator).toThrow();
    }
  });
  it('detects equivalent prompts despite Unicode, case, whitespace and authorship labels', () => {
    expect(normalizedPrompt('[Tự soạn]  Một BYTE bằng bao nhiêu bit?'))
      .toBe(normalizedPrompt('Một byte bằng bao nhiêu bit !'));
    expect(normalizedPrompt('FIFO hay LRU?')).not.toBe(normalizedPrompt('FIFO hay OPT?'));
  });
});

describe('content packs and coverage (not official exam coverage)', () => {
  it('loads both expected packs and no malformed top-level structures', () => {
    expect(packs.map(({ file }) => file)).toEqual(['final.json', 'midterm.json']);
    for (const { pack } of packs) {
      keys(pack, ['chapters', 'questions']);
      expect(Array.isArray(pack.chapters)).toBe(true);
      expect(Array.isArray(pack.questions)).toBe(true);
      expect(pack.chapters.length).toBeGreaterThan(0);
      expect(pack.questions.length).toBeGreaterThan(0);
    }
  });
  it('keeps global chapter, section and question IDs collision-free', () => {
    const ids = [...chapters, ...sections.map(({ section }) => section), ...questions].map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('covers chapters 1–13 once in the source audit order', () => {
    expect(chapters.map(chapter => chapter.number).sort((a, b) => a - b))
      .toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect(auditedSlides.size).toBe(14); // includes the audited course-introduction chapter 0
  });
  it('does not duplicate a normalized prompt across packs', () => {
    const seen = new Map<string, string>();
    for (const question of questions) {
      const normalized = normalizedPrompt(question.prompt);
      expect(normalized.length, question.id).toBeGreaterThan(0);
      expect(seen.get(normalized), `${question.id}: duplicate prompt`).toBeUndefined();
      seen.set(normalized, question.id);
    }
  });
  it.each(packs)('$file only contains questions whose chapter is included in that pack', ({ pack }) => {
    const localIds = pack.chapters.map(chapter => chapter.id);
    for (const question of pack.questions) expect(localIds, question.id).toContain(question.chapterId);
  });
  it('can require private provenance checks explicitly in the local audit environment', () => {
    if (process.env.CONTENT_REQUIRE_PRIVATE_SOURCES === '1') expect(hasPrivateIndex).toBe(true);
  });
});

describe.each(chapters)('chapter $id', chapter => {
  it('has complete lesson fields, supported enums and navigable section IDs', () => {
    keys(chapter, ['id', 'number', 'title', 'summary', 'scopes', 'objectives', 'prerequisites', 'sections', 'sources', 'review']);
    id(chapter.id, 'chapter.id');
    expect(chapter.id).toBe(`ch${String(chapter.number).padStart(2, '0')}`);
    for (const field of ['title', 'summary', 'review'] as const) text(chapter[field], `${chapter.id}.${field}`);
    scopes(chapter.scopes, chapter.id);
    expect(chapter.scopes).toEqual(chapter.number <= 5 ? ['midterm', 'final'] : ['final']);
    textList(chapter.objectives, `${chapter.id}.objectives`);
    expect(chapter.sections.length).toBeGreaterThanOrEqual(3);
    prerequisites(chapter);
    for (const section of chapter.sections) {
      keys(section, ['id', 'title', 'text', 'analogy', 'example', 'pitfall', 'check'], ['formula', 'terms', 'steps', 'interaction']);
      id(section.id, 'section.id');
      expect(section.id.startsWith(`${chapter.id}-`)).toBe(true);
      for (const field of ['title', 'text', 'analogy', 'example', 'pitfall', 'check', 'formula'] as const) {
        text(section[field], `${section.id}.${field}`);
      }
      textList(section.steps, `${section.id}.steps`);
      if (section.interaction !== undefined) expect(['process', 'cpu', 'paging', 'deadlock', 'disk', 'race']).toContain(section.interaction);
      if (section.terms !== undefined) {
        expect(Array.isArray(section.terms)).toBe(true);
        for (const term of section.terms) {
          keys(term, ['term', 'meaning']);
          text(term.term, `${section.id}.term`);
          text(term.meaning, `${section.id}.meaning`);
        }
      }
      expect(chapter.sources.some(source => source.locator.includes(section.id)), `${section.id}: no section-level source mapping`).toBe(true);
    }
  });
  it('has practice for every section and at least five questions per chapter', () => {
    const owned = questions.filter(question => question.chapterId === chapter.id);
    expect(owned.length).toBeGreaterThanOrEqual(5);
    for (const section of chapter.sections) {
      expect(owned.some(question => question.sectionId === section.id), `${section.id}: uncovered lesson`).toBe(true);
    }
  });
});

describe.each(questions)('question $id', question => {
  it('has valid references, enums, teaching explanations and a gradeable answer', () => {
    keys(question, ['id', 'chapterId', 'sectionId', 'scopes', 'priority', 'type', 'prompt', 'answer', 'prerequisites', 'formula', 'steps', 'explanation', 'example', 'pitfall', 'check', 'sources', 'review'], ['choices']);
    id(question.id, 'question.id');
    expect(question.id.startsWith(`${question.chapterId}-q-`)).toBe(true);
    const chapter = chapterById.get(question.chapterId);
    expect(chapter, `${question.id}: missing chapter`).toBeDefined();
    expect(sectionById.get(question.sectionId)?.chapter.id, `${question.id}: section belongs to another chapter`).toBe(question.chapterId);
    scopes(question.scopes, question.id);
    expect(question.scopes).toEqual(chapter!.scopes);
    expect([0, 1, 2, 3, 4]).toContain(question.priority);
    expect(['choice', 'short']).toContain(question.type);
    for (const field of ['prompt', 'answer', 'formula', 'explanation', 'example', 'pitfall', 'check', 'review'] as const) {
      text(question[field], `${question.id}.${field}`);
    }
    textList(question.steps, `${question.id}.steps`);
    prerequisites(question);
    if (question.type === 'choice') {
      expect(question.choices, question.id).toHaveLength(4);
      const choices = question.choices!;
      expect(new Set(choices.map(choice => choice.id)).size).toBe(choices.length);
      expect(new Set(choices.map(choice => normalizedPrompt(choice.text))).size).toBe(choices.length);
      for (const choice of choices) {
        keys(choice, ['id', 'text', 'feedback']);
        id(choice.id, `${question.id}.choice.id`);
        text(choice.text, `${question.id}.${choice.id}.text`);
        text(choice.feedback, `${question.id}.${choice.id}.feedback`);
      }
      expect(choices.filter(choice => choice.id === question.answer)).toHaveLength(1);
      for (const choice of choices) expect(gradeAnswer(question, choice.id)).toBe(choice.id === question.answer);
    } else {
      expect(question.choices).toBeUndefined();
      const answer = question.answer.trim().normalize('NFC').toUpperCase().normalize('NFC');
      expect(Array.from(answer).length).toBeGreaterThan(0);
      expect(Array.from(answer).length).toBeLessThanOrEqual(4);
    }
    expect(gradeAnswer(question, question.answer), `${question.id}: engine cannot accept stored answer`).toBe(true);
    expect(gradeAnswer(question, '')).toBe(false);
  });
});

// Independently hand-recomputed expectations for the CURRENT stated parameters.
// Editing the problem data requires recomputation, not copying its new answer here.
const reviewedAnswers: [string, string][] = [
  ['ch01-q-byte', '8'], ['ch03-q-buffer', '7'], ['ch04-q-amdahl', '2'],
  ['ch05-q-fcfs', '3'], ['ch05-q-metrics', 'tat9-wait5-response3'],
  ['ch05-q-sjf', 'a-then-c-then-b'], ['ch05-q-rr-completion', 'complete9-8-5'],
  ['ch05-q-rr-boundary', 'a-b-a'], ['ch06-q-lost-update', '11'],
  ['ch06-q-counting-permits', '1'], ['ch07-q-buffer-empty', '4'],
  ['ch08-q-four-conditions', '4'], ['ch08-q-need-subtraction', '2'],
  ['ch08-q-request-unsafe', 'defer-unsafe-trial'],
  ['ch09-q-physical-address', '5122'], ['ch09-q-page-count', '3'],
  ['ch09-q-internal-waste', '2288'], ['ch09-q-tlb-eat', '12'],
  ['ch09-q-first-fit', 'first-sufficient-five-hundred'],
  ['ch10-q-fifo-faults', '10'], ['ch10-q-lru-faults', '10'],
  ['ch10-q-opt-faults', '7'], ['ch10-q-working-set', '3'],
  ['ch11-q-fcfs-distance', '240'], ['ch11-q-scan-distance', '140'],
  ['ch11-q-cscan-distance', '168'], ['ch11-q-sstf-path', 'nearest-recomputed'],
  ['ch13-q-record-offset', '700'], ['ch13-q-permissions', '640'], ['ch13-q-data-blocks', '3'],
];

describe('manually recomputed answer-key regression checks (not academic certification)', () => {
  it.each(reviewedAnswers)('%s accepts the independently derived answer %s', (questionId, expected) => {
    const question = questions.find(candidate => candidate.id === questionId);
    expect(question, questionId).toBeDefined();
    expect(question!.answer).toBe(expected);
    expect(gradeAnswer(question!, expected)).toBe(true);
  });
});

describe.each(sourceOwners)('provenance $id', owner => {
  it('cites audited filenames, bounded concrete locators and honest review status', () => {
    expect(Array.isArray(owner.sources)).toBe(true);
    expect(owner.sources.length).toBeGreaterThan(0);
    const refs = owner.sources.map(source => JSON.stringify(source));
    expect(new Set(refs).size).toBe(refs.length);
    for (const source of owner.sources) {
      const number = sourceChapter(source);
      const audited = auditedSlides.get(number);
      expect(audited, source.file).toBeDefined();
      for (const slide of slideNumbers(source.locator)) expect(slide, source.locator).toBeLessThanOrEqual(audited!.count);
      if ('chapterId' in owner) expect(source.kind, `${owner.id}: questions are newly authored, not original exams`).toBe('authored');
    }
    expect(owner.review, `${owner.id}: do not claim independent academic approval`).toMatch(/chưa thẩm định độc lập/i);
  });
  it.skipIf(!hasPrivateIndex)('resolves cited slides to nonempty, non-quarantined local source-index entries', () => {
    for (const source of owner.sources) {
      const number = sourceChapter(source);
      const matches = Object.entries(privateIndex).filter(([path]) => path.split(/[\\/]/).at(-1) === source.file);
      expect(matches.length, source.file).toBeGreaterThan(0);
      expect(new Set(matches.map(([, entry]) => entry.source_id)).size, `${source.file}: ambiguous basename`).toBe(1);
      for (const [, entry] of matches) {
        expect(entry.source_id).toBe(auditedSlides.get(number)!.sourceId);
        expect(entry.unit_count).toBe(auditedSlides.get(number)!.count);
        expect(entry.release_decision).not.toMatch(/quarantine/i);
        for (const slide of slideNumbers(source.locator)) {
          const unit = entry.units.find(candidate => candidate.slide === slide);
          expect(unit, `${source.file}: slide ${slide}`).toBeDefined();
          expect(unit!.empty).toBe(false);
          expect(unit!.characters).toBeGreaterThan(0);
          expect(unit!.text_file).toMatch(/^private\/extracted\/sha256-[a-f0-9]+\/slide-\d+\.txt$/);
          const textPath = fileURLToPath(new URL(unit!.text_file, root));
          expect(existsSync(textPath), `${source.file}: slide ${slide} text missing`).toBe(true);
          expect(readFileSync(textPath, 'utf8').trim().length, `${source.file}: slide ${slide} text empty`).toBeGreaterThan(0);
        }
      }
    }
  });
});
