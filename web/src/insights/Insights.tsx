// Insights, month view with the demo seed (sample numbers from the original specimen). Cards: label, numeral, sentence,
// then a picture and its table twin. Sources/CadenceUI/Insights and Charts.
import { Tempo } from '../tempo/Tempo';
import './insights.css';
import type { ReactNode } from 'react';

const Seg = ({ items, on }: { items: string[]; on: string }) => <div className="in-seg">{items.map((i) => <span key={i} className={i === on ? 'on' : ''}>{i}</span>)}</div>;
const Card = ({ label, num, unit, sentence, hint, children, noTable }: { label: string; num: string; unit?: string; sentence: string; hint?: string; children?: ReactNode; noTable?: boolean }) => (
  <section className="in-card">
    <div className="l">
      <div className="in-label">{label}</div>
      <div className="in-num">{num}{unit && <small> {unit}</small>}</div>
      <div className="in-sent">{sentence}</div>
      {hint && <div className="in-hint">{hint}</div>}
      {!noTable && <button className="in-table">Show table</button>}
    </div>
    <div className="r">{children}</div>
  </section>
);

function WeekBars({ vals, labels, partial, color, max }: { vals: number[]; labels: string[]; partial: number[]; color: string; max: number }) {
  return (
    <div>
      <div className="in-bars">{vals.map((v, i) => (
        <div key={i} className="b"><span className="v">{typeof v === 'number' && max === 100 ? v + '%' : v}</span><i className={partial.includes(i) ? 'hatch' : ''} style={{ height: `${(v / max) * 100}%`, ['--c' as any]: color }} /><span className="w">{labels[i]}</span></div>
      ))}</div>
      <div className="in-hint" style={{ marginTop: 8 }}>Hatched weeks are partial.</div>
    </div>
  );
}

function Road({ n, of, mk }: { n: number; of: number; mk: [number, number, number, string][] }) {
  // three lanes joined by half circles
  const d = 'M12 14H190a17 17 0 0 1 0 34H30a17 17 0 0 0 0 34H190';
  void n; void of;
  return (
    <svg viewBox="0 0 220 96" width="100%" className="in-road">
      <path d={d} fill="none" stroke="var(--track)" strokeWidth="14" strokeLinecap="round" />
      <path d={d} fill="none" stroke="var(--brand)" strokeWidth="14" strokeLinecap="round" pathLength="100" strokeDasharray={`${n / of * 100} 100`} />
      {mk.map(([x, y, , t], i) => <g key={i}><circle cx={x} cy={y} r="8" fill={t === '20' || t === '10' && false ? 'var(--card)' : 'var(--brand)'} stroke="#fff" strokeWidth="2" /><text x={x} y={y + 3} textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="var(--font-round)">{t}</text></g>)}
    </svg>
  );
}

const CAL: (number | null)[][] = [[null, null, null, 1, 2], [5, 6, 7, 8, 9], [12, 13, 14, 15, 16], [19, 20, 21, 22, 23], [26, 27, 28, 29, null]];

export function InsightsMonth() {
  return (
    <div className="in-col">
      <div className="in-head"><span>October, 1 - 29 Oct</span><Seg items={['Week', 'Month', 'Cycle']} on="Month" /></div>
      <h2 className="in-h">84% of your plan got done.</h2>
      <Card label="Plan" num="84" unit="%" sentence="You finished 61 of the 73 tasks you planned.">
        <WeekBars vals={[75, 80, 89, 92, 78]} labels={['W40', 'W41', 'W42', 'W43', 'W44']} partial={[0, 4]} color="var(--brand)" max={100} />
      </Card>
      <Card label="Streak" num="19" sentence="Workdays sealed in a row." hint="Days off never break it.">
        <svg viewBox="0 0 220 96" width="100%"><path d="M12 14H190a17 17 0 0 1 0 34H30a17 17 0 0 0 0 34H190" fill="none" stroke="var(--track)" strokeWidth="14" strokeLinecap="round" /><path d="M12 14H190a17 17 0 0 1 0 34H30a17 17 0 0 0 0 34H190" fill="none" stroke="var(--brand)" strokeWidth="14" strokeLinecap="round" pathLength="100" strokeDasharray="95 100" />
          {[[150, 14, '5'], [100, 48, '10'], [180, 82, '19']].map(([x, y, t]) => <g key={t as string}><circle cx={x as number} cy={y as number} r="8" fill="var(--brand)" stroke="#fff" strokeWidth="2" /><text x={x as number} y={(y as number) + 3} textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">{t}</text></g>)}
          <circle cx="205" cy="82" r="8" fill="var(--card)" stroke="var(--ink-2)" strokeWidth="1.6" /><text x="205" y="85" textAnchor="middle" fontSize="8" fontWeight="800" fill="var(--ink-2)">20</text></svg>
      </Card>
      <Card label="Consistency" num="19" unit="of 19" sentence="Days closed this month. Every one is sealed.">
        <div className="in-cal"><div className="dow">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => <span key={d}>{d}</span>)}</div>
          {CAL.map((r, i) => <div key={i} className="wk">{r.map((c, j) => c === null ? <span key={j} /> : <span key={j} className={[1, 5, 6, 7, 8, 9, 12, 13, 14, 15, 16, 19, 20, 21, 22, 26, 27, 28, 29].includes(c) ? 'sealed' : 'off'}>{c}</span>)}</div>)}
          <div className="in-hint">Filled: sealed.</div></div>
      </Card>
      <Card label="Delivery" num="14" sentence="3 of 14 merged PRs were self-started.">
        <div className="in-split"><div style={{ flex: 11, background: '#5FCB93' }}><b>11</b><span>Assigned</span></div><div style={{ flex: 3, background: '#F28B4C' }}><b>3</b><span>Self-started</span></div></div>
      </Card>
      <Card label="Reviews" num="47" sentence="You reviewed on 19 of 19 workdays this month.">
        <WeekBars vals={[3, 12, 12, 8, 12]} labels={['W40', 'W41', 'W42', 'W43', 'W44']} partial={[0, 4]} color="#5B93FF" max={13} />
      </Card>
      <Card label="Beyond the plan" num="12" sentence="Led 3 meetings, challenged 1 decision and mentored 3 times. On call 27 to 28 Oct, with 1 incident.">
        <div className="in-strata">{[['3', 'Led meetings', '#EE6AA3'], ['1', 'Challenged decisions', '#EE6AA3'], ['3', 'Mentored', '#EE6AA3'], ['4', 'Raised discussions', '#EE6AA3'], ['1', 'Handled incidents', '#F8C146']].map(([n, t, c]) => <div key={t} style={{ background: c }}><b>{n}</b><span>{t}</span></div>)}</div>
      </Card>
      <Card label="Slipped" num="9" sentence="6 of 9 slips were reprioritised.">
        <div className="in-slip"><div><i style={{ width: '100%' }}><b>6</b></i><span>Reprioritised</span></div><div><i style={{ width: '50%', opacity: 0.8 }}><b>3</b></i><span>Blocked</span></div></div>
      </Card>
      <Card label="Day shape" num="09:53" sentence="Your usual day ran from 09:53 to 17:49, over 19 days." hint="From workdays only, so days off never move it.">
        <div className="in-shape">{[['Mon', 12, 78, '09:37 to 17:38'], ['Tue', 14, 74, '10:01 to 17:39'], ['Wed', 14, 79, '10:01 to 17:59'], ['Thu', 12, 76, '09:42 to 17:50'], ['Fri', 13, 78, '09:48 to 18:18']].map(([d, a, b, t]) => <div key={d as string}><span>{d}</span><div><i style={{ left: `${a}%`, width: `${b}%` }} /></div><em>{t}</em></div>)}
          <div className="ax"><span>09:00</span><span>14:00</span><span>19:00</span></div></div>
      </Card>
      <Card label="AI" num="51" sentence="Claude Code sessions, on 17 of 19 workdays.">
        <div className="in-tiles"><div><b>51</b><span><i />Claude Code sessions</span></div><div><b>17 of 19</b><span><i />Workdays with AI</span></div></div>
      </Card>
    </div>
  );
}

export function InsightsForming() {
  return (
    <div className="in-col">
      <div className="in-head"><span>October, 1 - 9 Oct</span><Seg items={['Week', 'Month', 'Cycle']} on="Month" /></div>
      <h2 className="in-h">Your patterns are still forming.</h2>
      <section className="in-card wide">
        <div className="l"><div className="in-label">Your patterns</div><div className="in-num">6<small> of 15 workdays</small></div><div className="in-sent">Trends appear after three weeks, because two points are not a pattern.</div><div className="in-hint">Until then, here is what is already true.</div></div>
        <div className="r" style={{ display: 'grid', placeItems: 'center' }}><Tempo pose="walk" size={96} /></div>
      </section>
      <Card label="Streak" num="5" sentence="Workdays sealed in a row." hint="Days off never break it.">
        <svg viewBox="0 0 220 70" width="100%"><path d="M12 14H190a17 17 0 0 1 0 34H30" fill="none" stroke="var(--brand)" strokeWidth="14" strokeLinecap="round" strokeDasharray="100 0" /><circle cx="110" cy="48" r="8" fill="var(--brand)" stroke="#fff" strokeWidth="2" /><text x="110" y="51" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">5</text><circle cx="205" cy="56" r="8" fill="var(--card)" stroke="var(--ink-2)" strokeWidth="1.6" /><text x="205" y="59" textAnchor="middle" fontSize="8" fontWeight="800" fill="var(--ink-2)">10</text></svg>
      </Card>
    </div>
  );
}
