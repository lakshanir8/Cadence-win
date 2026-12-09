// Window parts, one per Mac view in Sources/CadenceUI/Window. Same names; the first group is the markup Today already drew,
// the later groups are the remaining Window views, wired into screens/today-states or kept until a screen shows them.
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

// Second group: wired into screens/today-states/StateView.tsx, rendering exactly its markup (td-s classes).
/** The metric card's body (Mac CardSlots in TodayControls): label, sentence, numeral, comparison, always in this order. */
export function CardSlots({ label, sentence, value, comparison }: { label: ReactNode; sentence: string; value: ReactNode; comparison: string }) {
  return (<>
    <div className="td-s-label">{label}</div>
    <div className="td-s-sent">{sentence}</div>
    {value}
    <div className="td-s-cmp">{comparison}</div>
  </>);
}
/** Days off (Mac WeekCard): this week's sealed workdays, a card around CardSlots. */
export function WeekCard({ value, className }: { value: ReactNode; className?: string }) {
  return (
    <div className={'td-s-card' + (className ? ' ' + className : '')}>
      <CardSlots label="This week" sentence="You sealed" value={value} comparison="Days off are never counted against you" />
    </div>
  );
}
/** Nothing planned and nothing found (Mac UnplannedCard): carried tasks or "not planned yet", a log field and the action. */
export function UnplannedCard({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return <div className="td-s-card"><div className="td-s-claim">{title}</div>{children}</div>;
}
/** The last workday is still open (Mac YesterdayCard): one card to wrap it up. */
export function YesterdayCard({ line, detail, actions }: { line: string; detail: string; actions?: ReactNode }) {
  return <div className="td-s-card yest"><div className="txt"><div className="l">{line}</div><div className="d">{detail}</div></div>{actions}</div>;
}
/** First run, when the setup steps cannot be shown (Mac FirstRunPlaceholder). */
export function FirstRunPlaceholder() {
  return <div className="td-s-card"><div className="td-s-claim">Setup</div><div className="td-s-sent2">Cadence could not start setup. Quit Cadence and open it again to try once more.</div></div>;
}
/** Progress toward a range (Mac LearningDots in TodayHero): one dot per workday, filled as they are logged. */
export function LearningDots({ done, of, ink, caption }: { done: number; of: number; ink: string; caption: string }) {
  return (<>
    <div className="dots">{Array.from({ length: of }, (_, i) => <i key={i} style={i < done ? { background: ink } : { boxShadow: `inset 0 0 0 2px ${ink}` }} />)}</div>
    <div className="cap">{caption}</div>
  </>);
}

// Third group: no web screen shows these yet, so they stay unwired. Window chrome (WindowRoot, InboxLabel) and the
// conditional banners (IssueBanner, NotificationsOffBanner) belong to the window frame, which the web demo does not
// draw; SectionPlaceholder shows only when a section has no model; TwinTable shows only when a card's Table twin is on.
/** The tray with its count. No badge when nothing waits. */
export function InboxLabel({ count }: { count: number }) { return <span className="td-inbox">Inbox{count > 0 && <b>{count}</b>}</span>; }
/** What a section shows when it has no model to read. */
export function SectionPlaceholder({ title }: { title: string }) { return <div className="td-card td-ph">{title}</div>; }
/** What failed, in one line at the top of the window. */
export function IssueBanner({ text }: { text: string }) { return <div className="td-banner bad" role="alert">{text}</div>; }
/** "Notifications are off": reminders cannot reach you. */
export function NotificationsOffBanner() { return <div className="td-banner" role="status">Notifications are off. Reminders cannot reach you.</div>; }
/** A card's table twin. */
export function TwinTable({ rows }: { rows: [string, string][] }) { return <table className="td-table"><tbody>{rows.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>; }
/** The window's root: the page the sections sit on. */
export function WindowRoot({ children }: { children: ReactNode }) { return <div className="td-root">{children}</div>; }
