// Live capture bar: parses chips as you type, Enter saves to the log. Same chrome as the static states.
import { useEffect, useRef, useState } from 'react';
import { actions, now, parseReal } from '../store';

const Icon = () => <svg className="cb-icon" viewBox="0 0 26 26" width="26" height="26" aria-hidden><circle cx="13" cy="13" r="13" fill="var(--ink)" /><path d="M8 13.5l3.5 3.5L18 9.5" fill="none" stroke="var(--canvas)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Chip = ({ k, v }: { k: string; v: string }) => <span className="cb-chip"><span className="k">{k}</span><span className="v">{v}</span></span>;

export function parseChips(text: string): [string, string][] {
  const chips: [string, string][] = [];
  const time = text.match(/@(\d{1,2}:\d{2})/); if (time) chips.push(['time', time[1]]);
  const dur = text.match(/~(\d+\s?[mh])/); if (dur) chips.push(['duration', dur[1].replace(' ', '')]);
  const tag = text.match(/#(\w+)/); if (tag) chips.push(['tag', '#' + tag[1]]);
  const ticket = text.match(/\b([A-Z]{2,}-\d+)\b/); if (ticket) chips.push(['ticket', ticket[1] + ' assigned']);
  const count = text.match(/\b(\d+)\s?(PRs?|reviews?|tickets?)\b/i); if (count) chips.push(['count', count[0]]);
  return chips;
}

export function LiveCapture({ onSaved }: { onSaved?: () => void }) {
  const [text, setText] = useState('');
  const [warn, setWarn] = useState(false);
  const [saved, setSaved] = useState('');
  const field = useRef<HTMLInputElement>(null);
  // Inside the Windows shell the bar opens from a hotkey and must take the keyboard at once.
  useEffect(() => { if ((window as any).ipc) field.current?.focus(); }, []);
  const [realChips, setRealChips] = useState<[string, string][] | null>(null);
  useEffect(() => {
    let live = true;
    const h = setTimeout(() => { parseReal(text).then((c) => { if (live) setRealChips(c); }); }, 150);
    return () => { live = false; clearTimeout(h); };
  }, [text]);
  const chips = realChips ?? parseChips(text);
  useEffect(() => { document.documentElement.dataset.chips = realChips ? 'real' : 'regex'; }, [realChips]);
  const save = () => {
    if (!text.trim()) { setWarn(true); return; }
    actions.log(text.trim());
    setSaved(`Saved to the log at ${now()}. See it in Log and Inbox, and in Today under Found.`);
    setText(''); setWarn(false); onSaved?.();
  };
  return (
    <div className="cb">
      <div className="cb-line">
        <Icon />
        <input ref={field} className="cb-field live" value={text} autoFocus={false}
          placeholder="What did you do? Try: merged ACME-4821 retry fix @14:30 ~45m #payments"
          onChange={(e) => { setText(e.target.value); setWarn(false); setSaved(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />
        <span className="kbd">↩</span>
      </div>
      {chips.length > 0 && <div className="cb-chips">{chips.map(([k, v]) => <Chip key={k} k={k} v={v} />)}</div>}
      {warn && <div className="cb-msg warn"><span>Write a few words first, and I will work out the rest.</span></div>}
      {saved && <div className="cb-msg"><span>{saved}</span></div>}
      <div className="cb-hint">Times (@14:30), durations (~45m), tags (#payments) and tickets turn into chips as you type. Enter saves.</div>
    </div>
  );
}
