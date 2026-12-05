// Live Today: plan tasks tick and untick, undo restores, quick log writes to the log, wrap-up seals the day.
import { useState } from 'react';
import { useDemo, actions, now } from '../store';
import type { Day } from './data';
import './today.css';

const Tick = ({ s, onClick }: { s: 'done' | 'open' | 'slipped'; onClick?: () => void }) => (
  <button className={`td-tickbtn ${s}`} onClick={onClick} aria-label={s === 'done' ? 'Mark open' : 'Mark done'}>
    {s === 'done' && <svg viewBox="0 0 10 10" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1.8 5.3 4 7.5 8.3 2.7" /></svg>}
  </button>
);

export function LiveToday({ d }: { d: Day }) {
  const st = useDemo();
  const [text, setText] = useState('');
  const [newTask, setNewTask] = useState('');
  const [wrap, setWrap] = useState(false);
  const dark = document.documentElement.dataset.theme === 'dark';
  const hero = dark ? { bg: '#B06038', ink: '#1F0D06' } : d.world;
  const done = st.tasks.filter((t) => t.s === 'done').length;
  const open = st.tasks.filter((t) => t.s !== 'done').length;
  const logIt = () => { if (text.trim()) { actions.log(text.trim()); setText(''); } };
  return (
    <div className="td" style={{ width: 900 }}>
      <div className="td-hero" style={{ background: hero.bg, color: hero.ink }}>
        <div className="td-words">
          <div className="td-kicker">Live demo, data stays in your browser</div>
          <h2>{st.sealed ? 'Day sealed. Well held.' : open === 0 ? 'Plan cleared. Nothing left open.' : 'Right in your rhythm.'}</h2>
          <p>{st.sealed ? 'Tomorrow starts with a clean plan. Undo still works.' : `${done} of ${st.tasks.length} planned tasks done, ${open} still open.`}</p>
        </div>
      </div>
      <div className="td-top"><div className="td-card plan">
        <div className="td-label"><span>Your plan</span>{st.past.length > 0 && <button className="td-mini" onClick={() => actions.undo()}>Undo</button>}</div>
        <div className="td-sent">{st.sealed ? 'You sealed this day' : done === st.tasks.length ? "You've finished" : "You're working through it"}</div>
        <div className="td-num">{done} of {st.tasks.length}</div>
        <div className="td-pebbles">{st.tasks.map((t) => <i key={t.id} className={t.s} />)}</div>
        {st.tasks.map((t) => (
          <div key={t.id} className="td-task"><Tick s={t.s} onClick={() => actions.toggleTask(t.id)} /><span className={`tt${t.s === 'done' ? ' struck' : ''}`}>{t.t}</span>{t.ticket && <span className="td-ticket">{t.ticket}</span>}{t.note && <span className="note">{t.note}</span>}</div>
        ))}
        <div className="td-field"><input value={newTask} placeholder="Add to the plan" onChange={(e) => setNewTask(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && newTask.trim()) { actions.addTask(newTask.trim()); setNewTask(''); } }} /><button className="td-mini" onClick={() => { if (newTask.trim()) { actions.addTask(newTask.trim()); setNewTask(''); } }}>Plan your day</button></div>
        {!st.sealed && <button className="td-primary sm" onClick={() => setWrap(true)}>Wrap up</button>}
        {st.sealed && <div className="cb-msg"><span>Sealed at {now()}. The streak counts this day.</span></div>}
      </div>
      <div className="td-metrics">
        <div className="td-card m delivery"><div className="td-label"><span>Delivery</span></div><div className="td-sent">Logged today</div><div className="td-num">{st.entries.filter((e) => e.day === 'Today' && e.status === 'log').length} <small>items</small></div><div className="td-cmp">Everything you accept or log counts here</div></div>
        <div className="td-card m length"><div className="td-label"><span>Day length</span></div><div className="td-sent">First activity to now</div><div className="td-num">7 <small>h</small> 07 <small>m</small></div><div className="td-cmp">From 09:41 (demo seed)</div></div>
      </div></div>
      <div className="td-bottom"><div className="td-card found">
        <div className="td-label"><span>Found today</span></div>
        {st.entries.filter((e) => e.day === 'Today' && e.status === 'log').map((e) => (
          <div key={e.id} className="td-found"><span className="time">{e.time}</span><i style={{ background: 'var(--brand)' }} /><span className="tt">{e.title}</span><span className="org">{e.origin}</span></div>
        ))}
        {st.entries.filter((e) => e.day === 'Today' && e.status === 'log').length === 0 && <div className="td-cmp">Nothing yet. Log something below.</div>}
      </div>
      <div className="td-card log"><div className="td-label"><span>Log something</span></div><div className="td-sent">One line is enough.</div>
        <div className="td-field"><input value={text} placeholder="Merged ACME-4821 retry fix" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') logIt(); }} /><button className="td-mini" onClick={logIt}>Log</button></div>
        <div className="td-hint">From anywhere: press ^⌥L.</div></div></div>
      {wrap && (
        <div className="td-wrap" onClick={() => setWrap(false)}>
          <div className="td-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="td-label"><span>Wrap up</span></div>
            <h3 style={{ margin: '4px 0 8px' }}>{open === 0 ? 'Everything planned got done.' : `${open} task${open > 1 ? 's' : ''} still open.`}</h3>
            <p className="td-cmp">{open === 0 ? 'Seal the day to count it toward the streak.' : 'Open tasks carry to tomorrow when you seal.'}</p>
            {st.tasks.filter((t) => t.s !== 'done').map((t) => <div key={t.id} className="td-task"><Tick s={t.s} /><span className="tt">{t.t}</span><span className="note">carries over</span></div>)}
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="td-primary" onClick={() => { actions.seal(); setWrap(false); }}>Seal the day</button>
              <button className="cb-choice" onClick={() => setWrap(false)}>Not yet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
