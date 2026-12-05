import { useState } from 'react';
import { PANELS } from './panel/data';
import { Panel } from './panel/Panel';
import { CaptureBar } from './capture/Capture';
import { Today } from './today/Today';
import { DAYS } from './today/data';
import { LogInbox } from './log/Log';
import { InsightsMonth, InsightsForming } from './insights/Insights';
import { Recap, Hub, Frame, FRAMES } from './recap/Recap';
import { Proof, One as ProofOne } from './proof/Proof';
import { LiveCapture } from './capture/LiveCapture';
import { LiveToday } from './today/LiveToday';
import { FirstRun } from './firstrun/FirstRun';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function Parity({ c }: { c: string }) {
  const [kind, name] = c.split('/');
  let el: any = null;
  if (kind === 'panel') { const p = PANELS.find((x) => slug(x.name) === name); el = p && <Panel d={p} />; }
  if (kind === 'first-run') { const i = Number(name[0]) - 1; el = <FirstRun start={i} />; }
  if (kind === 'today') { const d = DAYS.find((x) => slug(x.name) === name); el = d && <Today d={d} />; }
  if (kind === 'recap') { el = name === 'hub' ? <Hub /> : <Frame f={FRAMES[Number(name.slice(-1)) - 1]} i={Number(name.slice(-1)) - 1} />; }
  if (kind === 'proof') el = <ProofOne state={name === 'ok' ? 'ok' : 'bad'} />;
  if (kind === 'insights') el = name === 'month' ? <InsightsMonth /> : <InsightsForming />;
  return <div id="parity" style={{ display: 'inline-block' }}>{el}</div>;
}

export function App() {
  const qs = new URLSearchParams(location.search);
  if (qs.get('parity')) { document.documentElement.dataset.theme = qs.get('theme') === 'dark' ? 'dark' : 'light'; return <Parity c={qs.get('parity')!} />; }
  const screen = new URLSearchParams(location.search).get('screen') ?? 'panel';
  const [dark, setDark] = useState(new URLSearchParams(location.search).get('theme') === 'dark');
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  return (
    <main style={{ padding: 32, maxWidth: screen === 'firstrun' ? 1700 : screen === 'today' || screen === 'log' || screen === 'recap' ? 2000 : 1500, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'var(--font-round)', fontWeight: 900, fontSize: 28, letterSpacing: '-0.025em', margin: 0 }}>
          {({ panel: 'Menu-bar panel, every state', live: 'Live demo, everything works', capture: 'Capture bar, four states', firstrun: 'First run, six steps', today: 'Today, main states', log: 'Log and Inbox', insights: 'Insights, October demo seed', recap: 'Recap, hub and the weekly frames', proof: 'Proof' } as Record<string,string>)[screen]}, {dark ? 'dark' : 'light'}
        </h1>
        <button className="p-small" onClick={() => setDark(!dark)} style={{ marginLeft: 'auto' }}>{dark ? 'Light' : 'Dark'}</button>
      </header>
      <p style={{ color: 'var(--ink-2)', fontSize: 12, marginTop: -12 }}>Web demo of the Cadence for Windows UI. Invented sample data. Layout follows the original Cadence design.</p>
      <nav style={{ display: 'flex', gap: 8, marginBottom: 24 }}>{[['panel','Menu-bar panel'],['live','Live demo'],['capture','Capture bar'],['firstrun','First run'],['today','Today'],['log','Log and Inbox'],['insights','Insights'],['recap','Recap'],['proof','Proof']].map(([k,l]) => <a key={k} className="p-small" href={`?screen=${k}${dark ? '&theme=dark' : ''}`} style={{ textDecoration: 'none', background: screen === k ? 'var(--track)' : undefined }}>{l}</a>)}</nav>
      {screen === 'capture' && <div style={{ display: 'grid', gap: 28, justifyItems: 'start' }}>{(['empty','parsed','duplicate','nothing'] as const).map((st) => <section key={st} data-state={st}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{st}</div><CaptureBar state={st} /></section>)}</div>}
      {screen === 'firstrun' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 760px)', gap: 40 }}>{[0,1,2,3,4,5].map((i) => <section key={i} data-state={`step${i}`}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>Step {i + 1}</div><FirstRun start={i} /></section>)}</div>}
      {screen === 'today' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 900px)', gap: 40, alignItems: 'start' }}>{DAYS.map((d) => <section key={d.name} data-state={d.name}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{d.name}</div><Today d={d} /></section>)}</div>}
      {screen === 'log' && <LogInbox />}
      {screen === 'live' && <div style={{ display: 'grid', gap: 28, justifyItems: 'start' }}><LiveCapture /><LiveToday d={DAYS[0]} /><LogInbox live /></div>}
      {screen === 'insights' && <div className="in-wrap"><InsightsMonth /><InsightsForming /></div>}
      {screen === 'recap' && <Recap />}
      {screen === 'proof' && <Proof />}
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
