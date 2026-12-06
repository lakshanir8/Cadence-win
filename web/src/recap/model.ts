// Recap model and demo data: a faithful port of Sources/CadenceUI/Recap/Recap.swift (including the plain-text and
// Markdown copy formats), seeded with the October ACME demo the snapshot specimens use (read on Sat 31 Oct 2026).
// Invented data only, no network.
import type { PoseName } from '../tempo/Tempo';

export type TileStyle = 'solid' | 'outlined' | 'faint';
export interface TileRun { style: TileStyle; count: number; label: string }
export interface Delivered { title: string; selfStarted: boolean }
export interface Deep { name: string; bg: string; ink: string; night: boolean }

/// RecapDeep from RecapTokens.swift: same in both themes; night grounds take the dark control appearance.
export const DEEP = {
  butter: { name: 'butter', bg: '#FFC53D', ink: '#1B1500', night: false },
  blue: { name: 'blue', bg: '#0F2A78', ink: '#FFFFFF', night: true },
  mint: { name: 'mint', bg: '#06402E', ink: '#FFFFFF', night: true },
  rose: { name: 'rose', bg: '#A8124A', ink: '#FFFFFF', night: true },
  lilac: { name: 'lilac', bg: '#2A1670', ink: '#FFFFFF', night: true },
} as const;

export interface RecapFrame {
  caption: string;
  pose: PoseName;
  level?: number;
  headline: string;
  paragraph: string;
  delivered: Delivered[];
  tiles: TileRun[];
  deep: Deep;
}

export type RecapKind = 'weekly' | 'monthly' | 'cycle' | 'oneOnOne';
export interface Recap {
  kind: RecapKind;
  name: string;
  title: string;
  span: string;
  frames: RecapFrame[];
  planPercent: number | null;
  planLine: string | null;
  note: string | null;
}

export interface RecapHub {
  today: string; // ISO day
  weekly: Recap;
  monthly: Recap;
  cycle: Recap | null;
  oneOnOne: Recap;
  oneOnOneDate: string; // ISO day
  earlier: Recap[];
  note: string;
}

// --- RecapTokens.swift ---
export const MAX_TILES = 144;
export const MAX_COLUMNS = 12;
export const TILE_MAX = 56;
export const GRID_WIDTH = 400;
export const SHOWN_TITLES = 6;
export const TILE_STAGGER_MS = 24;

export const tileCount = (f: RecapFrame) => f.tiles.reduce((a, t) => a + Math.max(0, t.count), 0);
/// Some tiles, and few enough that each is one thing.
export const drawsTiles = (f: RecapFrame) => tileCount(f) > 0 && tileCount(f) <= MAX_TILES;
/// About square, never wider than the grid allows.
export const tileColumns = (f: RecapFrame) => Math.min(MAX_COLUMNS, Math.ceil(Math.sqrt(Math.max(1, tileCount(f)))));
/// The grid's widest: its columns at the largest tile, with their gaps.
export const tileGridWidth = (f: RecapFrame) => { const n = tileColumns(f); return Math.min(GRID_WIDTH, n * TILE_MAX + (n - 1) * 8); };
/// The tiles as one sentence: "4 merged, 12 reviewed".
export const tileSummary = (f: RecapFrame) => f.tiles.filter((t) => t.count > 0).map((t) => `${t.count} ${t.label}`).join(', ');

/// "Retry budget groundwork. Rate limiter tuning, self-started."
function deliveredLine(item: Delivered, index: number, discreet: boolean): string {
  let title = discreet ? `Item ${index + 1}` : item.title.trim();
  while (title.endsWith('.')) title = title.slice(0, -1);
  return title + (item.selfStarted ? ', self-started' : '');
}
function sentences(items: Delivered[], discreet: boolean, start = 0): string {
  return items.map((it, i) => deliveredLine(it, start + i, discreet) + '.').join(' ');
}
/// The paragraph as shown: the delivered titles when there are any, the first few only.
export function shownParagraph(f: RecapFrame, discreet: boolean): string {
  if (!f.delivered.length) return f.paragraph;
  const shown = f.delivered.slice(0, SHOWN_TITLES);
  let text = sentences(shown, discreet);
  const more = f.delivered.length - shown.length;
  if (more > 0) text += ` And ${more} more.`;
  return text;
}

// MARK: copy (Recap.plainText / Recap.markdown)

const MD_MARKS = new Set(['\\', '`', '*', '_', '[', ']', '#', '<', '>', '|', '~']);
const escaped = (text: string) => [...text].map((c) => (MD_MARKS.has(c) ? '\\' + c : c)).join('');

/// The whole recap as plain text: the range, then each frame's caption and sentences.
export function plainText(r: Recap, discreet = false): string {
  const blocks = [r.title];
  for (const f of r.frames) {
    const lines: string[] = [];
    if (f.caption !== r.title) lines.push(f.caption);
    if (!f.delivered.length) {
      lines.push([f.headline, f.paragraph].filter(Boolean).join(' '));
    } else {
      lines.push(f.headline);
      f.delivered.forEach((d, i) => lines.push('- ' + deliveredLine(d, i, discreet)));
    }
    blocks.push(lines.join('\n'));
  }
  return blocks.join('\n\n') + '\n';
}

/// The whole recap as Markdown: the range as a heading, each frame under its caption, the headline in bold.
export function markdown(r: Recap, discreet = false): string {
  const blocks = ['## ' + escaped(r.title)];
  for (const f of r.frames) {
    if (f.caption !== r.title) blocks.push('### ' + escaped(f.caption));
    const lead = '**' + escaped(f.headline) + '**';
    if (!f.delivered.length) {
      blocks.push(f.paragraph ? lead + ' ' + escaped(f.paragraph) : lead);
    } else {
      blocks.push(lead);
      blocks.push(f.delivered.map((d, i) => '- ' + escaped(deliveredLine(d, i, discreet))).join('\n'));
    }
  }
  return blocks.join('\n\n') + '\n';
}

/// RecapCopy.write: plain text and Markdown together, so each app takes the one it reads.
export async function copyRecap(r: Recap, discreet = false): Promise<void> {
  const plain = plainText(r, discreet);
  const md = markdown(r, discreet);
  try {
    const item = new ClipboardItem({
      'text/plain': new Blob([plain], { type: 'text/plain' }),
      'text/markdown': new Blob([md], { type: 'text/markdown' }),
    });
    await navigator.clipboard.write([item]);
  } catch {
    await navigator.clipboard.writeText(plain);
  }
}

// MARK: demo hub (the October ACME demo seed, as the snapshot specimens render it)

const f = (caption: string, pose: PoseName, headline: string, paragraph: string, tiles: TileRun[], deep: Deep, extra: Partial<RecapFrame> = {}): RecapFrame =>
  ({ caption, pose, headline, paragraph, tiles, deep, delivered: [], ...extra });

export function demoWeekly(): Recap {
  return {
    kind: 'weekly', name: 'Week 43', title: 'Week 43, 19 to 23 Oct', span: '19 to 23 Oct',
    planPercent: 92, planLine: '92% of your plan got done.',
    note: 'You merged 2 PRs, reviewed 8 and raised 0 discussions.',
    frames: [
      f('Week 43, 19 to 23 Oct', 'reviewer', 'You merged 2 PRs, reviewed 8 and raised 0 discussions.', 'You reviewed on 4 of 4 workdays this week.',
        [{ style: 'solid', count: 2, label: 'merged' }, { style: 'outlined', count: 8, label: 'reviewed' }], DEEP.butter),
      f('The plan', 'tick', '92% of your plan got done.', '11 of 12 tasks. 1 slipped: 1 reprioritised.',
        [{ style: 'solid', count: 11, label: 'done' }, { style: 'outlined', count: 1, label: 'slipped' }, { style: 'faint', count: 0, label: 'dropped or left open' }], DEEP.blue, { level: 11 / 12 }),
      f('What you delivered', 'parcel', '2 things shipped.', '', [
        { style: 'solid', count: 1, label: 'shipped' }, { style: 'outlined', count: 1, label: 'self-started' }], DEEP.mint,
        { delivered: [{ title: 'Dead letter replay script', selfStarted: true }, { title: 'ACME-482896 Partner sandbox fixtures', selfStarted: false }] }),
      f('Beyond the plan', 'friend', 'Nothing beyond the plan was logged.', '', [], DEEP.rose),
      f('With AI', 'chat', '10 Claude Code sessions.', 'Across 4 of 4 workdays.',
        [{ style: 'solid', count: 10, label: 'sessions' }], DEEP.lilac),
    ],
  };
}

export function demoMonthly(): Recap {
  return {
    kind: 'monthly', name: 'October', title: 'October so far', span: '1 to 31 Oct',
    planPercent: 84, planLine: '84% of your plan got done.',
    note: 'You merged 14 PRs, reviewed 47 and raised 4 discussions.',
    frames: [
      f('October so far', 'scroll', '84% of your plan got done.', '41 of 49 tasks. 5 slipped: 3 reprioritised and 2 blocked.',
        [{ style: 'solid', count: 41, label: 'done' }, { style: 'outlined', count: 5, label: 'slipped' }, { style: 'faint', count: 3, label: 'dropped or left open' }], DEEP.blue, { level: 41 / 49 }),
      f('Delivery', 'stack', 'You merged 14 PRs and reviewed 47.', '4 were self-started.',
        [{ style: 'solid', count: 10, label: 'assigned' }, { style: 'outlined', count: 4, label: 'self-started' }, { style: 'faint', count: 0, label: 'no ticket' }], DEEP.mint),
      f('Consistency', 'calendar', 'You reviewed on 18 of 21 workdays.', '',
        [{ style: 'solid', count: 18, label: 'reviewed' }, { style: 'faint', count: 3, label: 'without a review' }], DEEP.butter),
    ],
  };
}

/// From the day of the last 1:1 through today. Figures are invented and scale with the range, so a new date reads again.
export function oneOnOneRecap(dateISO: string, todayISO: string): Recap {
  const days = Math.max(1, Math.round((Date.parse(todayISO) - Date.parse(dateISO)) / 86400000) + 1);
  const merged = Math.max(1, Math.round(days * 0.4));
  const reviewed = Math.max(merged, Math.round(days * 1.47));
  const raised = Math.max(0, Math.round(days * 0.2));
  const total = Math.max(2, Math.round(days * 0.65));
  const done = Math.max(1, Math.round(total * 0.7));
  const slipped = Math.min(total - done, Math.max(1, Math.round(total * 0.2)));
  const d = new Date(Date.parse(dateISO));
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
  const title = `Since your last 1:1 on ${d.getUTCDate()} ${mon}`;
  return {
    kind: 'oneOnOne', name: 'Since my last 1:1', title, span: `${d.getUTCDate()} ${mon} to 31 Oct`,
    planPercent: Math.round((done / total) * 100), planLine: null,
    note: `You merged ${merged} PRs, reviewed ${reviewed} and raised ${raised} discussions.`,
    frames: [
      f(title, 'twoMugs', `You merged ${merged} PRs, reviewed ${reviewed} and raised ${raised} discussions.`,
        days > 7 ? 'Led 2 meetings and mentored once.' : 'Led 1 meeting.',
        [{ style: 'solid', count: merged, label: 'merged' }, { style: 'outlined', count: reviewed, label: 'reviewed' }], DEEP.butter),
      f('Worth raising', 'cards', `${Math.round((done / total) * 100)}% of your plan got done.`,
        `${done} of ${total} tasks. ${slipped} slipped: 1 reprioritised.`,
        [{ style: 'solid', count: done, label: 'done' }, { style: 'outlined', count: slipped, label: 'slipped' }, { style: 'faint', count: Math.max(0, total - done - slipped), label: 'dropped or left open' }], DEEP.rose, { level: done / total }),
    ],
  };
}

const week = (name: string, span: string, pct: number, merged: number, reviewed: number, done: number, total: number, sessions: number): Recap => ({
  kind: 'weekly', name, title: `${name}, ${span}`, span,
  planPercent: pct, planLine: `${pct}% of your plan got done.`,
  note: `You merged ${merged} PRs and reviewed ${reviewed}.`,
  frames: [
    f(`${name}, ${span}`, 'reviewer', `You merged ${merged} PRs and reviewed ${reviewed}.`, 'You reviewed on 4 of 5 workdays this week.',
      [{ style: 'solid', count: merged, label: 'merged' }, { style: 'outlined', count: reviewed, label: 'reviewed' }], DEEP.butter),
    f('The plan', 'tick', `${pct}% of your plan got done.`, `${done} of ${total} tasks.`,
      [{ style: 'solid', count: done, label: 'done' }, { style: 'outlined', count: total - done, label: 'slipped' }], DEEP.blue, { level: done / total }),
    f('With AI', 'chat', `${sessions} Claude Code sessions.`, 'Across 4 of 5 workdays.',
      [{ style: 'solid', count: sessions, label: 'sessions' }], DEEP.lilac),
  ],
});

export const TODAY = '2026-10-31';
export const DEFAULT_ONE_ON_ONE = '2026-10-15';

export function demoHub(oneOnOneDate: string = DEFAULT_ONE_ON_ONE): RecapHub {
  return {
    today: TODAY,
    weekly: demoWeekly(),
    monthly: demoMonthly(),
    cycle: null, // A cycle recap appears once a cycle start date is set in Settings.
    oneOnOne: oneOnOneRecap(oneOnOneDate, TODAY),
    oneOnOneDate,
    earlier: [
      week('Week 42', '12 to 16 Oct', 89, 3, 9, 16, 18, 8),
      week('Week 41', '5 to 9 Oct', 80, 2, 6, 12, 15, 6),
      { kind: 'monthly', name: 'September', title: 'September', span: '1 to 30 Sep', frames: [], planPercent: null, planLine: null, note: null },
    ],
    note: 'Every recap copies as plain text or Markdown. A cycle recap appears once you set a cycle start date in Settings.',
  };
}
