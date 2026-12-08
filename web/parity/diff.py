"""Pixel diff of rebuilt components against the original app's snapshot suite.
Both are 1x. The original is a component on a canvas margin; we find the component box (pixels that differ from the
corner colour), paste our render at that box's top-left on the same canvas colour, and compare over the original canvas.
Columns: size of the original box vs ours, mean absolute channel difference (0 to 255), and the share of pixels whose
largest channel difference is within 24 ("close"). Different fonts (Inter/Nunito vs SF) cap what any score can reach."""
import json, os, sys
import numpy as np
from PIL import Image
SUITE = os.path.expanduser(sys.argv[1])
keys = json.load(open(sys.argv[2]))
rows = []
for k in keys:
    kind, name = k.split('/')
    for th in ['light', 'dark']:
        import re
        sname = {'today': name if re.search(r'-(680|900|compact|full)$', name) else f'{name}-900'}.get(kind, name)
        if kind == 'first-run':
            sname = {'1':'1-welcome','2':'2-your-data','3':'3-github','4':'4-claude-code','5':'5-history','6':'6-permissions'}[name[0]]
        if kind == 'recap' and name != 'hub': sname = f'weekly-frame-0{name[-1]}'
        sdir = kind
        if kind in ('log', 'inbox'): sdir, sname = 'log-inbox', f'{kind}-{name}'
        orig_p = f'{SUITE}/{sdir}/{sname}-{th}@1x.png'
        mine_p = f'out/{k.replace("/", "__")}-{th}.png'
        if not (os.path.exists(orig_p) and os.path.exists(mine_p)): rows.append((k, th, 'missing', '', '', '')); continue
        o = np.array(Image.open(orig_p).convert('RGB')).astype(int); m = Image.open(mine_p).convert('RGB')
        bg = o[0, 0]
        diff = np.abs(o - bg).max(axis=2) > 8
        ys, xs = np.where(diff)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        canvas = np.empty_like(o); canvas[:] = bg
        mm = np.array(m).astype(int)
        h = min(mm.shape[0], o.shape[0] - y0); w = min(mm.shape[1], o.shape[1] - x0)
        canvas[y0:y0 + h, x0:x0 + w] = mm[:h, :w]
        d = np.abs(o - canvas).max(axis=2)
        mad = np.abs(o - canvas).mean()
        close = (d <= 24).mean() * 100
        rows.append((k, th, f'{x1-x0}x{y1-y0}', f'{m.size[0]}x{m.size[1]}', f'{mad:.2f}', f'{close:.1f}'))
        Image.fromarray(np.hstack([o, canvas, np.repeat(np.minimum(255, d * 4)[:, :, None], 3, axis=2)]).astype('uint8')).save(f'out/{k.replace("/", "__")}-{th}-diff.png')
print('component | theme | original box | our box | mean abs diff | % pixels close')
for r in rows: print(' | '.join(str(x) for x in r))
ok = [float(r[5]) for r in rows if r[5] != '']
print(f'\nmean of "% close" over {len(ok)} comparisons: {sum(ok)/len(ok):.1f}')
