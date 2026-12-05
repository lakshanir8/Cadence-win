// Invented sample days. Words follow the original's Today specimens; numbers are made up.
import type { PoseName } from '../tempo/Tempo';
export type Task = { t: string; ticket?: string; s: 'done' | 'open' | 'slipped'; note?: string };
export type Found = { time: string; fam: 'delivery' | 'review' | 'initiative' | 'ownership' | 'leadership' | 'claude'; title: string; origin: string };
export interface Day {
  name: string; world: { bg: string; ink: string; dark?: boolean };
  kicker: string; headline: string; sentence: string; pose: PoseName;
  series: number[]; today: number; ceiling: number; usual: [number, number]; legend: string;
  plan: { done: number; of: number; tasks: Task[]; action?: string; carried?: boolean };
  delivery?: { n: number; unit: string; sub: string; blocks: number; fam: string };
  reviews?: { n: number; unit: string; blocks: number };
  length?: { h: number; m: number; from: string; fill: number };
  beyond?: { n: string; sub: string; legend: [string, string][] };
  found: Found[]; foundLabel?: string; logSentence?: string; morning?: boolean;
}
const SERIES = [4.2, 7, 5, 7.5, 4.6, 8.2, 6, 5, 7.6, 5.4, 8.4, 6.4, 5.2, 7, 4.8, 6.6, 7.4, 5.6, 7.2, 4.6, 6.8];
const plan: Task[] = [
  { t: 'Ship retry budget for capture path', ticket: 'ACME-482913', s: 'done' },
  { t: 'Review settlement batching RFC', s: 'done' },
  { t: 'Draft webhook replay prototype', ticket: 'SELF-114', s: 'slipped', note: 'Reprioritised' },
  { t: 'Update the on-call runbook', s: 'open' },
  { t: 'Prepare design review notes', s: 'open' },
];
export const DAYS: Day[] = [
  { name: 'In rhythm', world: { bg: '#FF9A6B', ink: '#25100A' }, kicker: 'Thursday 29 Oct, first activity 09:41', headline: 'Right in your rhythm.',
    sentence: '7 items logged, about your usual for now. 2 planned tasks are still open.', pose: 'walk',
    series: [...SERIES, 7], today: 7, ceiling: 11, usual: [6, 8], legend: 'Usual day: 6 to 8. Usual by 16:48: 6 to 8. Hollow dots were outside the usual.',
    plan: { done: 2, of: 5, tasks: plan, action: 'Wrap up' },
    delivery: { n: 2, unit: 'PRs', sub: 'Merged pull requests today', blocks: 2, fam: '#22C98A' }, reviews: { n: 3, unit: 'reviews', blocks: 3 },
    length: { h: 7, m: 7, from: 'From 09:41', fill: 0.7 }, beyond: { n: '2 other things', sub: 'And 2 Claude Code sessions', legend: [['#FF5FA2', '1 led'], ['#FFBE16', '1 on call']] },
    found: [
      { time: '16:44', fam: 'claude', title: 'Claude Code session, 31 min', origin: 'observed' }, { time: '16:20', fam: 'review', title: 'Reviewed settlement batching RFC', origin: 'collected' },
      { time: '15:58', fam: 'ownership', title: 'Handled the webhook retry alert', origin: 'self' }, { time: '15:12', fam: 'delivery', title: 'Merged: ledger test clock fix', origin: 'collected' },
      { time: '14:05', fam: 'review', title: 'Reviewed: ledger test clock fix', origin: 'collected' }] },
  { name: 'More than usual', world: { bg: '#FF9A6B', ink: '#25100A' }, kicker: 'Thursday 29 Oct, first activity 09:12', headline: 'More logged than usual.',
    sentence: '13 items so far, and usually 6 to 8 by now. That is a count, not a verdict. 2 planned tasks are still open.', pose: 'brisk',
    series: [...SERIES.slice(0, 20), 9.5, 13], today: 13, ceiling: 13.5, usual: [6, 8], legend: 'Usual day: 6 to 8. Usual by 16:48: 6 to 8. Hollow dots were outside the usual.',
    plan: { done: 2, of: 5, tasks: plan, action: 'Wrap up' },
    delivery: { n: 4, unit: 'PRs', sub: 'Merged pull requests today', blocks: 4, fam: '#22C98A' }, reviews: { n: 5, unit: 'reviews', blocks: 5 },
    length: { h: 7, m: 36, from: 'From 09:12', fill: 0.78 }, beyond: { n: '4 other things', sub: 'And 2 Claude Code sessions', legend: [['#FF5FA2', '3 led'], ['#FFBE16', '1 on call']] },
    found: [
      { time: '16:15', fam: 'leadership', title: 'Challenged the retry default', origin: 'self' }, { time: '16:14', fam: 'delivery', title: 'Merged: spool drain batching', origin: 'self' },
      { time: '16:13', fam: 'leadership', title: 'Mentored on the ledger model', origin: 'collected' }, { time: '16:12', fam: 'review', title: 'Reviewed: collector backoff', origin: 'self' },
      { time: '16:11', fam: 'review', title: 'Reviewed: proof export fix', origin: 'self' }] },
  { name: 'Fewer than usual', world: { bg: '#BFE3CF', ink: '#0B2418' }, kicker: 'Thursday 29 Oct, first activity 10:02', headline: 'Fewer items logged so far.',
    sentence: '2 items, and usually 5 to 7 by now. Long-running work does not show here, including 1 Claude Code session.', pose: 'mug',
    series: [...SERIES.slice(0, 20), 5.4, 2], today: 2, ceiling: 11, usual: [5, 7], legend: 'Usual day: 6 to 8. Usual by 15:10: 5 to 7. Hollow dots were outside the usual.',
    plan: { done: 2, of: 5, tasks: plan, action: 'Wrap up' },
    delivery: { n: 1, unit: 'PR', sub: 'Merged pull requests today', blocks: 1, fam: '#22C98A' }, reviews: { n: 1, unit: 'review', blocks: 1 },
    length: { h: 5, m: 8, from: 'From 10:02', fill: 0.5 }, beyond: { n: '-', sub: 'And 1 Claude Code session', legend: [] },
    found: [
      { time: '11:42', fam: 'delivery', title: 'Merged: retry budget for capture path', origin: 'collected' }, { time: '10:48', fam: 'claude', title: 'Claude Code session, 42 min', origin: 'observed' },
      { time: '10:14', fam: 'review', title: 'Reviewed: rate limiter round 2', origin: 'collected' }] },
  { name: 'Morning', world: { bg: '#FFD95A', ink: '#1E1600' }, kicker: 'Thursday 29 Oct, first activity 09:12', headline: 'Thursday is wide open.',
    sentence: '2 tasks carried from yesterday. Pick what matters and the rest gets logged for you.', pose: 'stretch',
    series: SERIES.slice(0, 20), today: -1, ceiling: 11, usual: [6, 8], legend: 'Usual day: 6 to 8. Usual by 09:12: 0 to 1. Hollow dots were outside the usual.', morning: true,
    plan: { done: 0, of: 0, carried: true, tasks: [{ t: 'Update the on-call runbook', s: 'open', note: 'Carried' }, { t: 'Draft webhook replay prototype', ticket: 'SELF-114', s: 'open', note: 'Carried' }] },
    found: [] },
];
