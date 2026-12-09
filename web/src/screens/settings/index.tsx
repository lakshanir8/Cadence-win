import { useEffect, useState, type ReactNode } from 'react';
import { configGet, configSet, whenBackendReady } from '../../store';
import { Tempo } from '../../tempo/Tempo';
import { Sym } from '../../Sym';
import { SettingsNav, RowFrame, RowLabel, ChoiceButton, WrapChips, SourceRowView, SourceSheet, RestoreSheet, HotkeyRecorder, type SourceRow } from './parts';
import './settings.css';

export const meta = { key: 'settings', label: 'Settings', title: 'Settings, eight panes' };

const PANES = ['General', 'Reminders', 'Capture', 'Sources', 'Tickets', 'Privacy', 'Data', 'About'] as const;
type Pane = (typeof PANES)[number];
const HELPER = '/Users/you/Applications/Cadence.app/Contents/Helpers/cadence';

function Switch({ on, set, label, disabled }: { on: boolean; set?: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} aria-disabled={disabled || undefined} className={'st-switch' + (on ? ' on' : '')} onClick={() => !disabled && set?.(!on)}><i /></button>;
}
function Row({ title, detail, children, cls = '' }: { title: string; detail?: string; children?: ReactNode; cls?: string }) {
  return (
    <RowFrame cls={cls}>
      <RowLabel title={title} detail={detail} />
      <div className="st-grow" />
      {children}
    </RowFrame>
  );
}
const Val = ({ children }: { children: ReactNode }) => <div className="st-val">{children}</div>;
const Hint = ({ children }: { children: ReactNode }) => <div className="st-hint">{children}</div>;

const Hand = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8.5a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4-2L4 15.5a1.5 1.5 0 0 1 2.4-1.8L8 15.5V12" /></svg>;

const SOURCES: SourceRow[] = [
  { title: 'Claude Code', cmd: `${HELPER} collect claude-code-transcripts --since {since} --until {until} --name claude-code`, reads: "Every hour. Reads token counts from Claude Code's transcripts on this PC. No code or prompts.", tone: 'ok', icon: 'checkmark.circle', state: 'Synced 15:40', action: 'Details' },
  { title: 'genai-endpoint', cmd: '/usr/bin/curl -fsS --max-time 20 http://127.0.0.1:8080/usage?from={since}&to={until}', reads: 'Daily at 17:10. Reads what your command prints, through the map maps/genai-endpoint.json.', tone: 'mute', icon: 'hand', state: 'Needs approval', action: 'Approve' },
  { title: 'GitHub', cmd: `${HELPER} collect github --since {since} --until {until} --name github --gh gh.exe`, reads: 'Every 30 min. Reads your PRs and reviews through gh on git.example.com.', tone: 'ok', icon: 'checkmark.circle', state: 'Synced 15:40', action: 'Details' },
  { title: 'oncall', cmd: '/Users/you/bin/acme-oncall.sh {since} {until}', reads: 'Every hour. Reads the envelope your command prints.', tone: 'warn', icon: 'exclamationmark.triangle', state: 'Failed 3 times in a row', action: 'Run now' },
];

function PaneBody({ pane, openSource, openRestore }: { pane: Pane; openSource: (s: SourceRow) => void; openRestore: () => void }) {
  const SKEY = 'cadence-settings-v1';
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch { return {}; } })();
  const [t, setT] = useState<Record<string, boolean>>({ login: true, tempo: true, streak: true, discreet: false, agent: false, titles: false, weekends: false, ...(saved.t ?? {}) });
  const [sound, setSoundRaw] = useState<string>(saved.sound ?? 'Subtle');
  const persist = (nt: Record<string, boolean>, ns: string) => { try { localStorage.setItem(SKEY, JSON.stringify({ t: nt, sound: ns })); } catch { /* ignore */ } };
  const tog = (k: string) => (v: boolean) => setT((o) => { const n = { ...o, [k]: v }; persist(n, sound); if (k === 'titles') void configSet('privacy.notificationTitles', String(v)); return n; });
  const setSound = (s: string) => { setSoundRaw(s); persist(t, s); void configSet('sounds', s.toLowerCase()); };
  // With the real store on, config.json is the source for the two settings it has keys for.
  useEffect(() => { void whenBackendReady().then(async (real) => {
    if (!real) return;
    const snd = await configGet('sounds'); if (typeof snd === 'string') setSoundRaw(snd[0].toUpperCase() + snd.slice(1));
    const ti = await configGet('privacy.notificationTitles'); if (typeof ti === 'boolean') setT((o) => ({ ...o, titles: ti }));
  }); }, []);
  const [keys, setKeys] = useState<Record<string, string>>({ capture: '^⌥L', note: '^⌥N', discreet: '^⌥D' });
  const [wraps, setWraps] = useState<string[]>(['17:30', '18:00']);
  const [shown, setShown] = useState(['16:00', '17:30', '18:00']);
  const addTime = () => { const x = prompt('Wrap-up time (HH:MM)', '19:00'); if (x && /^([01]\d|2[0-3]):[0-5]\d$/.test(x) && !shown.includes(x)) { setShown([...shown, x]); setWraps([...wraps, x]); } };
  switch (pane) {
    case 'General': return <>
      <Row title="Open Cadence at login" detail="Cadence keeps your day running in the background."><Switch on={t.login} set={tog('login')} label="Open Cadence at login" /></Row>
      <Row title="Show Tempo" detail="The little metronome. Everything still works without it."><Switch on={t.tempo} set={tog('tempo')} label="Show Tempo" /></Row>
      <Row title="Show my streak" detail="Appears only in Insights. Reminders never mention it."><Switch on={t.streak} set={tog('streak')} label="Show my streak" /></Row>
      <Row title="Discreet mode" detail="Hides titles and Tempo, for screen sharing. Press ^⌥D."><Switch on={t.discreet} set={tog('discreet')} label="Discreet mode" /></Row>
      <Row title="Sound"><div className="st-seg" role="radiogroup" aria-label="Sound">{['Off', 'Subtle', 'Full'].map((s) => <button key={s} type="button" role="radio" aria-checked={sound === s} className={sound === s ? 'on' : ''} onClick={() => setSound(s)}>{s}</button>)}</div></Row>
      <Row title="Sound when an agent logs work" detail="Off unless you turn it on."><Switch on={t.agent} set={tog('agent')} label="Sound when an agent logs work" disabled={sound === 'Off'} /></Row>
      <Row title="Menu-bar icon"><Val>Icon only</Val></Row>
    </>;
    case 'Reminders': return <>
      <Hint>Reminders never mention your streak, and never use titles unless you ask.</Hint>
      <Row title="Plan prompt"><Val>2 min after your day starts</Val></Row>
      <Row title="Wrap-up reminders"><WrapChips shown={shown} chosen={wraps} onToggle={(x) => setWraps(wraps.includes(x) ? wraps.filter((w) => w !== x) : [...wraps, x])} onAdd={addTime} /></Row>
      <Row title="Show task titles in notifications" detail="Off shows counts only."><Switch on={t.titles} set={tog('titles')} label="Show task titles in notifications" /></Row>
      <Row title="Remind me on weekends"><Switch on={t.weekends} set={tog('weekends')} label="Remind me on weekends" /></Row>
      <Row title="Day ends at" detail="Work after midnight still counts for the day before."><Val>04:00</Val></Row>
    </>;
    case 'Capture': return <>
      <Row title="Capture hotkey"><HotkeyRecorder title="Capture" value={keys.capture} onChange={(v) => setKeys({ ...keys, capture: v })} /></Row>
      <Row title="Quick note"><HotkeyRecorder title="Quick note" value={keys.note} onChange={(v) => setKeys({ ...keys, note: v })} /></Row>
      <Row title="Discreet mode"><HotkeyRecorder title="Discreet mode" value={keys.discreet} onChange={(v) => setKeys({ ...keys, discreet: v })} /></Row>
      <Row title="Mark entries added after wrap-up" detail="Always on, so your proof stays honest."><Switch on label="Mark entries added after wrap-up" disabled /></Row>
      <Row title="Default kind" detail="When a line names no kind of work."><Val>Note</Val></Row>
    </>;
    case 'Sources': return <>
      <Hint>A source only runs after you approve its exact command.</Hint>
      {SOURCES.map((s) => <SourceRowView key={s.title} s={s} hand={<Hand />} onAction={() => openSource(s)} />)}
    </>;
    case 'Tickets': return <>
      <Row title="Assigned pattern" detail="A ticket key in a PR title counts as assigned."><span className="st-mono">{'\\b(?<key>[A-Z][A-Z0-9]{1,9}-(?<num>\\d{3,8}))\\b'}</span></Row>
      <Row title="Self-started rule" detail="A ticket number that matches this counts as self-started."><span className="st-mono">^0+$</span></Row>
      <Row title="Where to look"><Val>The first 12 characters of a PR title</Val></Row>
      <Hint>Example: ACME-482913 counts as assigned, and ACME-000000 counts as self-started. A PR with no ticket counts as neither.</Hint>
    </>;
    case 'Privacy': return <>
      <Row title="Private notes" detail="Private notes only ever appear in a proof as a digest."><Val>Always private</Val></Row>
      <Row title="Hide titles on the lock screen" detail="Notifications show counts only, so there is nothing to hide."><Switch on label="Hide titles on the lock screen" disabled /></Row>
      <Row title="Presence"><Val>Timestamps only, never apps or window titles</Val></Row>
      <Row title="Encrypted at rest"><Val>BitLocker is on</Val></Row>
    </>;
    case 'Data': return <>
      <Row title="Your log"><Val>%LOCALAPPDATA%\CadenceWin</Val></Row>
      <Row title="Size"><Val>4.3 MB</Val></Row>
      <Row title="Latest backup"><Val>Today. 14 daily and 8 weekly kept.</Val></Row>
      <div className="st-btns"><ChoiceButton label="Back up now" /><ChoiceButton label="Show in Explorer" /><ChoiceButton label="Restore from a backup" onClick={openRestore} /></div>
      <Hint>Quitting never deletes anything, and uninstalling leaves your data in place.</Hint>
    </>;
    case 'About': return <>
      <div className="st-about"><div className="st-tempo"><Tempo pose="wrench" size={70} /></div><div><b>Cadence 0.1</b><span>Local-only work log</span></div></div>
      <Row title="Network calls by this app"><Val>None. Read live from its entitlements.</Val></Row>
      <Row title="Network calls by approved sources"><Val>gh to git.example.com, acme-oncall.sh</Val></Row>
      <Row title="App sandbox"><Val>On</Val></Row>
      <Row title="Fonts"><Val>Geist Mono, SIL OFL 1.1</Val></Row>
    </>;
  }
}

function Settings({ initial = 'General', width }: { initial?: Pane; width?: number }) {
  const [pane, setPane] = useState<Pane>(initial);
  const [src, setSrc] = useState<SourceRow | null>(null);
  const [restore, setRestore] = useState(false);
  return (
    <div className="st-root" style={width ? { width } : undefined}>
      <div className="st-layout">
        <SettingsNav panes={PANES} current={pane} onPick={setPane} />
        <section className="st-pane">
          <div className="st-kicker" aria-hidden="true">Settings</div>
          <h2 className="st-title">{pane}</h2>
          <div className="st-card"><PaneBody key={pane} pane={pane} openSource={setSrc} openRestore={() => setRestore(true)} /></div>
        </section>
      </div>
      {src && <SourceSheet row={src} onClose={() => setSrc(null)} onApprove={() => setSrc(null)} onRun={() => setSrc(null)} />}
      {restore && <RestoreSheet backups={['Today', 'Yesterday', 'Mon 2 Nov']} onClose={() => setRestore(false)} onShow={() => {}} onCopy={(t) => { void navigator.clipboard?.writeText(t); }} />}
    </div>
  );
}

export default function Screen() { return <Settings />; }

export function parity(name: string) {
  const p = PANES.find((x) => x.toLowerCase() === name);
  return p ? <Settings initial={p} width={860} /> : null;
}
