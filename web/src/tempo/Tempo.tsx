// Port of Sources/CadenceUI/Tempo (TempoRenderer, TempoPose, TempoProps, CadenceTempoTokens). Held pose only, no gesture
// animation yet. Coordinates, colours and draw order follow the original, in its 100 x 124 viewBox.
import type { ReactNode } from 'react';

const C = { coral: '#FF7A45', shade: '#E2592B', ink: '#2A1710', sun: '#F5A524', glass: 'rgba(255,255,255,.86)', metre: 'rgba(42,23,16,.22)', edge: 'rgba(42,23,16,.2)', surf: '#FFAF85', blush: '#FF5F6D', tongue: '#FF8C9A' };
const P = { wood: '#8B5A2B', board: '#B07A47', clip: '#7A7A86', rule: '#C9C6D2', metal: '#9A9AA6', screen: '#2A2A33', cardboard: '#C8914F', cardShade: '#A9743A' };
const f1 = (v: number) => Math.round(v * 10) / 10;

export type PoseName = 'welcome' | 'lock' | 'plug' | 'laptop' | 'carry' | 'raise' | 'walk' | 'brisk' | 'mug' | 'stretch' | 'broom' | 'reviewer' | 'tick' | 'parcel' | 'friend' | 'chat';
type Arm = [number, number, boolean?];
type HeldName = 'plug' | 'mug' | 'paper' | 'clipboard' | 'pencil';
type Legs = 'stand' | 'stride' | 'sit' | 'tiptoe';
interface Pose { l: Arm; r: Arm; hr?: HeldName; hl?: HeldName; head?: 'glasses'; front?: 'lock' | 'laptop' | 'box' | 'broom' | 'parcel'; legs: Legs; eyes: 'open' | 'happy' | 'down' | 'calm' | 'closed'; mouth: 'smile' | 'grin' | 'o' | 'yawn'; level: number; surface?: 'wave' | 'choppy' | 'calm'; badge?: 'sun' | 'heart' | 'bubble' }

export const POSES: Record<PoseName, Pose> = {
  welcome: { l: [112, 6], r: [112, 6], legs: 'stand', eyes: 'happy', mouth: 'grin', level: 0.2 },
  lock: { l: [-40, -50, true], r: [-40, -50, true], front: 'lock', legs: 'stand', eyes: 'open', mouth: 'smile', level: 0.2 },
  plug: { l: [24, 8], r: [96, 20], hr: 'plug', legs: 'stride', eyes: 'open', mouth: 'smile', level: 0.2 },
  laptop: { l: [-44, -42, true], r: [-44, -42, true], front: 'laptop', legs: 'sit', eyes: 'down', mouth: 'smile', level: 0.2 },
  carry: { l: [-26, -66, true], r: [-26, -66, true], front: 'box', legs: 'stride', eyes: 'open', mouth: 'o', level: 0.2 },
  walk: { l: [22, 10], r: [22, 10], legs: 'stride', eyes: 'open', mouth: 'smile', level: 0.55 },
  brisk: { l: [46, 62], r: [46, 62], legs: 'stride', eyes: 'happy', mouth: 'smile', level: 0.7, surface: 'choppy' },
  mug: { l: [22, 8], r: [20, -120, true], hr: 'mug', legs: 'stride', eyes: 'calm', mouth: 'smile', level: 0.4, surface: 'calm' },
  stretch: { l: [166, 6], r: [166, 6], legs: 'tiptoe', eyes: 'closed', mouth: 'yawn', level: 0, badge: 'sun' },
  broom: { l: [-46, -26, true], r: [-22, -30, true], front: 'broom', legs: 'stride', eyes: 'happy', mouth: 'smile', level: 0.3 },
  reviewer: { l: [-56, -40, true], r: [24, 8], hl: 'paper', head: 'glasses', legs: 'stand', eyes: 'open', mouth: 'smile', level: 0.5 },
  tick: { l: [-30, -62, true], r: [-70, -24, true], hl: 'clipboard', hr: 'pencil', legs: 'stand', eyes: 'down', mouth: 'smile', level: 0.78 },
  parcel: { l: [-34, -56, true], r: [-34, -56, true], front: 'parcel', legs: 'stride', eyes: 'happy', mouth: 'smile', level: 0.6 },
  friend: { l: [150, 14], r: [150, 14], legs: 'stand', eyes: 'happy', mouth: 'grin', level: 0.6, badge: 'heart' },
  chat: { l: [24, 8], r: [76, -60], legs: 'stand', eyes: 'open', mouth: 'o', level: 0.6, badge: 'bubble' },
  raise: { l: [-50, -60, true], r: [172, 0], legs: 'stand', eyes: 'open', mouth: 'smile', level: 0.2 },
};

const Rect = (x: number, y: number, w: number, h: number, rx: number, fill: string) => <rect x={x} y={y} width={w} height={h} rx={Math.min(rx, w / 2, h / 2)} fill={fill} />;
const Line = (d: string, stroke: string, w: number, round = false) => <path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap={round ? 'round' : 'butt'} strokeLinejoin={round ? 'round' : 'miter'} />;

function Held({ prop, x, y }: { prop: HeldName; x: number; y: number }) {
  if (prop === 'paper') return <g transform={`rotate(-6 ${x} ${y})`}>{Rect(x - 7, y - 20, 16, 21, 1.6, '#fff')}{[0, 4, 8, 12].map((d) => <g key={d}>{Line(`M${x - 4} ${y - 16 + d}h${d === 12 ? 6 : 10}`, P.rule, 1.6, true)}</g>)}</g>;
  if (prop === 'clipboard') return <g>{Rect(x - 2, y - 20, 18, 23, 2.5, P.board)}{Rect(x, y - 17, 14, 18, 1, '#fff')}{Rect(x + 4, y - 21.5, 6, 4, 1.4, P.clip)}{[0, 5, 10].map((d) => <g key={d}>{Line(`M${x + 3} ${y - 12 + d}h8`, P.rule, 1.8, true)}</g>)}</g>;
  if (prop === 'pencil') return <g>{Line(`M${x} ${y}l-7-8`, C.sun, 3.2, true)}{Line(`M${x - 7} ${y - 8}l-2-2.4`, C.ink, 2, true)}</g>;
  if (prop === 'mug') return <g>{Line(`M${x + 4} ${y - 6}h3a3 3 0 010 6h-3`, '#5B93FF', 2)}{Rect(x - 5, y - 9, 10, 12, 2.4, '#5B93FF')}{Line(`M${x - 2} ${y - 13}q-2-2.5 0-5M${x + 2} ${y - 13}q-2-2.5 0-5`, 'rgba(42,23,16,.28)', 1.4, true)}</g>;
  return <g>{Line(`M${x + 4} ${y}q16 4 10 20t-26 15`, P.clip, 2.4, true)}{Rect(x + 2, y - 5, 10, 10, 2.4, P.metal)}{Line(`M${x + 12} ${y - 2.6}h4M${x + 12} ${y + 2.6}h4`, P.rule, 1.8, true)}</g>;
}

function Front({ prop }: { prop: 'lock' | 'laptop' | 'box' | 'broom' | 'parcel' }): ReactNode {
  const k = C.ink;
  if (prop === 'parcel') return <g>{Rect(36, 74, 28, 20, 2.4, P.cardboard)}{Line('M50 74v20M36 82h28', '#F1D9B5', 3)}</g>;
  if (prop === 'broom') return <g>{Line('M34 64l14 30', P.board, 3, true)}<path d="M42 92l14-6l6 14l-16 3z" fill="#FFD95A" /></g>;
  if (prop === 'lock') return <g>{Line('M43 76v-6a7 7 0 0114 0v6', P.metal, 3.6)}{Rect(38, 75, 24, 18, 4, C.sun)}<circle cx="50" cy="83" r="2.4" fill={k} />{Line('M50 84v4', k, 2, true)}</g>;
  if (prop === 'laptop') return <g><path d="M34 74h32l-3 16h-26z" fill={P.metal} /><path d="M36.5 76h27l-2.4 12h-22.2z" fill={P.screen} />{Line('M42 80h6M42 84h12', C.coral, 1.6, true)}{Rect(28, 89, 44, 4, 2, P.rule)}</g>;
  return <g>{Rect(30, 72, 40, 24, 2.4, P.cardboard)}{Line('M30 78h40', P.cardShade, 2)}{Rect(42, 81, 16, 8, 1.4, '#fff')}<text x="44" y="87.6" fontSize="6" fontWeight="900" fill={k} fontFamily="var(--font-text)">OCT</text></g>;
}

function ArmShape({ side, a, hr }: { side: -1 | 1; a: Arm; hr?: HeldName }) {
  const v = (deg: number) => { const r = (deg * Math.PI) / 180; return [side * Math.sin(r), Math.cos(r)]; };
  const sx = 50 + side * 33.5, sy = 66;
  const [ux, uy] = v(a[0]); const [wx, wy] = v(a[0] + a[1]);
  const ex = sx + 10.5 * ux, ey = sy + 10.5 * uy; const hx = ex + 9.5 * wx, hy = ey + 9.5 * wy;
  const d = `M${f1(sx)} ${f1(sy)}L${f1(ex)} ${f1(ey)}L${f1(hx)} ${f1(hy)}`;
  const X = f1(hx), Y = f1(hy);
  return (
    <g>
      {Line(d, C.shade, 9.6, true)}
      <g transform="translate(-.8 -1)">{Line(d, C.coral, 6.2, true)}</g>
      {hr && <Held prop={hr} x={X} y={Y} />}
      <circle cx={X} cy={Y} r="5.6" fill={C.shade} /><circle cx={X - 0.9} cy={Y - 1} r="4.2" fill={C.coral} />
    </g>
  );
}

function Foot({ x, y, r = 0 }: { x: number; y: number; r?: number }) {
  return <g><ellipse cx={x} cy={y} rx="7.4" ry="4.4" fill={C.shade} transform={`rotate(${r} ${x} ${y})`} /><ellipse cx={x - 0.8} cy={y - 1} rx="5.8" ry="3.2" fill={C.coral} transform={`rotate(${r} ${x} ${y})`} /></g>;
}
function Leg({ x1, x2, y2 }: { x1: number; x2: number; y2: number }) {
  return <g>{Line(`M${x1} 88L${x2} ${y2}`, C.shade, 7.6, true)}{Line(`M${x1 - 0.6} 88L${x2 - 0.6} ${y2}`, C.coral, 4.4, true)}</g>;
}
function Legs({ kind, front }: { kind: Legs; front: boolean }) {
  if (kind === 'sit') return front ? <g><Foot x={31} y={100} r={-24} /><Foot x={69} y={100} r={24} /></g> : null;
  if (front) return null;
  if (kind === 'stride') return <g><Leg x1={43} x2={37} y2={98} /><Foot x={35} y={100} r={-8} /><Leg x1={57} x2={63} y2={96} /><Foot x={65} y={98} r={10} /></g>;
  if (kind === 'tiptoe') return <g><Leg x1={44} x2={43} y2={101} /><Leg x1={56} x2={57} y2={101} /><Foot x={42} y={102} r={-18} /><Foot x={58} y={102} r={18} /></g>;
  return <g><Leg x1={43} x2={41} y2={98} /><Leg x1={57} x2={59} y2={98} /><Foot x={39} y={100} /><Foot x={61} y={100} /></g>;
}

function Face({ p }: { p: Pose }) {
  const cx = 50, ey = 54, my = ey + 10, l = cx - 11, r = cx + 11, k = C.ink;
  const eye = (x: number, dy = 0) => <g><ellipse cx={x} cy={ey + dy} rx="3.2" ry="4.4" fill={k} /><circle cx={x + 1} cy={ey + dy - 1.6} r="1.1" fill="#fff" /></g>;
  return (
    <g>
      <ellipse cx={cx - 17} cy={ey + 7} rx="4.5" ry="2.6" fill={C.blush} opacity=".26" /><ellipse cx={cx + 17} cy={ey + 7} rx="4.5" ry="2.6" fill={C.blush} opacity=".26" />
      {p.eyes === 'open' && <>{eye(l)}{eye(r)}</>}
      {p.eyes === 'down' && <>{eye(l, 2.4)}{eye(r, 2.4)}</>}
      {p.eyes === 'calm' && Line(`M${l - 3.5} ${ey + 1}h7M${r - 3.5} ${ey + 1}h7`, k, 3, true)}
      {p.eyes === 'closed' && Line(`M${l - 4} ${ey - 1}q4 4.5 8 0M${r - 4} ${ey - 1}q4 4.5 8 0`, k, 3, true)}
      {p.eyes === 'happy' && Line(`M${l - 4} ${ey + 1.5}q4-5.5 8 0M${r - 4} ${ey + 1.5}q4-5.5 8 0`, k, 3, true)}
      {p.mouth === 'smile' && Line(`M${cx - 5} ${my - 1}q5 4.5 10 0`, k, 3, true)}
      {p.mouth === 'grin' && <><path d={`M${cx - 7} ${my - 2.5}h14q0 9-7 9t-7-9z`} fill={k} /><path d={`M${cx - 4} ${my + 4.6}q4-3.2 8 0q-1 1.9-4 1.9t-4-1.9z`} fill={C.tongue} /></>}
      {p.mouth === 'yawn' && <><ellipse cx={cx} cy={my + 1} rx="4.2" ry="5.4" fill={k} /><ellipse cx={cx} cy={my + 3.6} rx="2.6" ry="1.8" fill={C.tongue} /></>}
      {p.mouth === 'o' && <ellipse cx={cx} cy={my} rx="2.4" ry="2.9" fill={k} />}
    </g>
  );
}

let uid = 0;
export function Tempo({ pose, size = 150 }: { pose: PoseName; size?: number }) {
  const p = POSES[pose];
  const id = `tw${++uid}`;
  const cy = 58, ri = 32.5;
  const y = f1(cy + ri - 2 * ri * p.level);
  const top = p.surface === 'choppy' ? `M2 ${y}q6-4.6 12 0` + 't12 0'.repeat(7) : p.surface === 'calm' ? `M2 ${y}q12-1.4 24 0t24 0t24 0t24 0` : `M2 ${y}q12-3.2 24 0t24 0t24 0t24 0`;
  const shift = p.legs === 'sit' ? 'translate(0 5)' : undefined;
  return (
    <svg viewBox="0 -12 100 124" width={size} height={size * 1.24} style={{ overflow: 'visible' }} aria-hidden>
      <defs><clipPath id={id}><circle cx="50" cy={cy} r={ri} /></clipPath></defs>
      <ellipse cx="50" cy="104" rx="28" ry="3.5" fill="rgba(0,0,0,.14)" />
      <g transform={shift}>
        <Legs kind={p.legs} front={false} />
        {!p.l[2] && <ArmShape side={-1} a={p.l} hr={p.hl} />}
        {!p.r[2] && <ArmShape side={1} a={p.r} hr={p.hr} />}
        <circle cx="50" cy={cy} r="36" fill={C.glass} />
        <g clipPath={`url(#${id})`}><path d={`${top}V104H2z`} fill={C.coral} />{Line(top, C.surf, 3)}</g>
        {[-14, 0, 14].map((d) => <g key={d}>{Line(`M20 ${cy + d}h${d !== 0 ? 4 : 6}`, C.metre, 2, true)}</g>)}
        <circle cx="50" cy={cy} r="34.4" fill="none" stroke="#fff" strokeWidth="3.2" />
        <circle cx="50" cy={cy} r="36" fill="none" stroke={C.edge} strokeWidth="1.2" />
        {Line('M27.5 44A26 26 0 0 1 43 30.5', '#fff', 5, true)}<circle cx="48.5" cy="29.5" r="2.4" fill="#fff" />
        <Face p={p} />
        {p.head === 'glasses' && <g><circle cx="39" cy="54" r="7" fill="rgba(207,232,255,.35)" /><circle cx="61" cy="54" r="7" fill="rgba(207,232,255,.35)" /><circle cx="39" cy="54" r="7" fill="none" stroke={C.ink} strokeWidth="2" /><circle cx="61" cy="54" r="7" fill="none" stroke={C.ink} strokeWidth="2" />{Line('M46 53h8', C.ink, 2)}</g>}
        <Legs kind={p.legs} front />
        {p.front && <Front prop={p.front} />}
        {p.l[2] && <ArmShape side={-1} a={p.l} hr={p.hl} />}
        {p.r[2] && <ArmShape side={1} a={p.r} hr={p.hr} />}
      </g>
      {(p.badge === 'heart' || p.badge === 'bubble') && <g><circle cx="83" cy="22.5" r="10.5" fill="rgba(0,0,0,.1)" /><circle cx="83" cy="21" r="10" fill="#fff" />{p.badge === 'heart' ? <path d="M83 26c-6-3.6-7.4-7-5.6-9.2c1.6-2 4.2-1.4 5.6.6c1.4-2 4-2.6 5.6-.6c1.8 2.2.4 5.6-5.6 9.2z" fill={C.blush} /> : [-4, 0, 4].map((dx) => <circle key={dx} cx={83 + dx} cy="21" r="1.5" fill={C.ink} />)}</g>}
      {p.badge === 'sun' && <g><circle cx="83" cy="22.5" r="10.5" fill="rgba(0,0,0,.1)" /><circle cx="83" cy="21" r="10" fill="#fff" /><circle cx="83" cy="21" r="3" fill={C.sun} />{[0,45,90,135,180,225,270,315].map((d) => { const a = d * Math.PI / 180, sn = Math.sin(a), cs = Math.cos(a); return <path key={d} d={`M${f1(83 + 4.8 * sn)} ${f1(21 - 4.8 * cs)}L${f1(83 + 6.6 * sn)} ${f1(21 - 6.6 * cs)}`} stroke={C.sun} strokeWidth="1.6" strokeLinecap="round" />; })}</g>}
    </svg>
  );
}
