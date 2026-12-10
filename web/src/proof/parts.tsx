// Proof parts, one per Mac view in Sources/CadenceUI/Proof (ProofParts, ProofView). Same names, same markup.
import type { ReactNode } from 'react';

/** The card's label slot. */
export function Kicker({ children }: { children: ReactNode }) { return <div className="pf-l">{children}</div>; }
/** The sentence slot. */
export function Say({ children, big }: { children: ReactNode; big?: boolean }) { return <div className={'pf-s' + (big ? ' big' : '')}>{children}</div>; }
/** The number slot: a heavy rounded numeral with a small unit. */
export function ProofNumeral({ value, unit }: { value: ReactNode; unit: string }) { return <div className="pf-n">{value}<small>{unit}</small></div>; }
/** The comparison slot. */
export function Comparison({ children }: { children: ReactNode }) { return <div className="pf-hint">{children}</div>; }
/** A hairline in the line colour. */
export function Rule() { return <hr className="pf-rule" />; }

export function Segment({ title, on, onClick }: { title: string; on: boolean; onClick: () => void }) {
  return <button type="button" role="radio" aria-checked={on} className={on ? 'on' : ''} onClick={onClick}>{title}</button>;
}
/** The range presets. */
export function PresetBar<T extends string>({ presets, current, onPick }: { presets: { id: T; title: string }[]; current: T; onPick: (p: T) => void }) {
  return <div className="pf-seg" role="radiogroup" aria-label="Range">{presets.map((p) => <Segment key={p.id} title={p.title} on={current === p.id} onClick={() => onPick(p.id)} />)}</div>;
}
/** Custom: two dates. */
export function CustomRange({ from, to, min, max, onChange }: { from: string; to: string; min: string; max: string; onChange: (which: 'from' | 'to', v: string) => void }) {
  return (
    <div className="pf-custom">
      {(['from', 'to'] as const).map((w) => (
        <label key={w} className="pf-day"><span>{w === 'from' ? 'From' : 'To'}</span>
          <input type="date" value={w === 'from' ? from : to} min={min} max={max} onChange={(e) => onChange(w, e.target.value)} />
        </label>))}
    </div>
  );
}
/** One line of "What is included": what leaves and how much. */
export function InclusionRow({ what, how }: { what: string; how: string }) { return <div className="pf-row"><span>{what}</span><b>{how}</b></div>; }
/** A ticket key in the figure face. */
export function Ticket({ text }: { text: string }) { return <span className="pf-tk">{text}</span>; }
/** One item as the file lists it: time, family dot, title, ticket when it has one, origin. */
export function PreviewRow({ time, color, title, origin, ticket }: { time: string; color: string; title: string; origin: string; ticket?: string }) {
  return <div className="pf-see"><span className="t">{time}</span><i style={{ background: color }} /><span className="tt">{title}</span>{ticket && <Ticket text={ticket} />}<em>{origin}</em></div>;
}
/** A sealed day and its code. */
export function CodeRow({ day, note, code }: { day: string; note: string; code: string }) {
  return <div className="pf-code"><span><b>{day}</b> <em>{note}</em></span><code>{code}</code></div>;
}
/** A capsule in rest. */
export function Capsuled({ children, onClick, disabled, big, again }: { children: ReactNode; onClick?: () => void; disabled?: boolean; big?: boolean; again?: boolean }) {
  return <button type="button" className={'pf-q' + (big ? ' big' : '') + (again ? ' pf-again' : '')} disabled={disabled} onClick={onClick}>{children}</button>;
}
/** The result of Export and check or Check a file: good on a tint of itself when it passed, bad when not. */
export function OutcomeBlock({ passed, head, body, digest, digestLabel, onAgain }: { passed: boolean; head: string; body: string; digest?: string; digestLabel?: string | null; onAgain?: () => void }) {
  return (
    <div className={'pf-st ' + (passed ? 'good' : 'bad')} role="status">
      <div>{passed ? '✓ ' : ''}{head} {body}</div>
      {passed && digestLabel && <code title={digest} aria-label={`Export digest ${digest}`}>{digestLabel}</code>}
      {onAgain && <div><Capsuled again onClick={onAgain}>Export again</Capsuled></div>}
    </div>
  );
}
