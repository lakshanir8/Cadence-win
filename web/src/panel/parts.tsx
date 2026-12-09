// Panel parts, one per Mac view in Sources/CadenceUI/Panel. Same names. TempoSlot and PanelHighlight are new and not wired.
import type { ReactNode } from 'react';
import { Tempo, type PoseName } from '../tempo/Tempo';

/** A key hint such as ^⌥L. Decorative: the action it names carries its own words. */
export function KeyHint({ k }: { k: string }) { return <span className="kbd">{k}</span>; }
/** A small text button; `strong` is the emphasised one. */
export function PanelTextButton({ children, strong, onClick }: { children: ReactNode; strong?: boolean; onClick?: () => void }) {
  return <button className={'p-small' + (strong ? ' p-strong' : '')} onClick={onClick}>{children}</button>;
}
/** The panel's one primary action, with its key hint. */
export function PanelPrimary({ label, k, onClick }: { label: string; k: string; onClick?: () => void }) {
  return <button className="p-action" onClick={onClick}><span>{label}</span><KeyHint k={k} /></button>;
}
/** The quiet fill behind a hovered or focused row. */
export function PanelHighlight({ children }: { children: ReactNode }) { return <div className="p-hl">{children}</div>; }
/** Tempo at 44 points in the panel's header. */
export function TempoSlot({ pose }: { pose: PoseName }) { return <div className="p-tempo"><Tempo pose={pose} size={44} /></div>; }
