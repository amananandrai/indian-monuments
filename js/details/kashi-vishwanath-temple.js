import { rng } from '../helpers.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, grass } from '../real/ground.js';

// Kashi Vishwanath's setting, kept plain: the paved court and the paved square round its gallery, turf and
// trees beyond. The old city, the new corridor and the ghats of the Ganga are left out.
export const SITE = { land: '#6f7049' };
export async function addDetails(g, { low, X, Z }) {
  const r = (x, c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a, b, w, d); };
  const plan = (x) => { r(x, '#0000ff', -X - 13, -Z - 13, X * 2 + 26, Z * 2 + 26); r(x, '#0000ff', -4, Z, 8, 60); };
  const Rn = rng(12), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 80, plan, res: 1024, lush: 0.85, stone: '#b4b8b4', soilTint: '#dcc6a8' })]); g.add(gr.mesh); if (!low) g.add(grass(gr, { h: 0.09 }));
  const T = [[], [], []], L = []; let n = 0; for (let i = 0; i < 800 && n < (low ? 12 : 32); i++) { const x = (Rn() - 0.5) * 156, z = (Rn() - 0.5) * 156; if (Math.abs(x) < X + 17 && Math.abs(z) < Z + 17 || Math.abs(x) < 12 && z > 0 || x > 10 && z > 20 && x < 60 || L.some(([a, b]) => Math.hypot(a - x, b - z) < 10)) continue; L.push([x, z]); T[n++ % 3].push([x, z, 7 + Rn() * 5]); }
  T.forEach((l, i) => l.length && g.add(plant(kit, ['neem', 'cashew', 'neem2'][i], l, { seed: 5 + i })));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 420 : 1100); i++) { const a = Rn() * 6.28, d = 90 + 700 * Math.pow(Rn(), 1.4); far.push([Math.sin(a) * d, Math.cos(a) * d, 7 + Rn() * 7, Rn() < 0.6 ? 'neem' : 'cashew']); } g.add(farWoods(renderer, kit, far)); };
}
