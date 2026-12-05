// Today, all 23 day states at the 900 and the full (1200) window widths. Content width is the window minus 2 x 16.
import { ScaleFit, useNarrow } from '../../ScaleFit';
import { STATES, byKey } from './model';
import { StateView } from './StateView';

export const meta = { key: 'today-states', parityKind: 'today', label: 'Today states', title: 'Today, 23 day states' };

const WIDTHS = { '900': 868, full: 1168 } as const;

export default function Screen() {
  const narrow = useNarrow();
  const qs = new URLSearchParams(location.search);
  const layout = qs.get('layout') === 'full' ? 'full' : '900';
  const w = WIDTHS[layout];
  const link = (l: string) => `?screen=today-states&layout=${l}${qs.get('theme') === 'dark' ? '&theme=dark' : ''}`;
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {(['900', 'full'] as const).map((l) => <a key={l} className="p-small" href={link(l)} style={{ textDecoration: 'none', background: layout === l ? 'var(--track)' : undefined }}>{l === '900' ? '900 wide' : 'Full, 1200'}</a>)}
      </div>
      <div style={{ display: 'grid', gap: 40, gridTemplateColumns: 'minmax(0,1fr)' }}>
        {STATES.map((m) => (
          <section key={m.key} data-state={m.key}>
            <div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{m.key}</div>
            {narrow ? <ScaleFit width={w}><StateView m={m} width={w} /></ScaleFit> : <StateView m={m} width={w} />}
          </section>
        ))}
      </div>
    </div>
  );
}

// ?parity=today/<state>-900 or today/<state>-full, measured against suite/today/<state>-<size>-<theme>@1x.png
export function parity(name: string) {
  const m = /^(.*)-(900|full)$/.exec(name);
  const s = m && byKey(m[1]);
  return s ? <StateView m={s} width={WIDTHS[m![2] as '900' | 'full']} /> : null;
}
