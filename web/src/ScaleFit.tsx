// Fits a fixed-width specimen to the available width on phones (CSS zoom, layout-aware). Desktop: untouched.
import { useEffect, useRef, useState, type ReactNode } from 'react';
export function useNarrow(limit = 820) {
  const [n, setN] = useState(typeof window !== 'undefined' && window.innerWidth < limit);
  useEffect(() => { const f = () => setN(window.innerWidth < limit); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [limit]);
  return n;
}
export function ScaleFit({ width, children }: { width: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(1);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => setS(Math.min(1, (el.clientWidth || width) / width));
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, [width]);
  return <div ref={ref} style={{ width: '100%', overflow: 'hidden' }}><div style={{ width, zoom: s }}>{children}</div></div>;
}
