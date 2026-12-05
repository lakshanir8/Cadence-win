# Pixel-diff parity harness
Renders each web component alone via `?parity=<kind>/<name>&theme=` and compares it with the original
Cadence snapshot suite (docs/snapshots/suite). Reports mean abs channel diff and % pixels within 24/255.
Run: serve `dist/`, then `BASE=http://localhost:8766 node shoot.mjs keys.json && python3 diff.py <suite> keys.json`.
Note: "% close" is inflated by flat backgrounds; SF vs bundled fonts cap any score.
