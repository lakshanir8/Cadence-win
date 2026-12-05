// The menu-bar mark (original: Sources/CadenceUI/Mark/MarkForm.swift, MarkRenderer.swift, Tokens/CadenceMarkTokens.swift).
// One 18 pt circle read through five channels: water, ring, accent arcs, a centre and a solid disc.
import React from 'react';

export type Hue = 'coral' | 'sage' | 'blue' | 'green' | 'amber' | 'teal' | 'lilac' | 'rose' | 'red';
export type Paint = 'ink' | Hue;
export type RingKind = 'plain' | 'thick' | 'dashed' | 'dotted' | 'openTop' | 'broken';
export type AccentKind = 'notch' | 'ears' | 'half' | 'halfDashed';
export type Form = {
  water?: { hue: Hue; level: number; softness?: number };
  ring?: { kind: RingKind; faint?: boolean; paint?: Paint } | null;
  accent?: { kind: AccentKind; hue: Hue };
  centre?: { shape: 'dot' | 'hollow'; paint: Paint };
  solid?: { hue: Hue; cut: 'none' | 'hollow' | 'bang' };
};
export type Bar = 'light' | 'dark' | 'lightMore' | 'darkMore';

// CadenceMarkTokens
const K = {
  side: 18, cx: 9, cy: 9, ringR: 6.9, waterR: 5.3, stroke: 1.2, strokeThick: 1.7, strokeHC: 1.5, strokeThickHC: 2.0,
  accentStroke: 2, dash: [2.3, 1.95], dots: [0.01, 2.4], discR: 7.5, hollowCutR: 2.2, hollowCutStroke: 1.3,
  bang: { x: 8.25, y: 4.6, w: 1.5, h: 5.4, r: 0.75 }, bangDot: { x: 9, y: 12.6, r: 0.9 },
  centreDotR: 2.2, hollowCentreR: 2, hollowCentreStroke: 1.3,
  notch: [-12, 48], earL: [-78, -38], earR: [38, 78], half: [180, 359.9], openTop: [28, 332], broken: [72, 390],
  neutralRing: 0.55, neutralRingHover: 0.9, faint: 0.45, meniscus: 1.6, softQuieter: 0.65, softPaused: 0.4,
};

// CadenceBarColor (OKLCH hue, chroma) and BarHue.Bar lightness / reference ground
const HUES: Record<Hue, [number, number]> = {
  coral: [40, 0.13], sage: [150, 0.045], blue: [255, 0.11], green: [170, 0.10], amber: [75, 0.13],
  teal: [210, 0.09], lilac: [300, 0.11], rose: [5, 0.10], red: [27, 0.17],
};
export const BAR_L: Record<Bar, number> = { light: 0.56, dark: 0.80, lightMore: 0.49, darkMore: 0.87 };
export const BAR_REF: Record<Bar, string> = { light: '#E4E4EA', lightMore: '#E4E4EA', dark: '#27272D', darkMore: '#27272D' };
const enc = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
export function hueRgb(h: Hue, bar: Bar): string {
  const l = BAR_L[bar]; const [hue, chroma] = HUES[h];
  for (let c = chroma; c >= 0; c -= 0.005) {
    const a = c * Math.cos((hue * Math.PI) / 180), b = c * Math.sin((hue * Math.PI) / 180);
    const m = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.2914855480 * b].map((x) => x ** 3);
    const lin = [4.0767416621 * m[0] - 3.3077115913 * m[1] + 0.2309699292 * m[2], -1.2684380046 * m[0] + 2.6097574011 * m[1] - 0.3413193965 * m[2], -0.0041960863 * m[0] - 0.7034186147 * m[1] + 1.7076147010 * m[2]];
    if (lin.every((x) => x >= -1e-4 && x <= 1.0001)) return '#' + lin.map((x) => Math.round(255 * enc(Math.min(1, Math.max(0, x)))).toString(16).padStart(2, '0')).join('');
  }
  return '#' + Math.round(l * 255).toString(16).padStart(2, '0').repeat(3);
}
const inkOf = (bar: Bar) => (bar === 'dark' || bar === 'darkMore' ? '#FFFFFF' : '#000000');

// Arc on the ring, degrees clockwise from twelve o'clock.
function arc([a0, a1]: number[]): string {
  const p = (d: number) => { const r = ((d - 90) * Math.PI) / 180; return [K.cx + K.ringR * Math.cos(r), K.cy + K.ringR * Math.sin(r)]; };
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(4)} ${y0.toFixed(4)}A${K.ringR} ${K.ringR} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(4)} ${y1.toFixed(4)}`;
}
function centredPhase(deg: number[]): number {
  const [dash, gap] = K.dash; const len = (K.ringR * (deg[1] - deg[0]) * Math.PI) / 180;
  const count = Math.floor((len + gap) / (dash + gap));
  const margin = (len - (count * dash + (count - 1) * gap)) / 2;
  return dash + gap - margin;
}

let uid = 0;
export function MarkSvg({ form, bar, hover = false, breath = 1 }: { form: Form; bar: Bar; hover?: boolean; breath?: number }) {
  const id = React.useMemo(() => `mk-m${uid++}`, []);
  const hc = bar === 'lightMore' || bar === 'darkMore';
  const col = (p: Paint) => (p === 'ink' ? inkOf(bar) : hueRgb(p, bar));
  const parts: React.ReactNode[] = [];
  if (form.solid) {
    const s = form.solid;
    return (
      <svg className="mk-mark" width={K.side} height={K.side} viewBox="0 0 18 18" aria-hidden>
        <defs><mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="18" height="18">
          <rect width="18" height="18" fill="#fff" />
          {s.cut === 'hollow' && <circle cx={K.cx} cy={K.cy} r={K.hollowCutR} fill="none" stroke="#000" strokeWidth={K.hollowCutStroke} />}
          {s.cut === 'bang' && <><rect x={K.bang.x} y={K.bang.y} width={K.bang.w} height={K.bang.h} rx={K.bang.r} fill="#000" /><circle cx={K.bangDot.x} cy={K.bangDot.y} r={K.bangDot.r} fill="#000" /></>}
        </mask></defs>
        <circle cx={K.cx} cy={K.cy} r={K.discR} fill={hueRgb(s.hue, bar)} mask={`url(#${id})`} />
      </svg>
    );
  }
  const w = form.water;
  if (w) {
    const surface = Math.max(K.meniscus, 2 * K.waterR * w.level);
    const top = K.cy + K.waterR - surface;
    parts.push(
      <g key="w" clipPath={`url(#${id})`}><rect x={0} y={top} width={K.side} height={K.side} fill={hueRgb(w.hue, bar)} opacity={w.softness ?? 1} /></g>
    );
  }
  const r = form.ring;
  if (r) {
    const thick = r.kind === 'thick';
    const width = hc ? (thick ? K.strokeThickHC : K.strokeHC) : thick ? K.strokeThick : K.stroke;
    const paint = r.paint ?? 'ink';
    let alpha = r.faint ? K.faint : 1;
    if (paint === 'ink') alpha *= hc ? 1 : hover ? K.neutralRingHover : K.neutralRing;
    const common = { fill: 'none', stroke: col(paint), strokeWidth: width, opacity: alpha } as const;
    if (r.kind === 'openTop') parts.push(<path key="r" d={arc(K.openTop)} strokeLinecap="round" {...common} />);
    else if (r.kind === 'broken') parts.push(<path key="r" d={arc(K.broken)} strokeLinecap="round" {...common} />);
    else if (r.kind === 'dashed') parts.push(<circle key="r" cx={K.cx} cy={K.cy} r={K.ringR} strokeDasharray={K.dash.join(' ')} {...common} />);
    else if (r.kind === 'dotted') parts.push(<circle key="r" cx={K.cx} cy={K.cy} r={K.ringR} strokeLinecap="round" strokeDasharray={K.dots.join(' ')} {...common} />);
    else parts.push(<circle key="r" cx={K.cx} cy={K.cy} r={K.ringR} {...common} />);
  }
  const a = form.accent;
  if (a) {
    const common = { fill: 'none', stroke: hueRgb(a.hue, bar), strokeWidth: K.accentStroke, opacity: breath, strokeLinecap: 'round' as const };
    if (a.kind === 'notch') parts.push(<path key="a" d={arc(K.notch)} {...common} />);
    if (a.kind === 'ears') parts.push(<path key="a" d={arc(K.earL) + arc(K.earR)} {...common} />);
    if (a.kind === 'half') parts.push(<path key="a" d={arc(K.half)} {...common} />);
    if (a.kind === 'halfDashed') parts.push(<path key="a" d={arc(K.half)} {...common} strokeLinecap="butt" strokeDasharray={K.dash.join(' ')} strokeDashoffset={centredPhase(K.half)} />);
  }
  const c = form.centre;
  if (c?.shape === 'dot') parts.push(<circle key="c" cx={K.cx} cy={K.cy} r={K.centreDotR} fill={col(c.paint)} opacity={breath} />);
  if (c?.shape === 'hollow') parts.push(<circle key="c" cx={K.cx} cy={K.cy} r={K.hollowCentreR} fill="none" stroke={col(c.paint)} strokeWidth={K.hollowCentreStroke} opacity={breath} />);
  return (
    <svg className="mk-mark" width={K.side} height={K.side} viewBox="0 0 18 18" aria-hidden>
      <defs><clipPath id={id}><circle cx={K.cx} cy={K.cy} r={K.waterR} /></clipPath></defs>
      {parts}
    </svg>
  );
}

// MarkForm.init(state:level:allResolved:discreet:) per day state
const plain = { kind: 'plain' as RingKind };
const ring = (kind: RingKind, faint = false, paint: Paint = 'ink') => ({ kind, faint, paint });
export type Specimen = { name: string; form: Form };
const PART = 0.6;
export const SPECIMENS: Specimen[] = [
  { name: 'First run', form: { ring: ring('plain', true), centre: { shape: 'dot', paint: 'lilac' } } },
  { name: 'First sync running', form: { water: { hue: 'lilac', level: PART }, ring: ring('dotted', false, 'lilac') } },
  { name: 'Still learning', form: { water: { hue: 'lilac', level: PART }, ring: ring('plain', true) } },
  { name: 'Morning, not planned', form: { ring: plain, centre: { shape: 'dot', paint: 'amber' } } },
  { name: 'Planned, not started', form: { ring: ring('thick', false, 'blue') } },
  { name: 'In rhythm', form: { water: { hue: 'coral', level: PART }, ring: plain } },
  { name: 'More than usual', form: { water: { hue: 'coral', level: PART }, ring: ring('thick', false, 'coral') } },
  { name: 'Fewer than usual', form: { water: { hue: 'sage', level: PART, softness: K.softQuieter }, ring: plain } },
  { name: 'Plan settled', form: { water: { hue: 'green', level: 1 }, ring: plain } },
  { name: 'Wrap-up due', form: { water: { hue: 'coral', level: PART }, ring: plain, accent: { kind: 'notch', hue: 'amber' } } },
  { name: 'Sealed', form: { ring: null, solid: { hue: 'green', cut: 'none' } } },
  { name: 'Edited after wrap-up', form: { ring: null, solid: { hue: 'green', cut: 'hollow' } } },
  { name: 'Yesterday still open', form: { ring: plain, accent: { kind: 'half', hue: 'amber' } } },
  { name: 'A day closed unsealed', form: { ring: plain, accent: { kind: 'halfDashed', hue: 'amber' } } },
  { name: 'On call', form: { water: { hue: 'teal', level: PART }, ring: ring('plain', false, 'teal'), accent: { kind: 'ears', hue: 'teal' } } },
  { name: 'On leave', form: { ring: ring('dashed') } },
  { name: 'Off sick', form: { ring: ring('dashed'), centre: { shape: 'hollow', paint: 'ink' } } },
  { name: 'Holiday', form: { ring: ring('dashed'), centre: { shape: 'dot', paint: 'rose' } } },
  { name: 'Weekend', form: { ring: ring('dashed', true) } },
  { name: 'Capture paused', form: { water: { hue: 'coral', level: PART, softness: K.softPaused }, ring: ring('openTop') } },
  { name: 'A source is behind', form: { water: { hue: 'coral', level: PART }, ring: ring('broken', false, 'amber') } },
  { name: 'Nothing logged by wrap-up', form: { ring: plain, centre: { shape: 'hollow', paint: 'amber' } } },
  { name: 'Store problem', form: { ring: null, solid: { hue: 'red', cut: 'bang' } } },
  { name: 'Discreet mode', form: { ring: plain } },
];
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// The snapshot chip: the mark on the bar's reference ground, 34 x 26 pt (18 + 16, 18 + 8).
export function MarkChip({ form, bar }: { form: Form; bar: Bar }) {
  return <div className="mk-chip" style={{ background: BAR_REF[bar] }}><MarkSvg form={form} bar={bar} /></div>;
}
