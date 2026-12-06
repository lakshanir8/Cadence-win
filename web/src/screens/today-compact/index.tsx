import { TodayC, specByKey } from './TodayC';
import { SPECS } from './data';
import { useNarrow } from '../../ScaleFit';

export const meta = { key: 'today-compact', label: 'Today 680 and compact', title: 'Today, 23 states at 680 and compact', parityKind: 'today' };

export default function Screen() {
  const narrow = useNarrow();
  return (
    <div className="td-c-page">
      {SPECS.map((s) => (
        <section key={s.key} data-state={s.key}>
          <div className="td-c-cap">{s.key}</div>
          <div className="td-c-pair">{!narrow && <TodayC spec={s} compact={false} />}<TodayC spec={s} compact /></div>
        </section>
      ))}
    </div>
  );
}

// ?parity=today/<state>-680 or -compact (the other suffixes belong to other screens, so they return null)
export function parity(name: string) {
  const m = name.match(/^(.*)-(680|compact)$/);
  const spec = m && specByKey(m[1]);
  return spec ? <TodayC spec={spec} compact={m![2] === 'compact'} /> : null;
}
