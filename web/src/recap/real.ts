// Recap from the real store: each Recap is built from one `cadence summary` result. A figure the core reports as
// null is said to have no data and never drawn as zero. Frames the summary has no data for are left out.
import { DEEP, type Recap, type RecapFrame, type RecapHub, type TileRun } from './model';
import { summaryReal, summaryRangeReal } from '../store';

const n = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dm = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MON[m - 1]}`; };
const span = (s: any) => (s?.range?.from && s?.range?.to ? `${dm(s.range.from)} to ${dm(s.range.to)}` : '');
const frame = (caption: string, pose: RecapFrame['pose'], headline: string, paragraph: string, tiles: TileRun[], deep: RecapFrame['deep'], level?: number): RecapFrame =>
  ({ caption, pose, headline, paragraph, tiles, deep, delivered: [], ...(level != null ? { level } : {}) });

export function recapFromSummary(kind: Recap['kind'], name: string, s: any): Recap {
  const done = n(s?.plan_done?.value), total = n(s?.plan_done?.of);
  const pct = done != null && total ? Math.round((done / total) * 100) : null;
  const slips: Record<string, number> = s?.plan_done?.slipped_by_reason ?? {};
  const slipped = Object.values(slips).reduce((a, b) => a + b, 0);
  const merged = n(s?.merged_prs?.value), reviews = n(s?.reviews?.value), sessions = n(s?.ai?.sessions);
  const sp = span(s), title = `${name}, ${sp}`;
  const frames: RecapFrame[] = [];
  const note = merged == null && reviews == null ? 'No merged PRs or reviews recorded in this range.' : `You merged ${merged ?? 0} PRs and reviewed ${reviews ?? 0}.`;
  frames.push(frame(title, 'reviewer', note, '', [{ style: 'solid', count: merged ?? 0, label: 'merged' }, { style: 'outlined', count: reviews ?? 0, label: 'reviewed' }], DEEP.butter));
  if (pct != null && total != null && done != null) {
    frames.push(frame('The plan', 'tick', `${pct}% of your plan got done.`, `${done} of ${total} tasks.${slipped ? ` ${slipped} slipped.` : ''}`,
      [{ style: 'solid', count: done, label: 'done' }, { style: 'outlined', count: Math.min(slipped, total - done), label: 'slipped' }, { style: 'faint', count: Math.max(0, total - done - slipped), label: 'dropped or left open' }], DEEP.blue, done / total));
  }
  if (sessions != null) frames.push(frame('With AI', 'chat', `${sessions} Claude Code sessions.`, '', [{ style: 'solid', count: sessions, label: 'sessions' }], DEEP.lilac));
  return { kind, name, title, span: sp, planPercent: pct, planLine: pct == null ? null : `${pct}% of your plan got done.`, note, frames };
}

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/// The hub from the real store, or null when there is none. The 1:1 recap runs from the chosen day through today.
export async function realHub(oneOnOneISO: string): Promise<RecapHub | null> {
  const today = ymd(new Date());
  const [w, m, o] = await Promise.all([summaryReal('week'), summaryReal('month'), summaryRangeReal(`${oneOnOneISO}..${today}`)]);
  if (!w || !m) return null;
  const oneOnOne = recapFromSummary('oneOnOne', 'Since your last 1:1', o ?? {});
  document.documentElement.dataset.recap = 'real';
  return {
    today, weekly: recapFromSummary('weekly', 'This week', w), monthly: recapFromSummary('monthly', 'This month', m), cycle: null,
    oneOnOne, oneOnOneDate: oneOnOneISO, earlier: [],
    note: 'Every recap copies as plain text or Markdown. A cycle recap appears once you set a cycle start date in Settings.',
  };
}
