import { Sym } from '../Sym';
// Recap hub and the weekly frames, from Sources/CadenceUI/Recap. Sample numbers from the original specimen.
import { Tempo, type PoseName } from '../tempo/Tempo';
import { RecapLive } from './Hub';
import './recap.css';

export const FRAMES: { title: string; bg: string; ink: string; pose: PoseName; head: string; sub: string; blocks: { n: number; filled: number; dark?: boolean; round?: boolean }; legend: string[]; back: boolean; next: string }[] = [
  { title: 'Week 43, 19 to 23 Oct', bg: '#FFC53D', ink: '#1E1600', pose: 'reviewer', head: 'You merged 2 PRs, reviewed 8 and raised 0 discussions.', sub: 'You reviewed on 4 of 4 workdays this week.', blocks: { n: 11, filled: 2, dark: true }, legend: ['2 merged', '8 reviewed'], back: false, next: 'Next' },
  { title: 'The plan', bg: '#14287A', ink: '#fff', pose: 'tick', head: '92% of your plan got done.', sub: '11 of 12 tasks. 1 slipped: 1 reprioritised.', blocks: { n: 12, filled: 11 }, legend: ['11 done', '1 slipped'], back: true, next: 'Next' },
  { title: 'What you delivered', bg: '#1A4030', ink: '#fff', pose: 'parcel', head: '2 things shipped.', sub: 'Dead letter replay script, self-started. ACME-482896 Partner sandbox fixtures.', blocks: { n: 2, filled: 1 }, legend: ['1 shipped', '1 self-started'], back: true, next: 'Next' },
  { title: 'Beyond the plan', bg: '#9C2448', ink: '#fff', pose: 'friend', head: 'Nothing beyond the plan was logged.', sub: '', blocks: { n: 0, filled: 0 }, legend: [], back: true, next: 'Next' },
  { title: 'With AI', bg: '#24146E', ink: '#fff', pose: 'chat', head: '10 Claude Code sessions.', sub: 'Across 4 of 4 workdays.', blocks: { n: 10, filled: 10 }, legend: ['10 sessions'], back: true, next: 'Done' },
];

export function Frame({ f, i }: { f: (typeof FRAMES)[number]; i: number }) {
  return (
    <div className="rc-frame" style={{ background: f.bg, color: f.ink }}>
      <div className="bars">{FRAMES.map((_, k) => <i key={k} style={{ opacity: k <= i ? 1 : 0.28 }} />)}</div>
      <div className="top"><span>{f.title}</span><Sym name="xmark" size={16} weight={2} /></div>
      <div className="mid">
        <div className="words"><Tempo pose={f.pose} size={72} /><h2>{f.head}</h2>{f.sub && <p>{f.sub}</p>}</div>
        {f.blocks.n > 0 && <div className="blk"><div className="grid">{Array.from({ length: f.blocks.n }, (_, k) => <span key={k} className={k < f.blocks.filled ? 'on' : ''} style={f.blocks.dark ? { ['--b' as any]: '#1E1600' } : undefined} />)}</div><div className="lg">{f.legend.map((t) => <span key={t}><i />{t}</span>)}</div></div>}
      </div>
      <div className="foot"><span>Copy as text</span><span className="nav">{f.back && <span>Back</span>}<span>{f.next}</span></span></div>
    </div>
  );
}

export function Hub() {
  return (
      <div className="rc-hubwrap">
        <div className="rc-sec">Recap</div>
        <h2 className="rc-h">Your work, told back to you.</h2>
        <div className="rc-hub">
          <div className="c1"><b className="k">Week 43, your last full week</b><div className="pd">Plan done</div><div className="big">92<small>%</small></div><p>You merged 2 PRs, reviewed 8 and raised 0 discussions.</p></div>
          <div className="c2"><b className="k">October so far</b><div className="pd">Plan done</div><div className="big m">84<small>%</small></div><p>You merged 14 PRs, reviewed 47 and raised 4 discussions.</p></div>
          <div className="c3"><b className="k">Since your last 1:1</b><div className="on">On <span>15/10/2026</span></div><p>You merged 7 PRs, reviewed 25 and raised 3 discussions.</p><button>Open recap</button></div>
        </div>
        <div className="rc-earlier"><b className="k">Earlier</b>
          <div><span><b>Week 42</b> 12 to 16 Oct</span><em>89% of your plan got done.</em></div>
          <div><span><b>Week 41</b> 5 to 9 Oct</span><em>80% of your plan got done.</em></div>
          <div className="dim"><span><b>September</b> 1 to 30 Sep</span><em>-</em></div></div>
        <p className="rc-note">Every recap copies as plain text or Markdown. A cycle recap appears once you set a cycle start date in Settings.</p>
      </div>
  );
}

// The Recap screen behaves as the app does (RecapView): the hub, with each card and earlier row opening the
// story pager. The static Hub and Frame exports above stay for the parity snapshots.
export function Recap({ narrow: _narrow }: { narrow?: boolean } = {}) {
  return (
    <div className="rc">
      <RecapLive />
    </div>
  );
}
