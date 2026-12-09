// Log parts, one per Mac view in Sources/CadenceUI/Log (LogParts.swift, LogFieldParts.swift). Same names on purpose.
import type { ReactNode } from 'react';
import { Sym } from '../Sym';
import { Tempo } from '../tempo/Tempo';

export type Fam = 'delivery' | 'review' | 'initiative' | 'ownership' | 'leadership' | 'ai';
export const FAM: Record<Fam, string> = { delivery: '#22C98A', review: '#5B93FF', initiative: '#FF8438', ownership: '#FFBE16', leadership: '#FF5FA2', ai: '#7B61FF' };
export const FAM_NAME: Record<Fam, string> = { delivery: 'Delivery', review: 'Review', initiative: 'Initiative', ownership: 'Ownership', leadership: 'Leadership', ai: 'AI' };

/** A work colour as a dot. In the light theme it gains an ink hairline (Mac FamilyDot.edged). Never the only carrier: a word sits beside it. */
export function FamilyDot({ family, size = 10 }: { family: Fam; size?: number }) {
  return <i className="fd" aria-hidden style={{ background: FAM[family], width: size, height: size }} />;
}

/** Label and control on the first line, title on the second (SectionHead). */
export function SectionHead({ label, title, control }: { label: string; title: string; control?: ReactNode }) {
  return (<>
    <div className="li-top"><div className="li-sec">{label}</div>{control}</div>
    <h2 className="li-h">{title}</h2>
  </>);
}

/** The origin as a quiet badge: the ledger's word, never a celebratory pill. */
export function OriginBadge({ origin }: { origin: string }) {
  return <span className="org">{origin}</span>;
}

/** A ticket key in the figure face on track, 20 high. */
export function LogTicketChip({ ticket }: { ticket: string }) {
  return <span className="li-ticket">{ticket}</span>;
}

/** "After wrap-up": an entry added after its day was sealed. */
export function AfterWrapUpMark({ text = 'After wrap-up' }: { text?: string }) {
  return <span className="late">{text}</span>;
}

/** A filter chip, 28 high: card at rest, ink when on. */
export function FilterChip({ label, on, family, onClick }: { label: string; on: boolean; family?: Fam | null; onClick?: () => void }) {
  return <button onClick={onClick} aria-pressed={on} className={`li-chip${on ? ' on' : ''}`}>{family && <FamilyDot family={family} size={9} />}{label}</button>;
}

/** A square icon button, 28, such as Close details. */
export function IconButton({ symbol, label, onClick }: { symbol: string; label: string; onClick?: () => void }) {
  return <button className="li-icon" aria-label={label} onClick={onClick}><Sym name={symbol} size={14} /></button>;
}

/** The window's capsule buttons: primary in ink on canvas, quiet and choice on track. */
export function WindowButton({ kind, label, onClick }: { kind: 'primary' | 'quiet' | 'choice'; label: string; onClick?: () => void }) {
  const cls = kind === 'primary' ? 'li-p' : kind === 'quiet' ? 'li-q' : 'cb-choice';
  return <button className={cls} onClick={onClick}>{label}</button>;
}

/** Why an edit was refused, under the field: warn, so it reads as a stop. */
export function EditProblem({ text }: { text: string }) {
  return <div className="li-problem" role="status">{text}</div>;
}

/** A title as a field on track: Return saves, Esc cancels. */
export function InlineTitleField({ value, onChange, onSave, onCancel, problem, className = 'li-edit' }: { value: string; onChange: (v: string) => void; onSave: () => void; onCancel: () => void; problem?: string; className?: string }) {
  return (<>
    <input className={className} autoFocus value={value} onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') onSave(); if (e.key === 'Escape') onCancel(); }} onBlur={onSave} />
    {problem && <EditProblem text={problem} />}
  </>);
}

/** A small capsule inside a field (FieldChipBody). */
export function FieldChipBody({ children, onClick, label }: { children: ReactNode; onClick?: () => void; label?: string }) {
  return <button className="li-fchip" onClick={onClick} aria-label={label}>{children}</button>;
}

/** The kind a typed line will save as, in its work colour with its name. A click cycles the kinds the person logs. */
export function LogKindChip({ family, name, onPick }: { family: Fam; name: string; onPick?: () => void }) {
  return <FieldChipBody onClick={onPick} label={`Kind, ${name}. Change kind`}><FamilyDot family={family} size={9} />{name}</FieldChipBody>;
}

/** The link a typed line carries, named: "PR #88". Information only. */
export function LogLinkChip({ name }: { name: string }) {
  return <span className="li-fchip static"><Sym name="link" size={11} />{name}</span>;
}

/** A small link glyph that opens a link in the default browser. Only http and https addresses open. */
export function LinkGlyphButton({ url, label }: { url: string; label: string }) {
  if (!/^https?:\/\//i.test(url)) return null;
  return <a className="li-icon" href={url} target="_blank" rel="noreferrer noopener" aria-label={label} title={label}><Sym name="link" size={14} /></a>;
}

/** A link line in the detail card: name beside the glyph that opens it. */
export function LogLinkRow({ name, url }: { name: string; url: string }) {
  return <div className="li-link"><LogLinkChip name={name} /><LinkGlyphButton url={url} label={`Open ${name}`} /></div>;
}

/** Inline editor for a link: name and address on two fields. */
export function InlineLinkField({ name, url, onChange }: { name: string; url: string; onChange: (name: string, url: string) => void }) {
  return (
    <div className="li-linkfield">
      <input aria-label="Link name" value={name} onChange={(e) => onChange(e.target.value, url)} placeholder="PR #88" />
      <input aria-label="Link address" value={url} onChange={(e) => onChange(name, e.target.value)} placeholder="https://" />
    </div>
  );
}

/** An empty list: what it is, a line on what to do (ListEmptyState). */
export function ListEmptyState({ title, line }: { title: string; line: string }) {
  return <div className="li-empty"><Tempo pose="broom" size={96} /><b>{title}</b><span>{line}</span></div>;
}

/** One row of a day (LogRow with LogRowLabel). */
export function LogRow({ time, family, title, origin, tag, ticket, link, sel, onClick }: { time: string; family: Fam; title: string; origin: string; tag?: string; ticket?: string; link?: string; sel?: boolean; onClick?: () => void }) {
  return (
    <div onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined} className={`li-row${sel ? ' sel' : ''}`}>
      <span className="time">{time}</span><FamilyDot family={family} /><span className="tt">{title}</span>
      {ticket && <LogTicketChip ticket={ticket} />}{tag && <AfterWrapUpMark text={tag} />}{link && <span className="li-rowlink"><LinkGlyphButton url={link} label="Open link" /></span>}<OriginBadge origin={origin} />
    </div>
  );
}

/** A day's heading and its run of rows (LogDayRows). */
export function LogDayRows({ day, one, children }: { day: string; one?: boolean; children: ReactNode }) {
  return <div><div className="li-day">{day}</div><div className={`li-group${one ? ' one' : ''}`}>{children}</div></div>;
}

/** The history list in the detail card, with the rule on its left. */
export function HistoryList({ events }: { events: [string, string, string][] }) {
  return (<>
    <div className="li-hist">History</div>
    {events.map(([t, a, b]) => <div key={t} className="li-ev"><span>{t}</span><b>{a}</b><em>{b}</em></div>)}
  </>);
}

/** The detail panel beside the list (LogDetailCard). */
export function LogDetailCard({ kind, title, origin, onClose, titleNode, history, links, actions, foot = 'Edits add a version. Nothing is overwritten.' }: { kind: string; title: string; origin: string; onClose: () => void; titleNode?: ReactNode; history?: [string, string, string][]; links?: { name: string; url: string }[]; actions: ReactNode; foot?: string }) {
  return (
    <aside className="li-detail">
      <div className="li-dh"><span>{kind}</span><IconButton symbol="xmark" label="Close" onClick={onClose} /></div>
      {titleNode ?? <h3>{title}</h3>}
      <p className="origin">Origin is set once and never changes: {origin}.</p>
      {links?.map((l) => <LogLinkRow key={l.url} name={l.name} url={l.url} />)}
      {history && <HistoryList events={history} />}
      <div className="li-btns">{actions}</div>
      <p className="foot">{foot}</p>
    </aside>
  );
}

/** A log row's label: time, then the family dot. New, not wired (LogRow draws its own). */
export function LogRowLabel({ time, family }: { time: string; family: Fam }) { return <span className="li-rowlabel"><span className="li-time">{time}</span><FamilyDot family={family} /></span>; }
/** One proposal on its card: family dot, title, origin and its two actions. New, not wired. */
export function InboxCard({ family, title, origin, onAccept, onDismiss }: { family: Fam; title: string; origin: string; onAccept?: () => void; onDismiss?: () => void }) {
  return (
    <div className="li-inboxcard"><FamilyDot family={family} /><span className="li-title">{title}</span><OriginBadge origin={origin} />
      <button type="button" className="li-btn" onClick={onAccept}>Accept</button><button type="button" className="li-btn quiet" onClick={onDismiss}>Dismiss</button></div>
  );
}
