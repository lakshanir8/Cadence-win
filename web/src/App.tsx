import { useState } from 'react';
import { PANELS } from './panel/data';
import { Panel } from './panel/Panel';

export function App() {
  const [dark, setDark] = useState(new URLSearchParams(location.search).get('theme') === 'dark');
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  return (
    <main style={{ padding: 32, maxWidth: 1500, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'var(--font-round)', fontWeight: 900, fontSize: 28, letterSpacing: '-0.025em', margin: 0 }}>
          Menu-bar panel, every state, {dark ? 'dark' : 'light'}
        </h1>
        <button className="p-small" onClick={() => setDark(!dark)} style={{ marginLeft: 'auto' }}>{dark ? 'Light' : 'Dark'}</button>
      </header>
      <p style={{ color: 'var(--ink-2)', fontSize: 12, marginTop: -12 }}>Web demo of the Cadence for Windows UI. Invented sample data. Layout follows the original Cadence design.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 340px)', gap: '40px 28px', alignItems: 'start' }}>
        {PANELS.map((p) => (
          <section key={p.name} data-state={p.name}>
            <div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{p.name}</div>
            <Panel d={p} />
          </section>
        ))}
      </div>
    </main>
  );
}
