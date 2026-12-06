// Proof, interactive: behaves like Sources/CadenceUI/Proof (ProofView + ProofModel) against the October demo.
// Two initial states for the snapshot suite: exported and checked (ok), and a hand-edited file that failed
// Check a file (bad). Data is invented; Export writes a real cadence.proof/1 JSON file the page downloads,
// and Check a file re-reads a chosen file and re-runs the digest and chain checks in the browser. No network.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './proof.css';
import { realProof } from '../store';

// MARK: - Dates and ranges (ProofModel.ProofRange, fixed clock Fri 30 Oct 2026 as in ProofSpecimens)

type Day = { y: number; m: number; d: number };
const TODAY: Day = { y: 2026, m: 10, d: 30 };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const iso = (x: Day) => `${x.y}-${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
const cmp = (a: Day, b: Day) => iso(a).localeCompare(iso(b));
const fromIso = (s: string): Day | null => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
const weekday = (x: Day) => { const t = Date.UTC(x.y, x.m - 1, x.d); return new Date(t).getUTCDay(); };
const dayLabel = (x: Day) => `${WDAYS[weekday(x)]} ${x.d} ${MONTHS[x.m - 1].slice(0, 3)}`;

type Range = { from: Day; to: Day };
/// "1 to 29 Oct", or "28 Sep to 4 Oct" (ProofCopy.span).
function span(r: Range): string {
  if (cmp(r.from, r.to) === 0) return `${r.to.d} ${MONTHS[r.to.m - 1].slice(0, 3)}`;
  const last = `${r.to.d} ${MONTHS[r.to.m - 1].slice(0, 3)}`;
  if (r.from.y === r.to.y && r.from.m === r.to.m) return `${r.from.d} to ${last}`;
  return `${r.from.d} ${MONTHS[r.from.m - 1].slice(0, 3)}${r.from.y === r.to.y ? '' : ` ${r.from.y}`} to ${last}${r.from.y === r.to.y ? '' : ` ${r.to.y}`}`;
}
type Preset = 'week' | 'month' | 'cycle' | 'custom';
const PRESETS: { id: Preset; title: string }[] = [
  { id: 'week', title: 'This week' }, { id: 'month', title: 'This month' }, { id: 'cycle', title: 'This cycle' }, { id: 'custom', title: 'Custom' },
];
const CYCLE_START: Day = { y: 2026, m: 10, d: 19 }; // invented cycle start for the demo
/// ProofRange.resolve: presets read as the summary reads them; custom is put in order and never ends past today.
function resolve(preset: Preset, custom: Range | null): Range {
  if (preset === 'week') return { from: { y: 2026, m: 10, d: 26 }, to: TODAY };
  if (preset === 'cycle') return { from: CYCLE_START, to: TODAY };
  if (preset === 'custom') {
    const c = custom ?? { from: { y: 2026, m: 10, d: 1 }, to: TODAY };
    const first = cmp(c.from, c.to) <= 0 ? c.from : c.to;
    const last = cmp(c.from, c.to) <= 0 ? c.to : c.from;
    return { from: cmp(first, TODAY) <= 0 ? first : TODAY, to: cmp(last, TODAY) <= 0 ? last : TODAY };
  }
  return { from: { y: 2026, m: 10, d: 1 }, to: TODAY };
}
/// "Your October, ready to hand over." (ProofCopy.title)
function headTitle(preset: Preset, range: Range): string {
  if (preset === 'week') return 'Your week, ready to hand over.';
  if (preset === 'cycle') return 'Your cycle, ready to hand over.';
  if (preset === 'custom') return `${span(range)}, ready to hand over.`;
  return `Your ${MONTHS[range.from.m - 1]}, ready to hand over.`;
}

// MARK: - Invented snapshots

const FAMC: Record<string, string> = { leadership: '#FF5FA2', review: '#5B93FF' };
const SEEN = [['16:23', 'leadership', 'Wrote up the retry budget decision', 'self'], ['15:41', 'leadership', 'Idempotency keys for refunds with finance', 'self'], ['14:20', 'review', 'Reviewed dead letter script', 'collected'], ['12:56', 'review', 'Reviewed replay prototype', 'collected']];

type Snap = {
  range: Range; sealed: number; of: number; events: number; pct: number | null;
  inclusion: [string, string][]; codesCopied: number; sealedDays: number; codes: { day: string; note: string; code: string }[];
};
/// A tiny deterministic hash so invented figures are stable for a given range.
function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/// Deterministic pseudo-code for a sealed day, like the witness codes in the file.
function codeFor(x: Day): string { return hash('code' + iso(x)).toString(16).padStart(8, '0') + hash('c2' + iso(x)).toString(16).padStart(8, '0'); }
/// Weekdays in a range, in order.
function workdays(r: Range): Day[] {
  const out: Day[] = [];
  const t0 = Date.UTC(r.from.y, r.from.m - 1, r.from.d), t1 = Date.UTC(r.to.y, r.to.m - 1, r.to.d);
  for (let t = t0; t <= t1; t += 86400000) {
    const d = new Date(t); const w = d.getUTCDay();
    if (w !== 0 && w !== 6) out.push({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() });
  }
  return out;
}
/// A snapshot generated from a range, for the week, cycle and custom presets. Invented, but every number
/// on the cards comes from this one place, the way the cards read the real ProofSnapshot.
function gen(r: Range): Snap {
  const days = workdays(r);
  const h = hash(iso(r.from) + iso(r.to));
  const sealed = days.length, planned = sealed * 4, done = Math.round(planned * (0.78 + (h % 9) / 100));
  const latest = days.slice(-4).reverse();
  return {
    range: r, sealed, of: days.length, events: sealed * 21 + (h % 9),
    pct: planned > 0 ? Math.round((done * 100) / planned) : null,
    inclusion: [
      ['Task and entry titles, ticket keys and links', count(Math.round(sealed * 4.7), 'item', 'items')],
      ['Notes and digest entries, title kept back', count(1 + (h % 3), 'item', 'items')],
      ['Entries you excluded, hashes only', count(h % 2, 'item', 'items')],
      ['Private notes and reasons', 'Hashes only'],
      ['AI sessions and usage', 'Included'],
    ],
    codesCopied: sealed, sealedDays: sealed,
    codes: latest.map((d, i) => ({ day: dayLabel(d), note: `Copied ${17 - Math.floor(i / 2)}:${48 - ((h + i * 13) % 40)}`.replace(/:(\d)$/, ':0$1'), code: codeFor(d) })),
  };
}
/// The month preset renders the snapshot-suite specimen exactly (the static showcase's numbers).
function monthSnap(): Snap {
  return {
    range: { from: { y: 2026, m: 10, d: 1 }, to: TODAY }, sealed: 19, of: 19, events: 399, pct: 84,
    inclusion: [
      ['Task and entry titles, ticket keys and links', '89 items'],
      ['Notes and digest entries, title kept back', '5 items'],
      ['Entries you excluded, hashes only', '0 items'],
      ['Private notes and reasons', 'Hashes only'],
      ['AI sessions and usage', 'Included'],
    ],
    codesCopied: 19, sealedDays: 19,
    codes: [
      { day: 'Thu 29 Oct', note: 'Copied 17:48', code: 'cfa34c652c0851b3' },
      { day: 'Wed 28 Oct', note: 'Copied 18:19', code: '53006b5ef9243fd4' },
      { day: 'Tue 27 Oct', note: 'Copied 17:46', code: '450e614b294e1474' },
      { day: 'Mon 26 Oct', note: 'Copied 17:33', code: '534a5ada8b383232' },
    ],
  };
}

// MARK: - The file: a real, checkable cadence.proof/1 export built from invented data

/// Canonical JSON: keys sorted, no spaces (the demo's stand-in for Core's cadence-c14n/1).
function canon(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (typeof v === 'object') return `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
async function sha256hex(s: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
/// The file Export and check writes: invented days, witnesses and a hash-linked chain.
async function buildProofFile(s: Snap): Promise<string> {
  const events: Record<string, unknown>[] = [];
  let prev = '0'.repeat(64);
  const push = async (type: string, subject: string, data: unknown) => {
    const data_digest = await sha256hex(canon(data));
    const ev: Record<string, unknown> = { v: 1, seq: events.length + 1, id: `01J${String(events.length + 1).padStart(6, '0')}`, at: '2026-10-30T03:42:00.000Z', actor: 'app', type, subject, data_digest, prev };
    ev.hash = await sha256hex(canon(ev));
    prev = ev.hash as string;
    events.push(ev);
  };
  await push('ledger.genesis', 'ledger', { note: 'invented demo chain' });
  for (const d of workdays(s.range)) await push('day.sealed', `day:${iso(d)}`, { date: iso(d), code: codeFor(d) });
  const witnesses = workdays(s.range).map((d) => ({ date: iso(d), code: codeFor(d), where: 'stand-up message' }));
  const file: Record<string, unknown> = {
    format: 'cadence.proof/1',
    generated_at: '2026-10-30T09:12:00+05:30',
    generator: 'Cadence 0.4.0',
    subject: { name: 'Demo User', role: 'Software Engineer' },
    range: { from: iso(s.range.from), to: iso(s.range.to), tz: 'Asia/Kolkata' },
    how_to_verify: 'Demo export from the Cadence web demo. Data is invented. The page re-runs the digest and chain checks when you choose this file under Check a file.',
    summary: {
      sealed_workdays: { value: s.sealed, of: s.of, definition: 'Workdays wrapped up, counted from the day the ledger began.' },
      plan_done: { value: s.pct, of: 100, definition: 'Planned tasks on counted workdays marked done by the end of their day.' },
      private_events: { value: 0, definition: 'Events in range exported as hashes only.' },
    },
    days: workdays(s.range).map((d) => ({ date: iso(d), kind: 'workday', items: [] })),
    chain: { algo: 'sha256', c14n: 'cadence-c14n/1', events },
    witnesses,
    checks: ['export_digest', 'sequence', 'event_hashes'],
  };
  const without = canon(file);
  file.export_digest = await sha256hex(without);
  return `${canon(file)}\n`;
}
/// ProofReader.check: structure, chain sequence and links, event hashes, then the export digest.
async function checkProofFile(name: string, text: string): Promise<{ passed: boolean; failure?: string; codes: number; digest?: string }> {
  let root: Record<string, unknown>;
  try { root = JSON.parse(text); } catch { return { passed: false, failure: 'This file is not valid JSON.', codes: 0 }; }
  if (root?.format !== 'cadence.proof/1' || typeof root !== 'object') return { passed: false, failure: 'This is not a Cadence proof file.', codes: 0 };
  const chain = root.chain as { events?: Record<string, unknown>[] } | undefined;
  const events = chain?.events;
  if (!Array.isArray(events) || events.length === 0) return { passed: false, failure: 'The event chain is missing.', codes: 0 };
  for (let i = 0; i < events.length; i++) {
    const ev = { ...events[i] };
    const hash = ev.hash; delete ev.hash;
    if (i > 0 && ev.prev !== events[i - 1].hash) return { passed: false, failure: `Event ${i + 1} does not link to the event before it.`, codes: 0 };
    if (await sha256hex(canon(ev)) !== hash) return { passed: false, failure: `Event ${i + 1} does not match its hash.`, codes: 0 };
  }
  const rest = { ...root }; const digest = rest.export_digest as string | undefined; delete rest.export_digest;
  if (!digest || (await sha256hex(canon(rest))) !== digest) return { passed: false, failure: 'The file does not match its export digest.', codes: 0 };
  const codes = Array.isArray(root.witnesses) ? root.witnesses.length : 0;
  return { passed: true, codes, digest };
}

// MARK: - Outcomes (ProofOutcome)

type Outcome = { action: 'exported' | 'checked'; fileName: string; passed: boolean; codes: number; digest?: string; failure?: string };
/// The two specimen outcomes, rendered by the snapshot suite.
const OK_OUTCOME: Outcome = { action: 'exported', fileName: '2026-10-01_2026-10-30.cadence-proof.json', passed: true, codes: 19, digest: '5b6409cfe4bf556e0000000000000000' };
const BAD_OUTCOME: Outcome = { action: 'checked', fileName: 'october.cadence-proof.json', passed: false, codes: 0, failure: 'Event 214 does not match its hash.' };

function outcomeHead(o: Outcome): string {
  if (!o.passed) return o.failure ?? 'This file did not pass its check.';
  return o.action === 'exported' ? 'Exported and checked.' : `Checked ${o.fileName}.`;
}
function outcomeBody(o: Outcome): string {
  if (o.passed) {
    const codes = o.codes === 0 ? 'no code in it can be checked against a stand-up' : o.codes === 1 ? '1 code can be checked against your stand-ups' : `${o.codes} codes can be checked against your stand-ups`;
    const place = o.action === 'exported' ? `${o.fileName}, in Exports. ` : '';
    return `${place}Chain intact, and ${codes}.`;
  }
  if (o.action === 'checked') return `${o.fileName} did not pass the checks the open verifier runs.`;
  return 'Nothing you can share was written.';
}
const digestLine = (d?: string) => (d && d.length >= 16 ? `SHA-256 ${d.slice(0, 8)} ${d.slice(8, 16)}` : null);

// MARK: - The view (ProofView)

export function One({ state }: { state: 'ok' | 'bad' }) {
  const [preset, setPreset] = useState<Preset>('month');
  const [custom, setCustom] = useState<Range | null>(null);
  const [snap, setSnap] = useState<Snap>(monthSnap);
  const [outcome, setOutcome] = useState<Outcome | null>(state === 'ok' ? OK_OUTCOME : BAD_OUTCOME);
  const [working, setWorking] = useState<'exported' | 'checked' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pfRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const discreet = useMemo(() => new URLSearchParams(location.search).has('discreet'), []);

  // Below 800pt the Swift view stacks the cards in one column (ProofMetrics.twoColumnsFrom).
  useEffect(() => {
    const el = pfRef.current; if (!el) return;
    const f = () => setNarrow(el.offsetWidth > 0 && el.offsetWidth < 800);
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);

  const select = useCallback((p: Preset) => {
    // ProofModel.select: Custom starts from the current range, the outcome clears, the range reloads.
    const c = p === 'custom' ? custom ?? snap.range : custom;
    if (p === 'custom' && custom == null) setCustom(snap.range);
    setPreset(p); setOutcome(null);
    setSnap(p === 'month' ? monthSnap() : gen(resolve(p, c)));
  }, [custom, snap]);

  const setCustomDay = useCallback((which: 'from' | 'to', d: Day) => {
    // ProofModel.setCustom: kept in order, never past today, the outcome clears, the range reloads.
    const base = custom ?? snap.range;
    const raw: Range = { ...base, [which]: cmp(d, TODAY) > 0 ? TODAY : d };
    setCustom(raw); setPreset('custom'); setOutcome(null);
    setSnap(gen(resolve('custom', raw)));
  }, [custom, snap]);

  const exportAndCheck = useCallback(async () => {
    if (working) return; // ProofModel.export guards on working
    setWorking('exported'); setOutcome(null);
    try {
      const text = await buildProofFile(snap);
      const name = `${iso(snap.range.from)}_${iso(snap.range.to)}.cadence-proof.json`;
      const real = await realProof(iso(snap.range.from), iso(snap.range.to), name);
      if (real) {
        // Real store: the file and the verdict come from cadence.exe, not the page.
        (window as unknown as { __lastProofExport?: string }).__lastProofExport = real.text;
        setOutcome({ action: 'exported', fileName: name, passed: real.passed, codes: 0, failure: real.fails[0] ?? (real.passed ? undefined : 'Verify failed.') });
        setWorking(null);
        return;
      }
      // The save panel's destination is a browser download in this demo.
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      (window as unknown as { __lastProofExport?: string }).__lastProofExport = text; // lets Check-a-file tests feed the file back
      const r = await checkProofFile(name, text);
      setOutcome({ action: 'exported', fileName: name, passed: r.passed, codes: r.codes, digest: r.digest, failure: r.failure });
    } catch { setOutcome({ action: 'exported', fileName: '', passed: false, codes: 0, failure: 'The file could not be written.' }); }
    setWorking(null);
  }, [working, snap]);

  const checkFile = useCallback(() => { if (!working) fileRef.current?.click(); }, [working]);
  const onFile = useCallback(async (f: File | undefined) => {
    if (!f) return;
    setWorking('checked'); setOutcome(null);
    const text = await f.text();
    const r = await checkProofFile(f.name, text);
    setOutcome({ action: 'checked', fileName: f.name, passed: r.passed, codes: r.codes, digest: r.digest, failure: r.failure });
    setWorking(null);
  }, []);

  // Export and check is ⌘E in the app (ProofView keyboardShortcut).
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') { e.preventDefault(); void exportAndCheck(); } };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [exportAndCheck]);

  const failed = outcome != null && !outcome.passed;
  const dl = digestLine(outcome?.digest);
  return (
    <div className={'pf' + (narrow ? ' pf-1col' : '')} ref={pfRef}>
      <div className="pf-top"><span className="pf-sec">Proof</span>
        <button type="button" className="pf-q" disabled={working != null} onClick={checkFile}>{working === 'checked' ? 'Checking' : 'Check a file'}</button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden data-testid="pf-file" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <h2 className="pf-h">{failed ? 'Do not share this file.' : headTitle(preset, snap.range)}</h2>
      <div className="pf-grid">
        <section className="pf-card">
          <div className="pf-l">Coverage</div><div className="pf-s">This file covers</div>
          <div className="pf-n">{snap.sealed}<small> sealed workdays</small></div><div className="pf-hint">{span(snap.range)}. {snap.events} events.</div>
          <div className="pf-seg" role="radiogroup" aria-label="Range">{PRESETS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={preset === p.id} className={preset === p.id ? 'on' : ''} onClick={() => select(p.id)}>{p.title}</button>))}</div>
          {preset === 'custom' && (() => { const cr = custom ?? snap.range; return (
            <div className="pf-custom">
              {(['from', 'to'] as const).map((w) => (
                <label key={w} className="pf-day"><span>{w === 'from' ? 'From' : 'To'}</span>
                  <input type="date" value={iso(w === 'from' ? cr.from : cr.to)} min="2026-10-01" max={iso(TODAY)}
                    onChange={(e) => { const d = fromIso(e.target.value); if (d) setCustomDay(w, d); }} />
                </label>))}
            </div>); })()}
          {snap.inclusion.map(([a, b]) => <div key={a} className="pf-row"><span>{a}</span><b>{b}</b></div>)}
        </section>
        <section className="pf-card">
          <div className="pf-l">What your manager sees</div><div className="pf-s">Planned done on counted days</div>
          <div className="pf-n">{snap.pct ?? '-'}<small>%</small></div><div className="pf-hint">Sealed on {snap.sealed} of {snap.of} workdays. Done is self-marked.</div>
          {SEEN.map(([t, f, title, o], i) => (
            <div key={t} className="pf-see"><span className="t">{t}</span><i style={{ background: FAMC[f] }} /><span className="tt">{discreet ? `Item ${i + 1}` : title}</span><em>{o}</em></div>))}
          <button type="button" className="pf-p" disabled={working != null} onClick={() => void exportAndCheck()}>{working === 'exported' ? 'Exporting and checking' : 'Export and check'}</button>
          {outcome && (
            <div className={'pf-st ' + (outcome.passed ? 'good' : 'bad')} role="status">
              <div>{outcome.passed ? '✓ ' : ''}{outcomeHead(outcome)} {outcomeBody(outcome)}</div>
              {outcome.passed && dl && <code title={outcome.digest} aria-label={`Export digest ${outcome.digest}`}>{dl}</code>}
              {!outcome.passed && outcome.action === 'exported' && (
                <div><button type="button" className="pf-q pf-again" onClick={() => void exportAndCheck()}>Export again</button></div>)}
            </div>)}
          <div className="pf-hint">Shows this log was not changed after sealing. It does not show the work happened.</div>
        </section>
        <section className="pf-card">
          <div className="pf-s big">{snap.sealedDays === 0
            ? 'No day in this range is sealed yet, so there is no code to check.'
            : `${snap.codesCopied} of ${snap.sealedDays} ${snap.sealedDays === 1 ? 'day has' : 'days have'} a code you copied into a stand-up. Those can be checked against that message.`}</div>
          {snap.codes.map((c) => <div key={c.day} className="pf-code"><span><b>{c.day}</b> <em>{c.note}</em></span><code>{c.code}</code></div>)}
        </section>
        <section className="pf-card">
          <div className="pf-s big">The app itself makes no network calls.</div>
          <p>No sources are turned on, so nothing else does either.</p><p>Your log is sent nowhere unless you hand over this file.</p><p>Anyone can check the file with the open verifier.</p>
          <button type="button" className="pf-q big" onClick={() => { const q = new URLSearchParams(location.search); location.href = `?screen=settings${q.get('theme') === 'dark' ? '&theme=dark' : ''}`; }}>See approved sources</button>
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
