// Sheets: the morning plan, the wrap-up in each step, and the sealing end state.
// Strings and geometry from Sources/CadenceUI/Sheets (PlanSheet, WrapUpSheet, SealingView, SheetParts).
import { useState } from 'react';
import { Sym } from '../../Sym';
import { Key, FAM, SheetFrame, SheetKicker, SheetTitle, SheetLead, PickRowBody, AddButtonBody, SheetButtonBody, SheetFooter, StandupPreview, SignalTile } from './parts';
import './sheets.css';

export const meta = { key: 'sheets', label: 'Sheets', title: 'Sheets: plan, wrap-up, sealing' };

const REASONS = ['Reprioritised', 'Blocked', 'Too big', 'Waiting on someone'];
const OPEN = ['Draft the idempotency ADR', 'Prototype webhook replay tool'];
const STANDUP = `*Thu 29 Oct*
Done
\u2022 Shipped retry budget for capture path (ACME-482913), PR #412 merged
\u2022 Reviewed settlement batching RFC
\u2022 Paired on the flaky ledger test
Reviews 3 \u00B7 PRs merged 1 \u00B7 Claude Code 4 sessions
Next
\u2022 Draft idempotency ADR (slipped: reprioritised)
\u2022 Prototype webhook replay tool (ACME-000000)
Blockers: none`;
const Steps = ({ cur, n }: { cur: number; n: number }) => <div className="sh-steps">{Array.from({ length: n }, (_, i) => <i key={i} className={i <= cur ? 'on' : ''} />)}</div>;
const Card = SheetFrame;

type Row = { id: string; g: 'c' | 's' | 'a'; t: string; ticket?: string; fam?: string; note?: string };
const ROWS: Row[] = [
  { id: 'c1', g: 'c', t: 'Draft the idempotency ADR', note: 'Carried' },
  { id: 'c2', g: 'c', t: 'Prototype webhook replay tool', ticket: 'ACME-000000', note: 'Carried' },
  { id: 's0', g: 's', t: 'Review the proof export PR', fam: 'review', note: 'Review requested on GitHub' },
  { id: 's1', g: 's', t: 'Follow up on the webhook retry alert', fam: 'ownership', note: "From yesterday's incident" },
  { id: 'a1', g: 'a', t: 'Ship retry budget for capture path ACME-482913' },
];
const GROUPS: [Row['g'], string][] = [['c', 'Carried over'], ['s', 'Suggested from your sources'], ['a', 'Added by you']];

export function PlanSheet({ float, interactive }: { float?: boolean; interactive?: boolean }) {
  const [rows, setRows] = useState(ROWS);
  const [picked, setPicked] = useState(new Set(['c1', 'c2', 's0', 'a1']));
  const [draft, setDraft] = useState('');
  const add = () => { const t = draft.trim(); if (!t || !interactive) return; const id = 'x' + rows.length; setRows([...rows, { id, g: 'a', t }]); setPicked(new Set([...picked, id])); setDraft(''); };
  const planned = rows.filter((r) => picked.has(r.id)).length;
  const toggle = (r: Row) => { if (!interactive || r.g === 'a') return; const n = new Set(picked); n.has(r.id) ? n.delete(r.id) : n.add(r.id); setPicked(n); };
  return (
    <Card float={float}>
      <SheetKicker>Thursday, 29 Oct</SheetKicker>
      <SheetTitle>What matters today?</SheetTitle>
      {GROUPS.map(([g, label]) => rows.some((r) => r.g === g) && (
        <div key={g}>
          <div className="sh-group">{label}</div>
          {rows.filter((r) => r.g === g).map((r) => (
            <button key={r.id} className="sh-pick" disabled={r.g === 'a'} onClick={() => toggle(r)}>
              <PickRowBody on={picked.has(r.id)} title={r.t} ticket={r.ticket} fam={r.fam} note={r.note} />
            </button>
          ))}
        </div>
      ))}
      <div className="sh-add">
        <input placeholder="Add a task" value={draft} readOnly={!interactive} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label="Add a task" />
        <AddButtonBody ready={!!draft.trim()} onClick={add} />
      </div>
      <div className="sh-count">{planned} planned. You usually plan 3 to 5, and suggestions only join your plan if you pick them.</div>
      <div className="sh-off"><span>Not working today:</span><button className="sh-btn small">Leave</button><button className="sh-btn small">Sick</button><button className="sh-btn small">Holiday</button></div>
      <SheetFooter><SheetButtonBody kind="link" label="Later" /><span className="sp" /><SheetButtonBody kind="pri" label="Start the day" k={'\u2318\u21A9'} /></SheetFooter>
    </Card>
  );
}

export type WStep = { s: 'task' | 'reason' | 'signals' | 'ready'; i?: number };
const WEEK = 'Thursday';
export function WrapSheet({ step, yesterday, counts = {}, float, onGo, onSeal }: { step: WStep; yesterday?: boolean; counts?: Record<number, number>; float?: boolean; onGo?: (s: WStep) => void; onSeal?: () => void }) {
  const n = OPEN.length + (yesterday ? 1 : 2);
  const idx = step.s === 'task' || step.s === 'reason' ? step.i ?? 0 : step.s === 'signals' ? OPEN.length : n - 1;
  const go = (s: WStep) => onGo && onGo(s);
  const next = () => { const i = (step.i ?? 0) + 1; go(i < OPEN.length ? { s: 'task', i } : yesterday ? { s: 'ready' } : { s: 'signals' }); };
  const move = yesterday ? 'Move to Friday' : 'Move to tomorrow';
  const notYet = <button className="sh-btn link">Not yet</button>;
  const SIG: [string, string][] = [['Led a meeting', 'leadership'], ['Challenged a decision', 'leadership'], ['Mentored someone', 'leadership'], ['Handled an incident', 'ownership']];
  return (
    <Card float={float}>
      <Steps cur={idx} n={n} />
      {step.s === 'task' && <>
        <SheetKicker>{yesterday ? `Wrap up ${WEEK}, ${OPEN.length - idx} left` : `Wrap up, ${OPEN.length - idx} left`}</SheetKicker>
        <SheetTitle>{OPEN[step.i ?? 0]}</SheetTitle>
        <SheetLead>How did this one go?</SheetLead>
        <div className="sh-row-btns">
          <button className="sh-btn pchoice" onClick={next}>Done<Key k="D" /></button>
          <button className="sh-btn choice" onClick={() => go({ s: 'reason', i: step.i })}>{move}<Key k="M" /></button>
          <button className="sh-btn choice" onClick={next}>Drop it<Key k="X" /></button>
        </div>
        <SheetFooter>{notYet}</SheetFooter>
      </>}
      {step.s === 'reason' && <>
        <SheetKicker>{move}</SheetKicker>
        <SheetTitle>{OPEN[step.i ?? 0]}</SheetTitle>
        <SheetLead>What happened? This helps your patterns, and it is never judged.</SheetLead>
        <div className="sh-row-btns">{REASONS.map((r) => <button key={r} className="sh-btn choice" onClick={next}>{r}</button>)}</div>
        <SheetFooter>{notYet}</SheetFooter>
      </>}
      {step.s === 'signals' && <>
        <SheetKicker>Anything else today?</SheetKicker>
        <SheetTitle>Tap what happened.</SheetTitle>
        <SheetLead>Tap to count, and press and hold to add a note.</SheetLead>
        <div className="sh-tiles">{SIG.map(([l, f], i) => <SignalTile key={l} label={l} fam={f} count={counts[i]} onTap={() => onGo && onGo({ s: 'signals', i: i + 100 })} />)}</div>
        <SheetFooter>{notYet}<span className="sp" /><button className="sh-btn pri" onClick={() => go({ s: 'ready' })}>Continue<Key k={'\u2318\u21A9'} /></button></SheetFooter>
      </>}
      {step.s === 'ready' && <>
        <SheetKicker>{yesterday ? `Ready to close ${WEEK}` : 'Ready to close'}</SheetKicker>
        <SheetTitle>3 of 5 done, and 7 items logged.</SheetTitle>
        {yesterday ? <>
          <SheetLead two>This will show as sealed the next morning, on your log and in any proof.</SheetLead>
          <SheetFooter>{notYet}<span className="sp" /><button className="sh-btn pri" onClick={onSeal}>Seal {WEEK}<Key k={'\u2318\u21A9'} /></button></SheetFooter>
        </> : <>
          <SheetLead two>Your stand-up is ready. Sent to your team, its last line shows this log existed today.</SheetLead>
          <StandupPreview text={STANDUP} />
          <SheetFooter>{notYet}<span className="sp" /><button className="sh-btn quiet" onClick={onSeal}>Seal only</button><button className="sh-btn pri" onClick={onSeal}>Copy stand-up and seal<Key k={'\u2318\u21A9'} /></button></SheetFooter>
          <div className="sh-count">A code only helps if it reaches someone else, so copying is the default.</div>
        </>}
      </>}
    </Card>
  );
}

export function Sealing({ float }: { float?: boolean }) {
  return <div className={'sh-card sh-seal' + (float ? ' sh-float' : '')}><h2>Sealed.</h2><p>Everything is accounted for. Rest well.</p></div>;
}

function LiveWrap({ yesterday }: { yesterday?: boolean }) {
  const [step, setStep] = useState<WStep>({ s: 'task', i: 0 });
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [sealed, setSealed] = useState(false);
  if (sealed) return <div onClick={() => { setSealed(false); setStep({ s: 'task', i: 0 }); }}><Sealing float /></div>;
  const go = (s: WStep) => {
    if (s.s === 'signals' && (s.i ?? 0) >= 100) { const k = (s.i as number) - 100; setCounts({ ...counts, [k]: (counts[k] || 0) + 1 }); return; }
    setStep(s);
  };
  return <WrapSheet step={step} yesterday={yesterday} counts={counts} float onGo={go} onSeal={() => setSealed(true)} />;
}

export default function Screen() {
  return (
    <div className="sh-page">
      <div><h3>Morning plan (tick, add)</h3><PlanSheet float interactive /></div>
      <div><h3>Wrap-up, today (click through, Seal to see the end state, click it to restart)</h3><LiveWrap /></div>
      <div><h3>Wrap-up, yesterday inside its grace window</h3><LiveWrap yesterday /></div>
      <div><h3>Sealing, the end state</h3><Sealing float /></div>
    </div>
  );
}

// Harness: the original light sheet is near the canvas colour, so diff.py boxes its content at the padding edge.
// In light the sheet is cropped to the same inset so both align; dark and the green sealing sheet are the card itself.
export function parity(name: string) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const crop = (el: any, cls = '') => (dark ? el : <div className={'sh-crop ' + cls}>{el}</div>);
  const w = (step: WStep, yesterday = false, counts: Record<number, number> = {}) => crop(<WrapSheet step={step} yesterday={yesterday} counts={counts} />);
  switch (name) {
    case 'morning-plan': return crop(<PlanSheet />, 't4');
    case 'sealing': return <Sealing />;
    case 'wrap-up-task': return w({ s: 'task', i: 0 });
    case 'wrap-up-reason': return w({ s: 'reason', i: 0 });
    case 'wrap-up-signals': return w({ s: 'signals' }, false, { 0: 1, 2: 2 });
    case 'wrap-up-ready': return w({ s: 'ready' });
    case 'wrap-up-yesterday-task': return w({ s: 'task', i: 1 }, true);
    case 'wrap-up-yesterday-ready': return w({ s: 'ready' }, true);
  }
  return null;
}
