// FlowRow (Mac TokenSheet's FlowRow): the entry kinds of one work colour, each with its symbol flow.
import type { CSSProperties } from 'react';
import { Sym } from './Sym';

export function FlowRow({ kinds, style }: { kinds: { kind: string; syms: string[] }[]; style: CSSProperties }) {
  return (<>{kinds.map((k) => (
    <div className="mk-ts-k" key={k.kind}>
      <span>{k.syms.map((s, i) => <i key={i} className="mk-ts-cc" style={style}><Sym name={s} size={14} weight={1.5} /></i>)}</span>
      {k.kind}
    </div>
  ))}</>);
}
