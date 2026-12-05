import React from 'react';
import './tokensheet.css';
import { Sym } from '../../Sym';
import { COLOURS, EASE, FACE_NAME, FAMILIES, MOTION, RADII, SPACING, TYPES, WORLDS, darken } from './data';
import { BAR_REF, hueRgb } from '../marks/mark';

export const meta = { key: 'tokensheet', label: 'Token sheet', title: 'Design tokens, every token on one page' };

const FONT = { text: 'var(--font-text)', round: 'var(--font-round)', mono: 'var(--font-mono)' } as const;
const HUES = ['coral', 'sage', 'blue', 'green', 'amber', 'teal', 'lilac', 'rose', 'red'] as const;
const famVars = (c: string): React.CSSProperties => { const t = COLOURS.find((x) => x.name === c)!; return { ['--c-l' as any]: t.light, ['--c-d' as any]: t.dark }; };

export function TokenSheet({ dark }: { dark: boolean }) {
  const ease = `M0 48C${EASE.x1 * 48} ${48 - EASE.y1 * 48} ${EASE.x2 * 48} ${48 - EASE.y2 * 48} 48 0`;
  return (
    <div className="mk-ts">
      <div className="mk-ts-h">Design tokens, {dark ? 'dark' : 'light'}</div>
      <div className="mk-ts-sec">
        <div className="mk-ts-label">Colour</div>
        <div className="mk-ts-grid">
          {COLOURS.map((t) => (
            <div className="mk-ts-sw" key={t.name}>
              <i style={{ ['--sw-l' as any]: t.light, ['--sw-d' as any]: t.dark }} />
              <div><b>{t.name}</b><span>{t.role}</span><span>{t.light} · {t.dark}</span></div>
            </div>
          ))}
        </div>
      </div>
      <div className="mk-ts-sec">
        <div className="mk-ts-label">Colour worlds</div>
        <div className="mk-ts-grid">
          {WORLDS.map((w) => {
            const night = w.ink === '#FFFFFF'; const d = (h: string) => (night ? h : darken(h));
            return (
              <div className="mk-ts-wd" key={w.name} style={{ ['--w-l' as any]: w.bg, ['--w-d' as any]: d(w.bg), ['--w-ink' as any]: w.ink, ['--a-l' as any]: w.a, ['--a-d' as any]: d(w.a), ['--b-l' as any]: w.b, ['--b-d' as any]: d(w.b) }}>
                <b>{w.name}</b><span>{w.use}</span><u><s /><s /></u>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mk-ts-sec">
        <div className="mk-ts-label">Menu-bar palette, OKLCH, on the light and dark bar</div>
        <div className="mk-ts-bars">
          {(['light', 'dark'] as const).map((b) => (
            <div className="mk-ts-bar" key={b} style={{ background: BAR_REF[b], color: b === 'light' ? '#121116' : '#F7F5FB' }}>
              {HUES.map((h) => <div key={h}><i style={{ background: hueRgb(h, b) }} />{h}</div>)}
            </div>
          ))}
        </div>
      </div>
      <div className="mk-ts-cols">
        <div className="mk-ts-col mk-ts-type">
          <div className="mk-ts-label">Type</div>
          {TYPES.map((t) => (
            <div key={t.name}>
              <div className="s" style={{ fontFamily: FONT[t.face], fontSize: t.size, lineHeight: `${t.lh + (t.size <= 12 ? 0.8 : 0)}px`, fontWeight: t.weight, letterSpacing: `${t.track}em`, color: t.name === 'comparison' || t.name === 'label, floor' ? 'var(--ink-3)' : 'var(--ink)' }}>{t.sample}</div>
              <div className="d">{t.name} · {FACE_NAME[t.face]} {t.size}/{t.lh} · {t.weight}</div>
            </div>
          ))}
        </div>
        <div className="mk-ts-col mk-ts-stack" style={{ gap: 12 }}>
          <div className="mk-ts-label">Work colours and symbols</div>
          {FAMILIES.map((f) => (
            <div className="mk-ts-fam" key={f.name}>
              <div className="mk-ts-fh"><i className="mk-ts-c" style={famVars(f.color)} />{f.name}</div>
              <div className="mk-ts-ks">
                {f.kinds.map((k) => (
                  <div className="mk-ts-k" key={k.kind}>
                    <span>{k.syms.map((s, i) => <i key={i} className="mk-ts-cc" style={famVars(f.color)}><Sym name={s} size={14} weight={1.5} /></i>)}</span>
                    {k.kind}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mk-ts-col mk-ts-stack">
          <div>
            <div className="mk-ts-label">Spacing</div>
            <div className="mk-ts-sp">{SPACING.map((s) => <div key={s}><i style={{ width: s, height: s }} />{s}</div>)}</div>
            <div className="mk-ts-note">Panel 16, sheet 24, window 16</div>
          </div>
          <div>
            <div className="mk-ts-label">Radii</div>
            <div className="mk-ts-rd">
              {RADII.map((r) => <div key={r} style={{ borderRadius: r }}>{r}</div>)}
              <div style={{ borderRadius: 24, height: 24 }}>pill</div>
            </div>
          </div>
          <div>
            <div className="mk-ts-label">Motion</div>
            <div className="mk-ts-mo">
              <svg className="mk-ts-ease" viewBox="0 0 48 48"><path d={ease} fill="none" stroke="var(--brand)" strokeWidth="1" /></svg>
              <div className="mk-ts-ml">
                {MOTION.map(([n, d, sp]) => (
                  <div key={n}><i style={{ width: d * 120 }} /><span>{n} {Math.round(d * 1000).toLocaleString('en-US')} ms{sp ? ', spring' : ''}</span></div>
                ))}
              </div>
            </div>
            <div className="mk-ts-note">Spring: response 0.35, damping 0.8. Attention breathes 3 times; Tempo plays 8 beats.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function useDark() {
  const [d, setD] = React.useState(document.documentElement.dataset.theme === 'dark');
  React.useEffect(() => {
    const o = new MutationObserver(() => setD(document.documentElement.dataset.theme === 'dark'));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => o.disconnect();
  }, []);
  return d;
}

export default function Screen() {
  const dark = useDark();
  return <div style={{ background: 'var(--canvas)' }}><TokenSheet dark={dark} /></div>;
}

export function parity(name: string) {
  if (name !== 'sheet') return null;
  return <TokenSheet dark={document.documentElement.dataset.theme === 'dark'} />;
}
