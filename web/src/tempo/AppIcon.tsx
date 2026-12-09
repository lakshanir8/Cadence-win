// The app's face: Tempo at icon size on the brand tile. New, not wired.
import { Tempo } from './Tempo';
import './tempo-appicon.css';
export function TempoAppIcon({ size = 64 }: { size?: number }) {
  return <div className="tempo-appicon" style={{ width: size, height: size, borderRadius: size * 0.225 }}><Tempo pose="walk" size={Math.round(size * 0.8)} /></div>;
}
