import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Tempo, POSES, type PoseName } from './Tempo';
import { MarkSvg, SPECIMENS, type Bar, type Form } from '../screens/marks/mark';

// Old demo pose names map to real poses; real pose names pass straight through.
const MAP: Record<string, PoseName> = { wave: 'hello', celebrate: 'tada', sleepy: 'sleep', plain: 'metronome', point: 'lookout', cool: 'lounge' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function mount(el: HTMLElement) {
  if (el.dataset.m) return; el.dataset.m = '1';
  const raw = el.dataset.pose || 'hello';
  const pose = ((POSES as any)[raw] ? raw : MAP[raw] || 'hello') as PoseName;
  const num = (k: string) => (el.dataset[k] !== undefined && el.dataset[k] !== '' ? Number(el.dataset[k]) : undefined);
  createRoot(el).render(<Tempo pose={pose} size={Number(el.dataset.size || 104)} level={num('level')} period={num('period')} bubbles={num('bubbles')} surface={el.dataset.surface || undefined} animate={!reduce} />);
}
const scan = () => document.querySelectorAll<HTMLElement>('.tempo-host:not([data-m])').forEach(mount);
new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
scan();
(window as any).TempoPoses = Object.entries(POSES).map(([name, p]) => ({ name, moment: (p as any).moment }));

// ---- Menu-bar mark: original MarkRenderer motion (rise 0.3s with lift, seal 0.6s scale .7/opacity .4, breath 3 x 1.6s, floor .28)
const STATE_FORM: Record<string, string> = {
  first_run: 'First run', first_sync: 'First sync running', learning: 'Still learning', morning: 'Morning, not planned', planned: 'Planned, not started',
  in_rhythm: 'In rhythm', more_than_usual: 'More than usual', fewer_than_usual: 'Fewer than usual', plan_settled: 'Plan settled', wrap_up_due: 'Wrap-up due',
  sealed: 'Sealed', edited_after_wrap_up: 'Edited after wrap-up', yesterday_open: 'Yesterday still open', closed_unsealed: 'A day closed unsealed',
  on_call: 'On call', leave: 'On leave', sick: 'Off sick', holiday: 'Holiday', weekend: 'Weekend', paused: 'Capture paused', source_behind: 'A source is behind',
  nothing_logged: 'Nothing logged by wrap-up', store_problem: 'Store problem',
};
const ease = (p: number) => { const x = Math.min(1, Math.max(0, p)); return x * x * (3 - 2 * x); };
type St = { id: string; level: number };
function DemoMark({ id, level }: St) {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark');
  const prev = useRef<St>({ id, level });
  const [lv, setLv] = useState(level), [rise, setRise] = useState(1), [seal, setSeal] = useState(1), [breath, setBreath] = useState<number | null>(null);
  useEffect(() => { const o = new MutationObserver(() => setDark(document.documentElement.dataset.theme === 'dark')); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); return () => o.disconnect(); }, []);
  useEffect(() => {
    const p = prev.current; prev.current = { id, level };
    const form = SPECIMENS.find((s) => s.name === STATE_FORM[id])?.form;
    const was = SPECIMENS.find((s) => s.name === STATE_FORM[p.id])?.form;
    if (reduce || !form) { setLv(level); return; }
    let raf = 0; const t0 = performance.now();
    const rising = form.water && was?.water && level > p.level && p.id === id;
    const sealing = form.solid && !was?.solid;
    const attention = !!(form.accent || form.centre) && p.id !== id;
    const dur = Math.max(rising ? 300 : 0, sealing ? 600 : 0, attention ? 4800 : 0);
    setLv(level);
    const tick = (now: number) => {
      const t = now - t0;
      setRise(rising ? Math.min(1, t / 300) : 1);
      setSeal(sealing ? Math.min(1, t / 600) : 1);
      setBreath(attention && t < 4800 ? (t % 1600) / 1600 : null);
      if (t < dur) raf = requestAnimationFrame(tick); else { setRise(1); setSeal(1); setBreath(null); }
    };
    if (dur) raf = requestAnimationFrame(tick);
    (window as any).__markFrom = rising ? p.level : undefined;
    return () => cancelAnimationFrame(raf);
  }, [id, level]);
  const form0 = SPECIMENS.find((s) => s.name === STATE_FORM[id])?.form || SPECIMENS[5].form;
  const from = (window as any).__markFrom as number | undefined;
  const shown = from !== undefined && rise < 1 ? from + (lv - from) * ease(rise) : lv;
  const form: Form = form0.water ? { ...form0, water: { ...form0.water, level: form0.water.level !== undefined ? shown : shown } } : form0;
  const bar: Bar = dark ? 'dark' : 'light';
  const lift = from !== undefined && rise < 1 ? (rise < 0.7 ? 1.35 - 0.2 * ease(rise / 0.7) : 1.15 - 0.15 * ease((rise - 0.7) / 0.3)) : 1;
  const k = 0.7 + 0.3 * ease(seal), a = 0.4 + 0.6 * ease(seal);
  const br = breath === null ? 1 : 0.28 + 0.72 * (1 + Math.cos(2 * Math.PI * breath)) / 2;
  return (
    <span style={{ display: 'inline-block', lineHeight: 0, transform: `scale(${k})`, opacity: a, filter: lift !== 1 ? `brightness(${lift})` : undefined }}>
      <MarkSvg form={form} bar={bar} breath={br} />
    </span>
  );
}
let markRoot: ReturnType<typeof createRoot> | null = null;
(window as any).setMenuMark = (id: string, level: number) => {
  const host = document.getElementById('menubarMark'); if (!host) return;
  markRoot ??= createRoot(host); markRoot.render(<DemoMark id={id} level={level} />);
};
if ((window as any).__pendingMark) (window as any).setMenuMark(...((window as any).__pendingMark as [string, number]));
