// Full port of Sources/CadenceUI/Tempo (TempoRenderer, TempoProps, CadenceTempoTokens): all 49 poses from the original's
// pose table (poses.ts, generated from TempoPose.swift). Held pose only, no gesture clock. 100 x 124 viewBox, same draw order.
import { useEffect, useState, type ReactNode } from 'react';
import { GESTURES } from './gestures';
import { POSES, type PoseName, type PoseData } from './poses';
export type { PoseName };
export { POSES };

const T = { coral: '#FF7A45', shade: '#E2592B', ink: '#2A1710', sun: '#F5A524', glass: 'rgba(255,255,255,.86)', highlight: '#fff', metre: 'rgba(42,23,16,.22)', glassEdge: 'rgba(42,23,16,.2)', surf: '#FFAF85', blush: '#FF5F6D', tongue: '#FF8C9A', shadow: 'rgba(0,0,0,.14)', badgeShadow: 'rgba(0,0,0,.1)', alarm: '#D93B30' };
const P = { wood: '#8B5A2B', board: '#B07A47', clip: '#7A7A86', rule: '#C9C6D2', blue: '#5B93FF', blueShade: '#3E76E0', green: '#22C98A', handle: '#5A4A3F', lens: '#CFE8FF', sandGlass: '#E6F1FF', red: '#E5484D', yellow: '#FFD95A', ice: '#BDEBFF', juice: '#FF9F43', pink: '#FF5FA2', lamp: '#FFC53D', metal: '#9A9AA6', parchment: '#E8E4D6', screen: '#2A2A33', cardboard: '#C8914F', cardboardShade: '#A9743A', cardboardLight: '#D9A262', tape: '#F1D9B5', quilt: '#8FB8FF' };
const f1 = (v: number) => Math.round(v * 10) / 10;
const op = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };


// Motion: the prototype's keyframes (TempoRenderer.swift TempoMotion). Every move runs 8 two-beat cycles, then holds.
const BEATS = 8, M = { step: 3, hop: 7, rock: 4, breathe: [1.025, 0.975], slosh: { choppy: 14, calm: 6, wave: 12 } as Record<string, number>, bubbleRise: 1.6, bubbleRises: 6, bubbleLevel: 0.15, bubbleOpacity: 0.85 };
const BUBBLES = [{ x: 40, r: 2.2, d: 0 }, { x: 58, r: 1.6, d: 0.42 }, { x: 64, r: 2.6, d: 0.9 }];
function bez(x1: number, y1: number, x2: number, y2: number) {
  return (t: number) => {
    if (t <= 0) return 0; if (t >= 1) return 1;
    const ax = (u: number, a: number, b: number) => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;
    let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (ax(m, x1, x2) < t) lo = m; else hi = m; }
    return ax((lo + hi) / 2, y1, y2);
  };
}
const EIO = bez(0.42, 0, 0.58, 1), EIN = bez(0.42, 0, 1, 1), SINE_OUT = bez(0.61, 1, 0.88, 1), SINE_IN = bez(0.12, 0, 0.39, 0);
function kf(p: number, frames: [number, number][], curves: ((t: number) => number)[]) {
  for (let i = 1; i < frames.length; i++) if (p <= frames[i][0]) {
    const a = frames[i - 1], b = frames[i], c = curves[Math.min(i - 1, curves.length - 1)];
    return a[1] + (b[1] - a[1]) * c(b[0] > a[0] ? (p - a[0]) / (b[0] - a[0]) : 1);
  }
  return frames[frames.length - 1][1];
}
class Motion {
  constructor(public beat: number, public elapsed: number | null) {}
  private phase(off = 0): number | null {
    if (this.elapsed === null) return null; const cyc = this.beat * 2, t = this.elapsed + off;
    if (t < 0 || t >= cyc * BEATS) return null; return (t / cyc) % 1;
  }
  swing(a: number) { const p = this.phase(); return p === null ? 0 : kf(p, [[0, 0], [0.25, a], [0.5, 0], [0.75, -a], [1, 0]], [SINE_OUT, SINE_IN, SINE_OUT, SINE_IN]); }
  step(foot: number) { const p = this.phase(this.beat * foot); return p === null ? 0 : kf(p, [[0, 0], [0.25, -M.step], [0.5, 0], [1, 0]], [EIO]); }
  breathe(): [number, number] { const p = this.phase(); return p === null ? [1, 1] : [kf(p, [[0, 1], [0.5, M.breathe[0]], [1, 1]], [EIO]), kf(p, [[0, 1], [0.5, M.breathe[1]], [1, 1]], [EIO])]; }
  rock() { const p = this.phase(); return p === null ? 0 : kf(p, [[0, 0], [0.25, M.rock], [0.75, -M.rock], [1, 0]], [EIO]); }
  hop() { const p = this.phase(); return p === null ? 0 : kf(p, [[0, 0], [0.3, -M.hop], [0.6, 0], [1, 0]], [EIO]); }
  static bubble(t: number): [number, number] | null {
    if (t < 0 || t >= M.bubbleRise * M.bubbleRises) return null; const p = (t / M.bubbleRise) % 1;
    return [EIN(p), kf(p, [[0, 0], [0.2, M.bubbleOpacity], [1, 0]], [EIN])];
  }
}
// Gestures play on live screens by default; the pixel harness (?parity=) and Reduce Motion get the held pose.
const LIVE = typeof location === 'undefined' || !new URLSearchParams(location.search).get('parity');
/** Seconds the gesture (and bubbles) play for a pose, or 0 when it only holds. */
export function playDuration(pose: PoseName, o: { level?: number; period?: number; bubbles?: number } = {}) {
  const g = GESTURES[pose]; if (!g?.g) return 0;
  const beat = (o.period ?? g.period ?? 800) / 1000, gd = beat * 2 * BEATS;
  const lvl = o.level ?? POSES[pose].level, nb = o.bubbles ?? (POSES[pose].surface === 'choppy' ? 2 : 0);
  const rising = nb > 0 && lvl > M.bubbleLevel ? BUBBLES.slice(0, nb).reduce((m, b) => Math.max(m, b.d), 0) + M.bubbleRise * M.bubbleRises : 0;
  return Math.max(gd, rising);
}

type Item = () => ReactNode;
let uid = 0;
class Ink {
  constructor(public out: Item[], public tf = '') {}
  private add(el: ReactNode) { const tf = this.tf; this.out.push(() => (tf ? <g transform={tf}>{el}</g> : el)); }
  fill(d: string, color: string) { this.add(<path d={d} fill={color} />); }
  stroke(d: string, color: string, w: number, o: { round?: boolean; join?: boolean; dash?: string } = {}) { this.add(<path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap={o.round ? 'round' : 'butt'} strokeLinejoin={o.join || o.round && o.join !== false && false ? 'round' : o.join ? 'round' : 'miter'} strokeDasharray={o.dash} />); }
  circle(x: number, y: number, r: number, color: string) { this.add(<circle cx={x} cy={y} r={r} fill={color} />); }
  strokeCircle(x: number, y: number, r: number, color: string, w: number) { this.add(<circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={w} />); }
  ellipse(x: number, y: number, rx: number, ry: number, color: string, rot = 0, about?: [number, number]) {
    const [ax, ay] = about ?? [x, y];
    this.add(<ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} transform={rot ? `rotate(${rot} ${ax} ${ay})` : undefined} />);
  }
  rect(x: number, y: number, w: number, h: number, rx: number, color: string) { const r = Math.min(rx, w / 2, h / 2); this.add(<rect x={x} y={y} width={w} height={h} rx={r} fill={color} />); }
  text(s: string, x: number, y: number, size: number, color: string) { this.add(<text x={x} y={y} fontSize={size} fontWeight={900} fill={color} fontFamily="var(--font-text)">{s}</text>); }
  translated(x: number, y: number) { return new Ink(this.out, `${this.tf} translate(${x} ${y})`); }
  rotated(deg: number, p: [number, number]) { return deg === 0 ? this : this.around(p, `rotate(${deg})`); }
  around(p: [number, number], t: string) { return new Ink(this.out, `${this.tf} translate(${p[0]} ${p[1]}) ${t} translate(${-p[0]} ${-p[1]})`); }
  clipped(cx: number, cy: number, r: number) {
    const id = `tc${++uid}`, inner: Item[] = [], tf = this.tf;
    this.out.push(() => <g transform={tf || undefined}><clipPath id={id}><circle cx={cx} cy={cy} r={r} /></clipPath><g clipPath={`url(#${id})`}>{inner.map((f, i) => <g key={i}>{f()}</g>)}</g></g>);
    return new Ink(inner, '');
  }
}

function prop(name: string, x: number, y: number, ink: Ink) {
  const k = T.ink;
  switch (name) {
    case 'bell': ink.rect(x - 1.6, y - 1, 3.2, 7, 1.4, P.wood); ink.fill(`M${x} ${y + 4}c4.4 0 6.4 3.2 6.4 7v3.4l2 2.4h-16.8l2-2.4v-3.4c0-3.8 2-7 6.4-7z`, T.sun); ink.circle(x, y + 18.4, 2, k); break;
    case 'clipboard': ink.rect(x - 2, y - 20, 18, 23, 2.5, P.board); ink.rect(x, y - 17, 14, 18, 1, '#fff'); ink.rect(x + 4, y - 21.5, 6, 4, 1.4, P.clip); for (const d of [0, 5, 10]) ink.stroke(`M${x + 3} ${y - 12 + d}h8`, P.rule, 1.8, { round: true }); break;
    case 'mug': ink.stroke(`M${x + 4} ${y - 6}h3a3 3 0 010 6h-3`, P.blue, 2); ink.rect(x - 5, y - 9, 10, 12, 2.4, P.blue); ink.stroke(`M${x - 2} ${y - 13}q-2-2.5 0-5M${x + 2} ${y - 13}q-2-2.5 0-5`, op(k, 0.28), 1.4, { round: true }); break;
    case 'mug2': ink.stroke(`M${x - 4} ${y - 6}h-3a3 3 0 000 6h3`, P.green, 2); ink.rect(x - 5, y - 9, 10, 12, 2.4, P.green); break;
    case 'magnifier': ink.stroke(`M${x} ${y}L${x - 5} ${y - 8}`, P.handle, 3.4, { round: true }); ink.circle(x - 9, y - 14, 8, op(P.lens, 0.45)); ink.strokeCircle(x - 9, y - 14, 8, P.handle, 2.8); break;
    case 'hourglass': ink.rect(x - 9, y - 13, 18, 3, 1.4, P.wood); ink.rect(x - 9, y + 9, 18, 3, 1.4, P.wood); ink.fill(`M${x - 6} ${y - 10}h12l-5 9.5l5 9.5h-12l5-9.5z`, P.sandGlass); ink.fill(`M${x - 3.2} ${y - 6}h6.4l-3.2 4.4zM${x - 4.6} ${y + 9}h9.2l-4.6-4.8z`, T.sun); break;
    case 'page': { const g = ink.rotated(-12, [x, y]); g.rect(x - 9, y - 20, 15, 17, 2, '#fff'); g.rect(x - 9, y - 20, 15, 5, 2, P.red); g.text('28', x - 6.4, y - 6, 8, k); break; }
    case 'note': { const g = ink.rotated(8, [x, y]); g.rect(x - 6, y - 18, 13, 13, 1.4, P.yellow); g.stroke(`M${x - 3} ${y - 13}h7M${x - 3} ${y - 9.5}h5`, op(k, 0.5), 1.4, { round: true }); break; }
    case 'drink': ink.fill(`M${x - 5} ${y - 13}h10l-1.6 13h-6.8z`, op(P.ice, 0.9)); ink.fill(`M${x - 4.4} ${y - 8}h8.8l-1 8h-6.8z`, P.juice); ink.stroke(`M${x + 1} ${y - 13}l3-7`, P.pink, 1.6, { round: true }); ink.circle(x - 4, y - 13, 2.6, P.yellow); break;
    case 'lantern': ink.stroke(`M${x} ${y}v5`, P.handle, 1.6); ink.circle(x, y + 13, 10, op(P.yellow, 0.28)); ink.rect(x - 5, y + 5, 10, 13, 3, P.lamp); ink.rect(x - 5.6, y + 4, 11.2, 2.6, 1.2, P.handle); ink.rect(x - 5.6, y + 17, 11.2, 2.6, 1.2, P.handle); break;
    case 'plug': ink.stroke(`M${x + 4} ${y}q16 4 10 20t-26 15`, P.clip, 2.4, { round: true }); ink.rect(x + 2, y - 5, 10, 10, 2.4, P.metal); ink.stroke(`M${x + 12} ${y - 2.6}h4M${x + 12} ${y + 2.6}h4`, P.rule, 1.8, { round: true }); break;
    case 'paper': { const g = ink.rotated(-6, [x, y]); g.rect(x - 7, y - 20, 16, 21, 1.6, '#fff'); for (const d of [0, 4, 8, 12]) g.stroke(`M${x - 4} ${y - 16 + d}h${d === 12 ? 6 : 10}`, P.rule, 1.6, { round: true }); break; }
    case 'pencil': ink.stroke(`M${x} ${y}l-7-8`, T.sun, 3.2, { round: true }); ink.stroke(`M${x - 7} ${y - 8}l-2-2.4`, k, 2, { round: true }); break;
    case 'scroll': ink.fill(`M${x} ${y - 18}h16v44q0 4-4 4h-16`, '#fff'); ink.circle(x + 1, y - 18, 3, P.parchment); for (let d = 0; d <= 30; d += 6) ink.stroke(`M${x + 4} ${y - 12 + d}h8`, P.green, 1.8, { round: true }); break;
    case 'stamp': ink.rect(x - 2, y - 2, 4, 9, 1.6, P.wood); ink.rect(x - 6, y + 6, 12, 5, 1.6, P.red); break;
    case 'cards': for (const [r, c] of [[-16, P.blue], [0, P.yellow], [16, P.green]] as [number, string][]) ink.rotated(r, [x, y]).rect(x - 4, y - 19, 10, 15, 2, c); break;
    case 'wrench': ink.stroke(`M${x} ${y}l9-9`, P.metal, 3.4, { round: true }); ink.fill(`M${x + 7} ${y - 13}a5 5 0 116 6l-2.4-2.4l-1.6 1.6z`, P.metal); break;
    case 'chart': ink.rect(x - 2, y - 20, 20, 18, 2.4, '#fff'); for (const [dx, dy] of [[2, 8], [7, 5], [12, 7]]) ink.circle(x + dx, y - 20 + 18 - dy, 1.8, P.blue); break;
    case 'baton': ink.stroke(`M${x} ${y}l14-10`, '#fff', 2.2, { round: true }); ink.circle(x, y, 2.4, P.handle); break;
    case 'headset': ink.stroke('M13 56a37 37 0 0 1 74 0', k, 4); ink.rect(9, 48, 9, 18, 4.5, k); ink.rect(82, 48, 9, 18, 4.5, k); ink.stroke('M84 64q-4 12-17 12', k, 2.4, { round: true }); ink.circle(67, 76, 2.6, k); break;
    case 'thermometer': ink.stroke('M55 64l13 8', '#fff', 3.4, { round: true }); ink.stroke('M66 70.8l3 1.8', P.red, 3.4, { round: true }); break;
    case 'hat': ink.fill('M38 26l12-26l12 26z', P.pink); ink.stroke('M42 18l16 0M45 11h10', P.yellow, 2.4, { round: true }); ink.circle(50, -1, 3.4, T.sun); break;
    case 'glasses': ink.circle(39, 54, 7, op(P.lens, 0.35)); ink.circle(61, 54, 7, op(P.lens, 0.35)); ink.strokeCircle(39, 54, 7, k, 2); ink.strokeCircle(61, 54, 7, k, 2); ink.stroke('M46 53h8', k, 2); break;
    case 'book': ink.fill('M50 70l-22-5v20l22 5z', P.blue); ink.fill('M50 70l22-5v20l-22 5z', P.blueShade); ink.fill('M50 71l-19-4v16.4l19 4zM50 71l19-4v16.4l-19 4z', '#fff'); ink.stroke('M35 72l11 2.4M35 76l11 2.4M54 74.4l11-2.4M54 78.4l11-2.4', P.rule, 1.4, { round: true }); break;
    case 'scarf': ink.fill('M24 78q26 12 52 0v9q-26 12-52 0z', P.blue); ink.fill('M64 85l5 16l-8 1l-3-15z', P.blueShade); break;
    case 'lock': ink.stroke('M43 76v-6a7 7 0 0114 0v6', P.metal, 3.6); ink.rect(38, 75, 24, 18, 4, T.sun); ink.circle(50, 83, 2.4, k); ink.stroke('M50 84v4', k, 2, { round: true }); break;
    case 'laptop': ink.fill('M34 74h32l-3 16h-26z', P.metal); ink.fill('M36.5 76h27l-2.4 12h-22.2z', P.screen); ink.stroke('M42 80h6M42 84h12', T.coral, 1.6, { round: true }); ink.rect(28, 89, 44, 4, 2, P.rule); break;
    case 'box': ink.rect(30, 72, 40, 24, 2.4, P.cardboard); ink.stroke('M30 78h40', P.cardboardShade, 2); ink.rect(42, 81, 16, 8, 1.4, '#fff'); ink.text('OCT', 44, 87.6, 6, k); break;
    case 'parcel': ink.rect(36, 74, 28, 20, 2.4, P.cardboard); ink.stroke('M50 74v20M36 82h28', P.tape, 3); break;
    case 'stack': ink.rect(38, 62, 24, 15, 2.4, P.cardboardLight); ink.stroke('M50 62v15', P.tape, 2.6); ink.rect(34, 76, 32, 18, 2.4, P.cardboard); ink.stroke('M50 76v18M34 84h32', P.tape, 2.6); break;
    case 'calendar': { const g = ink.translated(70, 70); g.rect(0, 0, 26, 28, 3, '#fff'); g.rect(0, 0, 26, 7, 3, P.red); for (let i = 0; i < 9; i++) g.stroke(`M${4 + (i % 3) * 7} ${12 + Math.floor(i / 3) * 5.4}l1.6 1.6l3-3.2`, P.green, 1.6, { round: true }); break; }
    case 'metronome': { const g = ink.translated(74, 66); g.fill('M6 0h8l6 30h-20z', P.board); g.fill('M5 18h10l1.6 8h-13.2z', P.wood); g.stroke('M10 22l5-20', k, 1.8, { round: true }); break; }
    case 'seal': ink.circle(70, 100, 6, op(P.red, 0.85)); ink.stroke('M67 100l2 2l4-4', '#fff', 1.6, { round: true }); break;
    case 'blanket': ink.fill('M16 72q34-10 68 0l4 28q-38 8-76 0z', P.quilt); ink.stroke('M18 84q32-7 64 0M17 94q33-6 66 0', 'rgba(255,255,255,.7)', 2.4); break;
    case 'broom': ink.stroke('M34 64l14 30', P.board, 3, { round: true }); ink.fill('M42 92l14-6l6 14l-16 3z', P.yellow); break;
  }
}

function face(ink: Ink, p: PoseData, cx: number, ey: number) {
  const k = T.ink, my = ey + 10, l = cx - 11, r = cx + 11;
  const line = (d: string) => ink.stroke(d, k, 3, { round: true });
  const eye = (x: number, big = false, dx = 0, dy = 0) => { ink.ellipse(x + dx, ey + dy, big ? 4.2 : 3.2, big ? 4.6 : 4.4, k); ink.circle(x + dx + 1, ey + dy - 1.6, 1.1, '#fff'); };
  if (p.eyes !== 'shades') { const b = op(T.blush, p.eyes === 'droopy' ? 0.5 : 0.26); ink.ellipse(cx - 17, ey + 7, 4.5, 2.6, b); ink.ellipse(cx + 17, ey + 7, 4.5, 2.6, b); }
  switch (p.eyes) {
    case 'open': eye(l); eye(r); break;
    case 'wide': eye(l, true); eye(r, true); break;
    case 'aside': eye(l, false, -3); eye(r, false, -3); break;
    case 'down': eye(l, false, 0, 2.4); eye(r, false, 0, 2.4); break;
    case 'happy': line(`M${l - 4} ${ey + 1.5}q4-5.5 8 0M${r - 4} ${ey + 1.5}q4-5.5 8 0`); break;
    case 'calm': line(`M${l - 3.5} ${ey + 1}h7M${r - 3.5} ${ey + 1}h7`); break;
    case 'closed': line(`M${l - 4} ${ey - 1}q4 4.5 8 0M${r - 4} ${ey - 1}q4 4.5 8 0`); break;
    case 'droopy': line(`M${l - 4} ${ey}h8M${r - 4} ${ey}h8`); ink.fill(`M${l - 3} ${ey + 1.5}q3 3.4 6 0zM${r - 3} ${ey + 1.5}q3 3.4 6 0z`, k); break;
    case 'one': line(`M${l - 4} ${ey + 1.5}q4-5.5 8 0`); eye(r); break;
    case 'worried': eye(l); eye(r); line(`M${l - 4} ${ey - 7.5}l7.5-2.2M${r + 4} ${ey - 7.5}l-7.5-2.2`); break;
    case 'shades': { const lens = (x: number) => `M${x - 7} ${ey - 4.5}h14v3.5a5 5 0 01-5 5h-4a5 5 0 01-5-5z`; ink.fill(lens(l) + lens(r), k); ink.stroke(`M${l + 7} ${ey - 3.5}h${r - l - 14}`, k, 2.4); ink.stroke(`M${l - 3} ${ey - 2.5}l3 3M${r - 3} ${ey - 2.5}l3 3`, 'rgba(255,255,255,.7)', 1.2, { round: true }); break; }
  }
  switch (p.mouth) {
    case 'smile': line(`M${cx - 5} ${my - 1}q5 4.5 10 0`); break;
    case 'grin': ink.fill(`M${cx - 7} ${my - 2.5}h14q0 9-7 9t-7-9z`, k); ink.fill(`M${cx - 4} ${my + 4.6}q4-3.2 8 0q-1 1.9-4 1.9t-4-1.9z`, T.tongue); break;
    case 'yawn': ink.ellipse(cx, my + 1, 4.2, 5.4, k); ink.ellipse(cx, my + 3.6, 2.6, 1.8, T.tongue); break;
    case 'rest': line(`M${cx - 3.5} ${my}h7`); break;
    case 'o': ink.ellipse(cx, my, 2.4, 2.9, k); break;
    case 'worry': line(`M${cx - 5} ${my + 2}q5-4 10 0`); break;
  }
}

function arm(ink0: Ink, side: number, a: [number, number, boolean], held?: string, swing = 0, mo?: Motion) {
  const v = (deg: number): [number, number] => { const r = (deg * Math.PI) / 180; return [side * Math.sin(r), Math.cos(r)]; };
  const sx = 50 + side * 33.5, sy = 66, [ux, uy] = v(a[0]), [wx, wy] = v(a[0] + a[1]);
  const ex = sx + 10.5 * ux, ey = sy + 10.5 * uy, hx = ex + 9.5 * wx, hy = ey + 9.5 * wy;
  const d = `M${f1(sx)} ${f1(sy)}L${f1(ex)} ${f1(ey)}L${f1(hx)} ${f1(hy)}`, X = f1(hx), Y = f1(hy);
  const ink = swing && mo ? ink0.rotated(mo.swing(swing * side), [f1(sx), f1(sy)]) : ink0;
  ink.stroke(d, T.shade, 9.6, { round: true, join: true });
  ink.translated(-0.8, -1).stroke(d, T.coral, 6.2, { round: true, join: true });
  if (held) prop(held, X, Y, ink);
  ink.circle(X, Y, 5.6, T.shade); ink.circle(X - 0.9, Y - 1, 4.2, T.coral);
}

function legs(ink: Ink, kind: string, front: boolean, mo?: Motion, stepping = false) {
  const foot = (x: number, y: number, r = 0, i = 0) => { const g = stepping && mo ? ink.translated(0, mo.step(i)) : ink; g.ellipse(x, y, 7.4, 4.4, T.shade, r); g.ellipse(x - 0.8, y - 1, 5.8, 3.2, T.coral, r, [x, y]); };
  const leg = (x1: number, x2: number, y2: number) => { ink.stroke(`M${x1} 88L${x2} ${y2}`, T.shade, 7.6, { round: true }); ink.stroke(`M${x1 - 0.6} 88L${x2 - 0.6} ${y2}`, T.coral, 4.4, { round: true }); };
  if (kind === 'sit') { if (!front) return; foot(31, 100, -24); foot(69, 100, 24, 1); }
  else if (kind === 'cross') { if (!front) return; ink.ellipse(50, 99, 25, 6.4, T.shade); ink.ellipse(49, 98, 23, 4.8, T.coral); }
  else if (front) return;
  else if (kind === 'stride') { leg(43, 37, 98); foot(35, 100, -8); leg(57, 63, 96); foot(65, 98, 10, 1); }
  else if (kind === 'tiptoe') { leg(44, 43, 101); leg(56, 57, 101); foot(42, 102, -18); foot(58, 102, 18, 1); }
  else if (kind === 'hop') { leg(44, 42, 95); leg(56, 58, 95); foot(41, 96, -14); foot(59, 96, 14, 1); }
  else { leg(43, 41, 98); leg(57, 59, 98); foot(39, 100); foot(61, 100, 0, 1); }
}

function badge(ink: Ink, kind: string) {
  const bx = 83, by = 21, k = T.ink;
  ink.circle(bx, by + 1.5, 10.5, T.badgeShadow); ink.circle(bx, by, 10, '#fff');
  if (kind === 'sun') { ink.circle(bx, by, 3, T.sun); for (let d = 0; d < 360; d += 45) { const s = Math.sin(d * Math.PI / 180), c = Math.cos(d * Math.PI / 180); ink.stroke(`M${f1(bx + 4.8 * s)} ${f1(by - 4.8 * c)}L${f1(bx + 6.6 * s)} ${f1(by - 6.6 * c)}`, T.sun, 1.6, { round: true }); } }
  else if (kind === 'question') ink.text('?', bx - 3.9, by + 4.6, 13, k);
  else if (kind === 'z') { ink.text('z', bx - 5.2, by + 5, 12, k); ink.text('z', bx + 1.6, by - 1, 8, k); }
  else if (kind === 'confetti') { ink.fill(`M${bx - 5} ${by + 6}L${bx - 1} ${by - 4}L${bx + 3} ${by + 2}z`, P.pink); ink.circle(bx + 4, by - 4, 1.4, T.sun); ink.circle(bx + 5.5, by + 1, 1.2, P.blue); ink.circle(bx + 1, by - 6.5, 1.1, P.green); }
  else if (kind === 'pause') { ink.rect(bx - 3.6, by - 4, 2.6, 8, 1.2, k); ink.rect(bx + 1, by - 4, 2.6, 8, 1.2, k); }
  else if (kind === 'heart') ink.fill(`M${bx} ${by + 5}c-6-3.6-7.4-7-5.6-9.2c1.6-2 4.2-1.4 5.6.6c1.4-2 4-2.6 5.6-.6c1.8 2.2.4 5.6-5.6 9.2z`, T.blush);
  else if (kind === 'bubble') for (const dx of [-4, 0, 4]) ink.circle(bx + dx, by, 1.5, k);
  else if (kind === 'bang') ink.text('!', bx - 2.3, by + 5.2, 14, T.alarm);
}

export function Tempo({ pose, size = 150, level: lv, surface: sf, period, bubbles, animate = LIVE, replay }: { pose: PoseName; size?: number; level?: number; surface?: string; period?: number; bubbles?: number; animate?: boolean; replay?: unknown }) {
  const p = { ...POSES[pose], ...(lv !== undefined ? { level: lv } : {}), ...(sf !== undefined ? { surface: sf } : {}) };
  const gest = GESTURES[pose], beat = (period ?? gest?.period ?? 800) / 1000;
  const nb = bubbles ?? (p.surface === 'choppy' ? 2 : 0);
  const [elapsed, setElapsed] = useState<number | null>(null);
  // Plays once when it appears or the spec changes, then holds still. Reduce Motion keeps the held pose.
  useEffect(() => {
    const dur = playDuration(pose, { level: p.level, period, bubbles: nb });
    if (!animate || !dur || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)) { setElapsed(null); return; }
    const t0 = performance.now(); let raf = 0;
    const tick = () => { const e = (performance.now() - t0) / 1000; if (e >= dur) { setElapsed(null); return; } setElapsed(e); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animate, pose, p.level, period, nb, replay]);
  const mo = new Motion(beat, gest?.g ? elapsed : null);
  const gs = gest?.g ?? undefined, stepping = !!gs?.feet;
  const out: Item[] = [];
  const ink = new Ink(out);
  const lie = p.legs === 'lie';
  ink.ellipse(lie ? 46 : 50, 104, lie ? 36 : 28, 3.5, T.shadow);
  let body = ink;
  if (gs?.body === 'breathe') { const [sx, sy] = mo.breathe(); body = body.around([50, 100], `scale(${sx} ${sy})`); }
  else if (gs?.body === 'rock') body = body.rotated(mo.rock(), [50, 100]);
  else if (gs?.body === 'hop') body = body.translated(0, mo.hop());
  if (p.tilt !== 0) body = body.rotated(p.tilt, [50, 100]);
  if (p.legs === 'lie') body = body.around([50, 58], 'translate(-2 10) rotate(-80)');
  else if (p.legs === 'sit' || p.legs === 'cross') body = body.translated(0, 5);
  else if (p.legs === 'hop') body = body.translated(0, -5);
  legs(body, p.legs, false, mo, stepping);
  if (!p.l[2]) arm(body, -1, p.l, p.hl, gs?.left, mo);
  if (!p.r[2]) arm(body, 1, p.r, p.hr, gs?.right, mo);
  // glass and water
  const cx = 50, cy = 58, r = 36, ri = 32.5, level = p.level;
  body.circle(cx, cy, r, T.glass);
  if (level > 0) {
    const inside = body.clipped(cx, cy, ri);
    const y = f1(cy + ri - 2 * ri * level), s = p.surface ?? 'wave';
    const top = s === 'choppy' ? `M2 ${y}q6-4.6 12 0` + 't12 0'.repeat(7) : s === 'calm' ? `M2 ${y}q12-1.4 24 0t24 0t24 0t24 0` : s === 'still' ? `M2 ${y}H98` : s === 'dotted' ? `M2 ${y}q12-2 24 0t24 0t24 0t24 0` : `M2 ${y}q12-3.2 24 0t24 0t24 0t24 0`;
    const sl = s !== 'still' ? inside.rotated(mo.swing(M.slosh[s] ?? 12), [50, y]) : inside;
    sl.fill(top + 'V104H2z', T.coral);
    sl.stroke(top, T.surf, 3, { round: s === 'dotted', dash: s === 'dotted' ? '3 4' : undefined });
  }
  if (nb > 0 && level > M.bubbleLevel && mo.elapsed !== null && gs) {
    const inside = body.clipped(cx, cy, ri), top = cy + ri - 2 * ri * level, rise = -f1(cy + ri - 12 - top);
    BUBBLES.slice(0, nb).forEach((b) => { const r = Motion.bubble(mo.elapsed! - b.d); if (r) inside.circle(b.x, f1(cy + ri - 8) + rise * r[0], b.r, `rgba(255,255,255,${r[1]})`); });
  }
  for (const d of [-14, 0, 14]) body.stroke(`M20 ${cy + d}h${d !== 0 ? 4 : 6}`, T.metre, 2, { round: true });
  body.strokeCircle(cx, cy, r - 1.6, T.highlight, 3.2); body.strokeCircle(cx, cy, r, T.glassEdge, 1.2);
  body.stroke('M27.5 44A26 26 0 0 1 43 30.5', T.highlight, 5, { round: true }); body.circle(48.5, 29.5, 2.4, T.highlight);
  face(body, p, cx, 54);
  if (p.head) prop(p.head, 0, 0, body);
  legs(body, p.legs, true, mo, stepping);
  if (p.front) prop(p.front, 50, 84, body);
  if (p.l[2]) arm(body, -1, p.l, p.hl, gs?.left, mo);
  if (p.r[2]) arm(body, 1, p.r, p.hr, gs?.right, mo);
  if (p.badge) badge(ink, p.badge);
  return (
    <svg viewBox="0 -12 100 124" width={size} height={size * 1.24} style={{ overflow: 'visible' }} aria-hidden>
      {out.map((f, i) => <g key={i}>{f()}</g>)}
    </svg>
  );
}
