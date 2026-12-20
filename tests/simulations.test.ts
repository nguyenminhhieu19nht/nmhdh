import { describe, expect, it } from 'vitest';
import { diskPath, renderSimulation, schedule, translateAddress } from '../src/simulations';

describe('CPU scheduling: all jobs arrive at zero, nonpreemptive', () => {
  it('computes FCFS boundaries, waiting and turnaround', () => {
    const plan = schedule([6, 2, 8, 3], 'fcfs');
    expect(plan.jobs).toEqual([
      { id: 1, burst: 6, start: 0, end: 6, waiting: 0, turnaround: 6 },
      { id: 2, burst: 2, start: 6, end: 8, waiting: 6, turnaround: 8 },
      { id: 3, burst: 8, start: 8, end: 16, waiting: 8, turnaround: 16 },
      { id: 4, burst: 3, start: 16, end: 19, waiting: 16, turnaround: 19 },
    ]);
    expect(plan.averageWaiting).toBe(7.5);
    expect(plan.averageTurnaround).toBe(12.25);
  });

  it('sorts SJF stably without changing input or original process identities', () => {
    const jobs = [6, 2, 8, 3];
    const plan = schedule(jobs, 'sjf');
    expect(jobs).toEqual([6, 2, 8, 3]);
    expect(plan.jobs.map(job => [job.id, job.start, job.end])).toEqual([[2, 0, 2], [4, 2, 5], [1, 5, 11], [3, 11, 19]]);
    expect(plan.averageWaiting).toBe(4.5);
    expect(plan.averageTurnaround).toBe(9.25);
    expect(schedule([3, 1, 3, 1], 'sjf').jobs.map(job => job.id)).toEqual([2, 4, 1, 3]);
  });

  it('handles zero jobs and one job without NaN', () => {
    expect(schedule([], 'fcfs')).toEqual({ jobs: [], averageWaiting: 0, averageTurnaround: 0 });
    expect(schedule([4], 'sjf')).toEqual({
      jobs: [{ id: 1, burst: 4, start: 0, end: 4, waiting: 0, turnaround: 4 }],
      averageWaiting: 0, averageTurnaround: 4,
    });
  });

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid burst %s', burst => {
    expect(() => schedule([burst], 'fcfs')).toThrow(RangeError);
  });

  it('rejects unsafe finish times rather than returning imprecise values', () => {
    expect(() => schedule([Number.MAX_SAFE_INTEGER, 1], 'fcfs')).toThrow(RangeError);
  });

  it('obeys turnaround = waiting + burst and SJF improves this finite example', () => {
    for (const algorithm of ['fcfs', 'sjf'] as const) {
      const plan = schedule([8, 4, 2, 6], algorithm);
      for (const job of plan.jobs) expect(job.turnaround).toBe(job.waiting + job.burst);
    }
    expect(schedule([8, 4, 2, 6], 'sjf').averageWaiting).toBeLessThan(schedule([8, 4, 2, 6], 'fcfs').averageWaiting);
  });
});

describe('paging: byte address translation', () => {
  const table = [2, 0, 3, 1];
  it.each([
    [0, 0, 0, 2, 8], [3, 0, 3, 2, 11], [4, 1, 0, 0, 0],
    [7, 1, 3, 0, 3], [8, 2, 0, 3, 12], [11, 2, 3, 3, 15],
    [12, 3, 0, 1, 4], [15, 3, 3, 1, 7],
  ])('translates logical %i at page boundaries', (logical, page, offset, frame, physical) => {
    expect(translateAddress(logical, 4, table)).toEqual({ page, offset, frame, physical });
  });

  it('maps every logical byte once and leaves the page table unchanged', () => {
    const addresses = Array.from({ length: 16 }, (_, logical) => translateAddress(logical, 4, table).physical);
    expect([...addresses].sort((a, b) => a - b)).toEqual(Array.from({ length: 16 }, (_, i) => i));
    expect(table).toEqual([2, 0, 3, 1]);
  });

  it('supports page sizes other than four', () => {
    expect(translateAddress(7, 3, [4, 1, 5])).toEqual({ page: 2, offset: 1, frame: 5, physical: 16 });
  });

  it.each([-1, 16, 0.5, NaN, Infinity])('rejects invalid logical address %s', address => {
    expect(() => translateAddress(address, 4, table)).toThrow(RangeError);
  });

  it('rejects missing pages, invalid table entries, page sizes and physical overflow', () => {
    expect(() => translateAddress(0, 4, [])).toThrow(RangeError);
    expect(() => translateAddress(0, 0, table)).toThrow(RangeError);
    expect(() => translateAddress(0, 1.5, table)).toThrow(RangeError);
    expect(() => translateAddress(0, 4, [-1])).toThrow(RangeError);
    expect(() => translateAddress(0, 4, [NaN])).toThrow(RangeError);
    expect(() => translateAddress(0, 4, [Number.MAX_SAFE_INTEGER])).toThrow(RangeError);
  });
});

describe('disk head movement', () => {
  const queue = [82, 170, 43, 140, 24, 16, 190];
  it('computes FCFS path and exact movement', () => {
    expect(diskPath(50, queue, 'fcfs')).toEqual({
      path: [50, 82, 170, 43, 140, 24, 16, 190],
      movements: [32, 88, 127, 97, 116, 8, 174], movement: 642,
    });
  });

  it('recomputes SSTF nearest track after every step, preserving input', () => {
    expect(diskPath(50, queue, 'sstf')).toEqual({
      path: [50, 43, 24, 16, 82, 140, 170, 190],
      movements: [7, 19, 8, 66, 58, 30, 20], movement: 208,
    });
    expect(queue).toEqual([82, 170, 43, 140, 24, 16, 190]);
  });

  it('keeps original order for SSTF distance ties and retains duplicate requests', () => {
    expect(diskPath(50, [60, 40], 'sstf').path).toEqual([50, 60, 40]);
    expect(diskPath(50, [50, 50, 49], 'sstf')).toEqual({ path: [50, 50, 50, 49], movements: [0, 0, 1], movement: 1 });
  });

  it('handles an empty queue', () => {
    expect(diskPath(50, [], 'sstf')).toEqual({ path: [50], movements: [], movement: 0 });
  });

  it.each([-1, 2.5, NaN, Infinity])('rejects invalid track %s', track => {
    expect(() => diskPath(track, [], 'fcfs')).toThrow(RangeError);
    expect(() => diskPath(50, [track], 'sstf')).toThrow(RangeError);
  });

  it('rejects unsafe movement totals', () => {
    expect(() => diskPath(0, [Number.MAX_SAFE_INTEGER, 0], 'fcfs')).toThrow(RangeError);
  });
});

describe('simulation HTML contract', () => {
  it.each(['process', 'cpu', 'paging', 'race', 'deadlock', 'disk'] as const)('renders %s with local controls and a single polite result region', kind => {
    const html = renderSimulation(kind, `demo-${kind}`);
    expect(html).toContain(`data-simulation="${kind}"`);
    expect(html).toContain('class="simulation"');
    expect(html).toContain('class="sim-controls"');
    expect(html).toContain('class="sim-stage"');
    expect(html).toContain('data-sim=');
    expect(html.match(/aria-live="polite"/g)).toHaveLength(1);
    expect(html).not.toMatch(/<script|onclick=|oninput=/i);
    for (const tag of html.match(/<button\b[^>]*>/g) ?? []) expect(tag).toContain('type="button"');
  });

  it('escapes caller-supplied container IDs rather than creating attributes or markup', () => {
    const html = renderSimulation('paging', '\"><img src=x onerror="bad">&\'');
    expect(html).not.toContain('<img');
    expect(html).toContain('id="&quot;&gt;&lt;img src=x onerror=&quot;bad&quot;&gt;&amp;&#39;"');
  });

  it('includes explicit hard bounds and native labels', () => {
    const cpu = renderSimulation('cpu', 'cpu');
    expect(cpu.match(/type="number" min="1" max="20" step="1"/g)).toHaveLength(4);
    expect(cpu.match(/<label>/g)).toHaveLength(4);
    expect(renderSimulation('paging', 'paging')).toContain('type="range" min="0" max="15" step="1"');
  });
});
