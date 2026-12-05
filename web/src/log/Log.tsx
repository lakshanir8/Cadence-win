// Log and Inbox, from Sources/CadenceUI/Log and Inbox. Invented entries; click handlers not wired.
import { Tempo } from '../tempo/Tempo';
import './log.css';

type Fam = 'delivery' | 'review' | 'initiative' | 'ownership' | 'leadership' | 'ai';
const FAM: Record<Fam, string> = { delivery: '#22C98A', review: '#5B93FF', initiative: '#FF8438', ownership: '#FFBE16', leadership: '#FF5FA2', ai: '#7B61FF' };
const FILTERS: [string, Fam | null][] = [['All', null], ['Delivery', 'delivery'], ['Review', 'review'], ['Initiative', 'initiative'], ['Ownership', 'ownership'], ['Leadership', 'leadership'], ['AI', 'ai']];
const ORIGINS = ['Observed', 'Collected', 'Agent', 'Self'];
type Row = { t: string; f: Fam; title: string; o: string; tag?: string; sel?: boolean };
const DAYS: { d: string; rows: Row[] }[] = [
  { d: 'Today', rows: [{ t: '15:10', f: 'initiative', title: 'Started the ACME webhook replay plan', o: 'agent', sel: true }] },
  { d: 'Thu 29 Oct', rows: [
    { t: '18:40', f: 'ownership', title: 'Handled the ACME backup alert', o: 'self', tag: 'After wrap-up' }, { t: '16:23', f: 'delivery', title: 'Wrote up the retry budget decision', o: 'self' },
    { t: '15:41', f: 'leadership', title: 'Idempotency keys for refunds with finance', o: 'self' }, { t: '14:20', f: 'review', title: 'Reviewed dead letter script', o: 'collected' },
    { t: '12:56', f: 'review', title: 'Reviewed replay prototype', o: 'collected' }, { t: '12:17', f: 'delivery', title: 'ACME-482913 Ship retry budget for capture path', o: 'collected' },
    { t: '10:54', f: 'review', title: 'Reviewed capture timeout change', o: 'collected' }] },
  { d: 'Wed 28 Oct', rows: [{ t: '16:55', f: 'delivery', title: 'Pairing on the webhook matrix', o: 'self' }, { t: '16:23', f: 'leadership', title: 'Coached on writing a design doc', o: 'self' }, { t: '15:53', f: 'leadership', title: 'Architecture review for settlement writes', o: 'self' }] },
];
const INBOX = [
  { f: 'leadership' as Fam, title: 'Raised the ACME retry default in design review', sub: 'Today, 17:45. From your dictation.', o: 'self', a: 'Edit' },
  { f: 'delivery' as Fam, title: 'Refactored the ACME ledger append path and', sub: 'Today, 15:40. Proposed by an agent.', o: 'agent', a: 'Done', editing: true },
  { f: 'review' as Fam, title: 'Reviewed three ACME webhook PRs', sub: 'Mon 5 Oct. From the October backfill.', o: 'self', a: 'Edit' },
];

export function LogInbox() {
  return (
    <div className="li">
      <section className="li-log">
        <div className="li-top"><div className="li-sec">Log</div><label className="li-search"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="6" cy="6" r="4.2" /><path d="m9.2 9.2 3 3" /></svg><input placeholder="Search titles, tickets, notes" /></label></div>
        <h2 className="li-h">Everything, in order.</h2>
        <div className="li-chips">
          {FILTERS.map(([n, f], i) => <button key={n} className={`li-chip${i === 0 ? ' on' : ''}`}>{f && <i style={{ background: FAM[f] }} />}{n}</button>)}
          <span className="li-sep" />
          {ORIGINS.map((o) => <button key={o} className="li-chip">{o}</button>)}
        </div>
        <div className="li-body">
          <div className="li-list">
            {DAYS.map((g) => (
              <div key={g.d}>
                <div className="li-day">{g.d}</div>
                <div className={`li-group${g.d === 'Today' ? ' one' : ''}`}>
                  {g.rows.map((r) => (
                    <div key={r.t + r.title} className={`li-row${r.sel ? ' sel' : ''}`}>
                      <span className="time">{r.t}</span><i style={{ background: FAM[r.f] }} /><span className="tt">{r.title}</span>
                      {r.tag && <span className="late">{r.tag}</span>}<span className="org">{r.o}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <aside className="li-detail">
            <div className="li-dh"><span>Initiative</span><button aria-label="Close"><svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 2l8 8M10 2l-8 8" /></svg></button></div>
            <h3>Started the ACME webhook replay plan</h3>
            <p className="origin">Origin is set once and never changes: agent.</p>
            <div className="li-hist">History</div>
            {[['15:45', 'Proposed by an agent', 'Started the ACME webhook replay idea'], ['15:56', 'You accepted it', 'Started the ACME webhook replay idea'], ['15:59', 'You changed the title', 'Started the ACME webhook replay plan']].map(([t, a, b]) => (
              <div key={t} className="li-ev"><span>{t}</span><b>{a}</b><em>{b}</em></div>
            ))}
            <div className="li-btns"><button className="cb-choice">Edit title</button><button className="cb-choice">Change kind</button></div>
            <p className="foot">Edits add a version. Nothing is overwritten.</p>
          </aside>
        </div>
      </section>
      <section className="li-inbox">
        <div className="li-top"><div className="li-sec">Inbox</div><button className="li-chip plain">Accept all</button></div>
        <h2 className="li-h">3 entries waiting for you.</h2>
        {INBOX.map((e) => (
          <div key={e.title} className="li-card">
            <i style={{ background: FAM[e.f] }} />
            <div className="mid">{e.editing ? <span className="edit">{e.title}</span> : <b>{e.title}</b>}<small>{e.sub}</small></div>
            <span className="org">{e.o}</span>
            <button className="li-q">{e.a}</button><button className="li-q">Dismiss</button><button className="li-p">Accept</button>
          </div>
        ))}
        <p className="li-note">Proposed entries count for nothing until you accept them. Their origin never changes, even after you edit them.</p>
        <div className="li-sec" style={{ marginTop: 40 }}>Inbox</div>
        <h2 className="li-h">All clear.</h2>
        <div className="li-empty"><Tempo pose="broom" size={96} /><b>Nothing to review.</b><span>Entries from agents, dictation and backfill wait here for your yes.</span></div>
      </section>
    </div>
  );
}
