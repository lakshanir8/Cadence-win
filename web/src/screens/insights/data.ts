// Insights data for the Week and Cycle views, and the table twin of every chart. The figures are the October demo seed
// (Thursday 29 Oct) cut by range, in the shapes of Sources/CadenceUI/Charts: each chart carries the table its twin shows.
// Week and Cycle have no pixel baseline in the suite, so their numbers are sample data in the original's wording and rules.
export type Table = { columns: string[]; rows: string[][] };
export type Chart =
  | { t: 'bars'; vals: (number | null)[]; texts: string[]; labels: string[]; partial: number[]; color: string; scale: number; hint: boolean; table: Table }
  | { t: 'road'; cur: number; len: number; stops: number[]; table: Table }
  | { t: 'cal'; days: [string, string][]; table: Table }
  | { t: 'split'; parts: [string, number, string][]; table: Table }
  | { t: 'strata'; layers: [string, string, string][]; table: Table }
  | { t: 'slips'; items: [string, number][]; max: number; table: Table }
  | { t: 'shape'; rows: [string, number, number, string][]; ticks: string[]; table: Table }
  | { t: 'tiles'; tiles: [string, string][]; table: Table };
export type Chapter = { id: string; label: string; num: string; unit?: string; claim: string; comp?: string; hint?: string; chart: Chart };
export type Forming = { workdays: number; of: number };
export type Page = { range: 'Week' | 'Month' | 'Cycle'; label: string; title: string; chapters: Chapter[]; forming?: Forming };

const PINK = 'var(--in-x-lead)', YEL = 'var(--in-x-own)';
const road: Chart = {
  t: 'road', cur: 19, len: 20, stops: [5, 10, 20],
  table: { columns: ['Streak', 'Workdays'], rows: [['Sealed in a row', '19'], ['Milestones passed', '5, 10'], ['Next milestone', '20'], ['Days off inside the run', '2']] },
};
const stratum = (l: [string, number, string][]): Chart => ({ t: 'strata', layers: l.map(([a, b, c]) => [String(b), a, c]), table: { columns: ['Kind', 'Count'], rows: l.map(([a, b]) => [a, String(b)]) } });
const mins = (t: string | null) => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const shapeChart = (rows: [string, string | null, string | null, number | null][]): Chart => {
  const known = rows.flatMap(([, a, b]) => [mins(a), mins(b)]).filter((x): x is number => x != null);
  const lo = Math.floor(Math.min(...known) / 60) * 60;
  const hi = Math.max(lo + 60, Math.ceil(Math.max(...known) / 60) * 60);
  const mid = Math.floor((lo + hi) / 2 / 60) * 60;
  const f = (n: number) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  return {
    t: 'shape', ticks: [f(lo), f(mid), f(hi)],
    rows: rows.map(([d, a, b]) => { const x = mins(a), y = mins(b); return [d, x == null || y == null ? 0 : ((x - lo) / (hi - lo)) * 100, x == null || y == null ? 0 : ((y - x) / (hi - lo)) * 100, a && b ? `${a} to ${b}` : '- to -'] as [string, number, number, string]; }),
    table: { columns: ['Day', 'Usual start', 'Usual end', 'Days'], rows: rows.map(([d, a, b, n]) => [d, a ?? '-', b ?? '-', n == null ? '-' : String(n)]) },
  };
};
const tiles = (a: string, b: string): Chart => ({ t: 'tiles', tiles: [[a, 'Claude Code sessions'], [b, 'Workdays with AI']], table: { columns: ['Count', 'Value'], rows: [['Claude Code sessions', a], ['Workdays with AI', b]] } });
const weekBars = (labels: string[], done: [number, number][], partial: number[], plan: boolean, reviews: number[]): Chart => {
  if (plan) {
    const pct = done.map(([a, b]) => Math.round((a / b) * 100));
    return { t: 'bars', vals: pct, texts: pct.map((p) => p + '%'), labels, partial, color: 'var(--brand)', scale: 100, hint: partial.length > 0,
      table: { columns: ['Week', 'Done', 'Share'], rows: labels.map((l, i) => [`Week ${l.slice(1)}${partial.includes(i) ? ', partial' : ''}`, `${done[i][0]} of ${done[i][1]}`, pct[i] + '%']) } };
  }
  return { t: 'bars', vals: reviews, texts: reviews.map(String), labels, partial, color: 'var(--in-x-review)', scale: Math.max(...reviews), hint: partial.length > 0,
    table: { columns: ['Week', 'Reviews'], rows: labels.map((l, i) => [`Week ${l.slice(1)}${partial.includes(i) ? ', partial' : ''}`, String(reviews[i])]) } };
};
const off = 'Leave';
const MONTH_DAYS: [string, string][] = ['Thu 1 Oct', 'Fri 2 Oct', 'Mon 5 Oct', 'Tue 6 Oct', 'Wed 7 Oct', 'Thu 8 Oct', 'Fri 9 Oct', 'Mon 12 Oct', 'Tue 13 Oct', 'Wed 14 Oct', 'Thu 15 Oct', 'Fri 16 Oct', 'Mon 19 Oct', 'Tue 20 Oct', 'Wed 21 Oct', 'Thu 22 Oct', 'Fri 23 Oct', 'Mon 26 Oct', 'Tue 27 Oct', 'Wed 28 Oct', 'Thu 29 Oct']
  .map((d) => [d, d === 'Fri 2 Oct' || d === 'Fri 23 Oct' ? off : 'Sealed']);
const WEEK_DAYS: [string, string][] = [['Mon 26 Oct', 'Sealed'], ['Tue 27 Oct', 'Sealed'], ['Wed 28 Oct', 'Sealed'], ['Thu 29 Oct', 'Sealed']];
const cal = (days: [string, string][]): Chart => ({ t: 'cal', days, table: { columns: ['Day', 'State'], rows: days.map(([d, s]) => [d, s]) } });
const W5 = ['W40', 'W41', 'W42', 'W43', 'W44'];
const PLAN5: [number, number][] = [[6, 8], [12, 15], [17, 19], [12, 13], [14, 18]];

export function month(phrase = 'this month', label = 'October, 1 - 29 Oct', range: Page['range'] = 'Month'): Page {
  return {
    range, label, title: '84% of your plan got done.',
    chapters: [
      { id: 'plan', label: 'Plan', num: '84', unit: '%', claim: 'You finished 61 of the 73 tasks you planned.', chart: weekBars(W5, PLAN5, [0, 4], true, []) },
      { id: 'streak', label: 'Streak', num: '19', claim: 'Workdays sealed in a row.', hint: 'Days off never break it.', chart: road },
      { id: 'consistency', label: 'Consistency', num: '19', unit: 'of 19', claim: `Days closed ${phrase}. Every one is sealed.`, chart: cal(MONTH_DAYS) },
      { id: 'delivery', label: 'Delivery', num: '14', claim: '3 of 14 merged PRs were self-started.',
        chart: { t: 'split', parts: [['Assigned', 11, 'var(--in-x-deliv)'], ['Self-started', 3, 'var(--in-x-init)']], table: { columns: ['Ticket', 'Merged PRs'], rows: [['Assigned', '11'], ['Self-started', '3'], ['No ticket', '0']] } } },
      { id: 'reviews', label: 'Reviews', num: '47', claim: `You reviewed on 19 of 19 workdays ${phrase}.`, chart: weekBars(W5, [], [0, 4], false, [3, 12, 12, 8, 12]) },
      { id: 'beyond', label: 'Beyond the plan', num: '12', claim: `Led 3 meetings, challenged 1 decision and mentored 3 times. On call 27 to 28 Oct, with 1 incident.`,
        chart: stratum([['Led meetings', 3, PINK], ['Challenged decisions', 1, PINK], ['Mentored', 3, PINK], ['Raised discussions', 4, PINK], ['Handled incidents', 1, YEL]]) },
      { id: 'slipped', label: 'Slipped', num: '9', claim: '6 of 9 slips were reprioritised.', chart: { t: 'slips', items: [['Reprioritised', 6], ['Blocked', 3]], max: 6, table: { columns: ['Reason', 'Slips'], rows: [['Reprioritised', '6'], ['Blocked', '3']] } } },
      { id: 'shape', label: 'Day shape', num: '09:53', claim: 'Your usual day ran from 09:53 to 17:49, over 19 days.', hint: 'From workdays only, so days off never move it.',
        chart: shapeChart([['Mon', '09:37', '17:38', 4], ['Tue', '10:01', '17:39', 4], ['Wed', '10:01', '17:59', 4], ['Thu', '09:42', '17:50', 5], ['Fri', '09:48', '18:18', 2]]) },
      { id: 'ai', label: 'AI', num: '51', claim: 'Claude Code sessions, on 17 of 19 workdays.', chart: tiles('51', '17 of 19') },
    ],
  };
}
export const cycle = (): Page => ({ ...month('this cycle', 'Cycle, 1 - 29 Oct', 'Cycle') });
export function week(): Page {
  return {
    range: 'Week', label: 'Week 44, 26 - 29 Oct', title: '78% of your plan got done.',
    chapters: [
      { id: 'plan', label: 'Plan', num: '78', unit: '%', claim: 'You finished 14 of the 18 tasks you planned.', comp: 'Same point last week: 92%', chart: weekBars(['W44'], [[14, 18]], [0], true, []) },
      { id: 'streak', label: 'Streak', num: '19', claim: 'Workdays sealed in a row.', hint: 'Days off never break it.', chart: road },
      { id: 'consistency', label: 'Consistency', num: '4', unit: 'of 4', claim: 'Days closed this week. Every one is sealed.', comp: 'Same point last week: 5 of 5', chart: cal(WEEK_DAYS) },
      { id: 'delivery', label: 'Delivery', num: '3', claim: '1 of 3 merged PRs was self-started.', comp: 'Same point last week: 4',
        chart: { t: 'split', parts: [['Assigned', 2, 'var(--in-x-deliv)'], ['Self-started', 1, 'var(--in-x-init)']], table: { columns: ['Ticket', 'Merged PRs'], rows: [['Assigned', '2'], ['Self-started', '1'], ['No ticket', '0']] } } },
      { id: 'reviews', label: 'Reviews', num: '12', claim: 'You reviewed on 4 of 4 workdays this week.', comp: 'Same point last week: 12', chart: weekBars(['W44'], [], [0], false, [12]) },
      { id: 'beyond', label: 'Beyond the plan', num: '3', claim: 'Led 1 meeting, mentored 1 time and handled 1 incident. On call 27 to 28 Oct, with 1 incident.', comp: 'Same point last week: 2',
        chart: stratum([['Led meetings', 1, PINK], ['Mentored', 1, PINK], ['Handled incidents', 1, YEL]]) },
      { id: 'slipped', label: 'Slipped', num: '2', claim: '1 of 2 slips was blocked.', comp: 'Same point last week: 3', chart: { t: 'slips', items: [['Blocked', 1], ['Reprioritised', 1]], max: 1, table: { columns: ['Reason', 'Slips'], rows: [['Blocked', '1'], ['Reprioritised', '1']] } } },
      { id: 'shape', label: 'Day shape', num: '09:52', claim: 'Your usual day ran from 09:52 to 17:45, over 4 days.', hint: 'From workdays only, so days off never move it.',
        chart: shapeChart([['Mon', '09:37', '17:38', 1], ['Tue', '10:01', '17:39', 1], ['Wed', '10:01', '17:59', 1], ['Thu', '09:42', '17:50', 1], ['Fri', null, null, null]]) },
      { id: 'ai', label: 'AI', num: '11', claim: 'Claude Code sessions, on 4 of 4 workdays.', chart: tiles('11', '4 of 4') },
    ],
  };
}

// Under 15 counted workdays the page says "Your patterns are still forming." and shows only what is already true (the streak).
export function forming(range: Page['range'] = 'Month'): Page {
  const road5: Chart = { t: 'road', cur: 5, len: 10, stops: [5, 10], table: { columns: ['Streak', 'Workdays'], rows: [['Sealed in a row', '5'], ['Milestones passed', '5'], ['Next milestone', '10'], ['Days off inside the run', '0']] } };
  return {
    range, label: 'October, 1 - 9 Oct', title: 'Your patterns are still forming.', forming: { workdays: 6, of: 15 },
    chapters: [{ id: 'streak', label: 'Streak', num: '5', claim: 'Workdays sealed in a row.', hint: 'Days off never break it.', chart: road5 }],
  };
}
