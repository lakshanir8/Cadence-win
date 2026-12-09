// FlowRow: children laid left to right, wrapping to a new row. New, not wired.
import type { ReactNode } from 'react';
export function FlowRow({ children, gap = 8 }: { children: ReactNode; gap?: number }) { return <div style={{ display: 'flex', flexWrap: 'wrap', gap }}>{children}</div>; }
