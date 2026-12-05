// Insights, Week and Cycle (and Month) with the Show table twin of every chart. Sources/CadenceUI/Insights/InsightsView.swift
// and Charts/*. The head carries the range segment; each chapter's twin button swaps its picture for the same figures as a
// table, and back. Parity: ?parity=insightsx/<week|cycle|month>[-tables].
import { useEffect, useRef, useState } from 'react';
import './insights-x.css';
import { cycle, month, week, type Chapter, type Chart, type Page, type Table } from './data';

export const meta = { key: 'insightsx', label: 'Insights W/C', title: 'Insights, Week and Cycle, with Show table' };

const RANGES = ['Week', 'Month', 'Cycle'] as const;

// The streak road: three rows of road joined by half turns (StreakRoad.swift), laid out at the width it is given.
const HEAD = 28, TURN = 20, STOP = 24, STROKE = 16;
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(420);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => setW(el.clientWidth || 420); f();
    const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
function Road() {
  const [ref, W] = useWidth<HTMLDivElement>();
  const inset = HEAD / 2, r = TURN, left = inset + r, right = W - inset - r;
  const row = (n: number) => inset + n * 2 * r;
  const d = `M${inset} ${row(0)}H${right}A${r} ${r} 0 0 1 ${right} ${row(1)}H${left}A${r} ${r} 0 0 0 ${left} ${row(2)}H${W - inset}`;
  const s0 = right - inset, arc = Math.PI * r, s1 = right - left, s2 = W - inset - left, total = s0 + arc + s1 + arc + s2;
  const at = (f: number): [number, number] => {
    let k = Math.max(0, Math.min(1, f)) * total;
    if (k <= s0) return [inset + k, row(0)]; k -= s0;
    if (k <= arc) { const a = -Math.PI / 2 + k / r; return [right + r * Math.cos(a), row(0) + r + r * Math.sin(a)]; } k -= arc;
    if (k <= s1) return [right - k, row(1)]; k -= s1;
    if (k <= arc) { const a = -Math.PI / 2 - k / r; return [left + r * Math.cos(a), row(1) + r + r * Math.sin(a)]; } k -= arc;
    return [left + k, row(2)];
  };
  const H = 4 * r + HEAD, cur = 19, len = 20;
  return (
    <div ref={ref} className="in-x-road" role="img" aria-label="19 workdays sealed in a row. Milestones passed: 5 and 10. The next is 20.">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <path d={d} fill="none" stroke="var(--track)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
        <path d={d} fill="none" stroke="var(--brand)" strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" pathLength={100} strokeDasharray={`${(cur / len) * 100} 100`} />
      </svg>
      {[5, 10, 20].map((n) => { const [x, y] = at(n / len); const passed = n <= cur; return <span key={n} className={'stop' + (passed ? ' on' : '')} style={{ left: x, top: y }}>{n}</span>; })}
      {(() => { const [x, y] = at(cur / len); return <span className="head" style={{ left: x, top: y }}>{cur}</span>; })()}
    </div>
  );
}

function Picture({ c }: { c: Chart }) {
  switch (c.t) {
    case 'bars':
      return (
        <div className="in-x-bars">
          <div className="plot">{c.vals.map((v, i) => (
            <div key={i} className="b"><span className="v">{c.texts[i]}</span>{v != null && v > 0 && <i className={c.partial.includes(i) ? 'hatch' : ''} style={{ height: Math.max(4, (Math.min(v, c.scale) / c.scale) * 64), ['--c' as string]: c.color }} />}</div>
          ))}</div>
          <div className="base" />
          <div className="axis">{c.labels.map((l) => <span key={l}>{l}</span>)}</div>
          {c.hint && <div className="hint">Hatched weeks are partial.</div>}
        </div>
      );
    case 'road': return <Road />;
    case 'cal': {
      const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      const rows: ([string, string] | null)[][] = [];
      c.days.forEach(([d, s]) => {
        const [w, n] = d.split(' ');
        const col = wd.indexOf(w);
        if (col === 0 || rows.length === 0) rows.push([null, null, null, null, null]);
        rows[rows.length - 1][col] = [n, s];
      });
      return (
        <div className="in-x-cal" role="img" aria-label={c.table.rows.length + ' days'}>
          <div className="g">
            {wd.map((d) => <span key={d} className="dow">{d}</span>)}
            {rows.flatMap((r, i) => r.map((x, j) => x === null ? <span key={i + '-' + j} className="c" /> : <span key={i + '-' + j} className={'c ' + (x[1] === 'Sealed' ? 'sealed' : 'off')}>{x[0]}</span>))}
          </div>
          <div className="hint">Filled: sealed.</div>
        </div>
      );
    }
    case 'split': return <div className="in-x-split">{c.parts.map(([t, n, col]) => <div key={t} style={{ flexGrow: n, background: col, color: 'var(--in-x-on)' }}><b>{n}</b><span>{t}</span></div>)}</div>;
    case 'strata': {
      const total = c.layers.reduce((a, l) => a + Number(l[0]), 0);
      const base = 24, room = 192 - c.layers.length * base, unit = Math.min(8, Math.max(0, room) / total);
      return <div className="in-x-strata">{c.layers.map(([n, t, col]) => <div key={t} style={{ background: col, height: base + Number(n) * unit }}><b>{n}</b><span>{t}</span></div>)}</div>;
    }
    case 'slips': return (
      <div className="in-x-slip">{c.items.map(([t, n], i) => (
        <div key={t}><div className="bar"><i style={{ width: `max(32px, ${(n / c.max) * 100}%)`, background: i === 0 ? 'var(--brand)' : `color-mix(in srgb, var(--brand) ${[100, 84, 76][Math.min(i, 2)]}%, transparent)`, color: i === 0 ? 'var(--on-brand)' : 'var(--in-x-on)' }}>{n}</i></div><span>{t}</span></div>
      ))}</div>
    );
    case 'shape': return (
      <div className="in-x-shape">{c.rows.map(([d, l, w, t]) => <div key={d} className="row"><span className="d">{d}</span><div className="trk"><i style={{ left: `${l}%`, width: w ? `max(12px, ${w}%)` : 0 }} /></div><em className={t.startsWith('-') ? 'un' : ''}>{t}</em></div>)}
        <div className="row ax"><span className="d" /><div className="tk">{c.ticks.map((t) => <span key={t}>{t}</span>)}</div><em className="sp">00:00 to 00:00</em></div></div>
    );
    case 'tiles': return <div className="in-x-tiles">{c.tiles.map(([n, t], k) => <div key={t}><b>{n}</b><span><i style={{ background: k === 0 ? 'var(--in-x-ai)' : 'var(--in-x-ai)' }} />{t}</span></div>)}</div>;
  }
}

export function ChartTable({ t }: { t: Table }) {
  return (
    <table className="in-x-tbl" aria-label="Table">
      <thead><tr>{t.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody>
    </table>
  );
}

function ChapterCard({ ch, open, toggle }: { ch: Chapter; open: boolean; toggle: () => void }) {
  return (
    <section className={'in-x-card' + (open ? ' tbl' : '')} aria-label={ch.label}>
      <div className="l">
        <div className="lab">{ch.label}</div>
        <div className="num">{ch.num}{ch.unit && <small>{ch.unit}</small>}</div>
        <div className="sent">{ch.claim}</div>
        <div className="cmp">{ch.comp ?? ch.hint ?? ''}</div>
        <button className="twin" onClick={toggle} aria-pressed={open}>{open ? 'Show chart' : 'Show table'}</button>
      </div>
      <div className="r">{open ? <ChartTable t={ch.chart.table} /> : <Picture c={ch.chart} />}</div>
    </section>
  );
}

export function InsightsPage({ page, openAll = false, onRange }: { page: Page; openAll?: boolean; onRange?: (r: Page['range']) => void }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <div className="in-x-col">
      <div className="head"><span>{page.label}</span>
        <div className="seg" role="group" aria-label="Range">{RANGES.map((r) => <button key={r} aria-pressed={r === page.range} className={r === page.range ? 'on' : ''} onClick={() => onRange?.(r)}>{r}</button>)}</div></div>
      <h2 className="title">{page.title}</h2>
      {page.chapters.map((ch) => <ChapterCard key={ch.id + page.range} ch={ch} open={openAll || !!open[ch.id]} toggle={() => setOpen({ ...open, [ch.id]: !open[ch.id] })} />)}
    </div>
  );
}

const PAGES = { Week: week, Month: () => month(), Cycle: cycle } as const;

export default function Screen() {
  const [r, setR] = useState<Page['range']>('Week');
  return <InsightsPage page={PAGES[r]()} onRange={setR} />;
}

export function parity(name: string) {
  const [r, tables] = name.split('-');
  const page = r === 'week' ? week() : r === 'cycle' ? cycle() : month();
  return <InsightsPage page={page} openAll={tables === 'tables'} />;
}
