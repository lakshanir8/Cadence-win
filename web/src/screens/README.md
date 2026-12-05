# screens/ , the plug-in folder for new screens

Each new area lives in its own folder here: `screens/<area>/index.tsx`. App.tsx finds it by itself (import.meta.glob), so
a worker never edits App.tsx. Export:

```tsx
export const meta = { key: 'settings', label: 'Settings', title: 'Settings, eight panes' };
export default function Screen(): JSX.Element { ... }            // the tab page
// optional, for the pixel-diff harness: ?parity=<kind>/<name> renders parity(name) for kind === meta.key
export function parity(name: string): JSX.Element | null { ... }
```

Rules: own files only (this folder, plus extra files you add elsewhere under a new name). Do not edit App.tsx, main.tsx,
store.ts, sound.ts, tokens.css, mobile.css, tempo/Tempo.tsx, package.json or parity/keys.json. Put harness keys in
`web/parity/keys-<area>.json` (a JSON array like the others). Keep CSS in your own file, class names prefixed with your area.
