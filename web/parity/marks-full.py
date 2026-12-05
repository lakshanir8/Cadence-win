"""Whole-chip comparison (34x26) of marks against the suite, no box alignment. Also writes side-by-side sheets.
Usage: python3 marks-full.py <suite> keys-marks.json"""
import json, sys, os
import numpy as np
from PIL import Image
S = os.path.expanduser(sys.argv[1]); keys = json.load(open(sys.argv[2])); os.makedirs('out/marks-sbs', exist_ok=True)
rows = []; sheets = {'light': [], 'dark': []}
for k in keys:
    n = k.split('/')[1]
    for th in ['light', 'dark']:
        o = Image.open(f'{S}/marks/{n}-{th}@1x.png').convert('RGB'); m = Image.open(f'out/marks-full/marks__{n}-{th}.png').convert('RGB')
        a, b = np.array(o).astype(int), np.array(m).astype(int)
        d = np.abs(a - b).max(axis=2)
        rows.append((k, th, f'{o.size[0]}x{o.size[1]}', f'{m.size[0]}x{m.size[1]}', np.abs(a - b).mean(), (d <= 24).mean() * 100, (d <= 8).mean() * 100))
        z = lambda im: im.resize((im.size[0] * 6, im.size[1] * 6), Image.NEAREST)
        w = Image.new('RGB', (34 * 6 * 2 + 12, 26 * 6), (128, 128, 128)); w.paste(z(m), (0, 0)); w.paste(z(o), (34 * 6 + 12, 0)); sheets[th].append((n, w))
print('component | theme | original | ours | mean abs diff | % close(<=24) | % within 8')
for r in rows: print(f'{r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]:.2f} | {r[5]:.1f} | {r[6]:.1f}')
print(f'\nmean over {len(rows)}: abs diff {np.mean([r[4] for r in rows]):.2f}, close {np.mean([r[5] for r in rows]):.1f}, within8 {np.mean([r[6] for r in rows]):.1f}')
for th, items in sheets.items():  # 4 columns x 6 rows of (ours | original)
    from PIL import ImageDraw
    cw, ch = items[0][1].size; pad = 6; lab = 12
    sh = Image.new('RGB', (4 * (cw + pad) + pad, 6 * (ch + lab + pad) + pad), (255, 255, 255) if th == 'light' else (20, 20, 24))
    dr = ImageDraw.Draw(sh)
    for i, (n, w) in enumerate(items):
        x = pad + (i % 4) * (cw + pad); y = pad + (i // 4) * (ch + lab + pad)
        dr.text((x, y), n, fill=(0, 0, 0) if th == 'light' else (230, 230, 230)); sh.paste(w, (x, y + lab))
    sh.save(f'out/marks-sbs/marks-{th}-ours-left-original-right.png')
