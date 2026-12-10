// Settings parts, one per Mac view in Sources/CadenceUI/Settings (SettingsView, SettingsStyle, SettingsSheets). Same names.
import { useEffect, useState, type ReactNode } from 'react';
import { Sym } from '../../Sym';

export function SettingsNav<T extends string>({ panes, current, onPick }: { panes: readonly T[]; current: T; onPick: (p: T) => void }) {
  return <nav className="st-nav" aria-label="Settings panes">{panes.map((p) => <NavItem key={p} label={p} on={p === current} onClick={() => onPick(p)} />)}</nav>;
}
export function NavItem({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return <button type="button" className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} onClick={onClick}>{label}</button>;
}

/** A 44-high row with a hairline under it. It grows only for a second line of detail. */
export function RowFrame({ children, cls = '' }: { children: ReactNode; cls?: string }) {
  return <div className={'st-row ' + cls}>{children}</div>;
}
export function RowLabel({ title, detail }: { title: string; detail?: string }) {
  return <div className="st-label"><div className="st-t">{title}</div>{detail && <div className="st-d">{detail}</div>}</div>;
}

export function ChoiceButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return <button type="button" className="st-btn" onClick={onClick}>{label}</button>;
}
export function CapsuleButton({ label, quiet, onClick }: { label: string; quiet?: boolean; onClick?: () => void }) {
  return <button type="button" className={'st-capsule' + (quiet ? ' quiet' : '')} onClick={onClick}>{label}</button>;
}

/** A time as a chip. A chosen chip carries a check, so the state is not colour alone. */
export function TimeChip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return <button type="button" className={'st-chip' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick}>{on && <Sym name="checkmark" size={12} weight={2} />}{label}</button>;
}

/** Wrap-up times as one-tap chips, then "Add time". */
export function WrapChips({ shown, chosen, onToggle, onAdd }: { shown: string[]; chosen: string[]; onToggle: (t: string) => void; onAdd: () => void }) {
  return (
    <div className="st-chips">
      {shown.map((x) => <TimeChip key={x} label={x} on={chosen.includes(x)} onClick={() => onToggle(x)} />)}
      <button type="button" className="st-chip" onClick={onAdd}><Sym name="plus" size={12} weight={2} />Add time</button>
    </div>
  );
}

/** A status strip: the finding, an icon so it never relies on colour, and a tint of good or warn. */
export function StatusStrip({ text, good }: { text: string; good: boolean }) {
  return <div className={'st-strip ' + (good ? 'good' : 'warn')} role="status"><Sym name={good ? 'checkmark.circle' : 'exclamationmark.triangle'} size={14} />{text}</div>;
}

/** A command shown exactly, in a quiet block that can be selected and copied. */
export function CodeBlock({ text }: { text: string }) {
  return <pre className="st-code"><code>{text}</code></pre>;
}

export type SourceRow = { title: string; cmd: string; reads: string; tone: 'ok' | 'warn' | 'mute'; icon: string; state: string; action: string };

/** One source: its name, the exact command, what it reads and when, its state, and its one action. */
export function SourceRowView({ s, hand, onAction }: { s: SourceRow; hand: ReactNode; onAction: () => void }) {
  return (
    <div className="st-row st-src">
      <div className="st-grow">
        <div className="st-src-title">{s.title}</div>
        <div className="st-src-cmd"><bdo dir="ltr">{s.cmd}</bdo></div>
        <div className="st-d">{s.reads}</div>
      </div>
      <div className="st-right">
        <span className={'st-state ' + s.tone}>{s.icon === 'hand' ? hand : <Sym name={s.icon} size={14} />}{s.state}</span>
        <ChoiceButton label={s.action} onClick={onAction} />
      </div>
    </div>
  );
}

/** The sheet frame: 540 wide, 24 padding; secondary actions left of the primary, Esc closes. */
export function SettingsSheetFrame({ title, sentence, children, actions, onClose }: { title: string; sentence: string; children?: ReactNode; actions: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="st-scrim" onClick={onClose}>
      <div className="st-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h3 className="st-sheet-title">{title}</h3>
        <p className="st-sheet-sentence">{sentence}</p>
        {children}
        <div className="st-sheet-actions">{actions}</div>
      </div>
    </div>
  );
}

/** Approve shows exactly what will run and asks; Details shows the same text and offers Run now. */
export function SourceSheet({ row, onClose, onApprove, onRun }: { row: SourceRow; onClose: () => void; onApprove: () => void; onRun: () => void }) {
  const approve = row.action === 'Approve';
  const sentence = row.state === 'Needs approval'
    ? 'This is exactly what will run, every argument and every setting. It runs only after you approve, and asks again if it changes.'
    : `${row.state}. This is exactly what runs, as you approved it.`;
  return (
    <SettingsSheetFrame title={approve ? `Approve ${row.title}?` : row.title} sentence={sentence} onClose={onClose}
      actions={<>
        <CapsuleButton label="Cancel" quiet onClick={onClose} />
        {approve ? <CapsuleButton label="Approve this command" onClick={onApprove} /> : <CapsuleButton label="Run now" onClick={onRun} />}
      </>}>
      <CodeBlock text={row.cmd} />
      <p className="st-d wrapd">{row.reads}</p>
    </SettingsSheetFrame>
  );
}

/** Restore, guided. The flow never replaces the log: it shows the backups, where they are, and what to run to check them. */
export function RestoreSheet({ backups, onClose, onShow, onCopy }: { backups: string[]; onClose: () => void; onShow: (d: string) => void; onCopy: (t: string) => void }) {
  const cmd = 'cadence backup list --verify';
  return (
    <SettingsSheetFrame title="Restore from a backup" sentence="Restoring never overwrites your log. Cadence cannot restore from inside the app yet, so your backups stay as they are." onClose={onClose}
      actions={<><CapsuleButton label="Copy command" quiet onClick={() => onCopy(cmd)} /><CapsuleButton label="Done" onClick={onClose} /></>}>
      {backups.length === 0
        ? <p className="st-body">There are no backups yet. The first one is made today.</p>
        : <div>{backups.slice(0, 5).map((d) => <RowFrame key={d}><div className="st-t">{d}</div><div className="st-grow" /><ChoiceButton label="Show in Explorer" onClick={() => onShow(d)} /></RowFrame>)}</div>}
      <p className="st-body">To check a backup, run this in a terminal:</p>
      <CodeBlock text={cmd} />
    </SettingsSheetFrame>
  );
}

const MOD = (e: KeyboardEvent) => e.ctrlKey || e.altKey || e.metaKey;
/** Turns a key press into a shortcut like "^⌥L", or null when plain typing (needs Ctrl, Alt or Win). */
export function shortcutFrom(e: Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey' | 'key'>): string | null {
  if (!(e.ctrlKey || e.altKey || e.metaKey)) return null;
  const k = e.key.length === 1 ? e.key.toUpperCase() : '';
  if (!k || k.charCodeAt(0) <= 0x20) return null;
  return `${e.ctrlKey ? '^' : ''}${e.altKey ? '⌥' : ''}${e.shiftKey ? '⇧' : ''}${e.metaKey ? '❖' : ''}${k}`;
}

/** The shortcut key. Click it, then press the new shortcut; Esc cancels. A shortcut needs Ctrl, Alt or Win. */
export function HotkeyRecorder({ value, title, onChange }: { value: string; title: string; onChange: (v: string) => void }) {
  const [rec, setRec] = useState(false);
  useEffect(() => {
    if (!rec) return;
    const k = (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.key === 'Escape') { setRec(false); return; }
      const s = MOD(e) ? shortcutFrom(e) : null;
      if (s) { setRec(false); onChange(s); }
    };
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true);
  }, [rec, onChange]);
  return <button type="button" className={'st-key' + (rec ? ' rec' : '')} aria-label={`${title} shortcut`} aria-pressed={rec} onClick={() => setRec(!rec)}>{rec ? 'Type a shortcut' : value}</button>;
}
