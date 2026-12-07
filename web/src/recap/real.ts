// Recap from the real store: each Recap is built from one `cadence summary` result. A figure the core reports as
// null is said to have no data and never drawn as zero. Frames the summary has no data for are left out.
import { DEEP, type Recap, type RecapFrame, type RecapHub, type TileRun } from './model';
import { summaryReal, summaryRangeReal, queryRangeReal } from '../store';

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
const addDays = (d: Date, n: number) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };

/// The 1:1 date the hub starts on in the real store: two weeks back, the usual gap between 1:1s. The demo keeps its October date.
export const defaultOneOnOne = (today = new Date()) => ymd(addDays(today, -14));

const BEYOND_FAMILIES = ['initiative', 'ownership', 'leadership'];

/// The "What you delivered" and "Beyond the plan" frames, from the accepted entries of the range. A range with no
/// entries gets a plain "nothing logged" line, never a zero drawn as data.
export async function deliveryFrames(from: string, to: string): Promise<RecapFrame[]> {
  const [shipped, beyond] = await Promise.all([
    queryRangeReal(from, to, { kinds: ['pr.merged', 'shipped'] }),
    queryRangeReal(from, to, { families: BEYOND_FAMILIES }),
  ]);
  const out: RecapFrame[] = [];
  if (shipped) {
    const items = shipped.map((e: any) => ({ title: String(e.title ?? ''), selfStarted: e.ticket?.class === 'self' }));
    const selfN = items.filter((d) => d.selfStarted).length;
    const fr = frame('What you delivered', 'parcel', items.length ? `${items.length} ${items.length === 1 ? 'thing' : 'things'} shipped.` : 'Nothing shipped was logged.', '',
      items.length ? [{ style: 'solid', count: items.length - selfN, label: 'shipped' }, { style: 'outlined', count: selfN, label: 'self-started' }] : [], DEEP.mint);
    fr.delivered = items;
    out.push(fr);
  }
  if (beyond) {
    const titles = beyond.slice(0, 3).map((e: any) => String(e.title ?? '')).filter(Boolean);
    out.push(frame('Beyond the plan', 'friend', beyond.length ? `${beyond.length} ${beyond.length === 1 ? 'thing' : 'things'} beyond the plan.` : 'Nothing beyond the plan was logged.',
      titles.join('. ') + (titles.length ? '.' : ''), beyond.length ? [{ style: 'solid', count: beyond.length, label: 'beyond the plan' }] : [], DEEP.rose));
  }
  return out;
}

/// One recap over `from`..`to`, with the delivery frames slotted before "With AI".
async function recapOver(kind: Recap['kind'], name: string, from: string, to: string, summary?: any): Promise<Recap> {
  const [s, extra] = await Promise.all([summary ? Promise.resolve(summary) : summaryRangeReal(`${from}..${to}`), deliveryFrames(from, to)]);
  const r = recapFromSummary(kind, name, s ?? {});
  const at = r.frames.findIndex((x) => x.caption === 'With AI');
  r.frames.splice(at < 0 ? r.frames.length : at, 0, ...extra);
  return r;
}

const monday = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
const isoWeek = (d: Date) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = Date.UTC(t.getUTCFullYear(), 0, 1); return Math.ceil(((+t - y0) / 86400000 + 1) / 7); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/// The Earlier list: the three weeks before this one and the month before this one, each from its own summary.
export async function earlierRecaps(now = new Date()): Promise<Recap[]> {
  const out: Promise<Recap>[] = [];
  const thisMon = monday(now);
  for (let i = 1; i <= 3; i++) {
    const from = addDays(thisMon, -7 * i), to = addDays(from, 4); // Monday to Friday
    out.push(recapOver('weekly', `Week ${isoWeek(from)}`, ymd(from), ymd(to)));
  }
  const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1), pmEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  out.push(recapOver('monthly', MONTHS[pm.getMonth()], ymd(pm), ymd(pmEnd)));
  return Promise.all(out);
}

/// The hub from the real store, or null when there is none. The 1:1 recap runs from the chosen day through today.
export async function realHub(oneOnOneISO: string): Promise<RecapHub | null> {
  const nowD = new Date(), today = ymd(nowD);
  const [w, m, o] = await Promise.all([summaryReal('week'), summaryReal('month'), summaryRangeReal(`${oneOnOneISO}..${today}`)]);
  if (!w || !m) return null;
  const [weekly, monthly, oneOnOne, earlier] = await Promise.all([
    recapOver('weekly', 'This week', ymd(monday(nowD)), today, w),
    recapOver('monthly', 'This month', ymd(new Date(nowD.getFullYear(), nowD.getMonth(), 1)), today, m),
    recapOver('oneOnOne', 'Since your last 1:1', oneOnOneISO, today, o ?? {}),
    earlierRecaps(nowD),
  ]);
  document.documentElement.dataset.recap = 'real';
  // Read by the CI click-through test, which compares them with the CLI.
  document.documentElement.dataset.recapOneOnOne = oneOnOneISO;
  document.documentElement.dataset.recapEarlier = String(earlier.length);
  document.documentElement.dataset.recapWeekFrames = weekly.frames.map((x) => x.caption).join('|');
  document.documentElement.dataset.recapWeekDelivered = String(weekly.frames.find((x) => x.caption === 'What you delivered')?.delivered.length ?? -1);
  return {
    today, weekly, monthly, cycle: null, oneOnOne, oneOnOneDate: oneOnOneISO, earlier,
    note: 'Every recap copies as plain text or Markdown. A cycle recap appears once you set a cycle start date in Settings.',
  };
}
