// Today states for the 680 and compact layouts, ported from Sources/CadenceUI/Window/Today (TodaySpecimen, TodayInput,
// TodayBandModel) and CadenceCore DayStory. Invented sample data: an ACME team on Thursday 29 October 2026.
import type { PoseName } from '../../tempo/Tempo';

export type Status = 'done' | 'open' | 'slipped';
export type Task = { t: string; ticket?: string; s: Status; note?: string };
export type Fam = 'delivery' | 'review' | 'initiative' | 'ownership' | 'leadership' | 'ai';
export type Kind = 'prMerged' | 'review' | 'ai' | 'led' | 'incident' | 'mentor' | 'challenge';
export type Entry = { time: string; fam: Fam; kind: Kind; title: string; origin: 'collected' | 'observed' | 'self'; late?: boolean };
export type World = { name: string; bg: string; a: string; b: string; ink: string };

const W = (name: string, bg: string, a: string, b: string, ink: string): World => ({ name, bg, a, b, ink });
export const WORLDS: Record<string, World> = {
  lilac: W('lilac', '#D9CCFF', '#C3B0FB', '#AE97F2', '#1A1033'), butter: W('butter', '#FFD95A', '#F7BD1F', '#EBA80B', '#1E1600'),
  coral: W('coral', '#FF9A6B', '#FF8250', '#F56C38', '#25100A'), sage: W('sage', '#BFE3CF', '#A0D2B7', '#86C2A1', '#0B2418'),
  mint: W('mint', '#7FDDB1', '#5FCD99', '#45BC84', '#04241A'), rose: W('rose', '#FFB3A8', '#FF978A', '#F5806F', '#2A0D08'),
  forest: W('forest', '#0F3F3A', '#1C6459', '#26796C', '#FFFFFF'), plum: W('plum', '#4B2A66', '#62397F', '#75478F', '#FFFFFF'),
  teal: W('teal', '#0F5F6B', '#177585', '#1F8797', '#FFFFFF'), sky: W('sky', '#A9D3F5', '#90C3EE', '#7AB4E6', '#06202F'),
  stone: W('stone', '#D6D7DE', '#C3C5CE', '#B1B3BE', '#16171C'), ink: W('ink', '#26262E', '#35353F', '#43434E', '#FFFFFF'),
};
const darken = (hex: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.84).toString(16).padStart(2, '0')).join('').toUpperCase();
export const worldFor = (w: World, dark: boolean): World => (dark && w.ink !== '#FFFFFF' ? { ...w, bg: darken(w.bg), a: darken(w.a), b: darken(w.b) } : w);

// ---------- rhythm (UsualRange, TodaySpecimen.history / byNow)
const HISTORY: [number, number][] = [[1, 5], [2, 7], [5, 6], [6, 8], [7, 7], [8, 4], [9, 8], [12, 6], [13, 9], [14, 5], [15, 7], [16, 8], [19, 9], [20, 6], [21, 5], [22, 8], [23, 7], [26, 5], [27, 7], [28, 8]];
const roundAway = (v: number) => (v < 0 ? -Math.round(-v) : Math.round(v));
function pct(sorted: number[], p: number) {
  const rank = (sorted.length - 1) * p, lo = Math.floor(rank), hi = Math.min(lo + 1, sorted.length - 1);
  return roundAway(sorted[lo] + (sorted[hi] - sorted[lo]) * (rank - lo));
}
export type Usual = { low: number; median: number; high: number };
export function usualOf(values: number[]): Usual | null {
  const r = values.slice(-20).sort((a, b) => a - b);
  return r.length < 10 ? null : { low: pct(r, 0.25), median: pct(r, 0.5), high: pct(r, 0.75) };
}
export function byNow(at: string): Usual {
  const [h, m] = at.split(':').map(Number), hours = h + m / 60;
  const el = Math.min(1, Math.max(0, (hours - 9.5) / 8)), share = 1 - Math.pow(1 - el, 1.5);
  const u = usualOf(HISTORY.map((x) => x[1]))!, sc = (n: number) => roundAway(n * share);
  return { low: sc(u.low), median: sc(u.median), high: Math.max(1, sc(u.high)) };
}
export const history = () => {
  const vals: number[] = [];
  return HISTORY.map(([d, items]) => { const usual = usualOf(vals); vals.push(items); return { day: d, items, usual }; });
};
export const usualToday = () => usualOf(HISTORY.map((x) => x[1]))!;

// ---------- the example day
const T = (t: string, s: Status, ticket?: string, note?: string): Task => ({ t, s, ticket, note });
export const tasks = (): Task[] => [
  T('Ship retry budget for capture path', 'done', 'ACME-482913'), T('Review settlement batching RFC', 'done'),
  T('Draft webhook replay prototype', 'slipped', 'SELF-114', 'Reprioritised'), T('Update the on-call runbook', 'open'), T('Prepare design review notes', 'open'),
];
const FAMOF: Record<Kind, Fam> = { prMerged: 'delivery', review: 'review', ai: 'ai', led: 'leadership', incident: 'ownership', mentor: 'leadership', challenge: 'leadership' };
const E = (time: string, kind: Kind, title: string, origin: Entry['origin']): Entry => ({ time, kind, fam: FAMOF[kind], title, origin });
export const found = (): Entry[] => [
  E('10:14', 'review', 'Reviewed: rate limiter round 2', 'collected'), E('10:48', 'ai', 'Claude Code session, 42 min', 'observed'),
  E('11:42', 'prMerged', 'Merged: retry budget for capture path', 'collected'), E('12:20', 'led', 'Led the settlement design review', 'self'),
  E('14:05', 'review', 'Reviewed: ledger test clock fix', 'collected'), E('15:12', 'prMerged', 'Merged: ledger test clock fix', 'collected'),
  E('15:50', 'incident', 'Handled the webhook retry alert', 'self'), E('16:20', 'review', 'Reviewed settlement batching RFC', 'collected'),
  E('16:44', 'ai', 'Claude Code session, 31 min', 'observed'),
];
const extra = (): Entry[] => ([['prMerged', 'Merged: rate limiter tuning'], ['review', 'Reviewed: proof export fix'], ['review', 'Reviewed: collector backoff'],
  ['mentor', 'Mentored on the ledger model'], ['prMerged', 'Merged: spool drain batching'], ['challenge', 'Challenged the retry default']] as [Kind, string][])
  .map(([k, t], i) => E(`16:1${i}`, k, t, i % 3 === 0 ? 'collected' : 'self'));
const reopened = (t: Task): Task => ({ ...t, s: 'open', note: undefined });
const settled = () => tasks().map((t) => (t.s === 'open' ? { ...t, s: 'done' as Status } : t));

export type Spec = {
  key: string; state: string; at: string; start: string | null; end?: string; tasks: Task[]; found: Entry[]; carried: Task[];
  sealedAt?: string; late?: number; reminder?: string; previous?: { day: string; grace: boolean; before: number; planned: number; done: number; items: number };
  onCall?: boolean; paused?: boolean; behind?: { source: string; last: string }; dayOff?: 'leave' | 'sick' | 'holiday' | 'weekend';
  week?: [number, number] | null; storeProblem?: boolean; firstRun?: boolean; importing?: { label: string; done: number; total: number }; counted: number;
};
const mk = (key: string, state: string, at: string, start: string | null, o: Partial<Spec> = {}): Spec =>
  ({ key, state, at, start, tasks: [], found: [], carried: [], counted: 20, ...o });

export const SPECS: Spec[] = [
  mk('in-rhythm', 'inRhythm', '16:48', '09:41', { tasks: tasks(), found: found() }),
  mk('more-than-usual', 'moreThanUsual', '16:48', '09:12', { tasks: tasks(), found: [...found(), ...extra()] }),
  mk('fewer-than-usual', 'fewerThanUsual', '15:10', '10:02', { tasks: tasks().map((t, i) => (i > 1 ? reopened(t) : t)), found: found().slice(0, 3) }),
  mk('morning', 'morning', '09:12', null, { carried: [T('Update the on-call runbook', 'open'), T('Draft webhook replay prototype', 'open', 'SELF-114')] }),
  mk('planned', 'planned', '09:30', null, { tasks: tasks().map(reopened) }),
  mk('plan-settled', 'planSettled', '16:30', '09:41', { tasks: settled(), found: found() }),
  mk('wrap-up-due', 'wrapUpDue', '17:32', '09:41', { tasks: tasks(), found: found(), reminder: '17:30' }),
  mk('sealed', 'sealed', '18:14', '09:41', { tasks: settled(), found: [...found(), { ...E('17:30', 'prMerged', 'Merged: rate limiter tuning', 'collected') }], end: '18:12', sealedAt: '18:12' }),
  mk('edited-after-wrap-up', 'editedAfterWrapUp', '16:48', '09:41', { tasks: tasks(), found: found(), sealedAt: '16:48', late: 1 }),
  mk('yesterday-still-open', 'yesterdayOpen', '09:08', null, { previous: { day: 'Wednesday', grace: true, before: 18, planned: 0, done: 0, items: 0 } }),
  mk('closed-unsealed', 'closedUnsealed', '09:08', null, { previous: { day: 'Wednesday', grace: false, before: 3, planned: 0, done: 0, items: 0 } }),
  mk('on-call', 'onCall', '14:22', '08:30', { tasks: tasks().slice(0, 3).map((t, i) => (i === 2 ? reopened(t) : t)), found: found().slice(0, 7), onCall: true }),
  mk('on-leave', 'leave', '11:00', null, { dayOff: 'leave', week: [3, 3] }),
  mk('sick', 'sick', '11:00', '09:41', { dayOff: 'sick', week: null }),
  mk('holiday', 'holiday', '11:00', '09:41', { dayOff: 'holiday', week: null }),
  mk('weekend', 'weekend', '11:00', '09:41', { dayOff: 'weekend', week: null }),
  mk('capture-paused', 'paused', '13:05', '09:41', { tasks: tasks().slice(0, 4), found: found().slice(0, 5), paused: true }),
  mk('a-source-is-behind', 'sourceBehind', '16:48', '09:41', { tasks: tasks(), found: found().slice(0, 7), behind: { source: 'GitHub', last: '13:40' } }),
  mk('store-problem', 'storeProblem', '10:20', null, { storeProblem: true }),
  mk('nothing-logged', 'nothingLogged', '17:32', null, { reminder: '17:30' }),
  mk('first-run', 'firstRun', '09:41', '09:41', { firstRun: true, counted: 0 }),
  mk('first-sync', 'firstSync', '16:48', '09:41', { tasks: tasks(), found: found(), importing: { label: 'October', done: 12, total: 20 }, counted: 0 }),
  mk('learning', 'learning', '16:48', '09:41', { tasks: tasks(), found: found(), counted: 6 }),
];

// ---------- derived
const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;
const WEEKDAY = 'Thursday';
const LEARN = 10;
export const itemsOf = (s: Spec) => s.found.filter((e) => e.fam !== 'ai').length;
const WORLD_OF: Record<string, string> = { firstRun: 'lilac', firstSync: 'lilac', learning: 'lilac', morning: 'butter', planned: 'butter', inRhythm: 'coral', moreThanUsual: 'coral', fewerThanUsual: 'sage', weekend: 'sage', planSettled: 'mint', wrapUpDue: 'rose', sealed: 'forest', editedAfterWrapUp: 'forest', yesterdayOpen: 'plum', closedUnsealed: 'plum', onCall: 'teal', leave: 'sky', sick: 'sky', holiday: 'sky', paused: 'stone', sourceBehind: 'stone', nothingLogged: 'stone', storeProblem: 'ink' };
const POSE_OF: Record<string, PoseName> = { firstRun: 'hello', firstSync: 'sync', learning: 'learn', morning: 'stretch', planned: 'clipboard', inRhythm: 'walk', moreThanUsual: 'brisk', fewerThanUsual: 'mug', planSettled: 'tada', wrapUpDue: 'bell', sealed: 'sleep', editedAfterWrapUp: 'peek', yesterdayOpen: 'lookback', onCall: 'headset', leave: 'lounge', sick: 'sick', holiday: 'party', weekend: 'read', paused: 'meditate', sourceBehind: 'lookout', nothingLogged: 'shrug', closedUnsealed: 'scratch', storeProblem: 'worried' };

export function derive(s: Spec) {
  const planned = s.tasks.length, resolved = s.tasks.filter((t) => t.s !== 'open').length, done = s.tasks.filter((t) => t.s === 'done').length;
  const items = itemsOf(s), ai = s.found.filter((e) => e.fam === 'ai').length;
  const range = byNow(s.at), u = usualToday();
  const open = Math.max(0, planned - resolved);
  const stillOpen = planned === 0 ? null : open === 0 ? 'Your plan is settled.' : `${plural(open, 'planned task')} ${open === 1 ? 'is' : 'are'} still open.`;
  const usualTxt = `usually ${range.low} to ${range.high} by now`;
  const j = (...p: (string | null | undefined)[]) => p.filter(Boolean).join(' ');
  const itemsTxt = plural(items, 'item');
  let headline = '', sentence = '';
  switch (s.state) {
    case 'storeProblem': headline = 'I cannot read your log.'; sentence = 'Your data is still on disk and nothing has been changed. Here is what to try.'; break;
    case 'paused': headline = 'Capture is paused.'; sentence = 'Presence and collectors are off until you resume. Anything you log by hand still counts.'; break;
    case 'sealed': headline = planned > 0 ? 'Plan settled, day closed.' : 'Day closed.'; sentence = `Sealed at ${s.sealedAt}. Everything is accounted for.`; break;
    case 'editedAfterWrapUp': { const one = s.late === 1; headline = `Sealed, with ${one ? 'one late addition' : s.late + ' late additions'}.`; sentence = `${one ? 'One item arrived' : s.late + ' items arrived'} after your wrap-up. ${one ? 'It is marked as late' : 'They are marked as late'}, and your sealed numbers do not change.`; break; }
    case 'yesterdayOpen': headline = `${s.previous!.day} is still open.`; sentence = 'You can wrap it up today, until 23:59. It will be marked as sealed the next morning.'; break;
    case 'closedUnsealed': { const b = s.previous!.before; headline = `${s.previous!.day} closed unsealed.`; sentence = j('That is all it means: its entries are kept, and it is marked as not sealed.', b > 0 ? `${plural(b, 'day')} ${b === 1 ? 'was' : 'were'} sealed before it, and that record stands.` : null); break; }
    case 'leave': headline = 'You are on leave.'; sentence = 'Nothing is expected today.'; break;
    case 'sick': headline = 'You are off sick.'; sentence = 'Nothing is expected today. Rest up.'; break;
    case 'holiday': headline = 'It is a holiday.'; sentence = 'Nothing is expected today.'; break;
    case 'weekend': headline = 'It is the weekend.'; sentence = 'Anything you log shows as a small mark, and it never counts toward your workdays.'; break;
    case 'firstRun': headline = 'Hello. I keep time for your work.'; sentence = 'Your work log lives on this Mac. A few steps and we are ready.'; break;
    case 'firstSync': { const i = s.importing!; headline = 'Your history is coming in.'; sentence = `Importing ${i.label}: ${i.done} of ${plural(i.total, 'workday')} so far, each marked as backfilled. You can use Cadence while this runs.`; break; }
    case 'learning': headline = 'Still learning your rhythm.'; sentence = `${s.counted === 0 ? 'No workdays logged yet.' : plural(s.counted, 'workday') + ' logged so far.'} After ${LEARN}, you will see your usual range.`; break;
    case 'sourceBehind': { const b = s.behind!; headline = `${b.source} is behind.`; sentence = `${itemsTxt} so far. Last synced at ${b.last}, so this count may be low.`; break; }
    case 'onCall': headline = 'On call today.'; sentence = `Incidents get logged as they happen. ${itemsTxt} so far, and your plan can wait if it needs to.`; break;
    case 'wrapUpDue': headline = 'Time to wrap up.'; sentence = j(`It is past your ${s.reminder} reminder.`, stillOpen, 'It takes under a minute.'); break;
    case 'nothingLogged': headline = 'Nothing logged today.'; sentence = 'That can be true, or a source may be off. You can seal it as it is, or mark today as not working.'; break;
    case 'planSettled': headline = 'Your plan is settled.'; sentence = 'Everything you planned is done or moved. Wrap up whenever you are ready.'; break;
    case 'morning': headline = `${WEEKDAY} is wide open.`; sentence = j(s.carried.length > 0 ? `${plural(s.carried.length, 'task')} carried from yesterday.` : null, 'Pick what matters and the rest gets logged for you.'); break;
    case 'planned': headline = 'Your plan is set.'; sentence = `${plural(planned, 'task')} for today, and nothing logged yet. Merges, reviews and sessions appear as they happen.`; break;
    case 'inRhythm': headline = 'Right in your rhythm.'; sentence = j(`${itemsTxt} logged, about your usual for now.`, stillOpen); break;
    case 'moreThanUsual': headline = 'More logged than usual.'; sentence = j(`${itemsTxt} so far, and ${usualTxt}. That is a count, not a verdict.`, stillOpen); break;
    case 'fewerThanUsual': headline = 'Fewer items logged so far.'; sentence = `${itemsTxt}, and ${usualTxt}. Long-running work does not show here${ai > 0 ? `, including ${plural(ai, 'Claude Code session')}` : ''}.`; break;
  }
  const layout = s.storeProblem ? 'fail' : s.firstRun ? 'firstRun' : s.dayOff ? 'dayOff' : s.tasks.length === 0 && s.found.length === 0 ? 'unplanned' : 'full';
  const hasBand = !['learning', 'firstSync', 'firstRun', 'nothingLogged', 'storeProblem', 'leave', 'sick', 'holiday', 'weekend'].includes(s.state);
  const chart: 'band' | 'learn' | 'none' = s.state === 'learning' || s.state === 'firstSync' ? 'learn' : hasBand ? 'band' : 'none';
  const kicker = [`${WEEKDAY} 29 Oct`, s.start ? `first activity ${s.start}` : '', s.onCall ? 'on call' : ''].filter(Boolean).join(', ');
  const world = WORLDS[WORLD_OF[s.state]];
  // Tempo: pose, then the day's numbers adapt it (TempoSpec.compose)
  let pose = POSE_OF[s.state];
  const hour = Number(s.at.split(':')[0]);
  if (s.state === 'morning' && hour >= 11) pose = 'ponder';
  if (s.state === 'fewerThanUsual' && hour >= 18) pose = 'lantern';
  const keeps = ['leave', 'sick', 'holiday', 'weekend', 'storeProblem', 'planSettled', 'sealed', 'editedAfterWrapUp'].includes(s.state);
  if (planned > 0 && resolved >= planned && !s.sealedAt && !keeps) pose = 'tada';
  let level: number | undefined;
  if (s.sealedAt) level = 1; else if (planned > 0) level = Math.min(1, resolved / planned); else if (s.state === 'firstSync' && s.importing) level = s.importing.total > 0 ? s.importing.done / s.importing.total : 0;
  let surface: string | undefined;
  if (['walk', 'brisk', 'mug', 'lantern'].includes(pose)) {
    const over = items - range.high, under = range.low - items;
    surface = over > 0 ? 'choppy' : under > 0 ? 'calm' : 'wave';
    if (pose === 'walk' && over > 0) pose = 'brisk';
    if (pose === 'brisk' && over <= 0) pose = 'walk';
  }
  const actions: { title: string; quiet: boolean }[] = (() => {
    if (layout === 'fail' || layout === 'firstRun' || layout === 'dayOff') return [];
    if (s.sealedAt) return [{ title: "See last week's recap", quiet: true }];
    if (planned > 0) return [{ title: 'Wrap up', quiet: false }];
    if (s.state === 'nothingLogged') return [{ title: 'Not working today', quiet: true }, { title: 'Seal as empty', quiet: false }];
    if (s.state === 'yesterdayOpen') return [{ title: 'Plan today', quiet: true }];
    return [{ title: 'Plan your day', quiet: false }];
  })();
  return { planned, resolved, done, items, ai, range, usual: u, headline, sentence, layout, chart, kicker, world, pose, level, surface, actions, open };
}
export { plural };
