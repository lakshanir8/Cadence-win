import { useEffect, useRef, useState } from 'react';
import { Sym } from '../../Sym';
import { Tempo, POSES, type PoseName } from '../../tempo/Tempo';
import { SPECS, type Spec, type Task, type Entry, derive, history, usualOf, worldFor, plural, type World } from './data';
import './today-compact.css';

const FAMC: Record<string, string> = { delivery: 'var(--td-c-f-delivery)', review: 'var(--td-c-f-review)', initiative: 'var(--td-c-f-initiative)', ownership: 'var(--td-c-f-ownership)', leadership: 'var(--td-c-f-leadership)', ai: 'var(--td-c-f-ai)' };

// Tempo's water level and surface follow the day (TempoSpec.compose). Tempo.tsx takes a pose name only, so the adapted
// pose is registered here under its own name rather than editing the shared file.
function useTempo(pose: PoseName, level?: number, surface?: string): PoseName {
  const name = `${pose}~${level ?? 'p'}~${surface ?? 'p'}` as PoseName;
  if (!(name in POSES)) (POSES as any)[name] = { ...POSES[pose], ...(level !== undefined ? { level } : {}), ...(surface ? { surface } : {}) };
  return name;
}

// ---------- hero
type Pt = { items: number; usual: ReturnType<typeof usualOf> };
function Band({ s, d, w: w0, world, compact }: { s: Spec; d: ReturnType<typeof derive>; w: number; world: World; compact: boolean }) {
  const H = 148, hist = history();
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(w0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => el.clientWidth > 0 && setW(el.clientWidth);
    f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect();
  }, []);
  const today = d.items > 0 ? d.items : null;
  const stale = !!s.behind;
  const ranges = [...hist.map((p) => p.usual), d.usual];
  const values = [...hist.map((p) => p.items), ...(today ? [today] : [])];
  const count = hist.length + 1;
  const top = Math.max(11, ...values, d.usual.low, d.usual.high) + 0.5;
  const bottom = Math.min(2.5, Math.min(...values, d.usual.low, d.usual.high) - 0.5);
  const x = (i: number) => ((i + 0.5) / count) * w;
  const ex = (i: number) => (i === 0 ? 0 : i === count - 1 ? w : x(i));
  const usable = H - 8 - 12;
  const y = (n: number) => H - 8 - ((n - bottom) / (top - bottom)) * usable;
  const start = ranges.findIndex((r) => r);
  const run = ranges.map((_, i) => i).filter((i) => i >= start);
  const ribbon = (up: 'high' | 'median', lo: 'median' | 'low') =>
    run.map((i, k) => `${k ? 'L' : 'M'}${ex(i)} ${y((ranges[i] as any)[up])}`).join('') + [...run].reverse().map((i) => `L${ex(i)} ${y((ranges[i] as any)[lo])}`).join('') + 'Z';
  const last = x(count - 1);
  const mid = (d.usual.low + d.usual.high) / 2;
  const ty = y(today ?? mid);
  const label = today ? `Today, ${today}` : 'Today';
  const dash = '4 3';
  return (
    <div className="td-c-band" ref={ref}>
      <div className="td-c-bhead"><span>Items logged per workday</span><span className="td-c-chip on">Table</span></div>
      <div className="td-c-bchart" style={{ height: H }}>
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} style={{ display: 'block' }}>
          <path d={ribbon('high', 'median')} fill={world.a} />
          <path d={ribbon('median', 'low')} fill={world.b} />
          {values.length > 1 && <polyline fill="none" stroke={world.ink} strokeWidth={2.2} strokeLinejoin="round" points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />}
          {hist.map((p, i) => {
            const inside = !p.usual || (p.items >= p.usual.low && p.items <= p.usual.high);
            return inside ? <circle key={i} cx={x(i)} cy={y(p.items)} r={6} fill={world.ink} /> : <circle key={i} cx={x(i)} cy={y(p.items)} r={5} fill={world.bg} stroke={world.ink} strokeWidth={2} />;
          })}
          {today && !stale && <rect x={last - 3} y={y(d.range.high)} width={6} height={Math.max(6, y(d.range.low) - y(d.range.high))} rx={4} fill={world.ink} opacity={0.38} />}
          {today ? (stale ? <circle cx={last} cy={y(today)} r={9} fill="none" stroke={world.ink} strokeWidth={2} strokeDasharray={dash} /> : <circle cx={last} cy={y(today)} r={8} fill="#fff" stroke={world.ink} strokeWidth={4} />)
            : <circle cx={last} cy={y(mid)} r={6.75} fill="none" stroke={world.ink} strokeWidth={2.5} strokeDasharray={dash} />}
          {[4, 8, 12].filter((t) => t < top).map((t) => <text key={t} x={9} y={y(t)} textAnchor="middle" dominantBaseline="central" className="td-c-tick" fill={world.ink}>{t}</text>)}
        </svg>
        <span className="td-c-today" style={{ top: Math.max(2, ty - 36), background: world.bg }}>{label}</span>
      </div>
      <div className="td-c-blegend"><span>1 Oct</span><span>29 Oct</span></div>
    </div>
  );
}

function Learn({ s, done, of, caption, compact }: { s: Spec; done: number; of: number; caption: string; compact: boolean }) {
  return (
    <div className="td-c-learn">
      <div className="td-c-dots">{Array.from({ length: of }, (_, i) => <i key={i} className={i < done ? 'on' : ''} />)}</div>
      <div className="td-c-lcap">{caption}</div>
    </div>
  );
}

function Hero({ s, d, compact, dark }: { s: Spec; d: ReturnType<typeof derive>; compact: boolean; dark: boolean }) {
  const world = worldFor(d.world, dark);
  const tempo = useTempo(d.pose, d.level, d.surface);
  const w = compact ? 388 : 648;
  const night = d.world.name === 'forest';
  const behind = s.state === 'sourceBehind';
  return (
    <div className="td-c-hero" style={{ background: world.bg, color: world.ink }}>
      {night && Array.from({ length: 18 }, (_, i) => <i key={i} className="td-c-star" style={{ left: `${(i * 37) % 100}%`, top: `${0.44 * (((i * 23) % 44) / 44) * 100}%`, background: world.ink }} />)}
      {!compact && <div className="td-c-tempo"><Tempo pose={tempo} size={96} /></div>}
      <div className="td-c-words">
        <div className="td-c-kicker"><span>{d.kicker}</span>{s.sealedAt && <span className="td-c-chip on">Reopen day</span>}</div>
        <h2>{d.headline}</h2>
        <p className={!compact && !s.storeProblem ? 'n' : compact ? '' : 'n'}>{d.sentence}{behind && <> <b className="td-c-link">Check Sources</b></>}</p>
      </div>
      {d.chart === 'band' && <Band s={s} d={d} w={w} world={world} compact={compact} />}
      {d.chart === 'learn' && (s.state === 'learning' ? <Learn s={s} done={s.counted} of={10} caption={`${s.counted} of 10 workdays until your usual range appears`} compact={compact} /> : <Learn s={s} done={s.importing!.done} of={20} caption={`${s.importing!.label} backfill`} compact={compact} />)}
      {d.chart === 'none' && <div style={{ height: 48 }} />}
    </div>
  );
}

// ---------- cards
const Card = ({ cls = '', children }: { cls?: string; children: any }) => <div className={`td-c-card ${cls}`}>{children}</div>;
const Slots = ({ label, sentence, value, cmp }: { label: string; sentence: string; value: [string, string?][]; cmp?: string }) => (
  <div>
    <div className="td-c-label">{label}</div>
    <div className="td-c-sent">{sentence}</div>
    <div className="td-c-numeral">{value.map(([n, u], i) => <span key={i} className="p"><b>{n}</b>{u && <small>{u}</small>}</span>)}</div>
    <div className="td-c-cmp">{cmp ?? '\u00a0'}</div>
  </div>
);
const Btn = ({ title, quiet }: { title: string; quiet: boolean }) => <button className={`td-c-btn ${quiet ? 'quiet' : ''}`}>{title}</button>;
const Tick = ({ s }: { s: Task['s'] }) => s === 'done'
  ? <span className="td-c-tick done"><Sym name="checkmark" size={11} weight={3.4} style={{ color: 'var(--on-brand)' }} /></span>
  : <span className={`td-c-tick ${s}`} />;
function TaskRow({ t, compact, note }: { t: Task; compact: boolean; note?: string }) {
  return (
    <div className="td-c-task">
      <Tick s={t.s} />
      <span className={`tt ${t.s === 'done' ? 'done' : ''}`}>{t.t}</span>
      {!compact && t.ticket && <span className="td-c-ticket">{t.ticket}</span>}
      {!compact && note && <span className="td-c-note">{note}</span>}
    </div>
  );
}
function Plan({ s, d, compact }: { s: Spec; d: ReturnType<typeof derive>; compact: boolean }) {
  return (
    <Card cls="plan">
      <Slots label="Your plan" sentence="You've finished" value={[[`${d.done} of ${d.planned}`]]} />
      <div className="td-c-pebbles">{s.tasks.map((t, i) => <i key={i} className={t.s} />)}</div>
      <div className="td-c-tasks">{s.tasks.map((t) => <TaskRow key={t.t} t={t} compact={compact} note={t.s === 'slipped' ? 'Reprioritised' : undefined} />)}</div>
      <div className="td-c-actions">{d.actions.map((a) => <Btn key={a.title} {...a} />)}</div>
    </Card>
  );
}
function Metrics({ s, d, compact }: { s: Spec; d: ReturnType<typeof derive>; compact: boolean }) {
  const lb = !!s.behind, b = (n: number) => (lb ? `≥${n}` : `${n}`);
  const cnt = (n: number, one: string, many: string): [string, string?][] => (n > 0 ? [[b(n), n === 1 ? one : many]] : [['-']]);
  const F = s.found;
  const merged = F.filter((e) => e.kind === 'prMerged').length, rev = F.filter((e) => e.fam === 'review').length;
  const led = F.filter((e) => e.fam === 'leadership').length, owned = F.filter((e) => e.fam === 'ownership').length, started = F.filter((e) => e.fam === 'initiative').length;
  const beyond = led + owned + started;
  const sealedLike = !!s.sealedAt;
  const toMin = (c: string) => { const [h, m] = c.split(':').map(Number); return h * 60 + m; };
  const endClock = sealedLike ? (s.end ?? s.at) : s.at;
  const mins = s.start ? Math.max(0, toMin(endClock) - toMin(s.start)) : null;
  const lenVal: [string, string?][] = mins && mins > 0 ? [[`${Math.floor(mins / 60)}`, 'h'], [String(mins % 60).padStart(2, '0'), 'm']] : [['-']];
  const share = mins ? Math.min(0.84, mins / 600) : 0;
  const legend = ([[led, 'led', 'leadership'], [owned, 'on call', 'ownership'], [started, 'self-started', 'initiative']] as [number, string, string][]).filter((x) => x[0] > 0);
  const table = (rows: boolean) => rows ? <span className="td-c-chip">Table</span> : null;
  return (
    <div className="td-c-metrics">
      <Card cls="m"><Slots label="Delivery" sentence="You have merged" value={cnt(merged, 'PR', 'PRs')} cmp="Merged pull requests today" />
        <div className="td-c-pic"><div className="td-c-blocks">{Array.from({ length: merged }, (_, i) => <i key={i} style={{ background: FAMC.delivery }} />)}</div></div>{table(merged > 0)}</Card>
      <Card cls="m"><Slots label="Reviews" sentence="You have given" value={cnt(rev, 'review', 'reviews')} cmp="Code and document reviews today" />
        <div className="td-c-pic"><div className="td-c-blocks">{Array.from({ length: rev }, (_, i) => <i key={i} style={{ background: FAMC.review }} />)}</div></div>{table(rev > 0)}</Card>
      <Card cls="m"><Slots label="Day length" sentence={sealedLike ? 'First to last activity' : 'First activity to now'} value={lenVal} cmp={s.start ? `From ${s.start}` : 'Starts with your first input'} />
        <div className="td-c-pic"><div className="td-c-span"><i style={{ width: `${share * 100}%`, marginLeft: '7%', display: share ? 'block' : 'none' }} /></div></div>{table(!!s.start)}</Card>
      <Card cls="m"><Slots label="Beyond the plan" sentence="You also logged" value={cnt(beyond, 'other thing', 'other things')} cmp={d.ai > 0 ? `And ${plural(d.ai, 'Claude Code session')}` : 'Meetings, mentoring and incidents'} />
        <div className="td-c-pic"><div className="td-c-legend">{legend.map(([n, t, f]) => <span key={t}><i style={{ background: FAMC[f] }} />{b(n)} {t}</span>)}</div></div></Card>
    </div>
  );
}
function Found({ s, compact }: { s: Spec; compact: boolean }) {
  const list = s.found.filter((e) => true).slice().reverse().slice(0, 5);
  return (
    <Card cls="found">
      <div className="td-c-fhead"><div className="td-c-label">Found today</div><span className="see">See everything</span></div>
      {list.length === 0 ? <div className="td-c-hint pv">Nothing yet. Merges, reviews and sessions appear here on their own.</div>
        : list.map((e: Entry) => (
          <div key={e.time + e.title} className="td-c-frow">
            <span className="time">{e.time}</span><i style={{ background: FAMC[e.fam] }} />
            <span className="tt">{e.title}{e.late && <em>After wrap-up</em>}</span>
            {!compact && <span className="org">{e.origin}</span>}
          </div>))}
    </Card>
  );
}
const Field = ({ ph, children }: { ph: string; children?: any }) => (
  <div className="td-c-field"><input placeholder={ph} aria-label="Log something" /><button className="td-c-log">Log</button>{children}</div>
);
const placeholder = (s: Spec) => (s.sealedAt ? 'Added now, this is marked as after wrap-up' : 'Merged ACME-4821 retry fix');
function LogCard({ label, sentence, ph, hint }: { label: string; sentence: string; ph: string; hint?: string }) {
  return <Card cls="log"><div className="td-c-label">{label}</div><div className="td-c-sent2">{sentence}</div><Field ph={ph} />{hint && <div className="td-c-hint top">{hint}</div>}</Card>;
}

export function TodayC({ spec, compact }: { spec: Spec; compact: boolean }) {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  useEffect(() => { const o = new MutationObserver(() => setDark(document.documentElement.dataset.theme === 'dark')); o.observe(document.documentElement, { attributes: true }); return () => o.disconnect(); }, []);
  const s = spec, d = derive(s);
  const week: [string, string?][] = s.week ? [[String(s.week[0]), `of ${plural(s.week[1], 'workday')}`]] : [['-']];
  return (
    <div className={`td-c ${compact ? 'compact' : 'narrow'}`} data-state={s.key}>
      <Hero s={s} d={d} compact={compact} dark={dark} />
      {d.layout === 'firstRun' && <Card cls="setup"><div className="td-c-claim">Setup</div><div className="td-c-sent3">Cadence could not start setup. Quit Cadence and open it again to try once more.</div></Card>}
      {d.layout === 'fail' && <Card cls="fail">
        <div className="td-c-label warn">Sandbox denied or unreadable</div><div className="td-c-claim pv">Cadence cannot open its log.</div>
        <div className="td-c-fbody">Nothing has been changed, and it will not fall back to another location.</div>
        <div className="td-c-actions end"><Btn title="Run cadence doctor" quiet /><Btn title="Show the folder" quiet={false} /></div></Card>}
      {d.layout === 'dayOff' && <>
        <Card cls="week"><Slots label="This week" sentence="You sealed" value={week} cmp="Days off are never counted against you" /></Card>
        <LogCard label="If something came up" sentence="Log it, and it is marked as a day-off entry." ph={placeholder(s)} /></>}
      {d.layout === 'unplanned' && <>
        {s.previous?.grace && <Card cls="yday"><div className="y"><div className="l1">{`${s.previous.day}: ${plural(s.previous.items, 'item')} logged`}</div><div className="l2">Sealing takes under a minute.</div></div><Btn title={`Wrap up ${s.previous.day}`} quiet={false} /></Card>}
        <Card cls="unp"><div className="td-c-claim">{s.carried.length ? 'Pick up where you left off' : s.state === 'nothingLogged' ? 'Nothing planned or logged' : 'You have not planned today yet'}</div>
          {s.carried.map((t) => <TaskRow key={t.t} t={t} compact={compact} note="Carried" />)}
          <div className="td-c-urow"><Field ph={placeholder(s)} /><div className="td-c-actions">{d.actions.map((a) => <Btn key={a.title} {...a} />)}</div></div></Card>
        <div className="td-c-foot">Merges, reviews and sessions appear here as they happen.</div></>}
      {d.layout === 'full' && <>
        {s.previous?.grace && null}
        <Plan s={s} d={d} compact={compact} />
        <Metrics s={s} d={d} compact={compact} />
        <Found s={s} compact={compact} />
        <LogCard label="Log something" sentence="One line is enough." ph={placeholder(s)} hint="From anywhere: press ⌃⌥L." />
      </>}
    </div>
  );
}
export const specByKey = (key: string) => SPECS.find((x) => x.key === key);
