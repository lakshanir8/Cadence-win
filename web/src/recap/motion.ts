// Motion for the recap, from Sources/CadenceUI/Tokens/CadenceMotion.swift (SPEC 5.7).
// Reduce Motion removes every animation and keeps the end states.
import { useEffect, useState } from 'react';

export function useReducedMotion(): boolean {
  const [r, setR] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setR(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return r;
}

// Values live in tokens.css (--m-*, --ease, --spring) so every screen shares them.
export const MOTION = {
  press: 'var(--m-press) var(--ease)', // hover and press
  open: 'var(--m-open) var(--ease)', // story overlay opens
  world: 'var(--m-world) var(--ease)', // colour world change between frames
  tick: 'var(--spring-dur) var(--spring)', // task tick (spring)
  entry: 'var(--spring-dur) var(--spring)', // new entry appears (spring)
  sweep: 'var(--m-sweep) var(--ease)', // sealing sweep
  tile: 'var(--spring-dur) var(--spring)', // recap tiles (spring response .35, damping .8)
};
