// First run, six steps on the lilac world. Port of Sources/CadenceUI/FirstRun/FirstRunView.swift and
// FirstRunModel.swift (docs/SPEC.md section 4.6), layout from FirstRunMetrics (SettingsStyle.swift). State
// machine mirrors the model: welcome, yourData, github, claudeCode, history, permissions; the optional steps
// (GitHub, Claude Code, History) offer "Skip for now" only while their own action is pending. Specimen values
// match FirstRunSpecimens: FileVault on, GitHub offer present, open at login true, notifications not asked.
import { Paragraph, SettingsHint } from './parts';
import { finishSetupReal } from '../store';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Tempo, type PoseName } from '../tempo/Tempo';
import './firstrun.css';

const STEPS = ['Welcome', 'Your data', 'GitHub', 'Claude Code', 'History', 'Permissions'] as const;
const POSE: PoseName[] = ['welcome', 'lock', 'plug', 'laptop', 'carry', 'raise'];
const HEAD = [
  'Hello. I keep time for your work.',
  'Your log lives here.',
  'Bring in your GitHub work?',
  'Log your Claude Code sessions?',
  'Start with some history?',
  'Two small permissions.',
];
// FirstRunModel.GitHubOffer, built from the specimen config.json (ACME fixture).
const GH = 'C:\\Users\\you\\AppData\\Local\\Programs\\Cadence\\cadence.exe collector github --since {since} --until {until} --name github --gh gh.exe\nGH_HOST=git.example.com';
const GH_SCHEDULE = 'Every 30 min';
const GH_HOST = 'git.example.com';
// FirstRunModel.claudeCodeCommand.
const CLAUDE_CMD = 'cadence setup claude-code --apply';
// FirstRunModel.importCommand, with the one map in the specimen fixture.
const IMPORT_CMD = 'cadence import genai ~/Downloads/october-usage.csv --map maps/october-app.json --dry-run';
const FOLDER = '%LOCALAPPDATA%\\CadenceWin';

const SKIPPABLE = new Set([2, 3, 4]);
// CadenceSize.compactWidth.
const COMPACT = 480;
const SETUP_KEY = 'cadence-demo-setup-finished';

type FileVault = 'on' | 'off' | 'unknown';
type Notifications = 'notAsked' | 'allowed' | 'denied';

function copyText(text: string) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  fallbackCopy(text);
}
function fallbackCopy(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch { /* clipboard unavailable in this context */ }
  ta.remove();
}

function Switch({ on, onChange, disabled = false, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`fr-switch${on ? ' on' : ''}`} onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

export function FirstRun({
  start = 0,
  width = 760,
  fileVault = 'on' as FileVault,
  githubOffer = true,
  openAtLoginAvailable = true,
}: {
  start?: number;
  width?: number;
  fileVault?: FileVault;
  githubOffer?: boolean;
  openAtLoginAvailable?: boolean;
}) {
  const [step, setStep] = useState(start);
  const [skipped, setSkipped] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState<Set<number>>(new Set());
  const [approved, setApproved] = useState(false);
  const [openAtLogin, setOpenAtLogin] = useState<boolean | null>(openAtLoginAvailable ? true : null);
  const [notifications, setNotifications] = useState<Notifications>('notAsked');
  // Content animates on a step change (CadenceMotion.open: 0.18 s, ease curve), never on first render, so the
  // parity shots and the gallery cards render still. Reduced motion turns the animation off in CSS.
  const [swap, setSwap] = useState(0);
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) setSwap((n) => n + 1);
    else mounted.current = true;
  }, [step]);

  const importCommand = IMPORT_CMD;
  // FirstRunModel.stepActionPending: the step has an action of its own that has not happened yet.
  const pending =
    (step === 2 && githubOffer && !approved) ||
    (step === 3 && !copied.has(3)) ||
    (step === 4 && importCommand != null && !copied.has(4));

  const next = () => setStep((s) => (s === 5 ? s : s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));
  const skip = () => {
    if (!SKIPPABLE.has(step)) return;
    setSkipped((sk) => (sk.includes(step) ? sk : [...sk, step]));
    next();
  };
  const approveGitHub = () => setApproved(true);
  const copyCommand = (s: number) => {
    copyText(s === 3 ? CLAUDE_CMD : importCommand);
    setCopied((c) => new Set(c).add(s));
  };
  // setReminders: reminders need notifications, which the system asks about once; turning off here is a no-op.
  const setReminders = (on: boolean) => {
    if (!on) return;
    setNotifications('allowed');
  };
  // finish(): records that setup is done, then the window's first run closes (Today replaces it).
  const finish = () => {
    if (finished) return;
    void finishSetupReal().then((r) => { if (r) document.documentElement.dataset.setup = r.ok ? 'startup-task-ok' : 'startup-task-failed: ' + r.detail; });
    try { localStorage.setItem(SETUP_KEY, '1'); } catch { /* private mode */ }
    setFinished(true);
  };

  const primaryTitle = step === 0 ? 'Get started' : step === 5 ? 'Finish' : 'Continue';
  const primary = () => (step === 5 ? finish() : next());
  // The action button of the current step, when it is the one holding the primary place.
  const stepAction: (() => void) | null =
    step === 2 && pending ? approveGitHub : (step === 3 || step === 4) && pending ? () => copyCommand(step) : null;

  // The Swift keyboard shortcut: the step's action and the primary are both Return with the command modifier.
  // Scoped to the card that holds focus (the demo page shows several cards at once).
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      (stepAction ?? primary)();
    }
  };

  if (finished) return null;

  const compact = width > 0 && width < COMPACT;

  return (
    <div className={`fr-card${compact ? ' compact' : ''}`} style={{ width }} onKeyDown={onKey} data-step={step}>
      {!compact && (
        <div className="fr-art" aria-hidden="true">
          <Tempo key={step} pose={POSE[step]} size={150} />
        </div>
      )}
      <div className="fr-main">
        <div className="fr-bars" role="img" aria-label={`Step ${step + 1} of 6`}>
          {STEPS.map((s, i) => (
            <i key={s} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        <div className="fr-swap" key={`${step}-${swap}`} data-anim={swap > 0 ? '' : undefined}>
          <h2 className="fr-h">{HEAD[step]}</h2>
          <Content
            step={step}
            copied={copied}
            approved={approved}
            fileVault={fileVault}
            githubOffer={githubOffer}
            openAtLogin={openAtLogin}
            setOpenAtLogin={setOpenAtLogin}
            notifications={notifications}
            setReminders={setReminders}
            approveGitHub={approveGitHub}
            copyCommand={copyCommand}
            importCommand={importCommand}
          />
          <div className="fr-nav">
            <button
              className="fr-link"
              style={{ opacity: step === 0 ? 0 : 1 }}
              disabled={step === 0}
              aria-hidden={step === 0}
              tabIndex={step === 0 ? -1 : 0}
              onClick={back}
            >
              Back
            </button>
            <span style={{ flex: 1 }} />
            {SKIPPABLE.has(step) && pending ? (
              <button className="fr-btn quiet" onClick={skip}>
                Skip for now
              </button>
            ) : (
              <button className="fr-btn" onClick={primary}>
                {primaryTitle}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Content(props: {
  step: number;
  copied: Set<number>;
  approved: boolean;
  fileVault: FileVault;
  githubOffer: boolean;
  openAtLogin: boolean | null;
  setOpenAtLogin: (v: boolean) => void;
  notifications: Notifications;
  setReminders: (on: boolean) => void;
  approveGitHub: () => void;
  copyCommand: (step: number) => void;
  importCommand: string;
}) {
  const { step, copied, approved, fileVault, githubOffer, openAtLogin, setOpenAtLogin, notifications, setReminders, approveGitHub, copyCommand, importCommand } = props;
  switch (step) {
    case 0:
      return (
        <Paragraph>
          I log what you plan and what you do, then help you tell the story at review time. Your log stays on this PC. This app makes no network
          calls, and any source you connect runs only a command you approve.
        </Paragraph>
      );
    case 1:
      return (
        <>
          <Paragraph>A private folder on this PC, with daily backups. You can read it with the command-line tool whenever you like.</Paragraph>
          <pre className="fr-code">{FOLDER}</pre>
          {fileVault === 'on' && (
            <div className="fr-status good">
              <span>✓</span>
              <span>BitLocker is on, so your log is encrypted at rest.</span>
            </div>
          )}
          {fileVault === 'off' && (
            <div className="fr-status warn">
              <span>!</span>
              <span>BitLocker is off, so your log is not encrypted at rest. Turn it on in Settings, Privacy &amp; security, Device encryption.</span>
            </div>
          )}
          {fileVault === 'unknown' && <SettingsHint>Cadence could not read the BitLocker state. Run cadence doctor in a terminal to check.</SettingsHint>}
        </>
      );
    case 2:
      return githubOffer ? (
        <>
          <Paragraph>Merges and reviews can log themselves, if you approve this exact command.</Paragraph>
          <pre className="fr-code">{GH}</pre>
          <SettingsHint>
            {GH_SCHEDULE}. Talks to {GH_HOST}. Reads your PRs and reviews, and sends nothing from your log.
          </SettingsHint>
          {approved ? (
            <div className="fr-status good">
              <span>✓</span>
              <span>Approved. GitHub syncs on the next run of the collector agent.</span>
            </div>
          ) : (
            <div className="fr-action">
              <button className="fr-btn" onClick={approveGitHub}>
                Approve this command
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <Paragraph>Merges and reviews can log themselves through gh, once a GitHub source is in config.json.</Paragraph>
          <SettingsHint>There is none yet. Add it whenever you like, and approve it in Settings, Sources.</SettingsHint>
        </>
      );
    case 3:
      return (
        <>
          <Paragraph>A small hook records when sessions start and end, and a skill lets Claude log what it did. Nothing from your code or prompts is read.</Paragraph>
          <pre className="fr-code">{CLAUDE_CMD}</pre>
          <SettingsHint>
            Cadence cannot change Claude Code&apos;s settings from inside its sandbox, so run this once in a terminal. It saves a backup of your
            settings first.
          </SettingsHint>
          {copied.has(3) ? (
            <div className="fr-status good">
              <span>✓</span>
              <span>Copied. Paste it in a terminal, then carry on here.</span>
            </div>
          ) : (
            <div className="fr-action">
              <button className="fr-btn" onClick={() => copyCommand(3)}>
                Copy the command
              </button>
            </div>
          )}
        </>
      );
    case 4:
      return (
        <>
          <Paragraph>Bring in October so your usual range starts sooner. Backfilled entries are always labelled as backfilled.</Paragraph>
          <pre className="fr-code">{importCommand}</pre>
          <SettingsHint>
            Run it in a terminal with your own export file. The dry run writes nothing; run it again without --dry-run to import. It reads only that
            file and sends nothing.
          </SettingsHint>
          {copied.has(4) ? (
            <div className="fr-status good">
              <span>✓</span>
              <span>Copied. Paste it in a terminal, then carry on here.</span>
            </div>
          ) : (
            <div className="fr-action">
              <button className="fr-btn" onClick={() => copyCommand(4)}>
                Copy the import command
              </button>
            </div>
          )}
        </>
      );
    default:
      return (
        <>
          <Paragraph>Both are optional, and you can change them in Settings.</Paragraph>
          <div className="fr-row">
            <div>
              <div className="t">Open Cadence at login</div>
              <div className="d">So your day is tracked without you thinking about it.</div>
            </div>
            <Switch on={openAtLogin ?? false} onChange={setOpenAtLogin} disabled={openAtLogin == null} label="Open Cadence at login" />
          </div>
          <div className="fr-row">
            <div>
              <div className="t">Plan and wrap-up reminders</div>
              <div className="d">
                {notifications === 'denied'
                  ? 'Notifications are off for Cadence. Turn them on in Settings, System, Notifications.'
                  : 'Counts only, never titles. Windows may ask you once.'}
              </div>
            </div>
            <Switch
              on={notifications === 'allowed'}
              onChange={setReminders}
              disabled={notifications === 'allowed' || notifications === 'denied'}
              label="Plan and wrap-up reminders"
            />
          </div>
        </>
      );
  }
}
