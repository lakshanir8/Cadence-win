// Token tables copied from the original (Sources/CadenceUI/Tokens/*.swift), light then dark.
export type Tok = { name: string; role: string; light: string; dark: string };
export const COLOURS: Tok[] = [
  { name: 'canvas', role: 'Window', light: '#F2F1F7', dark: '#100E17' },
  { name: 'card', role: 'Cards', light: '#FFFFFF', dark: '#1C1926' },
  { name: 'track', role: 'Tracks, empty states, quiet controls', light: '#EEEDF3', dark: '#2B2738' },
  { name: 'ink', role: 'Text', light: '#121116', dark: '#F7F5FB' },
  { name: 'ink-2', role: 'Secondary text', light: '#5B5965', dark: '#B6B3C3' },
  { name: 'ink-3', role: 'Labels', light: '#666470', dark: '#9794A5' },
  { name: 'line', role: 'Rules', light: '#0000000F', dark: '#FFFFFF12' },
  { name: 'brand', role: 'Charts about you', light: '#C4421B', dark: '#FF7A4D' },
  { name: 'on-brand', role: 'Text on brand', light: '#FFFFFF', dark: '#2A0E04' },
  { name: 'focus', role: 'Focus ring', light: '#2E6BFF', dark: '#8CB2FF' },
  { name: 'good', role: 'Success text', light: '#0A6F47', dark: '#3EDD9F' },
  { name: 'warn', role: 'A stop in a failure card', light: '#A93206', dark: '#FF8C5A' },
  { name: 'panel', role: 'Glass under Reduce Transparency', light: '#F4F4F6DE', dark: '#232327E0' },
  { name: 'f-delivery', role: 'Delivery', light: '#22C98A', dark: '#2CC98E' },
  { name: 'f-review', role: 'Review', light: '#5B93FF', dark: '#6E9EF7' },
  { name: 'f-initiative', role: 'Initiative', light: '#FF8438', dark: '#F58A47' },
  { name: 'f-ownership', role: 'Ownership', light: '#FFBE16', dark: '#EDB62B' },
  { name: 'f-leadership', role: 'Leadership', light: '#FF5FA2', dark: '#F26CA5' },
  { name: 'f-ai', role: 'AI', light: '#8A66FF', dark: '#9377F2' },
];
// bg, a, b, ink. A night world (ink #FFFFFF) keeps its colours in dark; a light world is mixed 16% toward black.
export const WORLDS: { name: string; use: string; bg: string; a: string; b: string; ink: string }[] = [
  { name: 'lilac', use: 'First run, first sync, still learning', bg: '#D9CCFF', a: '#C3B0FB', b: '#AE97F2', ink: '#1A1033' },
  { name: 'butter', use: 'Morning, planned', bg: '#FFD95A', a: '#F7BD1F', b: '#EBA80B', ink: '#1E1600' },
  { name: 'coral', use: 'In rhythm, more than usual', bg: '#FF9A6B', a: '#FF8250', b: '#F56C38', ink: '#25100A' },
  { name: 'sage', use: 'Fewer than usual, weekend', bg: '#BFE3CF', a: '#A0D2B7', b: '#86C2A1', ink: '#0B2418' },
  { name: 'mint', use: 'Plan settled', bg: '#7FDDB1', a: '#5FCD99', b: '#45BC84', ink: '#04241A' },
  { name: 'rose', use: 'Wrap-up due', bg: '#FFB3A8', a: '#FF978A', b: '#F5806F', ink: '#2A0D08' },
  { name: 'forest', use: 'Sealed', bg: '#0F3F3A', a: '#1C6459', b: '#26796C', ink: '#FFFFFF' },
  { name: 'plum', use: 'Yesterday open, closed unsealed', bg: '#4B2A66', a: '#62397F', b: '#75478F', ink: '#FFFFFF' },
  { name: 'teal', use: 'On call', bg: '#0F5F6B', a: '#177585', b: '#1F8797', ink: '#FFFFFF' },
  { name: 'sky', use: 'Leave, sick, holiday', bg: '#A9D3F5', a: '#90C3EE', b: '#7AB4E6', ink: '#06202F' },
  { name: 'stone', use: 'Paused, a source behind, nothing logged', bg: '#D6D7DE', a: '#C3C5CE', b: '#B1B3BE', ink: '#16171C' },
  { name: 'ink', use: 'Store problem', bg: '#26262E', a: '#35353F', b: '#43434E', ink: '#FFFFFF' },
];
export const darken = (hex: string) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - 0.16)).toString(16).padStart(2, '0').toUpperCase()).join('');

export type TypeTok = { name: string; face: 'text' | 'round' | 'mono'; size: number; lh: number; weight: number; track: number; sample: string };
export const TYPES: TypeTok[] = [
  { name: 'numeral, large', face: 'round', size: 58, lh: 60, weight: 900, track: -0.03, sample: '84%' },
  { name: 'numeral', face: 'round', size: 44, lh: 48, weight: 800, track: -0.025, sample: '3 of 5' },
  { name: 'numeral unit', face: 'round', size: 22, lh: 28, weight: 800, track: -0.01, sample: 'PRs' },
  { name: 'answer', face: 'round', size: 38, lh: 44, weight: 900, track: -0.03, sample: 'Right in your rhythm.' },
  { name: 'section', face: 'round', size: 28, lh: 32, weight: 900, track: -0.025, sample: 'Steady month' },
  { name: 'claim', face: 'round', size: 22, lh: 28, weight: 800, track: -0.018, sample: 'PRs merged, and more than a quarter were your own idea.' },
  { name: 'sentence', face: 'text', size: 15, lh: 20, weight: 500, track: 0, sample: 'You have merged' },
  { name: 'body', face: 'text', size: 14, lh: 20, weight: 400, track: 0, sample: 'Ship retry budget for capture path' },
  { name: 'comparison', face: 'text', size: 12, lh: 16, weight: 400, track: 0, sample: 'Usually 1 or 2 a day' },
  { name: 'label, floor', face: 'text', size: 11, lh: 16, weight: 600, track: 0.05, sample: 'Delivery' },
  { name: 'figure', face: 'mono', size: 12, lh: 16, weight: 500, track: 0, sample: 'ACME-482913 \u00B7 10:02' },
];
export const FACE_NAME = { text: 'SF Pro', round: 'SF Pro Rounded', mono: 'Geist Mono' } as const;

export const FAMILIES: { name: string; color: string; kinds: { kind: string; syms: string[] }[] }[] = [
  { name: 'Delivery', color: 'f-delivery', kinds: [
    { kind: 'pr.opened', syms: ['arrow.triangle.pull'] }, { kind: 'pr.merged', syms: ['arrow.triangle.merge'] },
    { kind: 'shipped', syms: ['shippingbox'] }, { kind: 'work.done', syms: ['checkmark.circle'] }] },
  { name: 'Review', color: 'f-review', kinds: [{ kind: 'review.given', syms: ['checkmark.bubble'] }, { kind: 'doc.reviewed', syms: ['eye'] }] },
  { name: 'Initiative', color: 'f-initiative', kinds: [{ kind: 'initiative.started', syms: ['flag'] }, { kind: 'initiative.progress', syms: ['flag'] }] },
  { name: 'Ownership', color: 'f-ownership', kinds: [{ kind: 'incident.handled', syms: ['bolt.horizontal'] }, { kind: 'oncall.shift', syms: ['antenna.radiowaves.left.and.right'] }] },
  { name: 'Leadership', color: 'f-leadership', kinds: [
    { kind: 'discussion.raised', syms: ['bubble.left.and.text.bubble.right'] }, { kind: 'decision.challenged', syms: ['exclamationmark.bubble'] },
    { kind: 'meeting.led', syms: ['person.wave.2'] }, { kind: 'mentoring', syms: ['person.line.dotted.person'] }, { kind: 'doc.written', syms: ['doc.text'] }] },
  { name: 'AI', color: 'f-ai', kinds: [{ kind: 'genai.session', syms: ['terminal'] }, { kind: 'genai.usage', syms: ['terminal'] }] },
  { name: 'Presence and notes', color: 'ink', kinds: [
    { kind: 'presence.span', syms: ['sunrise', 'sunset'] }, { kind: 'meeting.attended', syms: ['person.2'] }, { kind: 'note', syms: ['text.alignleft'] }] },
];
export const SPACING = [2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48];
export const RADII = [24, 16, 12, 8];
export const MOTION: [string, number, boolean][] = [
  ['press', 0.12, false], ['open', 0.18, false], ['world', 0.45, false], ['tick', 0.22, true], ['entry', 0.42, true], ['sweep', 1.4, false],
  ['recap tile', 0.36, true], ['mark rise', 0.3, false], ['mark seal', 0.6, false], ['breath', 1.6, false], ['bubbles', 1.6, false],
];
export const EASE = { x1: 0.22, y1: 0.61, x2: 0.36, y2: 1 };
