// Sheet parts, one per Mac view in Sources/CadenceUI/Sheets (SheetParts, PlanSheet, WrapUpSheet). Same names, same markup.
import type { ReactNode } from 'react';
import { Sym } from '../../Sym';

export const FAM: Record<string, string> = { review: 'var(--f-review, #5B93FF)', ownership: '#FFBE16', leadership: '#FF5FA2' };

/** The sheet's frame: fixed width, sheet padding, solid card (the Windows stand-in for glass). */
export function SheetFrame({ children, float }: { children: ReactNode; float?: boolean }) {
  return <div className={'sh-card' + (float ? ' sh-float' : '')}>{children}</div>;
}
/** The small line above a title. */
export function SheetKicker({ children }: { children: ReactNode }) { return <div className="sh-kicker">{children}</div>; }
/** The sheet's one title. */
export function SheetTitle({ children }: { children: ReactNode }) { return <h2 className="sh-title">{children}</h2>; }
/** One plain line under a title. */
export function SheetLead({ children, two }: { children: ReactNode; two?: boolean }) { return <p className={'sh-lead' + (two ? ' two' : '')}>{children}</p>; }

/** The round tick of a pick row: a ring when open, filled ink with a check when picked. */
export function PickTick({ on }: { on: boolean }) {
  return <span className={'sh-tick' + (on ? ' on' : '')}>{on && <Sym name="checkmark" size={12} weight={3.2} />}</span>;
}
/** A ticket key in the figure face, on a small track. */
export function TicketChip({ text }: { text: string }) { return <span className="sh-tk">{text}</span>; }
/** The body of a pick row: tick, family dot, title, ticket and note. */
export function PickRowBody({ on, title, ticket, fam, note }: { on: boolean; title: string; ticket?: string; fam?: string; note?: string }) {
  return (
    <>
      <PickTick on={on} />
      {fam ? <i className="sh-dot" style={{ background: FAM[fam] }} /> : <i className="sh-dot" />}
      <span className="sh-pt">{title}</span>
      {ticket && <TicketChip text={ticket} />}
      {note && <span className="sh-note">{note}</span>}
    </>
  );
}
/** The Add button's body: quiet until there is text to add. */
export function AddButtonBody({ ready, onClick }: { ready: boolean; onClick: () => void }) {
  return <button className={ready ? 'on' : ''} onClick={onClick}>Add</button>;
}

export const Key = ({ k }: { k: string }) => <span className="sh-key">{k}</span>;
/** A sheet button: a label and, when it has one, its key. */
export function SheetButtonBody({ kind, label, k, onClick }: { kind: string; label: string; k?: string; onClick?: () => void }) {
  return <button className={'sh-btn ' + kind} onClick={onClick}>{label}{k && <Key k={k} />}</button>;
}
/** The footer: secondary actions on the left, then the primary rightmost. */
export function SheetFooter({ children }: { children: ReactNode }) { return <div className="sh-foot">{children}</div>; }
/** What failed, in one line above the footer, while the answers stay on screen. */
export function SheetIssue({ text }: { text: string }) {
  return <div className="sh-issue" role="alert"><Sym name="exclamationmark.triangle" size={14} />{text}</div>;
}
/** Where Tempo goes in a sheet. Empty when there is no renderer or Tempo is hidden. */
export function SheetTempoSlot({ children }: { children?: ReactNode }) { return children ? <div className="sh-tempo">{children}</div> : null; }
/** The stand-up as it will read. Skeleton lines while it is read; hidden in discreet mode, since it has titles. */
export function StandupPreview({ text, discreet, loading }: { text: string; discreet?: boolean; loading?: boolean }) {
  if (discreet) return null;
  if (loading) return <div className="sh-stand skel" aria-busy="true"><i /><i /><i /></div>;
  return <div className="sh-stand"><span>{text}</span></div>;
}
/** A tile: tap to count, press and hold for a note. Unset reads "-". */
export function SignalTile({ label, fam, count, onTap }: { label: string; fam: string; count?: number; onTap: () => void }) {
  return <button className="sh-tile" onClick={onTap}><i className="sh-dot" style={{ background: FAM[fam] }} /><b>{label}</b><em>{count ? count : '-'}</em></button>;
}
