// Recap parts. LiftBody: a card that lifts 2 points on hover. WashBody: the quiet wash on hover and press. New, not wired.
import type { ReactNode } from 'react';
export function LiftBody({ children, onClick }: { children: ReactNode; onClick?: () => void }) { return <button type="button" className="rc-lift" onClick={onClick}>{children}</button>; }
export function WashBody({ children, onClick }: { children: ReactNode; onClick?: () => void }) { return <button type="button" className="rc-wash" onClick={onClick}>{children}</button>; }
