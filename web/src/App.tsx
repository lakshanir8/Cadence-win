import { LogParity } from './log/Log';
import { SheetApp } from './sheets/LiveSheets';
import { useEffect, useState } from 'react';
import { Tempo, POSES, type PoseName } from './tempo/Tempo';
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
import { Sym, SYMBOL_NAMES } from './Sym';
import { ScaleFit, useNarrow } from './ScaleFit';
import { FirstRun } from './firstrun/FirstRun';
import { LivePanel } from './panel/LivePanel';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
type ScreenMod = { meta: { key: string; label: string; title?: string; parityKind?: string }; default: () => any; parity?: (n: string) => any };
const PLUGINS: ScreenMod[] = Object.values(import.meta.glob('./screens/*/index.tsx', { eager: true }) as Record<string, ScreenMod>).filter((m) => m && m.meta).sort((a, b) => a.meta.label.localeCompare(b.meta.label));

function Parity({ c }: { c: string }) {
  const [kind, name] = c.split('/');
  let el: any = null;
  if (kind === 'panel') { const p = PANELS.find((x) => slug(x.name) === name); el = p && <Panel d={p} />; }
  if (kind === 'first-run') { const i = Number(name[0]) - 1; el = <FirstRun start={i} />; }
  if (kind === 'today') { const d = DAYS.find((x) => slug(x.name) === name); el = d && <Today d={d} width={868} />; }
  if (kind === 'recap') { el = name === 'hub' ? <Hub /> : <Frame f={FRAMES[Number(name.slice(-1)) - 1]} i={Number(name.slice(-1)) - 1} />; }
  if (kind === 'log' || kind === 'inbox') el = <LogParity name={name} />;
  if (kind === 'proof') el = <ProofOne state={name === 'ok' ? 'ok' : 'bad'} />;
  for (const m of PLUGINS) { if ((m.meta.parityKind ?? m.meta.key) !== kind || !m.parity) continue; const r = m.parity(name); if (r) { el = r; break; } }
  if (kind === 'insights') el = name === 'month' ? <InsightsMonth /> : <InsightsForming />;
  return <div id="parity" style={{ display: 'inline-block' }}>{el}</div>;
}

function CaptureApp() {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { const w = window as any; if (w.ipc) w.ipc.postMessage('hide-capture'); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  return <div style={{ padding: 24 }}><LiveCapture onSaved={() => { const w = window as any; if (w.ipc) w.ipc.postMessage('capture-saved'); }} /></div>;
}

export function App() {
  const narrow = useNarrow();
  const qs = new URLSearchParams(location.search);
  if (qs.get('parity')) { document.documentElement.dataset.theme = qs.get('theme') === 'dark' ? 'dark' : 'light'; return <Parity c={qs.get('parity')!} />; }
  if (qs.get('app') === 'panel') { document.documentElement.dataset.theme = qs.get('theme') === 'dark' ? 'dark' : 'light'; document.body.style.background = 'transparent'; return <div style={{ width: 340 }}><LivePanel /></div>; }
  if (qs.get('screen') === 'sheet') { document.documentElement.dataset.theme = qs.get('theme') === 'dark' ? 'dark' : 'light'; return <SheetApp kind={qs.get('kind') ?? 'plan'} />; }
  if (qs.get('app') === 'capture') { document.documentElement.dataset.theme = qs.get('theme') === 'dark' ? 'dark' : 'light'; document.body.style.background = 'transparent'; return <CaptureApp />; }
  const screen = new URLSearchParams(location.search).get('screen') ?? 'panel';
  const [dark, setDark] = useState(new URLSearchParams(location.search).get('theme') === 'dark');
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  return (
    <main className="app-main" style={{ padding: narrow ? 12 : 32, maxWidth: screen === 'firstrun' ? 1700 : screen === 'today' || screen === 'log' || screen === 'recap' ? 2000 : 1500, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginBottom: 24 }}>
        <h1 className="app-h1" style={{ fontFamily: 'var(--font-round)', fontWeight: 900, fontSize: 28, letterSpacing: '-0.025em', margin: 0 }}>
          {({ panel: 'Menu-bar panel, every state', live: 'Live demo, everything works', icons: 'Icons, 29 SF Symbols redrawn', poses: 'Tempo, all 49 poses', capture: 'Capture bar, four states', firstrun: 'First run, six steps', today: 'Today, main states', log: 'Log and Inbox', insights: 'Insights, October demo seed', recap: 'Recap, hub and the weekly frames', proof: 'Proof', ...Object.fromEntries(PLUGINS.map((m) => [m.meta.key, m.meta.title ?? m.meta.label])) } as Record<string,string>)[screen]}, {dark ? 'dark' : 'light'}
        </h1>
        <button className="p-small" onClick={() => setDark(!dark)} style={{ marginLeft: 'auto' }}>{dark ? 'Light' : 'Dark'}</button>
      </header>
      <p style={{ color: 'var(--ink-2)', fontSize: 12, marginTop: -12 }}>Web demo of the Cadence for Windows UI. Invented sample data. Layout follows the original Cadence design.</p>
      <nav className="app-nav" style={{ display: 'flex', gap: 8, marginBottom: 24 }}>{[['panel','Menu-bar panel'],['live','Live demo'],['icons','Icons'],['poses','Tempo poses'],['capture','Capture bar'],['firstrun','First run'],['today','Today'],['log','Log and Inbox'],['insights','Insights'],['recap','Recap'],['proof','Proof'],...PLUGINS.map((m) => [m.meta.key, m.meta.label])].map(([k,l]) => <a key={k} className="p-small" href={`?screen=${k}${dark ? '&theme=dark' : ''}`} style={{ textDecoration: 'none', background: screen === k ? 'var(--track)' : undefined }}>{l}</a>)}</nav>
      {screen === 'panel' && <div style={{ marginBottom: 28 }}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>Working panel (tick, undo, log, pause, day off, wrap up)</div><LivePanel /></div>}
      {screen === 'capture' && <div style={{ display: 'grid', gap: 28, justifyItems: narrow ? 'stretch' : 'start', gridTemplateColumns: narrow ? 'minmax(0,1fr)' : undefined }}>{(['empty','parsed','duplicate','nothing'] as const).map((st) => <section key={st} data-state={st}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{st}</div><CaptureBar state={st} /></section>)}</div>}
      {screen === 'firstrun' && <div style={{ display: 'grid', gridTemplateColumns: narrow ? '100%' : 'repeat(2, 760px)', gap: 40 }}>{[0,1,2,3,4,5].map((i) => <section key={i} data-state={`step${i}`}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>Step {i + 1}</div>{narrow ? <ScaleFit width={760}><FirstRun start={i} /></ScaleFit> : <FirstRun start={i} />}</section>)}</div>}
      {screen === 'today' && <div style={{ display: 'grid', gridTemplateColumns: narrow ? '100%' : 'repeat(2, 900px)', gap: 40, alignItems: 'start' }}>{DAYS.map((d) => <section key={d.name} data-state={d.name}><div style={{ font: '600 11px/16px var(--font-text)', color: 'var(--ink-3)', marginBottom: 8 }}>{d.name}</div><Today d={d} width={narrow ? undefined : 900} /></section>)}</div>}
      {screen === 'log' && <LogInbox />}
      {screen === 'poses' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12 }}>{(Object.keys(POSES) as PoseName[]).map((n) => <div key={n} data-pose={n.toLowerCase()} style={{ background: 'var(--card)', borderRadius: 16, padding: 12, display: 'grid', justifyItems: 'center', gap: 8 }}><div className="pose-cell" style={{ width: 150, height: 186, padding: 24, boxSizing: "content-box" }}><Tempo pose={n} size={150} /></div><code style={{ font: '500 10px/12px var(--font-mono)', color: 'var(--ink-3)' }}>{n}</code></div>)}</div>}
      {screen === 'icons' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>{SYMBOL_NAMES.map((n) => <div key={n} style={{ background: 'var(--card)', borderRadius: 16, padding: 12, display: 'grid', justifyItems: 'center', gap: 8 }}><Sym name={n} size={28} /><Sym name={n} size={14} /><code style={{ font: '500 10px/12px var(--font-mono)', color: 'var(--ink-3)', textAlign: 'center', wordBreak: 'break-all' }}>{n}</code></div>)}</div>}
      {screen === 'live' && <div style={{ display: 'grid', gap: 28, justifyItems: 'stretch', gridTemplateColumns: 'minmax(0,1fr)' }}><LiveCapture /><LiveToday d={DAYS[0]} /><LogInbox live /></div>}
      {PLUGINS.filter((m) => m.meta.key === screen).map((m) => { const S = m.default; return <S key={m.meta.key} />; })}
      {screen === 'insights' && <div className="in-wrap"><InsightsMonth /><InsightsForming /></div>}
      {screen === 'recap' && (narrow ? <ScaleFit width={1000}><Recap narrow /></ScaleFit> : <Recap />)}
      {screen === 'proof' && (narrow ? <ScaleFit width={1056}><Proof /></ScaleFit> : <Proof />)}
      {screen === 'panel' && <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : 'repeat(auto-fill, 340px)', gap: '40px 28px', alignItems: 'start' }}>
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
