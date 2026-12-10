// The Recap section's hub (SPEC 4.6, 5.5), a port of Sources/CadenceUI/Recap/RecapView.swift: the last full week,
// this month, the cycle once a start date is set, since your last 1:1 with a date, and earlier recaps.
// Each opens the story pager. Cards lift 2 points on hover, at the press timing.
import { useEffect, useRef, useState } from 'react';
import { Sym } from '../Sym';
import { realHub, defaultOneOnOne } from './real';
import { whenBackendReady } from '../store';
import { demoHub, TODAY, type Recap, type RecapHub } from './model';
import { StoryView } from './Story';

const HUB_ROW = 820; // the hub keeps every card on one row from this width (RecapTokens.hubRow)
const COMPACT = 480; // CadenceSize.compactWidth

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/// The date as the button reads it, such as "20 Oct 2026" (DayPopoverButton.text).
const dateText = (iso: string) => { const d = new Date(Date.parse(iso)); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

/// A quiet button labelled with a date; it opens a popover with the graphical calendar. Escape closes the popover.
function DayPopoverButton({ label, date, through, onPick }: { label: string; date: string; through: string; onPick: (iso: string) => void }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(date.slice(0, 7)); // yyyy-mm being shown
  const wrapRef = useRef<HTMLSpanElement>(null);
  const throughD = new Date(Date.parse(through));
  const viewD = new Date(Date.parse(view + '-01'));
  const atThroughMonth = viewD.getUTCFullYear() === throughD.getUTCFullYear() && viewD.getUTCMonth() === throughD.getUTCMonth();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey, true); };
  }, [open]);

  const shift = (n: number) => {
    const d = new Date(Date.parse(view + '-01'));
    d.setUTCMonth(d.getUTCMonth() + n);
    setView(d.toISOString().slice(0, 7));
  };

  // The graphical calendar's month grid, weeks starting Monday.
  const first = new Date(Date.parse(view + '-01'));
  const leadBlanks = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array<string | null>(leadBlanks).fill(null)];
  for (let d = 1; d <= daysInMonth; d++) cells.push(`${view}-${String(d).padStart(2, '0')}`);

  return (
    <span className="rch-daywrap" ref={wrapRef}>
      <button type="button" className="rch-day" aria-label={`${label}, ${dateText(date)}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {dateText(date)}
        <Sym name="calendar" size={13} weight={2} />
      </button>
      {open && (
        <span className="rch-pop" role="dialog" aria-label={label} data-night="true">
          <span className="rch-pop-head">
            <button type="button" aria-label="Previous month" onClick={() => shift(-1)}>&lsaquo;</button>
            <b>{MON_FULL[viewD.getUTCMonth()]} {viewD.getUTCFullYear()}</b>
            <button type="button" aria-label="Next month" disabled={atThroughMonth} onClick={() => shift(1)}>&rsaquo;</button>
          </span>
          <span className="rch-pop-grid">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((w) => <i key={w}>{w}</i>)}
            {cells.map((iso, i) => iso === null ? <u key={`b${i}`} /> : (
              <button
                key={iso}
                type="button"
                disabled={Date.parse(iso) > Date.parse(through)}
                aria-pressed={iso === date}
                className={iso === date ? 'on' : ''}
                onClick={() => { onPick(iso); setOpen(false); }}
              >
                {Number(iso.slice(-2))}
              </button>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}

/// A hub card on its colour world. The whole card is the button; it lifts a little on hover (LiftStyle).
function Card({ bg, ink, enabled, label, onOpen, children, style }: {
  bg: string; ink: string; enabled: boolean; label: string; onOpen: () => void; children: React.ReactNode; style?: React.CSSProperties;
}) {
  return (
    <button type="button" className="rch-card" style={{ background: bg, color: ink, ...style }} disabled={!enabled} aria-label={label} onClick={onOpen}>
      {children}
    </button>
  );
}

function Plan({ pct, lead }: { pct: number | null; lead?: boolean }) {
  return (
    <span className="rch-plan">
      <span className="rch-pd">Plan done</span>
      <span className={lead ? 'rch-big' : 'rch-big rch-big-m'}>
        {pct ?? '-'}
        {pct !== null && <small>%</small>}
      </span>
    </span>
  );
}

const cardLabel = (title: string, r: Recap) =>
  [`${title}.`, r.planPercent !== null ? `Plan done ${r.planPercent}%.` : 'Plan done unknown.', r.note ?? ''].filter(Boolean).join(' ');

export function RecapLive() {
  const [oneOnOneDate, setOneOnOneDate] = useState('2026-10-15');
  const [hub, setHub] = useState<RecapHub>(() => demoHub());
  const [story, setStory] = useState<Recap | null>(null);
  const [shown, setShown] = useState(false); // story overlay opacity transition (CadenceMotion.open)
  const [width, setWidth] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The story fades in over the hub; choosing a recap reads it again.
  useEffect(() => {
    if (!story) { setShown(false); return; }
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(raf);
  }, [story]);

  // Sets the day of the last 1:1 and reads again (RecapModel.choose).
  // With the real store on, the hub is built from `cadence summary`; without it the October demo stays.
  const [isReal, setIsReal] = useState(false);
  useEffect(() => { void whenBackendReady().then(async (real) => { if (!real) return; const d0 = defaultOneOnOne(); const h = await realHub(d0); if (h) { setIsReal(true); setOneOnOneDate(d0); setHub(h); } }); }, []);
  const chooseOneOnOne = (iso: string) => { if (iso !== oneOnOneDate) { setOneOnOneDate(iso); if (isReal) { void realHub(iso).then((h) => { if (h) setHub(h); }); } else setHub(demoHub(iso)); } };

  const open = (r: Recap) => { if (r.frames.length) setStory(r); };
  const close = () => { setShown(false); setStory(null); };

  const lead = (
    <Card bg="#FFD95A" ink="#1E1600" enabled={hub.weekly.frames.length > 0} label={cardLabel(`${hub.weekly.name}, your last full week`, hub.weekly)} onOpen={() => open(hub.weekly)}>
      <b className="rch-k">{hub.weekly.name}, your last full week</b>
      <Plan pct={hub.weekly.planPercent} lead />
      {hub.weekly.note && <span className="rch-note">{hub.weekly.note}</span>}
    </Card>
  );
  const others = [
    <Card key="m" bg="#1B3F38" ink="#fff" enabled={hub.monthly.frames.length > 0} label={cardLabel(hub.monthly.title, hub.monthly)} onOpen={() => open(hub.monthly)}>
      <b className="rch-k">{hub.monthly.title}</b>
      <Plan pct={hub.monthly.planPercent} />
      {hub.monthly.note && <span className="rch-note">{hub.monthly.note}</span>}
    </Card>,
    ...(hub.cycle ? [
      <Card key="c" bg="#0B5B55" ink="#fff" enabled={hub.cycle.frames.length > 0} label={cardLabel(`${hub.cycle.title}, this cycle`, hub.cycle)} onOpen={() => open(hub.cycle!)}>
        <b className="rch-k">{hub.cycle.title}, this cycle</b>
        <Plan pct={hub.cycle.planPercent} />
        {hub.cycle.note && <span className="rch-note">{hub.cycle.note}</span>}
      </Card>,
    ] : []),
    // The 1:1 card is not itself a button: it holds the date field and the Open recap capsule.
    <div key="1:1" className="rch-card rch-oneonone" style={{ background: '#4B2A66', color: '#fff' }} data-night="true">
      <b className="rch-k">Since your last 1:1</b>
      <DayPopoverButton label="Date of your last 1:1" date={hub.oneOnOneDate} through={hub.today} onPick={chooseOneOnOne} />
      {hub.oneOnOne.note && <span className="rch-note">{hub.oneOnOne.note}</span>}
      <span className="rch-spacer" />
      <button type="button" className="rch-open" disabled={!hub.oneOnOne.frames.length} onClick={() => open(hub.oneOnOne)}>Open recap</button>
    </div>,
  ];

  const wide = width >= HUB_ROW;
  const mid = !wide && width >= COMPACT;

  return (
    <div className="rch" ref={wrapRef}>
      <div className="rc-sec">Recap</div>
      <h2 className="rc-h" style={{ whiteSpace: width > 0 && width < COMPACT ? 'normal' : undefined }}>Your work, told back to you.</h2>
      {wide ? (
        // The lead card takes two shares, the others one each.
        <div className="rch-cards">
          <div style={{ flex: 2, display: 'flex' }}>{lead}</div>
          {others.map((o, i) => <div key={i} style={{ flex: 1, display: 'flex' }}>{o}</div>)}
        </div>
      ) : mid ? (
        <div className="rch-cards rch-cards-col">
          {lead}
          <div className="rch-cards">{others.map((o, i) => <div key={i} style={{ flex: 1, display: 'flex' }}>{o}</div>)}</div>
        </div>
      ) : (
        <div className="rch-cards rch-cards-col">{lead}{others}</div>
      )}
      <div className="rch-earlier">
        <b className="rch-k rch-k-dim">Earlier</b>
        {hub.earlier.map((r, i) => (
          <button key={i} type="button" className="rch-row" disabled={!r.frames.length} onClick={() => open(r)}>
            <span className="rch-row-l"><b>{r.name}</b>{r.span}</span>
            <span className="rch-row-r">{r.planLine ?? r.frames[0]?.headline ?? '-'}</span>
          </button>
        ))}
      </div>
      <p className="rc-note">{hub.note}</p>
      {story && (
        <div className="rch-story" style={{ opacity: shown ? 1 : 0 }}>
          <StoryView recap={story} onClose={close} />
        </div>
      )}
    </div>
  );
}

// TODAY is re-exported so the demo screen can anchor copy without reaching into the model.
export { TODAY };
