// Insights from the real store: one Page built from `cadence summary --json`. A metric the core reports as null
// is shown as "-" and its chapter says there is no data, never as zero.
import type { Chapter, Page, Table } from './data';

const n = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const show = (v: number | null) => (v == null ? '-' : String(v));
const tbl = (rows: [string, string][], columns = ['Measure', 'Value']): Table => ({ columns, rows: rows.map(([a, b]) => [a, b]) });
const tiles = (rows: [string, string][]): Chapter['chart'] => ({ t: 'tiles', tiles: rows.map(([l, v]) => [v, l] as [string, string]), table: tbl(rows) });

export function pageFromSummary(range: Page['range'], s: any): Page {
  const done = n(s.plan_done?.value), total = n(s.plan_done?.of);
  const pct = done != null && total ? Math.round((done / total) * 100) : null;
  const slips: Record<string, number> = s.plan_done?.slipped_by_reason ?? {};
  const slipItems = Object.entries(slips).sort((a, b) => b[1] - a[1]) as [string, number][];
  const merged = n(s.merged_prs?.value), asg = n(s.merged_prs?.assigned), selfi = n(s.merged_prs?.self_initiated);
  const sealed = n(s.sealed_workdays?.value);
  const chapters: Chapter[] = [
    { id: 'plan', label: 'Plan', num: pct == null ? '-' : String(pct), unit: pct == null ? undefined : '%',
      claim: done == null || total == null ? 'No plan in this range yet.' : `You finished ${done} of the ${total} tasks you planned.`,
      chart: tiles([['Done', show(done)], ['Planned', show(total)]]) },
    { id: 'streak', label: 'Streak', num: show(n(s.streak?.current)), claim: 'Workdays sealed in a row.', hint: 'Days off never break it.',
      chart: tiles([['Current', show(n(s.streak?.current))], ['Best', show(n(s.streak?.best))]]) },
    { id: 'consistency', label: 'Consistency', num: show(sealed), unit: `of ${s.sealed_workdays?.of ?? 0}`, claim: 'Counted workdays that are wrapped up.',
      chart: tiles([['Sealed workdays', show(sealed)], ['Counted workdays', String(s.sealed_workdays?.of ?? 0)]]) },
    { id: 'delivery', label: 'Delivery', num: show(merged), claim: merged == null ? 'No merged PRs recorded.' : `${selfi ?? 0} of ${merged} merged PRs ${selfi === 1 ? 'was' : 'were'} self-started.`,
      chart: { t: 'split', parts: [['Assigned', asg ?? 0, 'var(--in-x-deliv)'], ['Self-started', selfi ?? 0, 'var(--in-x-init)']],
        table: tbl([['Assigned', show(asg)], ['Self-started', show(selfi)]]) } },
    { id: 'reviews', label: 'Reviews', num: show(n(s.reviews?.value)), claim: 'Review entries in this range.', chart: tiles([['Reviews', show(n(s.reviews?.value))]]) },
  ];
  if (slipItems.length) {
    const total2 = slipItems.reduce((a, [, v]) => a + v, 0);
    chapters.push({ id: 'slipped', label: 'Slipped', num: String(total2), claim: `${total2} task${total2 === 1 ? '' : 's'} slipped.`,
      chart: { t: 'slips', items: slipItems, max: Math.max(...slipItems.map(([, v]) => v)), table: tbl(slipItems.map(([a, b]) => [a, String(b)] as [string, string]), ['Reason', 'Count']) } });
  }
  const fa = s.presence?.first_activity, la = s.presence?.last_activity;
  if (fa && la) {
    chapters.push({ id: 'shape', label: 'Day shape', num: fa.median, claim: `Your usual day ran from ${fa.median} to ${la.median}, over ${fa.days} days.`,
      chart: tiles([['Usual start', fa.median], ['Usual end', la.median], ['Earliest start', fa.earliest], ['Latest end', la.latest]]) });
  }
  const sess = n(s.ai?.sessions);
  chapters.push({ id: 'ai', label: 'AI', num: show(sess), claim: 'Claude Code sessions.',
    chart: tiles([['Claude Code sessions', show(sess)], ['Workdays with AI', show(n(s.ai?.days?.value))]]) });
  const title = pct == null ? 'Nothing planned yet in this range.' : `${pct}% of your plan got done.`;
  const r = s.range ?? {};
  return { range, label: `${range}, ${r.from ?? ''} to ${r.to ?? ''}`, title, chapters };
}
