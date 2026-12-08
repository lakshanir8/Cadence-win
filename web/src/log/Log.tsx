import { Sym } from '../Sym';
// Log and Inbox, from Sources/CadenceUI/Log and Inbox. Invented entries; click handlers not wired.
import { useState } from 'react';
import { FAM, FamilyDot, SectionHead, FilterChip, WindowButton, LogRow, LogDayRows, LogDetailCard, ListEmptyState, InlineTitleField, OriginBadge, type Fam } from './parts';
import { useDemo, actions } from '../store';
import './log.css';

const FILTERS: [string, Fam | null][] = [['All', null], ['Delivery', 'delivery'], ['Review', 'review'], ['Initiative', 'initiative'], ['Ownership', 'ownership'], ['Leadership', 'leadership'], ['AI', 'ai']];
const ORIGINS = ['Observed', 'Collected', 'Agent', 'Self'];
type Row = { t: string; f: Fam; title: string; o: string; tag?: string; link?: string; sel?: boolean };
const DAYS: { d: string; rows: Row[] }[] = [
  { d: 'Today', rows: [{ t: '15:10', f: 'initiative', title: 'Started the ACME webhook replay plan', o: 'agent', sel: true }] },
  { d: 'Thu 29 Oct', rows: [
    { t: '18:40', f: 'ownership', title: 'Handled the ACME backup alert', o: 'self', tag: 'After wrap-up' }, { t: '16:23', f: 'delivery', title: 'Wrote up the retry budget decision', o: 'self' },
    { t: '15:41', f: 'leadership', title: 'Idempotency keys for refunds with finance', o: 'self' }, { t: '14:20', f: 'review', title: 'Reviewed dead letter script', o: 'collected' },
    { t: '12:56', f: 'review', title: 'Reviewed replay prototype', o: 'collected' }, { t: '12:17', f: 'delivery', title: 'ACME-482913 Ship retry budget for capture path', o: 'collected', link: 'https://example.com/pr/88' },
    { t: '10:54', f: 'review', title: 'Reviewed capture timeout change', o: 'collected' }] },
  { d: 'Wed 28 Oct', rows: [{ t: '16:55', f: 'delivery', title: 'Pairing on the webhook matrix', o: 'self' }, { t: '16:23', f: 'leadership', title: 'Coached on writing a design doc', o: 'self' }, { t: '15:53', f: 'leadership', title: 'Architecture review for settlement writes', o: 'self' }] },
];
const INBOX = [
  { f: 'leadership' as Fam, title: 'Raised the ACME retry default in design review', sub: 'Today, 17:45. From your dictation.', o: 'self', a: 'Edit' },
  { f: 'delivery' as Fam, title: 'Refactored the ACME ledger append path and', sub: 'Today, 15:40. Proposed by an agent.', o: 'agent', a: 'Done', editing: true },
  { f: 'review' as Fam, title: 'Reviewed three ACME webhook PRs', sub: 'Mon 5 Oct. From the October backfill.', o: 'self', a: 'Edit' },
];

const HIST: [string, string, string][] = [['15:45', 'Proposed by an agent', 'Started the ACME webhook replay idea'], ['15:56', 'You accepted it', 'Started the ACME webhook replay idea'], ['15:59', 'You changed the title', 'Started the ACME webhook replay plan']];

function LogSection() {
  return (
      <section className="li-log">
        <SectionHead label="Log" title="Everything, in order." control={<label className="li-search"><Sym name="magnifyingglass" size={16} /><input placeholder="Search titles, tickets, notes" /></label>} />
        <div className="li-chips">
          {FILTERS.map(([n, f], i) => <FilterChip key={n} label={n} family={f} on={i === 0} />)}
          <span className="li-sep" />
          {ORIGINS.map((o) => <FilterChip key={o} label={o} on={false} />)}
        </div>
        <div className="li-body">
          <div className="li-list">
            {DAYS.map((g) => (
              <LogDayRows key={g.d} day={g.d} one={g.d === 'Today'}>
                {g.rows.map((r) => <LogRow key={r.t + r.title} time={r.t} family={r.f} title={r.title} origin={r.o} tag={r.tag} link={r.link} sel={r.sel} />)}
              </LogDayRows>
            ))}
          </div>
          <LogDetailCard kind="Initiative" title="Started the ACME webhook replay plan" origin="agent" onClose={() => {}} history={HIST}
            actions={<><WindowButton kind="choice" label="Edit title" /><WindowButton kind="choice" label="Change kind" /><WindowButton kind="choice" label="Add link" /></>} />
        </div>
      </section>
  );
}

function InboxProposals() {
  return (
      <section className="li-inbox">
        <SectionHead label="Inbox" title="3 entries waiting for you." control={<button className="li-chip plain">Accept all</button>} />
        {INBOX.map((e) => (
          <div key={e.title} className="li-card">
            <FamilyDot family={e.f} />
            <div className="mid">{e.editing ? <span className="edit">{e.title}</span> : <b>{e.title}</b>}<small>{e.sub}</small></div>
            <OriginBadge origin={e.o} />
            <WindowButton kind="quiet" label={e.a} /><WindowButton kind="quiet" label="Dismiss" /><WindowButton kind="primary" label="Accept" />
          </div>
        ))}
        <p className="li-note">Proposed entries count for nothing until you accept them. Their origin never changes, even after you edit them.</p>
      </section>
  );
}

function InboxEmpty() {
  return (
      <section className="li-inbox">
        <SectionHead label="Inbox" title="All clear." />
        <ListEmptyState title="Nothing to review." line="Entries from agents, dictation and backfill wait here for your yes." />
      </section>
  );
}

function StaticLogInbox() {
  return <div className="li"><LogSection /><InboxProposals /></div>;
}

/** One section alone at the Mac snapshot's width, for the pixel harness (?parity=log/entry-open, inbox/proposals, inbox/empty). */
export function LogParity({ name }: { name: string }) {
  if (name === 'entry-open') return <div className="li solo" style={{ width: 868 }}><LogSection /></div>;
  if (name === 'proposals') return <div className="li solo" style={{ width: 648 }}><InboxProposals /></div>;
  if (name === 'empty') return <div className="li solo" style={{ width: 648 }}><InboxEmpty /></div>;
  return null;
}

export function LogInbox({ live }: { live?: boolean }) {
  if (!live) return <StaticLogInbox />;
  return <LiveLogInbox />;
}

function LiveLogInbox() {
  const st = useDemo();
  const [fam, setFam] = useState<Fam | null>(null);
  const [org, setOrg] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState('');
  const log = st.entries.filter((e) => e.status === 'log' && (!fam || e.fam === fam) && (!org || e.origin === org.toLowerCase()) && (!q || e.title.toLowerCase().includes(q.toLowerCase())));
  const inbox = st.entries.filter((e) => e.status === 'inbox');
  const days = Array.from(new Set(log.map((e) => e.day)));
  const cur = st.entries.find((e) => e.id === sel);
  const startEdit = (id: string, t: string) => { setEditing(id); setDraft(t); setProblem(''); };
  const cancel = () => { setEditing(null); setProblem(''); };
  const commit = () => {
    if (!editing) return;
    if (!draft.trim()) { setProblem('A title needs words. Type one, or press Esc to keep the old one.'); return; }
    actions.retitle(editing, draft.trim()); setEditing(null); setProblem('');
  };
  return (
    <div className="li">
      <section className="li-log">
        <SectionHead label="Log" title={log.length ? 'Everything, in order.' : 'Nothing matches.'} control={<label className="li-search"><Sym name="magnifyingglass" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, tickets, notes" /></label>} />
        <div className="li-chips">
          {FILTERS.map(([n, f]) => <FilterChip key={n} label={n} family={f} on={fam === f} onClick={() => setFam(f)} />)}
          <span className="li-sep" />
          {ORIGINS.map((o) => <FilterChip key={o} label={o} on={org === o} onClick={() => setOrg(org === o ? null : o)} />)}
        </div>
        <div className="li-body">
          <div className="li-list">
            {days.map((d) => (
              <LogDayRows key={d} day={d}>
                {log.filter((e) => e.day === d).map((r) => <LogRow key={r.id} time={r.time} family={r.fam} title={r.title} origin={r.origin} tag={r.tag} sel={sel === r.id} onClick={() => setSel(r.id)} />)}
              </LogDayRows>
            ))}
          </div>
          {cur ? (
            <LogDetailCard kind={cur.fam[0].toUpperCase() + cur.fam.slice(1)} title={cur.title} origin={cur.origin} onClose={() => setSel(null)}
              titleNode={editing === cur.id ? <InlineTitleField value={draft} onChange={setDraft} onSave={commit} onCancel={cancel} problem={problem} /> : undefined}
              actions={<><WindowButton kind="choice" label="Edit title" onClick={() => startEdit(cur.id, cur.title)} /><WindowButton kind="choice" label="Delete" onClick={() => actions.dismiss(cur.id)} /></>} />
          ) : <aside className="li-detail"><p className="origin">Select an entry to see it here.</p></aside>}
        </div>
      </section>
      <section className="li-inbox">
        <SectionHead label="Inbox" title={inbox.length ? `${inbox.length} ${inbox.length === 1 ? 'entry' : 'entries'} waiting for you.` : 'All clear.'} control={inbox.length > 0 ? <button className="li-chip plain" onClick={() => actions.acceptAll()}>Accept all</button> : undefined} />
        {inbox.map((e) => (
          <div key={e.id} className="li-card">
            <FamilyDot family={e.fam} />
            <div className="mid">{editing === e.id ? <InlineTitleField value={draft} onChange={setDraft} onSave={commit} onCancel={cancel} problem={problem} /> : <b>{e.title}</b>}<small>{e.sub}</small></div>
            <OriginBadge origin={e.origin} />
            <WindowButton kind="quiet" label={editing === e.id ? 'Done' : 'Edit'} onClick={() => (editing === e.id ? commit() : startEdit(e.id, e.title))} />
            <WindowButton kind="quiet" label="Dismiss" onClick={() => actions.dismiss(e.id)} /><WindowButton kind="primary" label="Accept" onClick={() => actions.accept(e.id)} />
          </div>))}
        {inbox.length > 0 && <p className="li-note">Proposed entries count for nothing until you accept them. Their origin never changes, even after you edit them.</p>}
        {inbox.length === 0 && <ListEmptyState title="Nothing to review." line="Entries from agents, dictation and backfill wait here for your yes." />}
        <p className="li-note"><button className="li-q" onClick={() => actions.undo()}>Undo last</button> <button className="li-q" onClick={() => actions.reset()}>Reset demo data</button></p>
      </section>
    </div>
  );
}
