// Capture parts. Same names as the Mac view.
import type { ReactNode } from 'react';
/** A chip the line turns into: kind, value, optional family dot, and a focus ring while it is being edited. */
export function ChipEditor({ k, v, dot, focus }: { k: string; v: string; dot?: string; focus?: boolean }) {
  return <span className={`cb-chip${focus ? ' focus' : ''}`}>{dot && <i style={{ background: dot }} />}<span className="k">{k}</span><span className="v">{v}</span></span>;
}
/** A capsule control in rest. New, not wired. */
export function Pressable({ children, onClick }: { children: ReactNode; onClick?: () => void }) { return <button type="button" className="cb-press" onClick={onClick}>{children}</button>; }
