// First-run parts. Same names as the Mac view, same markup.
import type { ReactNode } from 'react';
/** A body paragraph of a step. */
export function Paragraph({ children }: { children: ReactNode }) { return <p className="fr-p">{children}</p>; }
/** A quiet hint under a control, pointing at Settings. */
export function SettingsHint({ children }: { children: ReactNode }) { return <p className="fr-hint">{children}</p>; }
