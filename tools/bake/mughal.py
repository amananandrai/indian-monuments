import sys, json, runpy, numpy as np
from PIL import Image
src = sys.argv[1]
R = runpy.run_path('tools/bake/reliefs.py', run_name='lib')
names = json.load(open(f'{src}/names.json')); rows = []
for n in names:
    a = np.fromfile(f'{src}/{n}.f32', np.float32).reshape(1024, 2048)
    rows.append(R['finish'](a, 0.14, 'wrap', 1024, 512, 1.0, worn_by=0.25)[0])
Image.fromarray((np.concatenate(rows, 0) * 255 + 0.5).astype(np.uint8)).save('assets/real/mughal-reliefs.webp', quality=88, method=6)
b = json.load(open(f'{src}/bands.json'))
strip = np.concatenate([np.array(Image.open(f'{src}/band-{n}.png').convert('RGBA'))[::-1] for n in b], 0)
Image.fromarray(strip).save('assets/real/mughal-inlay.webp', quality=88, method=6)
for f in ['spandrel', 'spandrel-white', 'inscription']:
    Image.open(f'{src}/{f}.png').convert('RGBA').save(f'assets/real/{f}.webp', quality=86, method=6)
print(names, b)
