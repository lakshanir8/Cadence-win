// One Today day state drawn at a given content width. Geometry from TodayGeometry / TodayHero / TodayBandView /
// TodayCards / TodayControls in the original. Both the 900 and the full layouts are the wide layout, so one component
// serves both: only the content width differs (868 and 1168).
import { Sym } from '../../Sym';
import { Tempo } from '../../tempo/Tempo';
import type { Action, Band, Entry, Family, Metric, Model, Part, Task, World } from './model';
import './today-states.css';

const FAM: Record<Family, string> = { delivery: 'var(--f-delivery)', review: 'var(--f-review)', initiative: 'var(--f-initiative)', ownership: 'var(--f-ownership)', leadership: 'var(--f-leadership)', ai: 'var(--f-ai)' };
const ACTION: Record<Action, string> = {
  planYourDay: 'Plan your day', planToday: 'Plan today', wrapUp: 'Wrap up', wrapUpYesterday: 'Wrap up Wednesday', seeRecap: "See last week's recap",
  notWorking: 'Not working today', sealEmpty: 'Seal as empty',
};
const QUIET: Action[] = ['seeRecap', 'notWorking', 'planToday'];

const darken = (hex: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.84).toString(16).padStart(2, '0')).join('').toUpperCase();
function worldFor(w: World): World {
  const dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
  if (!dark || w.ink.toUpperCase() === '#FFFFFF') return w;
  return { name: w.name, bg: darken(w.bg), a: darken(w.a), b: darken(w.b), ink: darken(w.ink) };
}

// ---- hero ---------------------------------------------------------------------------------------------------------
function BandChart({ band, world, w }: { band: Band; world: World; w: number }) {
  const H = 148, inset = 8, topInset = 12, count = band.items.length + 1;
  const values = [...band.items, ...(band.today != null ? [band.today] : [])];
  const all = [...values, band.usual.low, band.usual.high];
  const top = Math.max(11, Math.max(...all)) + 0.5, bottom = Math.min(2.5, Math.min(...all) - 0.5);
  const x = (i: number) => ((i + 0.5) / count) * w;
  const edgeX = (i: number) => (i === 0 ? 0 : i === count - 1 ? w : x(i));
  const y = (n: number) => H - inset - ((n - bottom) / (top - bottom)) * (H - inset - topInset);
  const ranges = [...band.usuals, band.usual];
  const start = ranges.findIndex((r) => r);
  const run = start < 0 ? [] : ranges.map((_, i) => i).slice(start);
  const ribbon = (up: 'high' | 'median', lo: 'median' | 'low') =>
    run.map((i, k) => `${k ? 'L' : 'M'}${edgeX(i).toFixed(1)} ${y(ranges[i]![up]).toFixed(1)}`).join('') +
    [...run].reverse().map((i) => `L${edgeX(i).toFixed(1)} ${y(ranges[i]![lo]).toFixed(1)}`).join('') + 'Z';
  const last = x(count - 1);
  const mid = (band.usual.low + band.usual.high) / 2;
  const ink = world.ink;
  const ticks = [4, 8, 12].filter((t) => t < top);
  const bt = band.today != null && !band.stale ? y(band.byNow.high) : 0;
  const bh = Math.max(6, y(band.byNow.low) - bt);
  const ly = Math.max(2, y(band.today ?? mid) - 36);
  return (
    <div className="td-s-chart" style={{ width: w, height: H }}>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`}>
        {run.length > 0 && <><path d={ribbon('high', 'median')} fill={world.a} /><path d={ribbon('median', 'low')} fill={world.b} /></>}
        <polyline points={values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} fill="none" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
        {band.items.map((v, i) => {
          const u = band.usuals[i], inside = !u || (v >= u.low && v <= u.high);
          return inside ? <circle key={i} cx={x(i)} cy={y(v)} r="6" fill={ink} /> : <circle key={i} cx={x(i)} cy={y(v)} r="5" fill={world.bg} stroke={ink} strokeWidth="2" />;
        })}
        {band.today != null && !band.stale && <rect x={last - 3} y={bt} width="6" height={bh} rx="4" fill={ink} opacity=".38" />}
        {band.today != null && (band.stale
          ? <circle cx={last} cy={y(band.today)} r="9" fill="none" stroke={ink} strokeWidth="2" strokeDasharray="4 3" />
          : <circle cx={last} cy={y(band.today)} r="8" fill="#fff" stroke={ink} strokeWidth="4" />)}
        {band.today == null && <circle cx={last} cy={y(mid)} r="6.75" fill="none" stroke={ink} strokeWidth="2.5" strokeDasharray="4 3" />}
      </svg>
      {ticks.map((t) => <span key={t} className="td-s-bt" style={{ top: y(t) - 8 }}>{t}</span>)}
      <span className="td-s-today" style={{ top: ly, background: world.bg }}>{band.today != null ? `Today, ${band.today}` : 'Today'}</span>
    </div>
  );
}

function Stars({ ink }: { ink: string }) {
  return (
    <div className="td-s-stars">
      {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${44 * ((i * 23) % 44) / 44}%`, background: ink }} />)}
    </div>
  );
}

function Hero({ m, w }: { m: Model; w: number }) {
  const world = worldFor(m.world);
  const chart = m.chart;
  return (
    <div className="td-s-hero" style={{ background: world.bg, color: world.ink, width: w, minHeight: 212 }}>
      {m.stars && <Stars ink={world.ink} />}
      <div className="td-s-tempo"><Tempo pose={m.tempo.pose} size={150} level={m.tempo.level} period={m.tempo.period} surface={m.tempo.surface} bubbles={m.tempo.bubbles} /></div>
      <div className="td-s-words">
        <div className="td-s-kick"><span>{m.kicker}</span>{m.reopen && <span className="td-s-pill" style={{ background: `color-mix(in srgb, ${world.ink} 14%, transparent)` }}>Reopen day</span>}</div>
        <h2>{m.headline}</h2>
        <p>{m.sentence}{m.checkSources && <> <b className="td-s-link">Check Sources</b></>}</p>
      </div>
      {chart.kind === 'band' && (
        <div className="td-s-band">
          <div className="td-s-bandh"><b>Items logged per workday</b><span className="td-s-pill" style={{ background: `color-mix(in srgb, ${world.ink} 14%, transparent)` }}>Table</span></div>
          <BandChart band={chart.band} world={world} w={w} />
          <div className="td-s-legend"><span>{chart.band.first}</span><span>{chart.band.legend}</span><span>{chart.band.last}</span></div>
        </div>
      )}
      {chart.kind === 'learning' && (
        <div className="td-s-learn">
          <div className="dots">{Array.from({ length: chart.of }, (_, i) => <i key={i} style={i < chart.done ? { background: world.ink } : { boxShadow: `inset 0 0 0 2px ${world.ink}` }} />)}</div>
          <div className="cap">{chart.caption}</div>
        </div>
      )}
      {chart.kind === 'none' && <div style={{ height: 48 }} />}
    </div>
  );
}

// ---- cards --------------------------------------------------------------------------------------------------------
const Label = ({ children }: { children: any }) => <div className="td-s-label">{children}</div>;
const Numeral = ({ parts }: { parts: Part[] }) => (
  <div className="td-s-num">{parts.map((p, i) => <span key={i} className="part"><span>{p.n}</span>{p.unit && <small>{p.unit}</small>}</span>)}</div>
);
const Chip = () => <span className="td-s-chip">Table</span>;

function Tick({ s }: { s: Task['status'] }) {
  return (
    <svg className="td-s-tick" width="20" height="20" viewBox="0 0 20 20">
      {s === 'done' ? <><circle cx="10" cy="10" r="10" fill="var(--brand)" /><g transform="translate(4 4)"><Sym name="checkmark" size={12} weight={3.2} style={{ color: 'var(--on-brand)' }} /></g></>
        : <circle cx="10" cy="10" r="9" fill="none" stroke="var(--ink-3)" strokeWidth="2" strokeDasharray={s === 'slipped' ? '4 3' : undefined} />}
    </svg>
  );
}

function TaskRow({ t, note }: { t: Task; note?: string }) {
  return (
    <div className="td-s-task">
      <Tick s={t.status} />
      <span className={`tt ${t.status === 'done' ? 'done' : ''}`}>{t.title}</span>
      {t.ticket && <span className="td-s-ticket">{t.ticket}</span>}
      {note && <span className="note">{note}</span>}
    </div>
  );
}

const Buttons = ({ actions }: { actions: Action[] }) => (
  <div className="td-s-btns">{actions.map((a) => <button key={a} className={`td-s-btn ${QUIET.includes(a) ? 'quiet' : ''}`}>{ACTION[a]}</button>)}</div>
);

function LogField({ placeholder }: { placeholder: string }) {
  return <div className="td-s-field"><span>{placeholder}</span><button>Log</button></div>;
}

function PlanCard({ m }: { m: Model }) {
  return (
    <div className="td-s-card plan">
      <Label>Your plan</Label>
      <div className="td-s-sent">{m.planSentence}</div>
      <div className="td-s-num"><span className="part"><span>{m.planValue}</span></span></div>
      <div className="td-s-cmp">&nbsp;</div>
      {m.plan.length > 0 && <div className="td-s-pebbles">{m.plan.map((t) => <i key={t.id} className={t.status} />)}</div>}
      <div className="td-s-tasks">{m.plan.map((t) => <TaskRow key={t.id} t={t} note={t.status === 'slipped' ? t.reason ?? 'Slipped' : undefined} />)}</div>
      <div className="td-s-grow" />
      <Buttons actions={m.actions} />
    </div>
  );
}

function MetricCard({ x }: { x: Metric }) {
  const p = x.pic;
  return (
    <div className="td-s-card">
      {x.rows && <span className="td-s-chip abs">Table</span>}
      <Label>{x.label}</Label>
      <div className="td-s-sent">{x.sentence}</div>
      <Numeral parts={x.value} />
      <div className="td-s-cmp">{x.comparison}</div>
      <div className="td-s-pic">
        {p.kind === 'blocks' && <div className="td-s-blocks">{Array.from({ length: p.n }, (_, i) => <i key={i} style={{ background: FAM[p.family] }} />)}</div>}
        {p.kind === 'span' && <div className="td-s-span">{p.share != null && p.share > 0 && <i style={{ marginLeft: '7%', width: `${p.share * 100}%` }} />}</div>}
        {p.kind === 'legend' && <div className="td-s-leg">{p.items.map((it) => <span key={it.text}><i style={{ background: FAM[it.family] }} />{it.text}</span>)}</div>}
      </div>
    </div>
  );
}

function FoundRow({ e }: { e: Entry }) {
  return (
    <div className="td-s-found">
      <span className="time">{e.time}</span><i style={{ background: FAM[e.family] }} />
      <span className="tt"><span>{e.title}</span></span>
      <span className="org">{e.origin}</span>
    </div>
  );
}

function FoundCard({ m }: { m: Model }) {
  const shown = m.found.slice(0, 5);
  return (
    <div className="td-s-card found">
      <div className="td-s-foundh"><Label>Found today</Label><span className="see">See everything</span></div>
      {shown.length === 0 ? <div className="td-s-hint" style={{ padding: '6px 0' }}>Nothing yet. Merges, reviews and sessions appear here on their own.</div> : shown.map((e, i) => <FoundRow key={i} e={e} />)}
    </div>
  );
}

function LogCard({ m, label, sentence, hint }: { m: Model; label: string; sentence: string; hint?: string }) {
  return (
    <div className="td-s-card">
      <Label>{label}</Label>
      <div className="td-s-sent log">{sentence}</div>
      <LogField placeholder={m.logPlaceholder} />
      {hint && <div className="td-s-hint" style={{ marginTop: 8 }}>{hint}</div>}
    </div>
  );
}

const Hint = () => <div className="td-s-hint center">Merges, reviews and sessions appear here as they happen.</div>;

export function StateView({ m, width }: { m: Model; width: number }) {
  const unit = (width - 132) / 12;
  void unit;
  return (
    <div className="td-s" style={{ width }}>
      <Hero m={m} w={width} />
      {m.layout === 'firstRun' && (
        <div className="td-s-card"><div className="td-s-claim">Setup</div><div className="td-s-sent2">Cadence could not start setup. Quit Cadence and open it again to try once more.</div></div>
      )}
      {m.layout === 'storeProblem' && m.failure && (
        <div className="td-s-card fail">
          <div className="td-s-label warn">{m.failure.label}</div>
          <div className="td-s-claim v4">{m.failure.title}</div>
          <div className="td-s-body">{m.failure.body}</div>
          <div className="td-s-btns right"><button className="td-s-btn quiet">{m.failure.secondary}</button><button className="td-s-btn">{m.failure.primary}</button></div>
        </div>
      )}
      {m.layout === 'dayOff' && (
        <div className="td-s-pair">
          <div className="td-s-card c7">
            <Label>This week</Label><div className="td-s-sent">You sealed</div><Numeral parts={m.weekValue} /><div className="td-s-cmp">Days off are never counted against you</div>
          </div>
          <div className="c5"><LogCard m={m} label="If something came up" sentence="Log it, and it is marked as a day-off entry." /></div>
        </div>
      )}
      {m.layout === 'unplanned' && (
        <>
          {m.yesterday && (
            <div className="td-s-card yest"><div className="txt"><div className="l">{m.yesterday.line}</div><div className="d">{m.yesterday.detail}</div></div><Buttons actions={['wrapUpYesterday']} /></div>
          )}
          <div className="td-s-card">
            <div className="td-s-claim">{m.unplannedTitle}</div>
            {m.carried.map((t) => <TaskRow key={t.id} t={t} note="Carried" />)}
            <div className="td-s-urow"><LogField placeholder={m.logPlaceholder} /><Buttons actions={m.actions} /></div>
          </div>
          <Hint />
        </>
      )}
      {m.layout === 'full' && (
        <>
          <div className="td-s-pair">
            <div className="c5"><PlanCard m={m} /></div>
            <div className="td-s-metrics c7">{m.metrics.map((x) => <MetricCard key={x.label} x={x} />)}</div>
          </div>
          <div className="td-s-pair">
            <div className="c7"><FoundCard m={m} /></div>
            <div className="c5"><LogCard m={m} label="Log something" sentence="One line is enough." hint="From anywhere: press ⌃⌥L." /></div>
          </div>
        </>
      )}
    </div>
  );
}
