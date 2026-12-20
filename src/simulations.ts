import type { LessonSection } from './types';
import { escape } from './ui';

type Kind = NonNullable<LessonSection['interaction']>;
type CpuAlgorithm = 'fcfs' | 'sjf';
type DiskAlgorithm = 'fcfs' | 'sstf';
type ProcessState = 'Ready' | 'Running' | 'Waiting';

function integer(value: number, minimum = 0): void {
  if (!Number.isSafeInteger(value) || value < minimum) throw new RangeError('Expected a safe integer in range.');
}

/** One CPU, all arrivals at time 0, no preemption or context-switch cost. Ties retain input order. */
export function schedule(jobs: number[], algorithm: CpuAlgorithm) {
  if (algorithm !== 'fcfs' && algorithm !== 'sjf') throw new RangeError('Unknown CPU algorithm.');
  const ordered = jobs.map((burst, index) => {
    integer(burst, 1);
    return { id: index + 1, burst };
  });
  if (algorithm === 'sjf') ordered.sort((a, b) => a.burst - b.burst || a.id - b.id);
  let time = 0;
  const result = ordered.map(job => {
    const start = time;
    time += job.burst;
    integer(time);
    return { ...job, start, end: time, waiting: start, turnaround: time };
  });
  const average = (field: 'waiting' | 'turnaround') => result.reduce((sum, job) => sum + job[field] / result.length, 0);
  return { jobs: result, averageWaiting: average('waiting'), averageTurnaround: average('turnaround') };
}

/** Byte addressing; every table entry represents a resident page (no page-fault model). */
export function translateAddress(logical: number, pageSize: number, table: number[]) {
  integer(logical);
  integer(pageSize, 1);
  table.forEach(frame => integer(frame));
  const page = Math.floor(logical / pageSize);
  if (page >= table.length) throw new RangeError('Logical address is outside the page table.');
  const offset = logical % pageSize;
  const frame = table[page];
  const physical = frame * pageSize + offset;
  integer(physical);
  return { page, offset, frame, physical };
}

/** Finite queue; SSTF equal-distance ties retain original queue order. No arrival/service-time model. */
export function diskPath(start: number, requests: number[], algorithm: DiskAlgorithm) {
  integer(start);
  if (algorithm !== 'fcfs' && algorithm !== 'sstf') throw new RangeError('Unknown disk algorithm.');
  const pending = requests.map(track => { integer(track); return track; });
  const path = [start];
  const movements: number[] = [];
  let movement = 0;
  while (pending.length) {
    const head = path[path.length - 1];
    let next = 0;
    if (algorithm === 'sstf') {
      for (let i = 1; i < pending.length; i++) {
        if (Math.abs(pending[i] - head) < Math.abs(pending[next] - head)) next = i;
      }
    }
    const [track] = pending.splice(next, 1);
    const distance = Math.abs(track - head);
    movement += distance;
    integer(movement);
    movements.push(distance);
    path.push(track);
  }
  return { path, movements, movement };
}

const diskQueue = [82, 170, 43, 140, 24, 16, 190];
const initialBursts = [6, 2, 8, 3];
const pageTable = [2, 0, 3, 1];
const button = (action: string, label: string, extra = '') => `<button type="button" data-sim="${action}" ${extra}>${label}</button>`;
const result = '<p class="sim-explain" data-slot="result" aria-live="polite" aria-atomic="true"></p>';
const token = (slot: string, label: string) => `<span class="sim-token" data-slot="${slot}">${label}</span>`;

/** id is escaped as an attribute; all other generated markup uses fixed labels and known numbers. */
export function renderSimulation(kind: Kind, id: string): string {
  const demos: Record<Kind, string> = {
    process: `<h4>Vòng đời tiến trình · Process states</h4>
      <p>Chọn sự kiện hợp lệ. I/O done đưa tiến trình về Ready, không chạy ngay.</p>
      <div class="sim-stage">${token('ready', 'Ready · Sẵn sàng')}${token('running', 'Running · Đang chạy')}${token('waiting', 'Waiting · Chờ I/O')}</div>
      <div class="sim-controls">${button('dispatch', 'CPU dispatch')}${button('io-request', 'I/O request')}${button('io-done', 'I/O done')}${button('preempt', 'Preempt')}${button('reset', 'Đặt lại')}</div>${result}`,
    cpu: `<h4>FCFS và SJF · CPU scheduling</h4>
      <p>Một CPU, mọi tiến trình đến lúc 0; không ngắt, không tính chi phí chuyển ngữ cảnh. Burst: 1–20 đơn vị; hòa SJF giữ thứ tự P1 → P4.</p>
      <div class="sim-controls">${initialBursts.map((burst, index) => `<label>Burst P${index + 1} <input type="number" min="1" max="20" step="1" value="${burst}" data-sim="burst" data-job="${index}"></label>`).join('')}${button('reset', 'Burst mặc định')}</div>
      <div class="sim-stage" data-slot="schedules"></div>
      <p class="sim-explain">Waiting = start − arrival = start. Turnaround = finish − arrival = finish. Trung bình = tổng các giá trị / số tiến trình. Độ dài khối biểu diễn burst; mốc ghi start–finish.</p>${result}`,
    paging: `<h4>Phân trang theo byte · Paging</h4>
      <p>Kích thước trang = 4 byte. Bảng trang cố định: page 0 → frame 2; page 1 → frame 0; page 2 → frame 3; page 3 → frame 1. Mọi trang đều có trong RAM.</p>
      <div class="sim-controls"><label>Địa chỉ logic (0–15 byte) <input type="range" min="0" max="15" step="1" value="0" data-sim="address"></label></div>
      <div class="sim-stage">${token('logical', 'Logical = 0')}${token('page', 'Page = 0')}${token('offset', 'Offset = 0')}${token('frame', 'Frame = 2')}${token('physical', 'Physical = 8')}</div>
      <p class="sim-explain">page = ⌊logical / 4⌋; offset = logical mod 4; physical = table[page] × 4 + offset. Kéo để xem; kết quả được thông báo khi chốt giá trị.</p>${result}`,
    race: `<h4>Hai phép tăng · Race condition</h4>
      <p>P1 và P2 cùng thực hiện counter = counter + 1. Đọc → tính → ghi là ba thao tác riêng; mỗi tiến trình chỉ tăng một lần.</p>
      <div class="sim-controls"><label><input type="checkbox" data-sim="lock"> Dùng mutex cho toàn bộ đọc–tính–ghi</label>${button('step', 'Bước tiếp')}${button('reset', 'Đặt lại')}</div>
      <div class="sim-stage">${token('counter', 'counter = 0')}${token('p1', 'P1 local = —')}${token('p2', 'P2 local = —')}${token('mutex', 'Mutex: tắt')}${token('progress', 'Bước 0')}</div>${result}
      <p class="sim-explain">Không khóa: lịch xen kẽ cố định cho thấy mất một cập nhật; không phải mọi lịch đều mất cập nhật. Có khóa: cả hai cùng tuân thủ một mutex bao quanh toàn bộ thao tác nên lần lượt ghi 1 rồi 2.</p>`,
    deadlock: `<h4>Hai tiến trình, hai tài nguyên · Deadlock</h4>
      <p>Mỗi tài nguyên R1, R2 có đúng một bản; yêu cầu khi bận sẽ chờ, tiến trình đang chờ không phát yêu cầu mới. Thử P1 lấy R1 → P2 lấy R2 → P1 xin R2 → P2 xin R1.</p>
      <div class="sim-stage">${token('r1', 'R1: tự do')}${token('r2', 'R2: tự do')}${token('p1', 'P1: không chờ')}${token('p2', 'P2: không chờ')}</div>
      <div class="sim-controls">${button('request-1-1', 'P1 xin R1')}${button('request-1-2', 'P1 xin R2')}${button('request-2-1', 'P2 xin R1')}${button('request-2-2', 'P2 xin R2')}${button('release-1', 'Thu hồi P1 / nhả tài nguyên')}${button('release-2', 'Thu hồi P2 / nhả tài nguyên')}${button('reset', 'Đặt lại')}</div>${result}
      <p class="sim-explain">Thu hồi mô phỏng can thiệp bên ngoài: hủy yêu cầu đang chờ, nhả toàn bộ tài nguyên của tiến trình đó và cấp cho tiến trình đang chờ nếu có. Đây không phải hành động tự chạy của tiến trình bị chặn. Chu trình chờ khẳng định deadlock trong mô hình một bản/tài nguyên này; không suy rộng cho mọi hệ có nhiều bản tài nguyên.</p>`,
    disk: `<h4>Đường đi đầu đọc · Disk scheduling</h4>
      <p>Bắt đầu track 50. Hàng đợi cố định: ${diskQueue.join(', ')}. FCFS giữ thứ tự đến; SSTF chọn track gần đầu đọc nhất, hòa giữ thứ tự hàng đợi.</p>
      <div class="sim-controls">${button('fcfs', 'FCFS', 'aria-pressed="true"')}${button('sstf', 'SSTF', 'aria-pressed="false"')}${button('step', 'Yêu cầu tiếp')}${button('reset', 'Đặt lại')}</div>
      <div class="sim-stage">${token('head', 'Đầu đọc = 50')}${token('movement', 'Tổng dịch chuyển = 0 track')}<p data-slot="path">50</p><p data-slot="pending"></p></div>${result}
      <p class="sim-explain">Dịch chuyển mỗi bước = |track mới − track cũ|; tổng = cộng các bước đã đi. Chỉ so khoảng cách trên hàng đợi hữu hạn, không mô phỏng thời gian thực, yêu cầu đến mới hay bảo đảm chống starvation của SSTF.</p>`,
  };
  return `<section class="simulation" id="${escape(id)}" data-simulation="${kind}" aria-label="Mô phỏng ${kind}">${demos[kind]}</section>`;
}

/** Attach after inserting renderSimulation HTML. Disposing removes every listener; state stays local. */
export function bindSimulations(root: HTMLElement): () => void {
  const containers = Array.from(root.querySelectorAll<HTMLElement>('[data-simulation]'));
  if (root.matches('[data-simulation]')) containers.unshift(root);
  const cleanups = containers.map(bindOne);
  return () => cleanups.forEach(cleanup => cleanup());
}

function bindOne(container: HTMLElement): () => void {
  const kind = container.dataset.simulation as Kind;
  const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
  const text = (slot: string, value: string) => { find(`[data-slot="${slot}"]`).textContent = value; };
  const disable = (action: string, disabled: boolean) => { find<HTMLButtonElement>(`[data-sim="${action}"]`).disabled = disabled; };
  const bounded = (input: HTMLInputElement, min: number, max: number, fallback: number) => {
    const numeric = input.value.trim() === '' ? fallback : Number(input.value);
    const value = Math.max(min, Math.min(max, Number.isFinite(numeric) ? Math.round(numeric) : fallback));
    input.value = String(value);
    return value;
  };
  let processState: ProcessState = 'Ready';
  let bursts = [...initialBursts];
  let logical = 0;
  let lock = false;
  let raceStep = 0;
  let counter = 0;
  const locals: (number | null)[] = [null, null];
  let lockOwner: number | null = null;
  const owners: (number | null)[] = [null, null];
  const waiting: (number | null)[] = [null, null];
  let algorithm: DiskAlgorithm = 'fcfs';
  let diskStep = 0;

  function showProcess(message = 'P1 đang Ready. Chọn CPU dispatch để được cấp CPU.') {
    for (const [slot, label, state] of [['ready', 'Sẵn sàng', 'Ready'], ['running', 'Đang chạy', 'Running'], ['waiting', 'Chờ I/O', 'Waiting']]) {
      const active = processState === state;
      const element = find(`[data-slot="${slot}"]`);
      element.classList.toggle('active', active);
      element.dataset.active = String(active);
      element.textContent = `${state} · ${label}${active ? ' ← P1' : ''}`;
    }
    disable('dispatch', processState !== 'Ready');
    disable('io-request', processState !== 'Running');
    disable('preempt', processState !== 'Running');
    disable('io-done', processState !== 'Waiting');
    text('result', message);
  }

  function showCpu() {
    const stage = find('[data-slot="schedules"]');
    stage.replaceChildren();
    const summaries: string[] = [];
    for (const algorithm of ['fcfs', 'sjf'] as const) {
      const plan = schedule(bursts, algorithm);
      const title = container.ownerDocument.createElement('h5');
      title.textContent = algorithm.toUpperCase();
      const gantt = container.ownerDocument.createElement('div');
      gantt.className = 'gantt';
      gantt.setAttribute('role', 'list');
      gantt.setAttribute('aria-label', `Gantt ${algorithm.toUpperCase()}`);
      for (const job of plan.jobs) {
        const block = container.ownerDocument.createElement('div');
        block.className = 'gantt-block';
        block.setAttribute('role', 'listitem');
        block.style.flexGrow = String(job.burst);
        block.style.flexBasis = '0';
        block.textContent = `P${job.id} · ${job.start}–${job.end}`;
        block.title = `P${job.id}: burst ${job.burst}; waiting ${job.waiting}; turnaround ${job.turnaround}`;
        gantt.append(block);
      }
      const details = container.ownerDocument.createElement('p');
      details.textContent = plan.jobs.map(job => `P${job.id}: W=${job.waiting}, T=${job.turnaround}`).join(' · ');
      stage.append(title, gantt, details);
      summaries.push(`${algorithm.toUpperCase()}: waiting TB = ${plan.averageWaiting.toFixed(2)}, turnaround TB = ${plan.averageTurnaround.toFixed(2)}`);
    }
    text('result', summaries.join('. '));
  }

  function showPaging(announce: boolean) {
    const address = translateAddress(logical, 4, pageTable);
    text('logical', `Logical = ${logical} byte`);
    for (const [slot, label, value] of [['page', 'Page', address.page], ['offset', 'Offset', address.offset], ['frame', 'Frame', address.frame], ['physical', 'Physical', address.physical]] as const) text(slot, `${label} = ${value}`);
    if (announce) text('result', `${logical} = ${address.page} × 4 + ${address.offset} → frame ${address.frame} → physical = ${address.frame} × 4 + ${address.offset} = ${address.physical} byte.`);
  }

  type RaceAction = { process: number; operation: 'acquire' | 'read' | 'compute' | 'write' | 'release' };
  const raceActions = (): RaceAction[] => lock
    ? [0, 1].flatMap(process => (['acquire', 'read', 'compute', 'write', 'release'] as const).map(operation => ({ process, operation })))
    : [{ process: 0, operation: 'read' }, { process: 1, operation: 'read' }, { process: 0, operation: 'compute' }, { process: 1, operation: 'compute' }, { process: 0, operation: 'write' }, { process: 1, operation: 'write' }];

  function showRace(message: string) {
    text('counter', `counter = ${counter}`);
    locals.forEach((value, index) => text(`p${index + 1}`, `P${index + 1} local = ${value ?? '—'}`));
    text('mutex', lock ? `Mutex: ${lockOwner === null ? 'tự do' : `P${lockOwner + 1} giữ`}` : 'Mutex: tắt');
    text('progress', `Bước ${raceStep}/${raceActions().length}`);
    disable('step', raceStep >= raceActions().length);
    text('result', message);
  }

  function resetRace() {
    raceStep = 0;
    counter = 0;
    locals.fill(null);
    lockOwner = null;
    showRace(lock ? 'Đã đặt lại. P1 sẽ giữ mutex trước khi đọc; P2 chỉ vào sau khi P1 nhả khóa.' : 'Đã đặt lại. Hai tiến trình sẽ cùng đọc 0 trước khi có phép ghi.');
  }

  function showDeadlock(message = '') {
    owners.forEach((owner, resource) => text(`r${resource + 1}`, `R${resource + 1}: ${owner === null ? 'tự do' : `P${owner + 1} giữ`}`));
    waiting.forEach((resource, process) => text(`p${process + 1}`, `P${process + 1}: ${resource === null ? 'không chờ' : `chờ R${resource + 1} (P${owners[resource]! + 1} giữ)`}`));
    for (let process = 0; process < 2; process++) {
      for (let resource = 0; resource < 2; resource++) disable(`request-${process + 1}-${resource + 1}`, waiting[process] !== null || owners[resource] === process);
      disable(`release-${process + 1}`, waiting[process] === null && !owners.includes(process));
    }
    const cycle = waiting[0] !== null && waiting[1] !== null && owners[waiting[0]!] === 1 && owners[waiting[1]!] === 0;
    text('result', cycle
      ? `${message} Chu trình: P1 → R${waiting[0]! + 1} → P2 → R${waiting[1]! + 1} → P1. Deadlock trong mô hình này: cả hai giữ tài nguyên và chờ lẫn nhau.`
      : `${message || 'Chưa có tài nguyên bị giữ.'} Chưa có chu trình chờ; một yêu cầu bị chặn riêng lẻ chưa đủ để kết luận deadlock.`);
  }

  function showDisk(message = '') {
    const plan = diskPath(50, diskQueue, algorithm);
    const movement = plan.movements.slice(0, diskStep).reduce((sum, value) => sum + value, 0);
    text('head', `Đầu đọc = ${plan.path[diskStep]}`);
    text('movement', `Tổng dịch chuyển = ${movement} track`);
    text('path', `Đã đi: ${plan.path.slice(0, diskStep + 1).join(' → ')}`);
    text('pending', `Thứ tự sẽ phục vụ còn lại (${algorithm.toUpperCase()}): ${plan.path.slice(diskStep + 1).join(', ') || 'hết'}`);
    disable('step', diskStep >= diskQueue.length);
    for (const name of ['fcfs', 'sstf']) find(`[data-sim="${name}"]`).setAttribute('aria-pressed', String(algorithm === name));
    text('result', message || `${algorithm.toUpperCase()}: bắt đầu ở 50, chưa phục vụ yêu cầu nào.`);
  }

  function handle(event: Event) {
    const element = event.target as HTMLElement | null;
    const control = element?.closest<HTMLElement>('[data-sim]');
    if (!control || control.closest('[data-simulation]') !== container || control.matches(':disabled')) return;
    const action = control.dataset.sim!;
    const click = event.type === 'click';
    const change = event.type === 'change';
    if (kind === 'process' && click) {
      const transitions: Record<string, { from: ProcessState; to: ProcessState; message: string }> = {
        dispatch: { from: 'Ready', to: 'Running', message: 'CPU dispatch: Ready → Running. P1 được cấp CPU.' },
        'io-request': { from: 'Running', to: 'Waiting', message: 'I/O request: Running → Waiting. P1 nhường CPU để chờ I/O.' },
        'io-done': { from: 'Waiting', to: 'Ready', message: 'I/O done: Waiting → Ready. P1 chờ được lập lịch lại, chưa chạy ngay.' },
        preempt: { from: 'Running', to: 'Ready', message: 'Preempt: Running → Ready. P1 bị thu hồi CPU, không phải chờ I/O.' },
      };
      if (action === 'reset') { processState = 'Ready'; showProcess(); }
      else if (transitions[action]?.from === processState) {
        processState = transitions[action].to;
        showProcess(transitions[action].message);
      }
    } else if (kind === 'cpu') {
      if (action === 'burst' && change) {
        const input = control as HTMLInputElement;
        const index = Number(input.dataset.job);
        if (!Number.isInteger(index) || index < 0 || index >= bursts.length) return;
        bursts[index] = bounded(input, 1, 20, bursts[index]);
        showCpu();
      } else if (action === 'reset' && click) {
        bursts = [...initialBursts];
        container.querySelectorAll<HTMLInputElement>('[data-sim="burst"]').forEach((input, index) => { input.value = String(bursts[index]); });
        showCpu();
      }
    } else if (kind === 'paging' && action === 'address' && (change || event.type === 'input')) {
      logical = bounded(control as HTMLInputElement, 0, 15, logical);
      showPaging(change);
    } else if (kind === 'race') {
      if (action === 'lock' && change) { lock = (control as HTMLInputElement).checked; resetRace(); }
      else if (action === 'reset' && click) resetRace();
      else if (action === 'step' && click) {
        const next = raceActions()[raceStep];
        if (!next) return;
        const { process, operation } = next;
        let message = '';
        if (operation === 'acquire') { lockOwner = process; message = 'giữ mutex'; }
        if (operation === 'read') { locals[process] = counter; message = `đọc counter = ${counter} vào biến local`; }
        if (operation === 'compute') { locals[process] = locals[process]! + 1; message = `tính local + 1 = ${locals[process]}`; }
        if (operation === 'write') { counter = locals[process]!; message = `ghi local = ${counter} trở lại counter`; }
        if (operation === 'release') { lockOwner = null; message = 'nhả mutex'; }
        raceStep++;
        showRace(`P${process + 1} ${message}.${raceStep === raceActions().length ? ` Kết thúc: counter = ${counter}, kỳ vọng tuần tự = 2.${lock ? ' Cả hai cập nhật được giữ.' : ' Mất một cập nhật: lần ghi sau ghi đè cùng giá trị 1.'}` : ''}`);
      }
    } else if (kind === 'deadlock' && click) {
      const request = /^request-([12])-([12])$/.exec(action);
      const release = /^release-([12])$/.exec(action);
      if (action === 'reset') { owners.fill(null); waiting.fill(null); showDeadlock(); }
      else if (request) {
        const process = Number(request[1]) - 1;
        const resource = Number(request[2]) - 1;
        if (waiting[process] !== null || owners[resource] === process) return;
        if (owners[resource] === null) {
          owners[resource] = process;
          showDeadlock(`P${process + 1} được cấp R${resource + 1}.`);
        } else {
          waiting[process] = resource;
          showDeadlock(`P${process + 1} phải chờ R${resource + 1}.`);
        }
      } else if (release) {
        const process = Number(release[1]) - 1;
        waiting[process] = null;
        owners.forEach((owner, resource) => { if (owner === process) owners[resource] = null; });
        waiting.forEach((resource, waiter) => {
          if (resource !== null && owners[resource] === null) { owners[resource] = waiter; waiting[waiter] = null; }
        });
        showDeadlock(`Can thiệp thu hồi P${process + 1}: hủy yêu cầu chờ, nhả tài nguyên; cấp lại tài nguyên tự do cho yêu cầu đang chờ.`);
      }
    } else if (kind === 'disk' && click) {
      if (action === 'reset' || action === 'fcfs' || action === 'sstf') {
        if (action !== 'reset') algorithm = action;
        diskStep = 0;
        showDisk();
      } else if (action === 'step' && diskStep < diskQueue.length) {
        const plan = diskPath(50, diskQueue, algorithm);
        diskStep++;
        showDisk(`${algorithm.toUpperCase()}: ${plan.path[diskStep - 1]} → ${plan.path[diskStep]}, bước này |${plan.path[diskStep]} − ${plan.path[diskStep - 1]}| = ${plan.movements[diskStep - 1]} track.${diskStep === diskQueue.length ? ` Hoàn tất ${diskQueue.length} yêu cầu; tổng = ${plan.movement} track.` : ''}`);
      }
    }
  }

  if (kind === 'process') showProcess();
  if (kind === 'cpu') showCpu();
  if (kind === 'paging') showPaging(true);
  if (kind === 'race') resetRace();
  if (kind === 'deadlock') showDeadlock();
  if (kind === 'disk') showDisk();
  for (const event of ['click', 'input', 'change']) container.addEventListener(event, handle);
  return () => { for (const event of ['click', 'input', 'change']) container.removeEventListener(event, handle); };
}
