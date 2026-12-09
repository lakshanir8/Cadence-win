// Window parts, one per Mac view in Sources/CadenceUI/Window. Same names; the first group is the markup Today already drew,
// the second group (marked "new") is built from the Mac doc comments and not yet wired into a screen.
import type { ReactNode } from 'react';

/** A card's label row: its name on the left and, when it has one, a twin toggle on the right. */
export function CardLabel({ children, right }: { children: ReactNode; right?: ReactNode }) { return <div className="td-label"><span>{children}</span>{right}</div>; }
/** The quiet pill that switches a chart and its table twin. */
export function TwinToggle() { return <span className="td-twin">Table</span>; }
/** The primary capsule's body. */
export function CapsuleButtonBody({ children, small }: { children: ReactNode; small?: boolean }) { return <button className={'td-primary' + (small ? ' sm' : '')}>{children}</button>; }
/** The small row button's body. */
export function RowButtonBody({ children }: { children: ReactNode }) { return <button className="td-mini">{children}</button>; }
/** One square per item: the plan's pebbles, coloured by state. */
export function Blocks({ states }: { states: string[] }) { return <div className="td-pebbles">{states.map((s, i) => <i key={i} className={s} />)}</div>; }
/** Nothing planned and nothing found: the card that carries tasks over, or says the day is not planned yet. */
export function UnplannedCard({ children }: { children: ReactNode }) { return <div className="td-card td-pick">{children}</div>; }
/** The four card slots in the metrics column. */
export function CardSlots({ children }: { children: ReactNode }) { return <div className="td-metrics">{children}</div>; }

// New, not yet wired:
/** The tray with its count. No badge when nothing waits. */
export function InboxLabel({ count }: { count: number }) { return <span className="td-inbox">Inbox{count > 0 && <b>{count}</b>}</span>; }
/** What a section shows when it has no model to read. */
export function SectionPlaceholder({ title }: { title: string }) { return <div className="td-card td-ph">{title}</div>; }
/** What failed, in one line at the top of the window. */
export function IssueBanner({ text }: { text: string }) { return <div className="td-banner bad" role="alert">{text}</div>; }
/** "Notifications are off": reminders cannot reach you. */
export function NotificationsOffBanner() { return <div className="td-banner" role="status">Notifications are off. Reminders cannot reach you.</div>; }
/** Progress toward a range: one dot per workday, filled once sealed. */
export function LearningDots({ done, of }: { done: number; of: number }) { return <div className="td-dots" aria-label={`${done} of ${of} workdays`}>{Array.from({ length: of }, (_, i) => <i key={i} className={i < done ? 'on' : ''} />)}</div>; }
/** A card's table twin. */
export function TwinTable({ rows }: { rows: [string, string][] }) { return <table className="td-table"><tbody>{rows.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>; }
/** Days off: this week's sealed workdays. */
export function WeekCard({ sealed, of }: { sealed: number; of: number }) { return <div className="td-card"><CardLabel>This week</CardLabel><LearningDots done={sealed} of={of} /></div>; }
/** The last workday is still open: one card to wrap it up. */
export function YesterdayCard({ day, onWrap }: { day: string; onWrap?: () => void }) { return <div className="td-card"><CardLabel>{day} is still open</CardLabel><button className="td-primary sm" onClick={onWrap}>Wrap up {day}</button></div>; }
/** First run: what the window shows before setup finishes. */
export function FirstRunPlaceholder() { return <div className="td-card td-ph">Finish setup to see your day.</div>; }
/** The window's root: the page the sections sit on. */
export function WindowRoot({ children }: { children: ReactNode }) { return <div className="td-root">{children}</div>; }
