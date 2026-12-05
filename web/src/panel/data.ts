// The twelve panel states of the original design (Panel/PanelSpecimens.swift, ACME sample titles only).
export type Status = 'open' | 'done' | 'dropped' | 'slipped';
export interface Row { title: string; status: Status }
export interface PanelData {
  name: string; headline: string; line: string;
  note?: { text: string; button: string };
  area: { kind: 'plan'; label: string; rows: Row[]; more: number; count: string; undo?: boolean }
      | { kind: 'carried'; rows: Row[]; count: string }
      | { kind: 'noPlan' } | { kind: 'enjoy' } | { kind: 'none' };
  logPlaceholder: string; logOff?: boolean; action?: string; dayOff: boolean;
}
const T = ['Ship the retry budget for the ACME capture path', 'Review ACME-4821 webhook retry', 'Write the ADR for proof export', 'Pair on the ACME billing migration', 'Draft the replay tool', 'Follow up on the ACME alert', 'Update the on-call runbook'];
const rows = (s: Status[], discreet = false): Row[] => s.map((status, i) => ({ status, title: discreet ? `Task ${i + 1}` : T[i % T.length] }));
const date = 'Thursday 29 Oct.';
const live: Status[] = ['done', 'done', 'open', 'open', 'open'];
export const PANELS: PanelData[] = [
  { name: 'First run', headline: 'Hello. I keep time for your work.', line: date, area: { kind: 'noPlan' }, logPlaceholder: 'Log something', action: 'Finish setting up', dayOff: true },
  { name: 'Morning, no plan', headline: 'Thursday is wide open.', line: date, area: { kind: 'carried', rows: rows(['open', 'open']), count: '2' }, logPlaceholder: 'Log something', action: 'Plan your day', dayOff: true },
  { name: 'Yesterday still open', headline: 'Wednesday is still open.', line: date, area: { kind: 'carried', rows: rows(['open', 'open', 'open']), count: '3' }, logPlaceholder: 'Log something', action: 'Plan today', dayOff: true },
  { name: 'In rhythm, a tick held for Undo', headline: 'Right in your rhythm.', line: '8 items logged since 09:41.', area: { kind: 'plan', label: "Today's plan", rows: rows(['done', 'done', 'done', 'open', 'open', 'open']), more: 1, count: 'Logged, 3 of 7', undo: true }, logPlaceholder: 'Log something', dayOff: true },
  { name: 'Wrap-up due', headline: 'Time to wrap up.', line: '9 items logged since 09:41.', area: { kind: 'plan', label: "Today's plan", rows: rows(['done', 'done', 'dropped', 'open', 'open']), more: 0, count: '2 of 5' }, logPlaceholder: 'Log something', action: 'Wrap up, 2 open', dayOff: true },
  { name: 'Nothing logged by wrap-up', headline: 'Nothing logged today.', line: date, area: { kind: 'noPlan' }, logPlaceholder: 'Log something', action: 'Seal as empty', dayOff: true },
  { name: 'Sealed', headline: 'Plan settled, day closed.', line: 'Sealed at 18:12, 8 items logged.', area: { kind: 'plan', label: 'Plan, sealed', rows: rows(['done', 'done', 'done', 'slipped', 'done']), more: 0, count: '4 of 5' }, logPlaceholder: 'Log something', action: "See last week's recap", dayOff: false },
  { name: 'On leave', headline: 'You are on leave.', line: 'Nothing expected today.', area: { kind: 'enjoy' }, logPlaceholder: 'Log something', dayOff: false },
  { name: 'Capture paused', headline: 'Capture is paused.', line: '7 items logged since 09:41.', note: { text: 'Capture paused until 15:00.', button: 'Resume' }, area: { kind: 'plan', label: "Today's plan", rows: rows(live), more: 0, count: '2 of 5' }, logPlaceholder: 'Log something', dayOff: true },
  { name: 'A source is behind', headline: 'GitHub is behind.', line: '7 items logged since 09:41.', note: { text: 'GitHub last synced at 13:40.', button: 'Sources' }, area: { kind: 'plan', label: "Today's plan", rows: rows(live), more: 0, count: '2 of 5' }, logPlaceholder: 'Log something', dayOff: true },
  { name: 'Store problem', headline: 'I cannot read your log.', line: 'Nothing can be saved until this is fixed.', area: { kind: 'none' }, logPlaceholder: 'Logging is off until the log is fixed', logOff: true, action: 'Open Cadence to fix', dayOff: false },
  { name: 'Discreet mode', headline: 'Right in your rhythm.', line: '8 items logged since 09:41.', area: { kind: 'plan', label: "Today's plan", rows: rows(live, true), more: 0, count: '2 of 5' }, logPlaceholder: 'Log something', dayOff: true },
];
