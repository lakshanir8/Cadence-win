// First run, six steps on the lilac world. Strings from Sources/CadenceUI/FirstRun/FirstRunView.swift, layout from
// FirstRunMetrics (SettingsStyle.swift). Invented sample values for the commands, as the original's specimens.
import { useState } from 'react';
import { Tempo, type PoseName } from '../tempo/Tempo';
import './firstrun.css';

const STEPS = ['Welcome', 'Your data', 'GitHub', 'Claude Code', 'History', 'Permissions'] as const;
const POSE: PoseName[] = ['welcome', 'lock', 'plug', 'laptop', 'carry', 'raise'];
const HEAD = ['Hello. I keep time for your work.', 'Your log lives here.', 'Bring in your GitHub work?', 'Log your Claude Code sessions?', 'Start with some history?', 'Two small permissions.'];
const GH = '/Users/you/Applications/Cadence.app/Contents/Helpers/cadence collector github --since {since} --until {until} --name github --gh /opt/homebrew/bin/gh\nGH_HOST=git.example.com';

function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <button role="switch" aria-checked={on} className={`fr-switch${on ? ' on' : ''}`} onClick={() => onChange(!on)}><i /></button>;
}

function Content({ step, copied, setCopied, approved, setApproved, login, setLogin, notes, setNotes }: any) {
  switch (step) {
    case 0: return <p className="fr-p">I log what you plan and what you do, then help you tell the story at review time. Your log stays on this Mac. This app makes no network calls, and any source you connect runs only a command you approve.</p>;
    case 1: return <>
      <p className="fr-p">A private folder on this Mac, with daily backups. You can read it with the command-line tool whenever you like.</p>
      <pre className="fr-code">~/Library/Application Support/Cadence</pre>
      <div className="fr-status good"><span>✓</span><span>FileVault is on, so your log is encrypted at rest.</span></div>
    </>;
    case 2: return <>
      <p className="fr-p">Merges and reviews can log themselves, if you approve this exact command.</p>
      <pre className="fr-code">{GH}</pre>
      <p className="fr-hint">Every 30 min. Talks to git.example.com. Reads your PRs and reviews, and sends nothing from your log.</p>
      {approved ? <div className="fr-status good"><span>✓</span><span>Approved. GitHub syncs on the next run of the collector agent.</span></div>
        : <div className="fr-action"><button className="fr-btn" onClick={() => setApproved(true)}>Approve this command</button></div>}
    </>;
    case 3: return <>
      <p className="fr-p">A small hook records when sessions start and end, and a skill lets Claude log what it did. Nothing from your code or prompts is read.</p>
      <pre className="fr-code">cadence setup claude-code --apply</pre>
      <p className="fr-hint">Cadence cannot change Claude Code's settings from inside its sandbox, so run this once in Terminal. It saves a backup of your settings first.</p>
      {copied[3] ? <div className="fr-status good"><span>✓</span><span>Copied. Paste it in Terminal, then carry on here.</span></div>
        : <div className="fr-action"><button className="fr-btn" onClick={() => setCopied({ ...copied, 3: true })}>Copy the command</button></div>}
    </>;
    case 4: return <>
      <p className="fr-p">Bring in October so your usual range starts sooner. Backfilled entries are always labelled as backfilled.</p>
      <pre className="fr-code">cadence import genai ~/Downloads/october-usage.csv --map maps/october-app.json --dry-run</pre>
      <p className="fr-hint">Run it in Terminal with your own export file. The dry run writes nothing; run it again without --dry-run to import. It reads only that file and sends nothing.</p>
      {copied[4] ? <div className="fr-status good"><span>✓</span><span>Copied. Paste it in Terminal, then carry on here.</span></div>
        : <div className="fr-action"><button className="fr-btn" onClick={() => setCopied({ ...copied, 4: true })}>Copy the import command</button></div>}
    </>;
    default: return <>
      <p className="fr-p">Both are optional, and you can change them in Settings.</p>
      <div className="fr-row"><div><div className="t">Open Cadence at login</div><div className="d">So your day is tracked without you thinking about it.</div></div><Switch on={login} onChange={setLogin} /></div>
      <div className="fr-row"><div><div className="t">Plan and wrap-up reminders</div><div className="d">Counts only, never titles. macOS will ask you once.</div></div><Switch on={notes} onChange={setNotes} /></div>
    </>;
  }
}

export function FirstRun({ start = 0, width = 760 }: { start?: number; width?: number }) {
  const [step, setStep] = useState(start);
  const [copied, setCopied] = useState<Record<number, boolean>>({});
  const [approved, setApproved] = useState(false);
  const [login, setLogin] = useState(true);
  const [notes, setNotes] = useState(false);
  const pending = (step === 2 && !approved) || (step === 3 && !copied[3]) || (step === 4 && !copied[4]);
  const skippable = step >= 2 && step <= 4;
  return (
    <div className="fr-card" style={{ width }}>
      <div className="fr-art"><Tempo key={step} pose={POSE[step]} size={150} /></div>
      <div className="fr-main">
        <div className="fr-bars" role="img" aria-label={`Step ${step + 1} of 6`}>{STEPS.map((s, i) => <i key={s} className={i <= step ? 'on' : ''} />)}</div>
        <h2 className="fr-h">{HEAD[step]}</h2>
        <Content {...{ step, copied, setCopied, approved, setApproved, login, setLogin, notes, setNotes }} />
        <div className="fr-nav">
          <button className="fr-link" style={{ visibility: step === 0 ? 'hidden' : 'visible' }} onClick={() => setStep(step - 1)}>Back</button>
          <span style={{ flex: 1 }} />
          {skippable && pending
            ? <button className="fr-btn quiet" onClick={() => setStep(step + 1)}>Skip for now</button>
            : <button className="fr-btn" onClick={() => setStep(Math.min(5, step + 1))}>{step === 0 ? 'Get started' : step === 5 ? 'Finish' : 'Continue'}</button>}
        </div>
      </div>
    </div>
  );
}
