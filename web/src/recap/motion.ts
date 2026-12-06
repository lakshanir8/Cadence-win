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

const EASE = 'cubic-bezier(.22,.61,.36,1)'; // CadenceMotion.ease
export const MOTION = {
  press: `0.12s ${EASE}`, // hover and press
  open: `0.18s ${EASE}`, // story overlay opens
  world: `0.45s ${EASE}`, // colour world change between frames
  // recap tile: spring response .36 damping .8, approximated with an overshooting bezier
  tile: '0.36s cubic-bezier(.34,1.3,.64,1)',
};
