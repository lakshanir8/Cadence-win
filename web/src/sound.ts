// The original's six sounds (docs/SPEC.md 5.6), converted caf to mp3. Levels as in the app: Off, Subtle (0.35, default),
// Full (1.0). agent.logged is a separate switch, off until asked. Plays only from a user gesture (called in handlers).
export type Level = 'off' | 'subtle' | 'full';
export type SoundName = 'day.start' | 'capture.saved' | 'plan.committed' | 'ring.closed' | 'streak.milestone' | 'agent.logged';
const KEY = 'cadence-demo-sound';
type S = { level: Level; agent: boolean };
let s: S = { level: 'subtle', agent: false };
try { const r = localStorage.getItem(KEY); if (r) s = { ...s, ...JSON.parse(r) }; } catch { /* ignore */ }
const cache: Partial<Record<SoundName, HTMLAudioElement>> = {};
const base = (import.meta as any).env?.BASE_URL ?? './';
export const soundSettings = () => s;
export function setSound(next: Partial<S>) { s = { ...s, ...next }; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } }
export function play(name: SoundName) {
  if (s.level === 'off' || (name === 'agent.logged' && !s.agent)) return;
  try {
    const a = cache[name] ?? (cache[name] = new Audio(`${base}sounds/${name}.mp3`));
    a.volume = s.level === 'full' ? 1 : 0.35; a.currentTime = 0; void a.play().catch(() => {});
  } catch { /* silent */ }
}
