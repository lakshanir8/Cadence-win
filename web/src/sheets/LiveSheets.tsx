// The sheet window (Windows twin of CadenceApp/SheetController.swift, docs/SPEC.md sections 4.4, 4.5, 4.8, 6.4): the
// morning plan and the wrap-up on the real store, in one 540 wide window that the shell opens from the tray menu.
// Esc closes it (and so does Later and Not yet); Ctrl+Enter runs the primary action. Strings follow screens/sheets.
import { useEffect, useMemo, useRef, useState } from 'react';
import { actions, backend, cliRaw, useDemo } from '../store';
import { Sym } from '../Sym';
import '../screens/sheets/sheets.css';

const ipc = (m: string) => (window as unknown as { ipc?: { postMessage: (s: string) => void } }).ipc?.postMessage(m);
const REASONS = ['Reprioritised', 'Blocked', 'Too big', 'Waiting on someone'];
const Key = ({ k }: { k: string }) => <span className="sh-key">{k}</span>;
const Steps = ({ cur, n }: { cur: number; n: number }) => <div className="sh-steps">{Array.from({ length: n }, (_, i) => <i key={i} className={i <= cur ? 'on' : ''} />)}</div>;
const dayLabel = () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });

function PlanLive() {
  const { tasks } = useDemo();
  const [draft, setDraft] = useState('');
  const add = () => { const t = draft.trim(); if (!t) return; actions.addTask(t); setDraft(''); };
  const planned = tasks.length;
  return (
    <div className="sh-card" data-sheet="plan">
      <div className="sh-kicker">{dayLabel()}</div>
      <h2 className="sh-title">What matters today?</h2>
      <div className="sh-group">{planned ? 'In your plan' : 'Nothing planned yet'}</div>
      {tasks.map((r) => (
        <div key={r.id} className="sh-pick" data-task={r.t}>
          <span className={'sh-tick' + (r.s === 'done' ? ' on' : '')}>{r.s === 'done' && <Sym name="checkmark" size={12} weight={3.2} />}</span>
          <i className="sh-dot" />
          <span className="sh-pt">{r.t}</span>
          {r.ticket && <span className="sh-tk">{r.ticket}</span>}
          {r.s === 'slipped' && <span className="sh-note">Slipped</span>}
        </div>
      ))}
      <div className="sh-add">
        <input placeholder="Add a task" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !(e.ctrlKey || e.metaKey)) add(); }} aria-label="Add a task" autoFocus />
        <button className={draft.trim() ? 'on' : ''} onClick={add}>Add</button>
      </div>
      <div className="sh-count">{planned} planned. You usually plan 3 to 5.</div>
      <div className="sh-foot"><button className="sh-btn link" onClick={() => ipc('sheet-close')}>Later</button><span className="sp" /><button className="sh-btn pri" data-act="start" onClick={() => { if (draft.trim()) add(); ipc('sheet-close'); }}>Start the day<Key k="Ctrl+↩" /></button></div>
    </div>
  );
}

type Step = { s: 'task' | 'reason' | 'ready' | 'sealed'; i: number };

function WrapLive() {
  const { tasks, sealed } = useDemo();
  // The open tasks as they were when the sheet opened, so a task that is done or moved does not shift the others. The
  // real store answers a moment after the window opens, so the list is taken at the first open task, or after 4 s.
  const [open, setOpen] = useState<typeof tasks | null>(null);
  useEffect(() => {
    if (open !== null) return;
    // Take the list once the open tasks have stopped changing for 1.5 s (the real store can answer in more than one
    // step), or after 4 s with none.
    const o = tasks.filter((t) => t.s === 'open');
    const h = setTimeout(() => setOpen(o), o.length ? 1500 : 4000);
    return () => clearTimeout(h);
  }, [tasks, open]);
  const [step, setStep] = useState<Step>({ s: 'task', i: 0 });
  const stepRef = useRef(step); stepRef.current = step;
  const list = open ?? [];
  const next = (i: number) => setStep(i + 1 < list.length ? { s: 'task', i: i + 1 } : { s: 'ready', i });
  const done = tasks.filter((t) => t.s === 'done').length;
  const seal = async (copy: boolean) => {
    if (copy && backend.real) {
      const r = await cliRaw(['standup']);
      if (r.code === 0 && r.out) ipc(`failure|copy|${btoa(unescape(encodeURIComponent(r.out)))}`);
    }
    actions.seal();
    setStep({ s: 'sealed', i: 0 });
    setTimeout(() => ipc('sheet-close'), 1800);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const st = stepRef.current;
      if (st.s === 'task' && !e.ctrlKey && !e.metaKey) {
        const t = list[st.i];
        if (e.key === 'd' || e.key === 'D') { actions.toggleTask(t.id); next(st.i); }
        else if (e.key === 'm' || e.key === 'M') setStep({ s: 'reason', i: st.i });
        else if (e.key === 'x' || e.key === 'X') { actions.dropTask(t.id); next(st.i); }
      }
      if (st.s === 'ready' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void seal(true);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  if (step.s === 'sealed' || (sealed && step.s !== 'ready')) return <div className="sh-card sh-seal" data-sheet="sealed"><h2>Sealed.</h2><p>Everything is accounted for. Rest well.</p></div>;
  if (open === null) return <div className="sh-card" data-sheet="wrap" data-step="loading"><div className="sh-kicker">Wrap up</div><h2 className="sh-title">Reading your plan</h2></div>;
  const view: Step = (step.s === 'task' || step.s === 'reason') && !list[step.i] ? { s: 'ready', i: 0 } : step;
  const n = list.length + 1;
  const cur = view.s === 'ready' ? n - 1 : view.i;
  const t = list[view.i];
  const notYet = <button className="sh-btn link" onClick={() => ipc('sheet-close')}>Not yet</button>;
  return (
    <div className="sh-card" data-sheet="wrap" data-step={view.s}>
      <Steps cur={cur} n={n} />
      {view.s === 'task' && t && <>
        <div className="sh-kicker">Wrap up, {list.length - view.i} left</div>
        <h2 className="sh-title">{t.t}</h2>
        <p className="sh-lead">How did this one go?</p>
        <div className="sh-row-btns">
          <button className="sh-btn pchoice" data-act="done" onClick={() => { actions.toggleTask(t.id); next(view.i); }}>Done<Key k="D" /></button>
          <button className="sh-btn choice" data-act="move" onClick={() => setStep({ s: 'reason', i: view.i })}>Move to tomorrow<Key k="M" /></button>
          <button className="sh-btn choice" data-act="drop" onClick={() => { actions.dropTask(t.id); next(view.i); }}>Drop it<Key k="X" /></button>
        </div>
        <div className="sh-foot">{notYet}</div>
      </>}
      {view.s === 'reason' && t && <>
        <div className="sh-kicker">Move to tomorrow</div>
        <h2 className="sh-title">{t.t}</h2>
        <p className="sh-lead">What happened? This helps your patterns, and it is never judged.</p>
        <div className="sh-row-btns">{REASONS.map((r) => <button key={r} className="sh-btn choice" data-reason={r} onClick={() => { actions.moveTask(t.id, r); next(view.i); }}>{r}</button>)}</div>
        <div className="sh-foot">{notYet}</div>
      </>}
      {view.s === 'ready' && <>
        <div className="sh-kicker">Ready to close</div>
        <h2 className="sh-title">{done} of {tasks.length} done.</h2>
        <p className="sh-lead two">Your stand-up is copied when you seal. Its last line shows this log existed today.</p>
        <div className="sh-foot">{notYet}<span className="sp" /><button className="sh-btn quiet" data-act="seal-only" onClick={() => void seal(false)}>Seal only</button><button className="sh-btn pri" data-act="seal-copy" onClick={() => void seal(true)}>Copy stand-up and seal<Key k="Ctrl+↩" /></button></div>
      </>}
    </div>
  );
}

export function SheetApp({ kind }: { kind: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') ipc('sheet-close'); else if (kind === 'plan' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ipc('sheet-close'); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [kind]);
  return <div style={{ padding: 0, background: 'var(--canvas)', minHeight: '100vh' }} data-live-sheet={kind}>{kind === 'wrap' ? <WrapLive /> : <PlanLive />}</div>;
}
