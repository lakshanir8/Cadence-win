// The 23 Today day states as values. Ported from Sources/CadenceCore/Day/DayStory.swift (state order and words),
// Sources/CadenceUI/Window/Today/TodayInput.swift (layout, metrics, actions) and TodaySpecimen.swift / TodayTests.swift
// (the example day). Every name, ticket and number is example data, as in the original.
import { POSES, type PoseName } from '../../tempo/Tempo';
import { GESTURES } from '../../tempo/gestures';

export type Family = 'delivery' | 'review' | 'initiative' | 'ownership' | 'leadership' | 'ai';
export type Origin = 'collected' | 'observed' | 'self';
export type Status = 'done' | 'open' | 'slipped';
export interface Task { id: number; title: string; ticket?: string; status: Status; reason?: string }
export interface Entry { time: string; family: Family; title: string; origin: Origin; kind: 'merged' | 'review' | 'other'; late?: boolean }
export interface Range { low: number; median: number; high: number }
export interface World { name: string; bg: string; a: string; b: string; ink: string }
export interface Part { n: string; unit?: string }
export interface Metric {
  label: string; sentence: string; value: Part[]; comparison: string;
  pic: { kind: 'blocks'; family: Family; n: number } | { kind: 'span'; share: number | null } | { kind: 'legend'; items: { family: Family; text: string }[] };
  rows: boolean;
}
export type Action = 'planYourDay' | 'planToday' | 'wrapUp' | 'wrapUpYesterday' | 'seeRecap' | 'notWorking' | 'sealEmpty';
export interface Band {
  items: number[]; usuals: (Range | null)[]; usual: Range; byNow: Range; today: number | null; stale: boolean; clock: string; legend: string; first: string; last: string;
}
export type Chart = { kind: 'band'; band: Band } | { kind: 'learning'; done: number; of: number; caption: string } | { kind: 'none' };
export type Layout = 'firstRun' | 'storeProblem' | 'dayOff' | 'unplanned' | 'full';

export interface Model {
  key: string; name: string; state: string; world: World; pose: PoseName; kicker: string; headline: string; sentence: string;
  checkSources: boolean; stars: boolean; reopen: boolean; chart: Chart; layout: Layout;
  plan: Task[]; carried: Task[]; found: Entry[]; late: boolean;
  planSentence: string; planValue: string; metrics: Metric[]; weekValue: Part[]; actions: Action[];
  yesterday?: { name: string; line: string; detail: string }; unplannedTitle: string; logPlaceholder: string; sealed: boolean;
  tempo: { pose: PoseName; level: number; period: number; surface?: string; bubbles: number };
  failure?: { label: string; title: string; body: string; primary: string; secondary: string };
}

const W = (name: string, bg: string, a: string, b: string, ink: string): World => ({ name, bg, a, b, ink });
const WORLD = {
  lilac: W('lilac', '#D9CCFF', '#C3B0FB', '#AE97F2', '#1A1033'), butter: W('butter', '#FFD95A', '#F7BD1F', '#EBA80B', '#1E1600'),
  coral: W('coral', '#FF9A6B', '#FF8250', '#F56C38', '#25100A'), sage: W('sage', '#BFE3CF', '#A0D2B7', '#86C2A1', '#0B2418'),
  mint: W('mint', '#7FDDB1', '#5FCD99', '#45BC84', '#04241A'), rose: W('rose', '#FFB3A8', '#FF978A', '#F5806F', '#2A0D08'),
  forest: W('forest', '#0F3F3A', '#1C6459', '#26796C', '#FFFFFF'), plum: W('plum', '#4B2A66', '#62397F', '#75478F', '#FFFFFF'),
  teal: W('teal', '#0F5F6B', '#177585', '#1F8797', '#FFFFFF'), sky: W('sky', '#A9D3F5', '#90C3EE', '#7AB4E6', '#06202F'),
  stone: W('stone', '#D6D7DE', '#C3C5CE', '#B1B3BE', '#16171C'), ink: W('ink', '#26262E', '#35353F', '#43434E', '#FFFFFF'),
};

// --- the example day -------------------------------------------------------------------------------------------
const HISTORY: [number, number][] = [[1, 5], [2, 7], [5, 6], [6, 8], [7, 7], [8, 4], [9, 8], [12, 6], [13, 9], [14, 5], [15, 7], [16, 8], [19, 9], [20, 6], [21, 5], [22, 8], [23, 7], [26, 5], [27, 7], [28, 8]];
const mins = (c: string) => { const [h, m] = c.split(':').map(Number); return h * 60 + m; };

// UsualRange.of: the 25th, 50th and 75th percentile of the last 20 values, rounded half away from zero. Nil under 10.
function usualOf(values: number[]): Range | null {
  const r = values.slice(-20).sort((a, b) => a - b);
  if (r.length < 10) return null;
  const pct = (p: number) => { const rank = (r.length - 1) * p, lo = Math.floor(rank), hi = Math.min(lo + 1, r.length - 1); return Math.round(r[lo] + (r[hi] - r[lo]) * (rank - lo)); };
  return { low: pct(0.25), median: pct(0.5), high: pct(0.75) };
}
function byNow(clock: string): Range {
  const hours = mins(clock) / 60, elapsed = Math.min(1, Math.max(0, (hours - 9.5) / 8)), share = 1 - Math.pow(1 - elapsed, 1.5);
  const u = usualOf(HISTORY.map((h) => h[1]))!, sc = (n: number) => Math.round(n * share);
  return { low: sc(u.low), median: sc(u.median), high: Math.max(1, sc(u.high)) };
}

const task = (id: number, title: string, status: Status = 'open', ticket?: string, reason?: string): Task => ({ id, title, ticket, status, reason });
const tasks = (): Task[] => [
  task(1, 'Ship retry budget for capture path', 'done', 'ACME-482913'), task(2, 'Review settlement batching RFC', 'done'),
  task(3, 'Draft webhook replay prototype', 'slipped', 'SELF-114', 'Reprioritised'), task(4, 'Update the on-call runbook'), task(5, 'Prepare design review notes'),
];
const reopened = (t: Task): Task => ({ ...t, status: 'open', reason: undefined });
const settled = (ts: Task[]) => ts.map((t) => (t.status === 'open' ? { ...t, status: 'done' as Status } : t));
const E = (time: string, family: Family, title: string, origin: Origin, kind: Entry['kind'] = 'other'): Entry => ({ time, family, title, origin, kind });
const found = (): Entry[] => [
  E('10:14', 'review', 'Reviewed: rate limiter round 2', 'collected', 'review'), E('10:48', 'ai', 'Claude Code session, 42 min', 'observed'),
  E('11:42', 'delivery', 'Merged: retry budget for capture path', 'collected', 'merged'), E('12:20', 'leadership', 'Led the settlement design review', 'self'),
  E('14:05', 'review', 'Reviewed: ledger test clock fix', 'collected', 'review'), E('15:12', 'delivery', 'Merged: ledger test clock fix', 'collected', 'merged'),
  E('15:50', 'ownership', 'Handled the webhook retry alert', 'self'), E('16:20', 'review', 'Reviewed settlement batching RFC', 'collected', 'review'),
  E('16:44', 'ai', 'Claude Code session, 31 min', 'observed'),
];
const extra = (): Entry[] => [
  E('16:10', 'delivery', 'Merged: rate limiter tuning', 'collected', 'merged'), E('16:11', 'review', 'Reviewed: proof export fix', 'self', 'review'),
  E('16:12', 'review', 'Reviewed: collector backoff', 'self', 'review'), E('16:13', 'leadership', 'Mentored on the ledger model', 'collected'),
  E('16:14', 'delivery', 'Merged: spool drain batching', 'self', 'merged'), E('16:15', 'leadership', 'Challenged the retry default', 'self'),
];

// --- the input of one state ------------------------------------------------------------------------------------
interface In {
  name: string; now: string; start?: string; end?: string; tasks: Task[]; carried?: Task[]; found: Entry[]; items: number; usualByNow?: Range;
  counted?: number; paused?: boolean; sealedAt?: string; late?: number; previous?: { graceOpen: boolean; sealedBefore: number; planned: number; done: number; items: number };
  dayOff?: 'leave' | 'sick' | 'holiday' | 'weekend'; firstRun?: boolean; importing?: { label: string; done: number; total: number };
  behind?: { source: string; lastSync: string }; onCall?: boolean; wrapUp?: string; storeProblem?: boolean; week?: [number, number];
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;
const WEEKDAY = 'Thursday';

function stateOf(d: In, planned: number, resolved: number): string {
  if (d.storeProblem) return 'store_problem';
  if (d.paused) return 'paused';
  if (d.sealedAt) return (d.late ?? 0) > 0 ? 'edited_after_wrap_up' : 'sealed';
  if (d.previous) return d.previous.graceOpen ? 'yesterday_open' : 'closed_unsealed';
  if (d.dayOff) return d.dayOff;
  if (d.firstRun) return 'first_run';
  if (d.importing) return 'first_sync';
  if ((d.counted ?? 0) < 10) return 'learning';
  if (d.behind) return 'source_behind';
  if (d.onCall) return 'on_call';
  if (d.wrapUp) return planned > 0 || d.items > 0 ? 'wrap_up_due' : 'nothing_logged';
  if (planned > 0 && resolved >= planned) return 'plan_settled';
  if (d.items === 0) return planned > 0 ? 'planned' : 'morning';
  const u = d.usualByNow;
  if (!u) return 'in_rhythm';
  if (d.items > u.high) return 'more_than_usual';
  if (d.items < u.low) return 'fewer_than_usual';
  return 'in_rhythm';
}

const POSE: Record<string, PoseName> = {
  first_run: 'hello', first_sync: 'sync', learning: 'learn', morning: 'stretch', planned: 'clipboard', in_rhythm: 'walk', more_than_usual: 'brisk',
  fewer_than_usual: 'mug', plan_settled: 'tada', wrap_up_due: 'bell', sealed: 'sleep', edited_after_wrap_up: 'peek', yesterday_open: 'lookback',
  on_call: 'headset', leave: 'lounge', sick: 'sick', holiday: 'party', weekend: 'read', paused: 'meditate', source_behind: 'lookout',
  nothing_logged: 'shrug', closed_unsealed: 'scratch', store_problem: 'worried',
};
const WORLD_OF: Record<string, World> = {
  first_run: WORLD.lilac, first_sync: WORLD.lilac, learning: WORLD.lilac, morning: WORLD.butter, planned: WORLD.butter, in_rhythm: WORLD.coral,
  more_than_usual: WORLD.coral, fewer_than_usual: WORLD.sage, weekend: WORLD.sage, plan_settled: WORLD.mint, wrap_up_due: WORLD.rose,
  sealed: WORLD.forest, edited_after_wrap_up: WORLD.forest, yesterday_open: WORLD.plum, closed_unsealed: WORLD.plum, on_call: WORLD.teal,
  leave: WORLD.sky, sick: WORLD.sky, holiday: WORLD.sky, paused: WORLD.stone, source_behind: WORLD.stone, nothing_logged: WORLD.stone, store_problem: WORLD.ink,
};

// TempoSpec.compose: the water is plan progress, walkers keep the pace of the count against usual by now.
const KEEPS = new Set(['leave', 'sick', 'holiday', 'weekend', 'store_problem', 'plan_settled', 'sealed', 'edited_after_wrap_up']);
function composeTempo(state: string, d: In, planned: number, resolved: number, items: number, bn: Range): Model['tempo'] {
  const hour = Number((d.now || '12:00').split(':')[0]);
  let name: PoseName = POSE[state];
  if (state === 'morning' && hour >= 11) name = 'ponder';
  if (state === 'fewer_than_usual' && hour >= 18) name = 'lantern';
  if (planned > 0 && resolved >= planned && !d.sealedAt && !KEEPS.has(state)) name = 'tada';
  let level = POSES[name].level;
  if (d.sealedAt) level = 1;
  else if (planned > 0) level = Math.min(1, Math.max(0, resolved) / planned);
  else if (state === 'first_sync' && d.importing) level = d.importing.total > 0 ? Math.min(1, Math.max(0, d.importing.done / d.importing.total)) : 0;
  let period = GESTURES[name]?.period ?? 800, surface: string | undefined, bubbles = POSES[name].surface === 'choppy' ? 2 : 0;
  if (['walk', 'brisk', 'mug', 'lantern'].includes(name)) {
    const over = items - bn.high, under = bn.low - items;
    period = over > 0 ? Math.max(340, 480 - over * 30) : under > 0 ? Math.min(1600, 1100 + under * 80) : 650 + (hour - 12) * 10;
    surface = over > 0 ? 'choppy' : under > 0 ? 'calm' : 'wave';
    bubbles = over > 0 ? Math.min(3, over) : 0;
    if (name === 'walk' && over > 0) name = 'brisk';
    if (name === 'brisk' && over <= 0) name = 'walk';
  }
  return { pose: name, level, period, surface, bubbles };
}

function build(d: In): Model {
  const planned = d.tasks.length, resolved = d.tasks.filter((t) => t.status !== 'open').length, done = d.tasks.filter((t) => t.status === 'done').length;
  const state = stateOf(d, planned, resolved);
  const items = d.items, itemsS = count(items, 'item');
  const open = Math.max(0, planned - resolved);
  const stillOpen = planned === 0 ? null : open === 0 ? 'Your plan is settled.' : `${count(open, 'planned task')} ${open === 1 ? 'is' : 'are'} still open.`;
  const u = d.usualByNow;
  const usual = u ? `usually ${u.low} to ${u.high} by now` : '';
  const join = (...p: (string | null | undefined)[]) => p.filter(Boolean).join(' ');
  const prevName = 'Wednesday';
  let headline = '', sentence = '';
  switch (state) {
    case 'store_problem': headline = 'I cannot read your log.'; sentence = 'Your data is still on disk and nothing has been changed. Here is what to try.'; break;
    case 'paused': headline = 'Capture is paused.'; sentence = 'Presence and collectors are off until you resume. Anything you log by hand still counts.'; break;
    case 'sealed': headline = planned > 0 ? 'Plan settled, day closed.' : 'Day closed.'; sentence = `Sealed at ${d.sealedAt}. Everything is accounted for.`; break;
    case 'edited_after_wrap_up': {
      const one = d.late === 1;
      headline = `Sealed, with ${one ? 'one late addition' : `${d.late} late additions`}.`;
      sentence = `${one ? 'One item arrived' : `${d.late} items arrived`} after your wrap-up. ${one ? 'It is marked as late' : 'They are marked as late'}, and your sealed numbers do not change.`; break;
    }
    case 'yesterday_open': headline = `${prevName} is still open.`; sentence = 'You can wrap it up today, until 23:59. It will be marked as sealed the next morning.'; break;
    case 'closed_unsealed': {
      const b = d.previous!.sealedBefore;
      headline = `${prevName} closed unsealed.`;
      sentence = join('That is all it means: its entries are kept, and it is marked as not sealed.', b > 0 ? `${count(b, 'day')} ${b === 1 ? 'was' : 'were'} sealed before it, and that record stands.` : null); break;
    }
    case 'leave': headline = 'You are on leave.'; sentence = 'Nothing is expected today.'; break;
    case 'sick': headline = 'You are off sick.'; sentence = 'Nothing is expected today. Rest up.'; break;
    case 'holiday': headline = 'It is a holiday.'; sentence = 'Nothing is expected today.'; break;
    case 'weekend': headline = 'It is the weekend.'; sentence = 'Anything you log shows as a small mark, and it never counts toward your workdays.'; break;
    case 'first_run': headline = 'Hello. I keep time for your work.'; sentence = 'Your work log lives on this Mac. A few steps and we are ready.'; break;
    case 'first_sync': {
      const i = d.importing!;
      headline = 'Your history is coming in.';
      sentence = `Importing ${i.label}: ${i.done} of ${count(i.total, 'workday')} so far, each marked as backfilled. You can use Cadence while this runs.`; break;
    }
    case 'learning': {
      const c = d.counted ?? 0;
      headline = 'Still learning your rhythm.';
      sentence = `${c === 0 ? 'No workdays logged yet.' : `${count(c, 'workday')} logged so far.`} After 10, you will see your usual range.`; break;
    }
    case 'source_behind': headline = `${d.behind!.source} is behind.`; sentence = `${itemsS} so far. Last synced at ${d.behind!.lastSync}, so this count may be low.`; break;
    case 'on_call': headline = 'On call today.'; sentence = `Incidents get logged as they happen. ${itemsS} so far, and your plan can wait if it needs to.`; break;
    case 'wrap_up_due': headline = 'Time to wrap up.'; sentence = join(`It is past your ${d.wrapUp} reminder.`, stillOpen, 'It takes under a minute.'); break;
    case 'nothing_logged': headline = 'Nothing logged today.'; sentence = 'That can be true, or a source may be off. You can seal it as it is, or mark today as not working.'; break;
    case 'plan_settled': headline = 'Your plan is settled.'; sentence = 'Everything you planned is done or moved. Wrap up whenever you are ready.'; break;
    case 'morning': {
      const c = d.carried?.length ?? 0;
      headline = `${WEEKDAY} is wide open.`; sentence = join(c > 0 ? `${count(c, 'task')} carried from yesterday.` : null, 'Pick what matters and the rest gets logged for you.'); break;
    }
    case 'planned': headline = 'Your plan is set.'; sentence = `${count(planned, 'task')} for today, and nothing logged yet. Merges, reviews and sessions appear as they happen.`; break;
    case 'in_rhythm': headline = 'Right in your rhythm.'; sentence = u ? join(`${itemsS} logged, about your usual for now.`, stillOpen) : `${itemsS} logged so far.`; break;
    case 'more_than_usual': headline = 'More logged than usual.'; sentence = join(`${itemsS} so far, and ${usual}. That is a count, not a verdict.`, stillOpen); break;
    case 'fewer_than_usual': {
      const ai = d.found.filter((e) => e.family === 'ai').length;
      headline = 'Fewer items logged so far.'; sentence = `${itemsS}, and ${usual}. Long-running work does not show here${ai > 0 ? `, including ${count(ai, 'Claude Code session')}` : ''}.`; break;
    }
  }

  const carried = d.carried ?? [];
  const shownFound = [...d.found].reverse();
  const layout: Layout = state === 'first_run' ? 'firstRun' : state === 'store_problem' ? 'storeProblem'
    : ['leave', 'sick', 'holiday', 'weekend'].includes(state) ? 'dayOff' : planned === 0 && shownFound.length === 0 ? 'unplanned' : 'full';

  // The band: history is the counted workdays; each point's usual range is read from the days before it.
  const vals = HISTORY.map((h) => h[1]);
  const usuals = vals.map((_, i) => usualOf(vals.slice(0, i)));
  const bn = byNow(d.now);
  const stale = !!d.behind;
  const today = items > 0 ? items : null;
  const band: Band = {
    items: vals, usuals, usual: usualOf(vals)!, byNow: d.usualByNow ?? bn, today, stale, clock: d.now, first: '1 Oct', last: '29 Oct',
    legend: `Usual day: ${usualOf(vals)!.low} to ${usualOf(vals)!.high}.${stale ? '' : ` Usual by ${d.now}: ${(d.usualByNow ?? bn).low} to ${(d.usualByNow ?? bn).high}.`} Hollow dots were outside the usual.`,
  };
  const learning = 10;
  let chart: Chart;
  if (state === 'learning') { const dn = Math.min(d.counted ?? 0, learning); chart = { kind: 'learning', done: dn, of: learning, caption: `${dn} of ${learning} workdays until your usual range appears` }; }
  else if (state === 'first_sync') { const i = d.importing!; chart = { kind: 'learning', done: Math.min(i.done, 20), of: 20, caption: `${i.label} backfill` }; }
  else if (['leave', 'sick', 'holiday', 'weekend', 'first_run', 'nothing_logged', 'store_problem'].includes(state)) chart = { kind: 'none' };
  else chart = { kind: 'band', band };

  // kicker
  const parts = [`${WEEKDAY} 29 Oct`];
  if (d.start) parts.push(`first activity ${d.start}`);
  if (d.onCall) parts.push('on call');

  // metrics
  const lower = !!d.behind, bound = (n: number) => (lower ? `≥${n}` : `${n}`);
  const c = (f: (e: Entry) => boolean) => d.found.filter(f).length;
  const merged = c((e) => e.kind === 'merged'), rev = c((e) => e.family === 'review'), led = c((e) => e.family === 'leadership'), owned = c((e) => e.family === 'ownership'), started = c((e) => e.family === 'initiative');
  const cv = (n: number, one: string, many: string): Part[] => (n > 0 ? [{ n: bound(n), unit: n === 1 ? one : many }] : [{ n: '-' }]);
  const sealed = !!d.sealedAt;
  const endMin = sealed ? mins(d.end ?? d.now) : mins(d.now);
  const dl = d.start ? Math.max(0, endMin - mins(d.start)) : null;
  const lenValue: Part[] = dl && dl > 0 ? [{ n: `${Math.floor(dl / 60)}`, unit: 'h' }, { n: String(dl % 60).padStart(2, '0'), unit: 'm' }] : [{ n: '-' }];
  const ai = d.found.filter((e) => e.family === 'ai').length;
  const beyondN = led + owned + started;
  const legendItems = ([['leadership', led, 'led'], ['ownership', owned, 'on call'], ['initiative', started, 'self-started']] as [Family, number, string][])
    .filter((x) => x[1] > 0).map((x) => ({ family: x[0], text: `${bound(x[1])} ${x[2]}` }));
  const metrics: Metric[] = [
    { label: 'Delivery', sentence: 'You have merged', value: cv(merged, 'PR', 'PRs'), comparison: 'Merged pull requests today', pic: { kind: 'blocks', family: 'delivery', n: merged }, rows: true },
    { label: 'Reviews', sentence: 'You have given', value: cv(rev, 'review', 'reviews'), comparison: 'Code and document reviews today', pic: { kind: 'blocks', family: 'review', n: rev }, rows: true },
    { label: 'Day length', sentence: sealed ? 'First to last activity' : 'First activity to now', value: lenValue, comparison: d.start ? `From ${d.start}` : 'Starts with your first input', pic: { kind: 'span', share: dl === null ? null : Math.min(0.84, dl / 600) }, rows: !!d.start },
    { label: 'Beyond the plan', sentence: 'You also logged', value: cv(beyondN, 'other thing', 'other things'), comparison: ai > 0 ? `And ${count(ai, 'Claude Code session')}` : 'Meetings, mentoring and incidents', pic: { kind: 'legend', items: legendItems }, rows: false },
  ];

  // actions
  let actions: Action[] = [];
  if (layout === 'unplanned' || layout === 'full') {
    if (d.sealedAt) actions = ['seeRecap'];
    else if (planned > 0) actions = ['wrapUp'];
    else if (state === 'nothing_logged') actions = ['notWorking', 'sealEmpty'];
    else if (state === 'yesterday_open') actions = ['planToday'];
    else actions = ['planYourDay'];
  }
  const prev = d.previous?.graceOpen && !d.sealedAt && !d.dayOff ? d.previous : undefined;
  let yesterday: Model['yesterday'];
  if (prev) {
    const ps: string[] = [];
    if (prev.planned > 0) ps.push(`${prev.done} of ${prev.planned} planned done`);
    ps.push(`${prev.items} ${prev.items === 1 ? 'item' : 'items'} logged`);
    const o = prev.planned - prev.done;
    yesterday = { name: prevName, line: `${prevName}: ${ps.join(', ')}`, detail: o > 0 ? `${o} ${o === 1 ? 'task is' : 'tasks are'} still open. Sealing takes under a minute.` : 'Sealing takes under a minute.' };
  }
  const unplannedTitle = carried.length > 0 ? 'Pick up where you left off' : state === 'nothing_logged' ? 'Nothing planned or logged' : 'You have not planned today yet';
  const wk = d.week;
  const weekValue: Part[] = wk && wk[1] > 0 ? [{ n: `${wk[0]}`, unit: `of ${count(wk[1], 'workday')}` }] : [{ n: '-' }];
  const late = (d.late ?? 0) > 0;

  return {
    key: '', name: d.name, state, world: WORLD_OF[state], pose: POSE[state], tempo: composeTempo(state, d, planned, resolved, items, d.usualByNow ?? bn), kicker: parts.join(', '), headline, sentence,
    checkSources: state === 'source_behind', stars: WORLD_OF[state].name === 'forest', reopen: sealed, chart, layout,
    plan: d.tasks, carried, found: shownFound, late,
    planSentence: planned === 0 ? 'Nothing planned yet' : "You've finished", planValue: planned === 0 ? '-' : `${done} of ${planned}`,
    metrics, weekValue, actions, yesterday, unplannedTitle, sealed,
    logPlaceholder: sealed ? 'Added now, this is marked as after wrap-up' : 'Merged ACME-4821 retry fix',
    failure: state === 'store_problem' ? { label: 'Sandbox denied or unreadable', title: 'Cadence cannot open its log.', body: 'Nothing has been changed, and it will not fall back to another location.', primary: 'Show the folder', secondary: 'Run cadence doctor' } : undefined,
  };
}

// --- the 23 states, in the order of the suite --------------------------------------------------------------------
const T = (c: string) => c;
const tUsual: Range = { low: 6, median: 7, high: 8 };
// TodayTests.input: 16:48, items 7, usual by now 6 to 8, the example plan and the nine found entries.
function test(name: string, adjust: Partial<In> = {}, plan = tasks()): In {
  const items = adjust.items ?? 7;
  const f = items > 0 ? found() : [];
  return { name, now: T('16:48'), start: items > 0 ? '09:41' : undefined, tasks: plan, found: f, items, usualByNow: tUsual, counted: 20, ...adjust };
}
const specimen = (name: string, now: string, start: string | undefined, plan: Task[], f: Entry[], adjust: Partial<In> = {}): In => {
  const items = f.filter((e) => e.family !== 'ai').length;
  return { name, now, start, tasks: plan, found: f, items, usualByNow: byNow(now), counted: 20, ...adjust };
};

const INPUTS: [string, In][] = [
  ['in-rhythm', specimen('In rhythm', '16:48', '09:41', tasks(), found())],
  ['more-than-usual', specimen('More than usual', '16:48', '09:12', tasks(), [...found(), ...extra()])],
  ['fewer-than-usual', specimen('Fewer than usual', '15:10', '10:02', tasks().map((t, i) => (i > 1 ? reopened(t) : t)), found().slice(0, 3))],
  ['morning', specimen('Morning', '09:12', undefined, [], [], { carried: [task(4, 'Update the on-call runbook'), task(6, 'Draft webhook replay prototype', 'open', 'SELF-114')] })],
  ['plan-settled', specimen('Plan settled', '16:30', '09:41', settled(tasks()), found())],
  ['wrap-up-due', specimen('Wrap-up due', '17:32', '09:41', tasks(), found(), { wrapUp: '17:30' })],
  ['sealed', specimen('Sealed', '18:14', '09:41', settled(tasks()), [...found(), { ...E('17:30', 'delivery', 'Merged: rate limiter tuning', 'collected', 'merged'), late: true }], { sealedAt: '18:12', end: '18:12' })],
  ['yesterday-still-open', specimen('Yesterday still open', '09:08', undefined, [], [], { previous: { graceOpen: true, sealedBefore: 18, planned: 0, done: 0, items: 0 } })],
  ['on-call', specimen('On call', '14:22', '08:30', tasks().slice(0, 3).map((t, i) => (i === 2 ? reopened(t) : t)), found().slice(0, 7), { onCall: true })],
  ['on-leave', specimen('On leave', '11:00', undefined, [], [], { dayOff: 'leave', week: [3, 3] })],
  ['capture-paused', specimen('Capture paused', '13:05', '09:41', tasks().slice(0, 4), found().slice(0, 5), { paused: true })],
  ['a-source-is-behind', specimen('A source is behind', '16:48', '09:41', tasks(), found().slice(0, 7), { behind: { source: 'GitHub', lastSync: '13:40' } })],
  ['store-problem', { name: 'Store problem', now: '10:20', tasks: [], found: [], items: 0, storeProblem: true, counted: 0 }],
  ['edited-after-wrap-up', test('Edited after wrap-up', { sealedAt: '18:12', late: 1 })],
  ['closed-unsealed', test('Closed unsealed', { previous: { graceOpen: false, sealedBefore: 3, planned: 0, done: 0, items: 0 }, items: 0, found: [], start: undefined }, [])],
  ['sick', test('Sick', { dayOff: 'sick' })],
  ['holiday', test('Holiday', { dayOff: 'holiday' })],
  ['weekend', test('Weekend', { dayOff: 'weekend' })],
  ['first-run', test('First run', { firstRun: true })],
  ['first-sync', test('First sync', { counted: 0, importing: { label: 'October', done: 12, total: 20 } })],
  ['learning', test('Learning', { counted: 6 })],
  ['nothing-logged', test('Nothing logged', { wrapUp: '17:30', items: 0, found: [], start: undefined }, [])],
  ['planned', test('Planned', { items: 0, found: [], start: undefined }, tasks().map(reopened))],
];

export const STATES: Model[] = INPUTS.map(([key, input]) => ({ ...build(input), key }));
export const byKey = (key: string) => STATES.find((s) => s.key === key);
