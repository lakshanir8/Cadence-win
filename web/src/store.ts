// In-browser demo store: localStorage-backed, no backend. Seeds mirror the static specimen data.
import { useSyncExternalStore } from 'react';
import { play } from './sound';

export type Fam = 'delivery' | 'review' | 'initiative' | 'ownership' | 'leadership' | 'ai';
export const FAMC: Record<Fam, string> = { delivery: '#22C98A', review: '#5B93FF', initiative: '#FF8438', ownership: '#FFBE16', leadership: '#FF5FA2', ai: '#7B61FF' };
export type Entry = { id: string; day: string; time: string; fam: Fam; title: string; origin: 'observed' | 'collected' | 'agent' | 'self'; tag?: string; status: 'log' | 'inbox'; sub?: string };
export type Task = { id: string; t: string; ticket?: string; s: 'done' | 'open' | 'slipped'; note?: string };

type Snap = { entries: Entry[]; tasks: Task[]; sealed: boolean };
type State = Snap & { past: Snap[] };

const seedEntries: Entry[] = [
  { id: 'i1', day: 'Today', time: '17:45', fam: 'leadership', title: 'Raised the ACME retry default in design review', origin: 'self', status: 'inbox', sub: 'Today, 17:45. From your dictation.' },
  { id: 'i2', day: 'Today', time: '15:40', fam: 'delivery', title: 'Refactored the ACME ledger append path', origin: 'agent', status: 'inbox', sub: 'Today, 15:40. Proposed by an agent.' },
  { id: 'i3', day: 'Today', time: '15:10', fam: 'initiative', title: 'Started the ACME webhook replay plan', origin: 'agent', status: 'log' },
  { id: 'i4', day: 'Today', time: '12:05', fam: 'review', title: 'Reviewed three ACME webhook PRs', origin: 'self', status: 'inbox', sub: 'Mon 5 Oct. From the October backfill.' },
  { id: 'e1', day: 'Thu 29 Oct', time: '18:40', fam: 'ownership', title: 'Handled the ACME backup alert', origin: 'self', status: 'log', tag: 'After wrap-up' },
  { id: 'e2', day: 'Thu 29 Oct', time: '16:23', fam: 'delivery', title: 'Wrote up the retry budget decision', origin: 'self', status: 'log' },
  { id: 'e3', day: 'Thu 29 Oct', time: '15:41', fam: 'leadership', title: 'Idempotency keys for refunds with finance', origin: 'self', status: 'log' },
  { id: 'e4', day: 'Thu 29 Oct', time: '14:20', fam: 'review', title: 'Reviewed dead letter script', origin: 'collected', status: 'log' },
  { id: 'e5', day: 'Thu 29 Oct', time: '12:56', fam: 'review', title: 'Reviewed replay prototype', origin: 'collected', status: 'log' },
  { id: 'e6', day: 'Thu 29 Oct', time: '12:17', fam: 'delivery', title: 'ACME-482913 Ship retry budget for capture path', origin: 'collected', status: 'log' },
  { id: 'e7', day: 'Thu 29 Oct', time: '10:54', fam: 'review', title: 'Reviewed capture timeout change', origin: 'collected', status: 'log' },
  { id: 'e8', day: 'Wed 28 Oct', time: '16:55', fam: 'delivery', title: 'Pairing on the webhook matrix', origin: 'self', status: 'log' },
  { id: 'e9', day: 'Wed 28 Oct', time: '16:23', fam: 'leadership', title: 'Coached on writing a design doc', origin: 'self', status: 'log' },
  { id: 'e10', day: 'Wed 28 Oct', time: '15:53', fam: 'leadership', title: 'Architecture review for settlement writes', origin: 'self', status: 'log' },
];
const seedTasks: Task[] = [
  { id: 't1', t: 'Ship retry budget for capture path', ticket: 'ACME-482913', s: 'done' },
  { id: 't2', t: 'Review settlement batching RFC', s: 'done' },
  { id: 't3', t: 'Draft webhook replay prototype', ticket: 'SELF-114', s: 'slipped', note: 'Reprioritised' },
  { id: 't4', t: 'Update the on-call runbook', s: 'open' },
  { id: 't5', t: 'Prepare design review notes', s: 'open' },
];
const seed: Snap = { entries: seedEntries, tasks: seedTasks, sealed: false };

const KEY = 'cadence-demo-v1';
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw) as Snap; if (s && s.entries && s.tasks) return { ...s, past: [] }; } } catch { /* ignore */ }
  return { ...seed, past: [] };
}
let state: State = typeof localStorage === 'undefined' ? { ...seed, past: [] } : load();
const listeners = new Set<() => void>();
function snap(): Snap { return { entries: state.entries, tasks: state.tasks, sealed: state.sealed }; }
function set(next: Partial<Snap>, keepUndo = true) {
  const past = keepUndo ? [...state.past, snap()].slice(-20) : state.past;
  state = { ...state, ...next, past };
  try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}
export function useDemo(): State { return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state); }

let uid = 100;
const nid = () => `u${Date.now().toString(36)}${uid++}`;
export const now = () => new Date().toTimeString().slice(0, 5);

export function guessFam(text: string): Fam {
  const t = text.toLowerCase();
  if (/review|pr |prs|pull request/.test(t)) return 'review';
  if (/merge|ship|deploy|release|fix/.test(t)) return 'delivery';
  if (/start|plan|draft|prototype/.test(t)) return 'initiative';
  if (/alert|incident|on.?call|backup/.test(t)) return 'ownership';
  if (/coach|mentor|design review|1:1|led /.test(t)) return 'leadership';
  if (/claude|ai /.test(t)) return 'ai';
  return 'delivery';
}
const demoActions = {
  log(text: string, opts?: { fam?: Fam; status?: 'log' | 'inbox'; origin?: Entry['origin'] }) {
    const e: Entry = { id: nid(), day: 'Today', time: now(), fam: opts?.fam ?? guessFam(text), title: text, origin: opts?.origin ?? 'self', status: opts?.status ?? 'log', sub: opts?.status === 'inbox' ? `Today, ${now()}. Logged by you.` : undefined };
    const first = !state.entries.some((x) => x.day === 'Today' && x.status === 'log');
    set({ entries: [e, ...state.entries] });
    if (opts?.origin === 'agent') play('agent.logged'); else play(first ? 'day.start' : 'capture.saved');
    return e;
  },
  accept(id: string) { play('capture.saved'); set({ entries: state.entries.map((e) => (e.id === id ? { ...e, status: 'log' as const, sub: undefined } : e)) }); },
  acceptAll() { set({ entries: state.entries.map((e) => (e.status === 'inbox' ? { ...e, status: 'log' as const, sub: undefined } : e)) }); },
  dismiss(id: string) { set({ entries: state.entries.filter((e) => e.id !== id) }); },
  retitle(id: string, title: string) { set({ entries: state.entries.map((e) => (e.id === id ? { ...e, title } : e)) }); },
  toggleTask(id: string) { set({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, s: t.s === 'done' ? 'open' : 'done', note: t.s === 'done' ? t.note : undefined } : t)) }); },
  addTask(t: string) { play('plan.committed'); set({ tasks: [...state.tasks, { id: nid(), t, s: 'open' }] }); },
  seal() { set({ sealed: true }); play('ring.closed'); setTimeout(() => play('streak.milestone'), 700); },
  undo() { const prev = state.past[state.past.length - 1]; if (!prev) return; state = { ...prev, past: state.past.slice(0, -1) }; try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch { /* ignore */ } listeners.forEach((l) => l()); },
  reset() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } state = { ...seed, past: [] }; listeners.forEach((l) => l()); },
};


// ---- Real store: when the Windows shell is present and cadence.exe answers, the page reads and writes the real
// SQLite store through the CLI (POST /__cli). Without it the demo store above is used unchanged.
export const backend = { real: false, detected: false, lastError: '' };
type CliResult = { code: number; out: string; err: string };
export async function cliRaw(args: string[]): Promise<CliResult> {
  try {
    const r = await fetch('/__cli', { method: 'POST', body: JSON.stringify(args) });
    return (await r.json()) as CliResult;
  } catch (e) { return { code: -9, out: '', err: String(e) }; }
}
async function cliJson(args: string[]): Promise<any | null> {
  const r = await cliRaw([...args, '--json']);
  if (r.code !== 0) { backend.lastError = `${args.join(' ')}: exit ${r.code} ${r.err.slice(0, 120)}`; return null; }
  try { return JSON.parse(r.out); } catch { backend.lastError = `${args.join(' ')}: not json`; return null; }
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function ymd(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function dayLabel(day: string): string {
  if (day === ymd(new Date())) return 'Today';
  const [y, m, d] = day.split('-').map(Number); const dt = new Date(y, m - 1, d);
  return `${WD[dt.getDay()]} ${d} ${MON[m - 1]}`;
}
const FAMS = new Set(['delivery', 'review', 'initiative', 'ownership', 'leadership', 'ai']);
function mapEntry(e: any, status: 'log' | 'inbox'): Entry {
  const t = typeof e.occurred_at === 'string' && e.occurred_at.length >= 16 ? e.occurred_at.slice(11, 16) : '';
  const fam = (FAMS.has(e.family) ? e.family : 'delivery') as Fam;
  const origin = (['observed', 'collected', 'agent', 'self'].includes(e.origin) ? e.origin : 'self') as Entry['origin'];
  return { id: e.id, day: dayLabel(e.day), time: t, fam, title: e.title, origin, status, sub: status === 'inbox' ? `${dayLabel(e.day)}, ${t}. Proposed by ${origin}.` : undefined };
}
function mapTask(t: any): Task {
  return { id: t.id, t: t.title, ticket: t.ticket?.key, s: t.status === 'done' ? 'done' : t.status === 'open' ? 'open' : 'slipped', note: t.reason ?? undefined };
}
let refreshing = false;
export async function refreshReal(): Promise<void> {
  if (!backend.real || refreshing) return;
  refreshing = true;
  try {
    const from = new Date(); from.setDate(from.getDate() - 14);
    const [today, inbox, log] = await Promise.all([
      cliJson(['today']), cliJson(['inbox', 'list']), cliJson(['query', '--from', ymd(from), '--status', 'accepted']),
    ]);
    if (!today || !inbox || !log) return;
    const entries = [...(inbox.entries ?? []).map((e: any) => mapEntry(e, 'inbox')), ...(log.entries ?? []).map((e: any) => mapEntry(e, 'log'))];
    state = { entries, tasks: (today.tasks ?? []).filter((t: any) => t.status !== 'dropped').map(mapTask), sealed: !!today.day?.sealed_at, past: [] };
    listeners.forEach((l) => l());
  } finally { refreshing = false; }
}
let detecting: Promise<boolean> | null = null;
/// One shared detection: a second caller waits for the first instead of reading `backend.real` before it is set.
export function detectBackend(): Promise<boolean> { return (detecting ??= detectOnce()); }
async function detectOnce(): Promise<boolean> {
  backend.detected = true;
  if (typeof window === 'undefined' || !(window as any).ipc) return false;
  const v = await cliRaw(['--version']);
  if (v.code !== 0) { backend.lastError = `cli ${v.err}`; return false; }
  backend.real = true;
  document.documentElement.dataset.store = 'real';
  await refreshReal();
  setInterval(refreshReal, 2500);
  return true;
}
const after = (p: Promise<unknown>) => { p.then(refreshReal); };
export const actions = {
  ...demoActions,
  log(text: string, opts?: { fam?: Fam; status?: 'log' | 'inbox'; origin?: Entry['origin'] }) {
    if (!backend.real) return demoActions.log(text, opts);
    const e: Entry = { id: nid(), day: 'Today', time: now(), fam: opts?.fam ?? guessFam(text), title: text, origin: 'self', status: 'log' };
    after(cliJson(['log', text]).then(() => play('capture.saved')));
    return e;
  },
  accept(id: string) { if (!backend.real) return demoActions.accept(id); play('capture.saved'); after(cliJson(['inbox', 'accept', id])); },
  acceptAll() { if (!backend.real) return demoActions.acceptAll(); after(Promise.all(state.entries.filter((e) => e.status === 'inbox').map((e) => cliJson(['inbox', 'accept', e.id])))); },
  dismiss(id: string) { if (!backend.real) return demoActions.dismiss(id); after(cliJson(['inbox', 'dismiss', id])); },
  // Edit goes through `plan edit` (open task) or `entry edit` (log entry), the same Journal calls the Mac app makes.
  // Un-ticking a done task is not a feature of the original app (its WriteAction list has no such action), so it is
  // a no-op on the real store.
  retitle(id: string, title: string) {
    if (!backend.real) return demoActions.retitle(id, title);
    const isTask = state.tasks.some((x) => x.id === id);
    after(cliJson(isTask ? ['plan', 'edit', id, '--title', title] : ['entry', 'edit', id, '--title', title]));
  },
  toggleTask(id: string) {
    if (!backend.real) return demoActions.toggleTask(id);
    const t = state.tasks.find((x) => x.id === id);
    if (t && t.s !== 'done') after(cliJson(['plan', 'done', id]));
  },
  addTask(t: string) { if (!backend.real) return demoActions.addTask(t); play('plan.committed'); after(cliJson(['plan', 'add', t])); },
  // Wrap-up choices (`plan move` carries a task to the next workday with a reason; `plan drop` closes it as dropped).
  moveTask(id: string, reason: string) { if (!backend.real) return; after(cliJson(['plan', 'move', id, '--reason', reason])); },
  dropTask(id: string) { if (!backend.real) return; after(cliJson(['plan', 'drop', id])); },
  seal() { if (!backend.real) return demoActions.seal(); after(cliJson(['day', 'seal']).then(() => { play('ring.closed'); })); },
  undo() { if (!backend.real) demoActions.undo(); },
  reset() { if (!backend.real) demoActions.reset(); },
};
if (typeof window !== 'undefined') { void detectBackend(); }

/// Chips from the real Swift capture parser (`cadence parse`), or null when the shell or CLI is not there.
export async function parseReal(text: string): Promise<[string, string][] | null> {
  if (!backend.real || !text.trim()) return null;
  const v = await cliJson(['parse', text]);
  if (!v) return null;
  const chips: [string, string][] = (v.tokens ?? []).map((t: any) => [t.kind === 'ticket' ? 'ticket' : t.kind, String(t.text)]);
  return chips;
}

/// Settings that have a real key in config.json go there (`cadence config set`); the rest persist in the app profile.
export async function configGet(path: string): Promise<any | null> {
  if (!backend.real) return null;
  const v = await cliJson(['config', 'get', path]);
  return v ? v.value : null;
}
export async function configSet(path: string, value: string): Promise<boolean> {
  if (!backend.real) return false;
  return (await cliJson(['config', 'set', path, value])) !== null;
}
export async function whenBackendReady(): Promise<boolean> { return detectBackend(); }

/// Real proof: `cadence export proof` writes the file, `cadence verify` checks it. Null when there is no real store.
export async function realProof(from: string, to: string, name: string): Promise<{ passed: boolean; text: string; fails: string[] } | null> {
  if (!backend.real) return null;
  const w = await cliRaw(['export', 'proof', '--from', from, '--to', to, '-o', name]);
  if (w.code !== 0) return { passed: false, text: '', fails: [w.err.slice(0, 160) || 'export failed'] };
  const v = await cliRaw(['verify', name, '--json']);
  const text = (await cliRaw(['export', 'proof', '--from', from, '--to', to, '-o', '-'])).out;
  let j: any = {}; try { j = JSON.parse(v.out); } catch { /* keep empty */ }
  return { passed: v.code === 0 && j.passed === true, text, fails: (j.fails ?? []).map(String) };
}

/// `cadence summary --range ... --json`, or null when there is no real store.
export async function summaryReal(range: 'week' | 'month' | 'cycle'): Promise<any | null> {
  if (!backend.real) return null;
  return cliJson(['summary', '--range', range]);
}

export async function summaryRangeReal(range: string): Promise<any | null> {
  if (!backend.real) return null;
  return cliJson(['summary', '--range', range]);
}

/// Accepted entries of the given kinds or families over a range of days, from `cadence query`. Null when there is no real store.
export async function queryRangeReal(from: string, to: string, opts: { kinds?: string[]; families?: string[] } = {}): Promise<any[] | null> {
  if (!backend.real) return null;
  const args = ['query', '--from', from, '--to', to, '--status', 'accepted'];
  for (const k of opts.kinds ?? []) args.push('--kind', k);
  for (const f of opts.families ?? []) args.push('--family', f);
  const v = await cliJson(args);
  return v ? (v.entries ?? []) : null;
}

/// First run, Finish: registers the Windows startup task that runs the collectors (the Mac app registers its launch agent).
export async function finishSetupReal(): Promise<{ ok: boolean; detail: string } | null> {
  if (!backend.real) return null;
  const r = await cliRaw(['setup', 'startup-task', '--apply']);
  return { ok: r.code === 0, detail: (r.code === 0 ? r.out : r.err).slice(0, 200) };
}
