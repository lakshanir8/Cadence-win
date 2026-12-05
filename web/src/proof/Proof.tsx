// Proof, two states: exported and checked, and a file that was edited. Strings from Sources/CadenceUI/Proof/ProofView
// and the specimen; hashes and codes are invented.
import './proof.css';

const FAMC: Record<string, string> = { leadership: '#FF5FA2', review: '#5B93FF' };
const SEEN = [['16:23', 'leadership', 'Wrote up the retry budget decision', 'self'], ['15:41', 'leadership', 'Idempotency keys for refunds with finance', 'self'], ['14:20', 'review', 'Reviewed dead letter script', 'collected'], ['12:56', 'review', 'Reviewed replay prototype', 'collected']];
const CODES = [['Thu 29 Oct', 'Copied 17:48', 'cfa34c652c0851b3'], ['Wed 28 Oct', 'Copied 18:19', '53006b5ef9243fd4'], ['Tue 27 Oct', 'Copied 17:46', '450e614b294e1474'], ['Mon 26 Oct', 'Copied 17:33', '534a5ada8b383232']];

export function One({ state }: { state: 'ok' | 'bad' }) {
  return (
    <div className="pf">
      <div className="pf-top"><span className="pf-sec">Proof</span><button className="pf-q">Check a file</button></div>
      <h2 className="pf-h">{state === 'ok' ? 'Your October, ready to hand over.' : 'Do not share this file.'}</h2>
      <div className="pf-grid">
        <section className="pf-card">
          <div className="pf-l">Coverage</div><div className="pf-s">This file covers</div>
          <div className="pf-n">19<small> sealed workdays</small></div><div className="pf-hint">1 to 30 Oct. 399 events.</div>
          <div className="pf-seg"><span>This week</span><span className="on">This month</span><span>This cycle</span><span>Custom</span></div>
          {[['Task and entry titles, ticket keys and links', '89 items'], ['Notes and digest entries, title kept back', '5 items'], ['Entries you excluded, hashes only', '0 items'], ['Private notes and reasons', 'Hashes only'], ['AI sessions and usage', 'Included']].map(([a, b]) => <div key={a} className="pf-row"><span>{a}</span><b>{b}</b></div>)}
        </section>
        <section className="pf-card">
          <div className="pf-l">What your manager sees</div><div className="pf-s">Planned done on counted days</div>
          <div className="pf-n">84<small>%</small></div><div className="pf-hint">Sealed on 19 of 19 workdays. Done is self-marked.</div>
          {SEEN.map(([t, f, title, o]) => <div key={t} className="pf-see"><span className="t">{t}</span><i style={{ background: FAMC[f] }} /><span className="tt">{title}</span><em>{o}</em></div>)}
          <button className="pf-p">Export and check</button>
          {state === 'ok'
            ? <div className="pf-st good"><div>✓ Exported and checked. 2026-10-01_2026-10-30.cadence-proof.json, in Exports. Chain intact, and 19 codes can be checked against your stand-ups.</div><code>SHA-256 5b6409cf e4bf556e</code></div>
            : <div className="pf-st bad">Event 214 does not match its hash. october.cadence-proof.json did not pass the checks the open verifier runs.</div>}
          <div className="pf-hint">Shows this log was not changed after sealing. It does not show the work happened.</div>
        </section>
        <section className="pf-card">
          <div className="pf-s big">19 of 19 days have a code you copied into a stand-up. Those can be checked against that message.</div>
          {CODES.map(([a, b, c]) => <div key={a} className="pf-code"><span><b>{a}</b> <em>{b}</em></span><code>{c}</code></div>)}
        </section>
        <section className="pf-card">
          <div className="pf-s big">The app itself makes no network calls.</div>
          <p>No sources are turned on, so nothing else does either.</p><p>Your log is sent nowhere unless you hand over this file.</p><p>Anyone can check the file with the open verifier.</p>
          <button className="pf-q big">See approved sources</button>
        </section>
      </div>
    </div>
  );
}

export function Proof() {
  return (
    <div className="pf-wrap">
      <div className="pf-cap">Exported and checked</div><One state="ok" />
      <div className="pf-cap" style={{ marginTop: 28 }}>Check a file, the file was edited</div><One state="bad" />
    </div>
  );
}
