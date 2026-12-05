import React from 'react';
import './marks.css';
import { BAR_REF, Bar, MarkChip, MarkSvg, SPECIMENS, slug } from './mark';

export const meta = { key: 'marks', label: 'Marks', title: 'Menu-bar mark, 24 states' };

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
  const bar: Bar = dark ? 'dark' : 'light';
  return (
    <div className="mk-page">
      <h1>Menu-bar mark</h1>
      <p className="mk-sub">One circle read through five channels. Colour adds meaning on top, never alone.</p>
      <div className="mk-grid">
        {SPECIMENS.map((s) => (
          <div className="mk-card" key={s.name}>
            <div className="mk-row"><MarkChip form={s.form} bar={bar} /></div>
            <b>{s.name}</b>
            <span>{slug(s.name)}</span>
          </div>
        ))}
      </div>
      <div className="mk-sec">ON THE LIGHT AND DARK BAR, INCREASE CONTRAST</div>
      <div className="mk-grid">
        {(['light', 'dark', 'lightMore', 'darkMore'] as Bar[]).map((b) => (
          <div className="mk-card" key={b}>
            <div className="mk-row" style={{ background: BAR_REF[b], padding: '4px 8px' }}>
              {SPECIMENS.slice(0, 8).map((s) => <MarkSvg key={s.name} form={s.form} bar={b} />)}
            </div>
            <b>{b}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

// Harness: kind marks/<suite name>. The suite image is the whole 34x26 chip on its own bar ground. diff.py measures
// the bounding box of the drawn mark (it differs from the corner colour) and pastes our render at that box's top-left,
// so the element is the chip cropped from that same offset. `&full=1` renders the whole chip instead.
const CROP: Record<string, [number, number]> = { 'capture-paused': [9, 6] };
export function parity(name: string) {
  const s = SPECIMENS.find((x) => slug(x.name) === name);
  if (!s) return null;
  const qs = new URLSearchParams(location.search);
  const bar: Bar = qs.get('theme') === 'dark' ? 'dark' : 'light';
  if (qs.get('full')) return <MarkChip form={s.form} bar={bar} />;
  const [x0, y0] = CROP[name] ?? [9, 5];
  return (
    <div className="mk-crop" style={{ width: 34 - x0, height: 26 - y0 }}>
      <div className="mk-chip" style={{ left: -x0, top: -y0, background: BAR_REF[bar] }}><MarkSvg form={s.form} bar={bar} /></div>
    </div>
  );
}
