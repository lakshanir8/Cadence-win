import { Sym } from '../Sym';
import type { PanelData, Row } from './data';
import { KeyHint, PanelTextButton, PanelPrimary } from './parts';

function Tick({ status }: { status: Row['status'] }) {
  if (status === 'done') return <span className="tick done"><Sym name="checkmark" size={12} weight={3} style={{ color: "var(--card)" }} /></span>;
  if (status === 'dropped') return <span className="tick dropped"><Sym name="xmark" size={12} weight={2.6} style={{ color: "var(--ink-3)" }} /></span>;
  return <span className={`tick ${status}`} />;
}

export function Panel({ d }: { d: PanelData }) {
  const a = d.area;
  return (
    <div className="panel">
      <div className="panel-main">
        <h2 className="p-headline">{d.headline}</h2>
        <p className="p-line">{d.line}</p>
        {d.note && <div className="p-note"><span>{d.note.text}</span><PanelTextButton strong>{d.note.button}</PanelTextButton></div>}
        {(a.kind === 'plan' || a.kind === 'carried') && (
          <>
            <div className="p-head">
              <span>{a.kind === 'plan' ? a.label : 'Carried from yesterday'}</span>
              <span className="count">{a.count}{a.kind === 'plan' && a.undo && <PanelTextButton strong>Undo</PanelTextButton>}</span>
            </div>
            <div className="p-rows">
              {a.rows.map((r, i) => (
                <div key={i} className={`p-row ${r.status}`}>{a.kind === 'plan' || true ? <Tick status={a.kind === 'carried' ? 'open' : r.status} /> : null}<span className="title">{r.title}</span></div>
              ))}
            </div>
            {a.kind === 'plan' && a.more > 0 && <div className="p-more">{a.more} more in Today</div>}
          </>
        )}
        {a.kind === 'noPlan' && <div className="p-empty">No plan yet.</div>}
        {a.kind === 'enjoy' && <div className="p-empty"><span>Enjoy the day.</span><PanelTextButton strong>Working after all</PanelTextButton></div>}
        <label className={`p-field${d.logOff ? ' off' : ''}`}>
          <input placeholder={d.logPlaceholder} disabled={d.logOff} />
          <KeyHint k="⌃⌥L" />
        </label>
        {d.action && <PanelPrimary label={d.action} k="⌘↩" />}
      </div>
      <div className="p-footer">
        <div className="rule" />
        <div className="bar">
          <div><PanelTextButton>Open Cadence</PanelTextButton><PanelTextButton>Insights</PanelTextButton><PanelTextButton>Recap</PanelTextButton></div>
          {d.dayOff && <PanelTextButton>Day off</PanelTextButton>}
        </div>
      </div>
    </div>
  );
}

/** The panel drawn from its content, so the parity harness can draw every state with sample data. */
export const PanelCard = Panel;
