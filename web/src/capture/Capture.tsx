import { Sym } from '../Sym';
// Capture bar, four states. Layout from Sources/CadenceUI/Capture/CaptureBarView.swift: width 620, icon 26, padding 12,
// field 18/24 w500, chips 24 high, keycaps 20 high, status 13/20 w600, choice buttons 32 high. Invented sample data.
import './capture.css';

const Icon = () => <svg className="cb-icon" viewBox="0 0 26 26" width="26" height="26" aria-hidden><circle cx="13" cy="13" r="13" fill="var(--ink)" /><path d="M8 13.5l3.5 3.5L18 9.5" fill="none" stroke="var(--canvas)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Key = ({ children }: { children: string }) => <span className="kbd">{children}</span>;
const Chip = ({ k, v, dot, focus }: { k: string; v: string; dot?: string; focus?: boolean }) => (
  <span className={`cb-chip${focus ? ' focus' : ''}`}>{dot && <i style={{ background: dot }} />}<span className="k">{k}</span><span className="v">{v}</span></span>
);

export type CaptureState = 'empty' | 'parsed' | 'duplicate' | 'nothing';

export function CaptureBar({ state }: { state: CaptureState }) {
  return (
    <div className="cb">
      <div className="cb-line">
        <Icon />
        {state === 'empty' && <span className="cb-field ph">What did you do? Try: merged ACME-4821 retry fix @14:30</span>}
        {state === 'nothing' && <span className="cb-field ph">What did you do? Try: merged ACME-4821 retry fix @14:30</span>}
        {state === 'parsed' && <span className="cb-field">Reviewed 3 PRs for ACME-4821 @14:30 ~45m #payments</span>}
        {state === 'duplicate' && <span className="cb-field">merged ACME-4821 retry fix @14:30</span>}
        <Key>↩</Key>
      </div>
      {state === 'parsed' && <div className="cb-chips"><Chip k="kind" v="Review" dot="#5B93FF" /><Chip k="count" v="3 PRs" /><Chip k="ticket" v="ACME-4821 assigned" focus /><Chip k="time" v="14:30" /><Chip k="duration" v="45m" /><Chip k="tag" v="#payments" /></div>}
      {state === 'duplicate' && <>
        <div className="cb-chips"><Chip k="kind" v="PR merged" dot="#22C98A" /><Chip k="ticket" v="ACME-4821 assigned" /><Chip k="time" v="14:30" /></div>
        <div className="cb-msg"><span>Looks like the same merge GitHub already found. Link them and it counts once.</span><div><button className="cb-choice"><Sym name="link" size={14} /> Link them</button><button className="cb-choice">Log separately</button></div></div>
      </>}
      {state === 'nothing' && <div className="cb-msg warn"><span>Write a few words first, and I will work out the rest.</span></div>}
      {(state === 'empty' || state === 'nothing') && <div className="cb-hint">Kinds, tickets and times turn into chips as you type.</div>}
      <div className="cb-hint">Tab moves between chips. Click a chip to change it. Saved as logged by you.</div>
    </div>
  );
}
