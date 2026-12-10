// The tray mark: the same 24-state mark the Mac menu bar shows (screens/marks), drawn from the real day and sent to the
// shell as a PNG. Only states the app can know from the day's data are chosen here; the rest of the 24 (first sync,
// learning, on call, leave, wrap-up due, a source is behind) need data the shell does not have yet.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarkSvg, SPECIMENS, type Bar, type Form } from '../screens/marks/mark';

/// `named` forces one of the 24 states by its name, for states the app knows from data it has (On leave, Wrap-up due) and
/// for the test hook, which draws all 24. The other fields pick a state from the day's counts.
export type DayFacts = { planned: number; resolved: number; entries: number; sealed: boolean; paused: boolean; weekend: boolean; named?: string };

export const ALL_STATES = SPECIMENS.map((s) => s.name);

export function pickState(f: DayFacts): { name: string; form: Form } {
  const by = (n: string) => SPECIMENS.find((s) => s.name === n)!;
  let name: string;
  if (f.named && SPECIMENS.some((x) => x.name === f.named)) name = f.named;
  else if (f.paused) name = 'Capture paused';
  else if (f.sealed) name = 'Sealed';
  else if (f.weekend && f.planned === 0 && f.entries === 0) name = 'Weekend';
  else if (f.planned === 0 && f.entries === 0) name = 'Morning, not planned';
  else if (f.planned > 0 && f.resolved === 0 && f.entries === 0) name = 'Planned, not started';
  else if (f.planned > 0 && f.resolved >= f.planned) name = 'Plan settled';
  else name = 'In rhythm';
  const base = by(name);
  const form: Form = JSON.parse(JSON.stringify(base.form));
  if (form.water && f.planned > 0 && ['In rhythm', 'Plan settled', 'Capture paused', 'More than usual', 'Fewer than usual', 'On call', 'Wrap-up due', 'A source is behind', 'Still learning', 'First sync running'].includes(name)) {
    form.water.level = Math.max(0, Math.min(1, f.resolved / f.planned));
  }
  return { name, form };
}

/// PNG of the mark as base64 (no data: prefix), 2x of the 18 pt mark, on a transparent ground.
export async function markPng(form: Form, bar: Bar): Promise<string> {
  let svg = renderToStaticMarkup(createElement(MarkSvg, { form, bar }));
  if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(new Error('mark svg did not load')); img.src = url; });
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0, 32, 32);
    return c.toDataURL('image/png').split(',')[1];
  } finally { URL.revokeObjectURL(url); }
}

/// Test hook (shell started with CADENCE_MARKTEST): draws every state the app can pick from the day's data, one after
/// another, so CI can see each image reach the tray. The real day is not used.
export async function runMarkTest(send: (m: string) => void): Promise<void> {
  const base: DayFacts = { planned: 0, resolved: 0, entries: 0, sealed: false, paused: false, weekend: false };
  const cases: DayFacts[] = [
    { ...base, paused: true }, { ...base, sealed: true }, { ...base, weekend: true }, { ...base },
    { ...base, planned: 3 }, { ...base, planned: 4, resolved: 2 }, { ...base, planned: 2, resolved: 2 },
  ];
  for (const c of cases) {
    const { name, form } = pickState(c);
    try { send(`icon|${name}|${await markPng(form, 'light')}`); } catch (e) { send(`icon-fail|${String(e)}`); }
    await new Promise((r) => setTimeout(r, 700));
  }
  // Then every one of the 24 by name, so CI sees each image reach the real tray. These are drawn from the specimen
  // forms, not picked from real data: only the first seven above, plus On leave and Wrap-up due, are chosen by the app.
  for (const n of ALL_STATES) {
    const { name, form } = pickState({ ...base, named: n });
    try { send(`icon|${name}|${await markPng(form, 'light')}`); } catch (e) { send(`icon-fail|${String(e)}`); }
    await new Promise((r) => setTimeout(r, 500));
  }
}

/// The names `cadence mark --json` gives (DayStory.State) and the specimen each one draws.
export const STORY_TO_MARK: Record<string, string> = {
  store_problem: 'Store problem', paused: 'Capture paused', sealed: 'Sealed', edited_after_wrap_up: 'Edited after wrap-up',
  yesterday_open: 'Yesterday still open', closed_unsealed: 'A day closed unsealed', leave: 'On leave', sick: 'Off sick',
  holiday: 'Holiday', weekend: 'Weekend', first_run: 'First run', first_sync: 'First sync running', learning: 'Still learning',
  source_behind: 'A source is behind', on_call: 'On call', wrap_up_due: 'Wrap-up due', nothing_logged: 'Nothing logged by wrap-up',
  plan_settled: 'Plan settled', morning: 'Morning, not planned', planned: 'Planned, not started', in_rhythm: 'In rhythm',
  more_than_usual: 'More than usual', fewer_than_usual: 'Fewer than usual',
};

/// The state the app's own core picks for now (`cadence mark`), as a mark name, with the day's counts for the water level.
export async function storyMark(run: (args: string[]) => Promise<{ code: number; out: string }>): Promise<{ named: string; planned: number; resolved: number; state: string } | null> {
  try {
    const r = await run(['mark', '--json']);
    if (r.code !== 0) return null;
    const j = JSON.parse(r.out);
    const named = STORY_TO_MARK[j.state as string];
    return named ? { named, planned: Number(j.planned) || 0, resolved: Number(j.resolved) || 0, state: String(j.state) } : null;
  } catch { return null; }
}
