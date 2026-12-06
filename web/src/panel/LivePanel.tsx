// The working menu-bar panel: same chrome as the static Panel, driven by the demo store. In the Windows app it is
// the tray popup; the footer buttons ask the shell (window.ipc) to open the full screens in their own window.
import { useEffect, useRef, useState } from 'react';
import { Sym } from '../Sym';
import { actions, useDemo } from '../store';

export const ipc = (msg: string) => { const w = window as any; if (w.ipc) w.ipc.postMessage(msg); else if (msg.startsWith('open|')) window.open(`?screen=${msg.slice(5)}`, '_blank'); };

function Tick({ s }: { s: 'done' | 'open' | 'slipped' }) {
  if (s === 'done') return <span className="tick done"><Sym name="checkmark" size={12} weight={3} style={{ color: 'var(--card)' }} /></span>;
  return <span className={`tick ${s}`} />;
}

export function LivePanel() {
  const d = useDemo();
  const [text, setText] = useState('');
  const [paused, setPaused] = useState(false);
  const [dayOff, setDayOff] = useState(false);
  const [undo, setUndo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    (window as any).cadenceFocus = () => input.current?.focus();
    (window as any).cadenceTogglePause = () => setPaused((p) => !p);
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') ipc('hide'); if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) actions.seal(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  // Report the day state to the shell so the tray mark can follow it (state|open, state|inbox, ...).
  const inbox = d.entries.some((e) => e.status === 'inbox');
  useEffect(() => {
    const s = paused ? 'paused' : d.sealed ? 'sealed' : inbox ? 'inbox' : d.tasks.some((t) => t.s === 'open') ? 'open' : 'done';
    ipc(`state|${s}`);
  }, [d, paused, inbox]);
  const done = d.tasks.filter((t) => t.s === 'done').length;
  const open = d.tasks.length - done;
  const logged = d.entries.filter((e) => e.day === 'Today' && e.status === 'log').length;
  const head = dayOff ? 'You are on leave.' : d.sealed ? 'Plan settled, day closed.' : open === 0 ? 'Everything is ticked.' : done >= 3 ? 'Right in your rhythm.' : 'Good, keep going.';
  const line = dayOff ? 'Nothing expected today.' : d.sealed ? `Sealed, ${logged} items logged.` : `${logged} items logged today.`;
  const shown = d.tasks.slice(0, 6);
  const add = () => { const t = text.trim(); if (!t || paused) return; actions.log(t); setText(''); };
  return (
    <div className="panel" data-testid="live-panel">
      <div className="panel-main">
        <h2 className="p-headline">{head}</h2>
        <p className="p-line">{line}</p>
        {paused && <div className="p-note"><span>Capture paused.</span><button className="p-small p-strong" onClick={() => setPaused(false)}>Resume</button></div>}
        {!dayOff && <>
          <div className="p-head">
            <span>{d.sealed ? 'PLAN, SEALED' : "TODAY'S PLAN"}</span>
            <span className="count">{done} of {d.tasks.length}{undo && <button className="p-small p-strong" onClick={() => { actions.undo(); setUndo(false); }}>Undo</button>}</span>
          </div>
          <div className="p-rows">
            {shown.map((t) => (
              <div key={t.id} className={`p-row ${t.s}`} onClick={() => { if (!d.sealed) { actions.toggleTask(t.id); setUndo(true); } }}>
                <Tick s={t.s} /><span className="title">{t.t}</span>
              </div>
            ))}
          </div>
          {d.tasks.length > 6 && <div className="p-more" onClick={() => ipc('open|today')}>{d.tasks.length - 6} more in Today</div>}
        </>}
        {dayOff && <div className="p-empty"><span>Enjoy the day.</span><button className="p-small p-strong" onClick={() => setDayOff(false)}>Working after all</button></div>}
        <label className={`p-field${paused ? ' off' : ''}`}>
          <input ref={input} placeholder="Log something" disabled={paused} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
          <span className="kbd">⌃⌥L</span>
        </label>
        {!dayOff && !d.sealed && <button className="p-action" onClick={() => actions.seal()}><span>{open > 0 ? `Wrap up, ${open} open` : 'Seal the day'}</span><span className="kbd">⌘↩</span></button>}
        {d.sealed && <button className="p-action" onClick={() => ipc('open|recap')}><span>See last week's recap</span><span className="kbd">↩</span></button>}
      </div>
      <div className="p-footer">
        <div className="rule" />
        <div className="bar">
          <div>
            <button className="p-small" onClick={() => ipc('open|today')}>Open Cadence</button>
            <button className="p-small" onClick={() => ipc('open|insights')}>Insights</button>
            <button className="p-small" onClick={() => ipc('open|recap')}>Recap</button>
          </div>
          <div>
            <button className="p-small" onClick={() => setPaused((p) => !p)}>{paused ? 'Resume' : 'Pause'}</button>
            <button className="p-small" onClick={() => setDayOff((v) => !v)}>Day off</button>
          </div>
        </div>
      </div>
    </div>
  );
}
