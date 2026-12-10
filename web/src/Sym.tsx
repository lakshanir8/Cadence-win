// Our own SVG redrawings of the Apple SF Symbols the original uses (Apple's licence forbids copying the glyph files).
// 24 pt grid, 1.7 stroke, round caps and joins, to match the regular weight of the originals. Not Apple artwork.
const P: Record<string, string> = {
  'checkmark': 'M5 12.6l4.6 4.6L19 7',
  'xmark': 'M6 6l12 12M18 6L6 18',
  'plus': 'M12 5v14M5 12h14',
  'magnifyingglass': 'M10.5 4.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5',
  'gearshape': 'M12 8.8a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM10.3 3.5h3.4l.5 2.3 1.5.9 2.2-.8 1.7 3-1.7 1.6v1.7l1.7 1.6-1.7 3-2.2-.8-1.5.9-.5 2.3h-3.4l-.5-2.3-1.5-.9-2.2.8-1.7-3 1.7-1.6v-1.7L4.9 9.6l1.7-3 2.2.8 1.5-.9z',
  'link': 'M10.2 13.8a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M13.8 10.2a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1',
  'tray': 'M3.5 13.5l2.6-8h11.8l2.6 8V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18zM3.5 13.5h5.2l1 2.5h4.6l1-2.5h5.2',
  'calendar': 'M7 5.5h10a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3zM4 10h16M8.5 3.5v4M15.5 3.5v4',
  'checkmark.circle': 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM8 12.3l3 3 5-6',
  'exclamationmark.triangle': 'M12 4l9 15.5H3zM12 10v4.3M12 17.2v.1',
  'arrow.up': 'M12 19V5M6 11l6-6 6 6',
  'arrow.down': 'M12 5v14M6 13l6 6 6-6',
  'sunrise': 'M3.5 18h17M7.5 18a4.5 4.5 0 0 1 9 0M12 4.5v4M10 6.5l2-2 2 2M5 11.5l1.5 1.5M19 11.5L17.5 13',
  'sunset': 'M3.5 18h17M7.5 18a4.5 4.5 0 0 1 9 0M12 8.5v-4M10 6.5l2 2 2-2M5 11.5l1.5 1.5M19 11.5L17.5 13',
  'arrow.triangle.pull': 'M6 8v8M6 3.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM6 15.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM18 15.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM18 15.8v-5a3 3 0 0 0-3-3h-3.5M14 4.8l-2.5 3 2.5 3',
  'arrow.triangle.merge': 'M6 8v8M6 3.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM6 15.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM18 10.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM6 8c0 4 3 5.5 9.8 5',
  'shippingbox': 'M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10',
  'checkmark.bubble': 'M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-5.5L8 20v-3.5H6A2.5 2.5 0 0 1 3.5 14V7A2.5 2.5 0 0 1 6 4.5zM8.5 10.5l2.5 2.5 4.5-5',
  'eye': 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  'flag': 'M6 21V4M6 5h12l-2.5 4 2.5 4H6',
  'bolt.horizontal': 'M3 12h5l2.5-6 3 12 2.5-6H21',
  'antenna.radiowaves.left.and.right': 'M12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM8.6 8.6a5 5 0 0 0 0 6.8M15.4 8.6a5 5 0 0 1 0 6.8M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8',
  'bubble.left.and.text.bubble.right': 'M4 4.5h8.5a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2H8.5L5.5 15.5V13H4a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2zM5 7.5h6M5 10h4M17 10h2.5a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-1.5v2.5L15 18.5h-2.5a2 2 0 0 1-2-2v-.5',
  'exclamationmark.bubble': 'M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-5.5L8 20v-3.5H6A2.5 2.5 0 0 1 3.5 14V7A2.5 2.5 0 0 1 6 4.5zM12 7.5v4M12 13.8v.1',
  'person.wave.2': 'M9 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM3.5 20c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6M17.2 8.2a4 4 0 0 1 0 5.6M19.7 5.7a7.5 7.5 0 0 1 0 10.6',
  'person.line.dotted.person': 'M6 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM18 14.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM8.4 10.4l7.2 3.2',
  'doc.text': 'M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5M8 12.5h8M8 16h6',
  'terminal': 'M6 4.5h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3zM7 10l3 2.5L7 15M12.5 15.5H17',
  'person.2': 'M9 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM3.5 19.5c0-3.5 2.5-6 5.5-6s5.5 2.5 5.5 6M16.5 6.5a2.5 2.5 0 1 1 0 5M17 13.6c2.2.4 3.5 2.4 3.5 5.4',
  'text.alignleft': 'M4 6h16M4 10h10M4 14h16M4 18h10',
};
export const SYMBOL_NAMES = Object.keys(P);
export function Sym({ name, size = 16, weight = 1.7, style }: { name: string; size?: number; weight?: number; style?: React.CSSProperties }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flex: 'none', ...style }}><path d={P[name]} /></svg>;
}
