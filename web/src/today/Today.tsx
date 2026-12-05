import { Sym } from '../Sym';
// Today window states, from Sources/CadenceUI/Window/Today (TodayHero, TodayCards, TodayGeometry). Static render of the
// designed states; hero chart is an approximation of the rhythm band (see notes in the report).
import { Tempo } from '../tempo/Tempo';
import type { Day, Found } from './data';
import './today.css';

const FAM: Record<Found['fam'], string> = { delivery: '#22C98A', review: '#5B93FF', initiative: '#FF8438', ownership: '#FFBE16', leadership: '#FF5FA2', claude: '#7B61FF' };

export function Band({ d, w }: { d: Day; w: number }) {
  const h = 193, top = 48, left = 8, right = 8, plotH = 123;
  const n = d.series.length + (d.today >= 0 ? 1 : 0);
  const pts = d.series.slice(0, d.today >= 0 ? d.series.length - 1 : d.series.length);
  const all = d.today >= 0 ? [...pts, d.today] : pts;
  const x = (i: number) => left + (i / Math.max(1, 21)) * (w - left - right - 28);
  const y = (v: number) => top + plotH - ((v - 2.5) / (d.ceiling - 2.5)) * plotH;
  const bx0 = x(Math.max(0, all.length - 14)), bx1 = x(all.length - 1) + 40;
  void n;
  return (
    <svg className="td-band" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <text x={left} y="12" className="lbl">Items logged per workday</text>
      {[4, 8, 12].filter((t) => t < d.ceiling).map((t) => <text key={t} x={left} y={y(t) - 4} className="tick">{t}</text>)}
      <rect x={bx0} y={y(d.usual[1])} width={bx1 - bx0} height={y(d.usual[0]) - y(d.usual[1])} className="bracket" />
      <polyline points={all.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      {all.map((v, i) => {
        const last = i === all.length - 1 && d.today >= 0;
        const out = v < d.usual[0] || v > d.usual[1];
        return <circle key={i} cx={x(i)} cy={y(v)} r={last ? 10 : 6} fill={last ? '#fff' : out && i > all.length - 12 ? 'var(--hero)' : 'currentColor'} stroke={last ? 'currentColor' : out && i > all.length - 12 ? 'currentColor' : 'none'} strokeWidth={last ? 4 : 2} />;
      })}
      {d.today >= 0 && <text x={x(all.length - 1) - 6} y={y(d.today) - 16} textAnchor="end" className="today">Today, {d.today}</text>}
      <text x={left} y={h - 4} className="tick">1 Oct</text><text x={w - right} y={h - 4} textAnchor="end" className="tick">29 Oct</text>
      <text x={w - 56} y={h - 4} textAnchor="end" className="tick" style={{ fontSize: 10 }}>{d.legend}</text>
    </svg>
  );
}

export function Tick({ s }: { s: 'done' | 'open' | 'slipped' }) {
  if (s === 'done') return <span className="td-tick done"><Sym name="checkmark" size={12} weight={3.2} style={{ color: "#fff" }} /></span>;
  return <span className={`td-tick ${s}`} />;
}

export const Card = ({ children, cls = '' }: { children: any; cls?: string }) => <div className={`td-card ${cls}`}>{children}</div>;
const Label = ({ children, right }: { children: any; right?: any }) => <div className="td-label"><span>{children}</span>{right}</div>;
const Table = () => <span className="td-twin">Table</span>;

const darken = (hex: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.84).toString(16).padStart(2, '0')).join('').toUpperCase();

export function Today({ d, width: widthProp }: { d: Day; width?: number }) {
  const width = widthProp ?? 900;
  const fluid = widthProp === undefined;
  const dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
  const night = d.world.ink.toUpperCase() === '#FFFFFF';
  const hero = dark && !night ? { bg: darken(d.world.bg), ink: darken(d.world.ink) } : d.world;
  return (
    <div className="td" style={fluid ? { width: '100%', maxWidth: 900 } : { width }}>
      <div className="td-hero" style={{ background: hero.bg, color: hero.ink, ['--hero' as any]: hero.bg }}>
        <div className="td-words">
          <div className="td-kicker">{d.kicker}</div>
          <h2>{d.headline}</h2>
          <p>{d.sentence}</p>
        </div>
        <div className="td-tempo"><Tempo pose={d.pose} size={150} /></div>
        <span className="td-twin onworld" style={{ top: 100, right: 12 }}>Table</span>
        <Band d={d} w={width} />
      </div>
      {d.morning ? (
        <>
          <Card cls="td-pick">
            <div className="td-pickh">Pick up where you left off</div>
            {d.plan.tasks.map((t) => <div key={t.t} className="td-task"><Tick s={t.s} /><span className="tt">{t.t}</span>{t.ticket && <span className="td-ticket">{t.ticket}</span>}<span className="note">{t.note}</span></div>)}
            <div className="td-field big"><span>Merged ACME-4821 retry fix</span><button className="td-mini">Log</button><button className="td-primary">Plan your day</button></div>
          </Card>
          <p className="td-foot">Merges, reviews and sessions appear here as they happen.</p>
        </>
      ) : (
        <><div className="td-top"><Card cls="plan">
            <Label>Your plan</Label>
            <div className="td-sent">You've finished</div>
            <div className="td-num">{d.plan.done} of {d.plan.of}</div>
            <div className="td-pebbles">{d.plan.tasks.map((t, i) => <i key={i} className={t.s} />)}</div>
            {d.plan.tasks.map((t) => <div key={t.t} className="td-task"><Tick s={t.s} /><span className="tt">{t.t}</span>{t.ticket && <span className="td-ticket">{t.ticket}</span>}{t.note && <span className="note">{t.note}</span>}</div>)}
            <button className="td-primary sm">{d.plan.action}</button>
          </Card>
          <div className="td-metrics"><Card cls="m delivery"><Label right={<Table />}>Delivery</Label><div className="td-sent">You have merged</div><div className="td-num">{d.delivery!.n} <small>{d.delivery!.unit}</small></div><div className="td-cmp">{d.delivery!.sub}</div><div className="td-blocks">{Array.from({ length: d.delivery!.blocks }, (_, i) => <i key={i} style={{ background: '#22C98A' }} />)}</div></Card>
          <Card cls="m reviews"><Label right={<Table />}>Reviews</Label><div className="td-sent">You have given</div><div className="td-num">{d.reviews!.n} <small>{d.reviews!.unit}</small></div><div className="td-cmp">Code and document reviews today</div><div className="td-blocks">{Array.from({ length: d.reviews!.blocks }, (_, i) => <i key={i} style={{ background: '#5B93FF' }} />)}</div></Card>
          <Card cls="m length"><Label right={<Table />}>Day length</Label><div className="td-sent">First activity to now</div><div className="td-num">{d.length!.h} <small>h</small> {String(d.length!.m).padStart(2, '0')} <small>m</small></div><div className="td-cmp">{d.length!.from}</div><div className="td-span"><i style={{ width: `${d.length!.fill * 84}%`, marginLeft: '7%' }} /></div></Card>
          <Card cls="m beyond"><Label right={<Table />}>Beyond the plan</Label><div className="td-sent">You also logged</div><div className="td-num">{d.beyond!.n.startsWith('-') ? '-' : <>{d.beyond!.n.split(' ')[0]} <small>{d.beyond!.n.split(' ').slice(1).join(' ')}</small></>}</div><div className="td-cmp">{d.beyond!.sub}</div><div className="td-legend">{d.beyond!.legend.map(([c, t]) => <span key={t}><i style={{ background: c }} />{t}</span>)}</div></Card>
          </div></div>
          <div className="td-bottom"><Card cls="found"><Label right={<span className="td-see">See everything</span>}>Found today</Label>{d.found.map((f) => <div key={f.time + f.title} className="td-found"><span className="time">{f.time}</span><i style={{ background: FAM[f.fam] }} /><span className="tt">{f.title}</span><span className="org">{f.origin}</span></div>)}</Card>
          <Card cls="log"><Label>Log something</Label><div className="td-sent">One line is enough.</div><div className="td-field"><span>Merged ACME-4821 retry fix</span><button className="td-mini">Log</button></div><div className="td-hint">From anywhere: press ^⌥L.</div></Card></div></>
      )}
    </div>
  );
}
