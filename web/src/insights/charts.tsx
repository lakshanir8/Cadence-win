// Chart parts, one per Mac view in Sources/CadenceUI/Charts. Same names, same markup.
import type { CSSProperties, ReactNode } from 'react';

/** The quiet line under a chart. */
export function ChartHint({ children, style }: { children: ReactNode; style?: CSSProperties }) { return <div className="in-hint" style={style}>{children}</div>; }

/** A bar's fill: solid, or hatched when the week is partial. */
export function BarFill({ v, max, color, hatch }: { v: number; max: number; color: string; hatch?: boolean }) {
  return <i className={hatch ? 'hatch' : ''} style={{ height: `${(v / max) * 100}%`, ['--c' as string]: color } as CSSProperties} />;
}

/** Plan weeks: the share of plan done on each bar. Partial weeks are hatched. */
export function PlanWeeks({ vals, labels, partial, color, max }: { vals: number[]; labels: string[]; partial: number[]; color: string; max: number }) {
  return (
    <div>
      <div className="in-bars">{vals.map((v, i) => (
        <div key={i} className="b"><span className="v">{typeof v === 'number' && max === 100 ? v + '%' : v}</span><BarFill v={v} max={max} color={color} hatch={partial.includes(i)} /><span className="w">{labels[i]}</span></div>
      ))}</div>
      <ChartHint style={{ marginTop: 8 }}>Hatched weeks are partial.</ChartHint>
    </div>
  );
}

/** One bar split in two shares, each with its count and name. */
export function SplitBar({ parts }: { parts: { n: number; label: string; color: string }[] }) {
  return <div className="in-split">{parts.map((p) => <div key={p.label} style={{ flex: p.n, background: p.color }}><b>{p.n}</b><span>{p.label}</span></div>)}</div>;
}

/** Slip reasons: a bar per reason, the longest full width. */
export function SlipReasons({ rows }: { rows: { n: number; label: string; width: string; opacity?: number }[] }) {
  return <div className="in-slip">{rows.map((r) => <div key={r.label}><i style={{ width: r.width, opacity: r.opacity }}><b>{r.n}</b></i><span>{r.label}</span></div>)}</div>;
}

/** Day shape: when the usual day starts and ends, per weekday, on a 09:00 to 19:00 axis. */
export function DayShapeChart({ rows }: { rows: [string, number, number, string][] }) {
  return (
    <div className="in-shape">{rows.map(([d, a, b, t]) => <div key={d}><span>{d}</span><div><i style={{ left: `${a}%`, width: `${b}%` }} /></div><em>{t}</em></div>)}
      <div className="ax"><span>09:00</span><span>14:00</span><span>19:00</span></div></div>
  );
}

/** Count tiles: a figure with its name and a family dot. */
export function CountTiles({ tiles }: { tiles: { n: string; label: string }[] }) {
  return <div className="in-tiles">{tiles.map((t) => <div key={t.label}><b>{t.n}</b><span><i />{t.label}</span></div>)}</div>;
}

/** The band on a hero. `world` gives the ground's two band tones and its ink. */
export function RhythmBand({ tones, ink, children }: { tones: [string, string]; ink: string; children?: ReactNode }) {
  return <div className="in-band" style={{ background: `linear-gradient(90deg, ${tones[0]}, ${tones[1]})`, color: ink }}>{children}</div>;
}

/** The range segment: Week, Month, Cycle, with the chosen one marked. */
export function RangeSegment({ items, on }: { items: string[]; on: string }) { return <div className="in-seg">{items.map((i) => <SegmentLabel key={i} label={i} on={i === on} />)}</div>; }
/** One label inside a segment. */
export function SegmentLabel({ label, on }: { label: string; on: boolean }) { return <span className={on ? 'on' : ''}>{label}</span>; }
/** The quiet button that switches a chart and its table twin. */
export function TwinLabel() { return <button className="in-table">Show table</button>; }
/** The big number of a chapter, with its unit. */
export function ChapterNumber({ num, unit }: { num: string; unit?: string }) { return <div className="in-num">{num}{unit && <small> {unit}</small>}</div>; }
/** The words of a chapter: label, the big number, the sentence and an optional hint. */
export function ChapterWords({ label, num, unit, sentence, hint }: { label: string; num: string; unit?: string; sentence: string; hint?: string }) {
  return <><div className="in-label">{label}</div><ChapterNumber num={num} unit={unit} /><div className="in-sent">{sentence}</div>{hint && <div className="in-hint">{hint}</div>}</>;
}
/** The picture for a chapter. */
export function ChapterChart({ children }: { children?: ReactNode }) { return <div className="r">{children}</div>; }
/** Lines where the chapters will be, while the numbers are read. New, not wired. */
export function Skeleton({ lines = 3 }: { lines?: number }) { return <div className="in-skel" aria-busy="true">{Array.from({ length: lines }, (_, i) => <i key={i} />)}</div>; }
