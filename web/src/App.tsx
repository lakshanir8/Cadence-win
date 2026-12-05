import { useState } from 'react';
import { PANELS } from './panel/data';
import { Panel } from './panel/Panel';
import { CaptureBar } from './capture/Capture';
import { Today } from './today/Today';
import { DAYS } from './today/data';
import { LogInbox } from './log/Log';
import { InsightsMonth, InsightsForming } from './insights/Insights';
import { FirstRun } from './firstrun/FirstRun';

export function App() {
  const screen = new URLSearchParams(location.search).get('screen') ?? 'panel';
  const [dark, setDark] = useState(new URLSearchParams(location.search).get('theme') === 'dark');
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  return (
    <main style={{ padding: 32, maxWidth: screen === 'firstrun' ? 1700 : screen === 'today' || screen === 'log' ? 2000 : 1500, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'var(--font-round)', fontWeight: 900, fontSize: 28, letterSpacing: '-0.025em', margin: 0 }}>
          {({ panel: 'Menu-bar panel, every state', capture: 'Capture bar, four states', firstrun: 'First run, six steps', today: 'Today, main states', log: 'Log and Inbox', insights: 'Insights, October demo seed' } as Record<string,string>)[screen]}, {dark ? 'dark' : 'light'}
        </h1>
        <button className="p-small" onClick={() => setDark(!dark)} style={{ marginLeft: 'auto' }}>{dark ? 'Light' : 'Dark'}</button>
      </header>
      <p style={{ color: 'var(--ink-2)', fontSize: 12, marginTop: -12 }}>Web demo of the Cadence for Windows UI. Invented sample data. Layout follows the original Cadence design.</p>
      <nav style={{ display: 'flex', gap: 8, marginBottom: 24 }}>{[['panel','Menu-bar panel'],['capture','Capture bar'],['firstrun','First run'],['today','Today'],['log','Log and Inbox'],['insights','Insights']].map(([k,l]) => <a key={k} className="p-small" href={`?screen=${k}${dark ? '&theme=dark' : ''}`} style={{ textDecoration: 'none', background: screen === k ? 'var(--track)' : undefined }}>{l}</a>)}</nav>
      {screen === 'capture' && <div style={{ display: 'grid', gap: 28, justifyItems: 'start' }}>{(['empty','parsed','duplicate','nothing'] as const).map((st) => <section key={st} data-state={st}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{st}</div><CaptureBar state={st} /></section>)}</div>}
      {screen === 'firstrun' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 760px)', gap: 40 }}>{[0,1,2,3,4,5].map((i) => <section key={i} data-state={`step${i}`}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>Step {i + 1}</div><FirstRun start={i} /></section>)}</div>}
      {screen === 'today' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 900px)', gap: 40, alignItems: 'start' }}>{DAYS.map((d) => <section key={d.name} data-state={d.name}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{d.name}</div><Today d={d} /></section>)}</div>}
      {screen === 'log' && <LogInbox />}
      {screen === 'insights' && <div className="in-wrap"><InsightsMonth /><InsightsForming /></div>}
      {screen === 'panel' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 340px)', gap: '40px 28px', alignItems: 'start' }}>
        {PANELS.map((p) => (
          <section key={p.name} data-state={p.name}>
            <div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{p.name}</div>
            <Panel d={p} />
          </section>
        ))}
      </div>}
    </main>
  );
}
