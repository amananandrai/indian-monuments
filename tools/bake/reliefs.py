# Turns the depths drawn by bake-reliefs.mjs into maps: red and green the normal's x and y, blue the
# height. The sharp little solids are melted together and worn, as eight centuries of sea wind have
# done to Konark's khondalite: blurred, chipped with noise, and blurred again where they stand proudest.
import sys, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom
src, dst = sys.argv[1], 'assets/real'
rng = np.random.default_rng(7)
def noise(h, w, cell, wrap):
    n = rng.standard_normal((max(2, h // cell), max(2, w // cell)))
    n = np.pad(n, 2, mode='wrap'); z = zoom(n, cell, order=3)
    return z[2*cell:2*cell+h, 2*cell:2*cell+w]
def finish(d, dmax, mode, out_w, out_h, slope, worn_by=1.0):
    d = dmax * (1 - np.exp(-d / dmax)) * 1.25
    m = ('nearest', mode)
    d = G(d, 1.5, mode=m)
    worn = G(d, 5, mode=m); peak = np.clip((d - worn) / 0.02, 0, 1)
    d = d * (1 - 0.3 * peak) + worn * 0.3 * peak
    H, W = d.shape
    wear = np.clip(0.5 + 0.5 * noise(H, W, 128, True), 0, 1)
    d = d * (1 - 0.22 * worn_by * (1 - wear)) + worn_by * (0.0009 * noise(H, W, 16, True) + 0.0004 * noise(H, W, 8, True)) - 0.012 * worn_by * np.clip(noise(H, W, 32, True) - 1.4, 0, 1)
    k = H // out_h; d = d.reshape(out_h, k, out_w, k).mean((1, 3))
    gx = (np.roll(d, -1, 1) - np.roll(d, 1, 1)) * out_h / 2 * slope
    gy = np.gradient(d, axis=0) * out_h * slope
    n = np.stack([-gx, -gy, np.ones_like(d)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    h = np.clip((d - d.min()) / (np.percentile(d, 99.7) - d.min()), 0, 1)
    img = np.stack([n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, h], -1)
    return img, d
if __name__ == '__main__':
    names = json.load(open(f'{src}/names.json'))
    rows = []
    for n in names:
        a = np.fromfile(f'{src}/{n}.f32', np.float32).reshape(1024, 2048)
        rows.append(finish(a, 0.16, 'wrap', 1024, 512, 1.0)[0])
    strip = np.concatenate(rows, 0)   # row 0 is the bottom of each tile
    Image.fromarray((strip * 255 + 0.5).astype(np.uint8)).save(f'{dst}/reliefs.webp', quality=88, method=6)
    json.dump(names, open(f'{src}/order.json', 'w'))
    w = np.fromfile(f'{src}/wheel.f32', np.float32).reshape(2048, 2048)
    img, d = finish(w, 0.36, 'nearest', 1024, 1024, 0.5)
    Image.fromarray((img * 255 + 0.5).astype(np.uint8)).save(f'{dst}/wheel.webp', quality=90, method=6)
    # The wheel's heights at 256 square, 0 to 0.36 of its radius in a byte: the mesh is raised from these.
    hh = d.reshape(256, 4, 256, 4).mean((1, 3))
    Image.fromarray((np.clip(hh / 0.36, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{dst}/wheel-height.png')
    # A lit preview.
    L = np.array([-0.5, 0.6, 0.62]); 
    def lit(i):
        nx, ny = i[..., 0]*2-1, i[..., 1]*2-1; nz = np.sqrt(np.clip(1-nx*nx-ny*ny, 0, 1)); return np.clip(nx*L[0]+ny*L[1]+nz*L[2], 0, 1)*(0.45+0.55*i[...,2])
    pv = np.concatenate([np.concatenate([lit(rows[2*k])[::-1], lit(rows[2*k+1])[::-1]], 1) for k in range(4)], 0)
    Image.fromarray((pv * 255).astype(np.uint8)).resize((1400, 1400 * pv.shape[0] // pv.shape[1])).save(f'{src}/preview.png')
    Image.fromarray((lit(img)[::-1] * 255).astype(np.uint8)).save(f'{src}/wheel.png')
