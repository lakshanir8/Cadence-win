// The working menu-bar panel: same chrome as the static Panel, driven by the demo store. In the Windows app it is
// the tray popup; the footer buttons ask the shell (window.ipc) to open the full screens in their own window.
import { performFailureAction } from '../failure/failureActions'
import { FailureCard } from '../failure/FailureCard'
import { useEffect, useRef, useState } from 'react';
import { Sym } from '../Sym';
import { actions, cliRaw, useDemo } from '../store';
import { markPng, pickState, runMarkTest, storyMark } from './trayMark';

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
  const [sel, setSel] = useState(-1); // -1 is the log field, 0.. are plan rows (Down, Up, Space like the Mac panel)
  const selRef = useRef(-1); selRef.current = sel;
  const rowsRef = useRef<{ id: string; s: string }[]>([]);
  const sealedRef = useRef(false);
  useEffect(() => {
    (window as any).cadenceFocus = () => input.current?.focus();
    (window as any).cadenceTogglePause = () => setPaused((p) => !p);
    (window as any).cadenceDayOff = () => setDayOff(true);
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ipc('hide');
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) actions.seal();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); ipc('open|today'); return; }
      const rows = rowsRef.current;
      if (e.key === 'ArrowDown' && rows.length) { e.preventDefault(); const n = Math.min(rows.length - 1, selRef.current + 1); setSel(n); input.current?.blur(); }
      else if (e.key === 'ArrowUp' && selRef.current >= 0) { e.preventDefault(); const n = selRef.current - 1; setSel(n); if (n < 0) input.current?.focus(); }
      else if (e.key === ' ' && selRef.current >= 0) {
        e.preventDefault(); const r = rows[selRef.current];
        if (r && !sealedRef.current) { actions.toggleTask(r.id); setUndo(true); }
      } else if (selRef.current >= 0 && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setSel(-1); input.current?.focus(); // typing anywhere goes to the log field
      }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  // Report the day state to the shell so the tray mark can follow it (state|open, state|inbox, ...).
  const inbox = d.entries.some((e) => e.status === 'inbox');
  const [story, setStory] = useState<{ named: string; planned: number; resolved: number; state: string } | null>(null);
  // With the real store the state is the one `cadence mark` gives (the core's own DayStory, section 5.2), read again when
  // the day changes and every minute (the wrap-up time and the date pass without any edit).
  useEffect(() => {
    let live = true;
    let fast: ReturnType<typeof setInterval> | undefined;
    const read = () => {
      if (document.documentElement.dataset.store !== 'real') return;
      void storyMark(cliRaw).then((v) => { if (live && v) { setStory(v); if (fast) clearInterval(fast); } });
    };
    read(); // usually too early: the store check is still running, so poll fast until the first story lands
    fast = setInterval(read, 2000);
    const cap = setTimeout(() => { if (fast) clearInterval(fast); }, 30000);
    const slow = setInterval(read, 60000);
    return () => { live = false; if (fast) clearInterval(fast); clearInterval(slow); clearTimeout(cap); };
  }, [d]);
  useEffect(() => {
    const s = paused ? 'paused' : d.sealed ? 'sealed' : inbox ? 'inbox' : d.tasks.some((t) => t.s === 'open') ? 'open' : 'done';
    ipc(`state|${s}`);
    const wd = new Date().getDay();
    const open = d.tasks.filter((t) => t.s === 'open').length;
    const now = new Date();
    const wrapDue = !d.sealed && open > 0 && now.getHours() * 60 + now.getMinutes() >= 17 * 60 + 30;
    const fromStory = !paused && !dayOff && story ? story.named : undefined;
    const named = dayOff ? 'On leave' : fromStory ?? (wrapDue && !paused ? 'Wrap-up due' : undefined);
    const facts = { planned: story ? story.planned : d.tasks.length, resolved: story ? story.resolved : d.tasks.filter((t) => t.s !== 'open').length, entries: d.entries.length, sealed: !!d.sealed, paused, weekend: wd === 0 || wd === 6, named };
    const { name, form } = pickState(facts);
    const bar = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    void markPng(form, bar).then((b64) => ipc(`icon|${name}|${b64}`)).catch((e) => ipc(`icon-fail|${String(e)}`));
  }, [d, paused, inbox, dayOff, story]);
  useEffect(() => { if (new URLSearchParams(location.search).get('marktest')) { void runMarkTest((m) => ipc(m)); performFailureAction('copyText', { unsavedText: 'cadence failure copy test' }); } }, []);
  const done = d.tasks.filter((t) => t.s === 'done').length;
  const open = d.tasks.length - done;
  const logged = d.entries.filter((e) => e.day === 'Today' && e.status === 'log').length;
  const head = dayOff ? 'You are on leave.' : d.sealed ? 'Plan settled, day closed.' : open === 0 ? 'Everything is ticked.' : done >= 3 ? 'Right in your rhythm.' : 'Good, keep going.';
  const line = dayOff ? 'Nothing expected today.' : d.sealed ? `Sealed, ${logged} items logged.` : `${logged} items logged today.`;
  const shown = d.tasks.slice(0, 6);
  rowsRef.current = shown; sealedRef.current = d.sealed;
  const add = () => { const t = text.trim(); if (!t || paused) return; actions.log(t); setText(''); };
  return (
    <div className="panel" data-testid="live-panel">
      {story?.state === 'store_problem' ? (
        <FailureCard unsavedText={text} onOpenSettings={() => ipc('open|settings')} />
      ) : (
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
            {shown.map((t, i) => (
              <div key={t.id} data-sel={i === sel ? 'true' : undefined} style={i === sel ? { outline: '2px solid var(--accent, #5B93FF)', outlineOffset: -2, borderRadius: 8 } : undefined} className={`p-row ${t.s}`} onClick={() => { if (!d.sealed) { actions.toggleTask(t.id); setUndo(true); } }}>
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
      )}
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
