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
export const actions = {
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
