// The recap pager (SPEC 5.5, 5.7), a port of Sources/CadenceUI/Recap/StoryView.swift: full bleed on the frame's deep
// colour, a progress bar, the caption, Tempo, the headline and paragraph, and the tiles landing one after another.
// Left and right arrows page, Esc closes. Reduce Motion shows every tile at once.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Tempo } from '../tempo/Tempo';
import { Sym } from '../Sym';
import { MOTION, useReducedMotion } from './motion';
import { copyRecap, drawsTiles, shownParagraph, tileColumns, tileGridWidth, tileSummary, TILE_STAGGER_MS, type Recap, type RecapFrame, type TileRun } from './model';

const FRAME_STACK = 720; // below this width the frame stacks the tiles under the words (RecapTokens.frameStack)
const WORDS_SHARE = 1.25; // the words take this many shares of a frame's width to the tiles' one

/// The story's quiet buttons: the frame's ink, a wash on hover and press, the focus ring (StoryButton + WashStyle).
function StoryButton({ title, label, symbol, onClick, hidden, disabled }: {
  title?: string; label?: string; symbol?: string; onClick: () => void; hidden?: boolean; disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="rcs-btn"
      aria-label={label ?? title}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      disabled={disabled}
      style={hidden ? { opacity: 0 } : undefined}
      onClick={onClick}
    >
      {symbol ? <Sym name={symbol} size={15} weight={2} /> : title}
    </button>
  );
}

/// One tile: solid, outlined or faint, in the frame's ink, so the three differ by form and not by colour alone.
function Tile({ style }: { style: TileRun['style'] }) {
  return <span className={`rcs-tile rcs-tile-${style}`} aria-hidden="true" />;
}

/// The tiles of one frame, with a legend that prints every count (TileGrid). Tiles land staggered; Reduce Motion
/// shows every tile at once.
function TileGrid({ frame, k }: { frame: RecapFrame; k: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce);
  useLayoutEffect(() => {
    if (reduce) { setShown(true); return; }
    setShown(false);
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    return () => cancelAnimationFrame(raf);
  }, [k, reduce]);
  if (!drawsTiles(frame)) return null;
  const styles = frame.tiles.flatMap((t) => Array<typeof t.style>(Math.max(0, t.count)).fill(t.style));
  return (
    <div className="rcs-tiles" role="img" aria-label={tileSummary(frame)}>
      <div className="rcs-grid" aria-hidden="true" style={{ width: tileGridWidth(frame), gridTemplateColumns: `repeat(${tileColumns(frame)}, 1fr)` }}>
        {styles.map((s, i) => (
          <span
            key={i}
            className="rcs-cell"
            style={{
              opacity: shown ? 1 : 0,
              transform: shown ? 'scale(1)' : 'scale(0.86)',
              transition: reduce ? 'none' : `opacity ${MOTION.tile}, transform ${MOTION.tile}`,
              transitionDelay: reduce || !shown ? '0ms' : `${i * TILE_STAGGER_MS}ms`,
            }}
          >
            <Tile style={s} />
          </span>
        ))}
      </div>
      <div className="rcs-legend">
        {frame.tiles.filter((t) => t.count > 0).map((t) => (
          <span key={t.label} className="rcs-legend-item"><Tile style={t.style} />{t.count} {t.label}</span>
        ))}
      </div>
    </div>
  );
}

export function StoryView({ recap, onClose }: { recap: Recap; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [width, setWidth] = useState(0);
  const keyRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const count = recap.frames.length;
  const frame = recap.frames[Math.min(index, count - 1)];
  const isLast = index >= count - 1;
  const stacked = width > 0 && width < FRAME_STACK;

  // onAppear: the key target takes focus, so only a button that itself has focus draws a ring.
  useEffect(() => { keyRef.current?.focus(); }, []);
  // onGeometryChange: the frame's width drives the stacked layout.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const next = () => { if (isLast) { onClose(); return; } setIndex((i) => Math.min(i + 1, count - 1)); setCopied(false); };
  const back = () => { if (index === 0) return; setIndex((i) => Math.max(i - 1, 0)); setCopied(false); };
  const copy = () => { void copyRecap(recap).catch(() => {}); setCopied(true); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
  };

  const paragraph = shownParagraph(frame, false);
  const words = (
    <div className="rcs-words">
      <Tempo pose={frame.pose} size={92} level={frame.level} />
      <h2 className={stacked ? 'rcs-head rcs-head-compact' : 'rcs-head'}>{frame.headline}</h2>
      {paragraph && <p className="rcs-para">{paragraph}</p>}
    </div>
  );

  // Words and tiles share the width 1.25 to 1, as the design's frame does.
  const inner = Math.max(0, width - 64 - 32);
  const wordsWidth = (inner * WORDS_SHARE) / (WORDS_SHARE + 1);

  return (
    <div
      ref={keyRef}
      className="rcs"
      role="dialog"
      aria-label={`${recap.name}, frame ${index + 1} of ${count}`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div
        ref={frameRef}
        className="rcs-frame"
        style={{ background: frame.deep.bg, color: frame.deep.ink, transition: `background-color ${MOTION.world}, color ${MOTION.world}` }}
        data-deep={frame.deep.name}
        data-night={frame.deep.night || undefined}
      >
        <div className="rcs-bars" aria-hidden="true">
          {recap.frames.map((_, i) => <i key={i} style={{ opacity: i <= index ? 1 : 0.25 }} />)}
        </div>
        <div className="rcs-top">
          <span className="rcs-caption">{frame.caption}</span>
          <StoryButton symbol="xmark" label="Close recap" onClick={onClose} />
        </div>
        {stacked ? (
          <div className="rcs-mid rcs-mid-stacked">
            {words}
            <TileGrid frame={frame} k={index} />
          </div>
        ) : (
          <div className="rcs-mid">
            <div style={{ width: width ? wordsWidth : undefined, maxWidth: '100%' }}>{words}</div>
            <div className="rcs-tileside" style={{ maxWidth: width ? Math.max(0, inner - wordsWidth) : undefined }}>
              <TileGrid frame={frame} k={index} />
            </div>
          </div>
        )}
        <div className="rcs-foot">
          <StoryButton title={copied ? 'Copied' : 'Copy as text'} onClick={copy} />
          <span className="rcs-nav">
            <StoryButton title="Back" onClick={back} hidden={index === 0} disabled={index === 0} />
            <StoryButton title={isLast ? 'Done' : 'Next'} onClick={next} />
          </span>
        </div>
      </div>
    </div>
  );
}
