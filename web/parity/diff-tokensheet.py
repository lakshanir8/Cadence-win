"""Token sheet vs docs/snapshots/token-sheet-{light,dark}.png (2x, 2360x3322), averaged down to 1x with a box filter.
Not in the suite folder, so diff.py cannot read it. Usage: python3 diff-tokensheet.py <upstream>/docs/snapshots
Writes out/tokensheet__sheet-<theme>-sbs.png (ours | original | diff x4) and prints size, mean abs diff, % close."""
import sys, os
import numpy as np
from PIL import Image
D = os.path.expanduser(sys.argv[1]); res = []
for th in ['light', 'dark']:
    o = Image.open(f'{D}/token-sheet-{th}.png').convert('RGB'); o = o.resize((o.size[0] // 2, o.size[1] // 2), Image.BOX)
    m = Image.open(f'out/tokensheet__sheet-{th}.png').convert('RGB')
    h = min(o.size[1], m.size[1]); w = min(o.size[0], m.size[0])
    a, b = np.array(o).astype(int)[:h, :w], np.array(m).astype(int)[:h, :w]
    d = np.abs(a - b).max(axis=2)
    print(f'tokensheet/sheet | {th} | original {o.size[0]}x{o.size[1]} | ours {m.size[0]}x{m.size[1]} | mean abs diff {np.abs(a-b).mean():.2f} | % close {(d<=24).mean()*100:.1f}')
    res.append((d <= 24).mean() * 100)
    Image.fromarray(np.hstack([b, a, np.repeat(np.minimum(255, d * 4)[:, :, None], 3, axis=2)]).astype('uint8')).save(f'out/tokensheet__sheet-{th}-sbs.png')
print(f'mean % close {sum(res)/len(res):.1f}')
