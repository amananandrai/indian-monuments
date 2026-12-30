import { rng } from '../helpers.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, grass } from '../real/ground.js';

// The Lingaraja's setting, kept plain: the paved court inside its laterite wall, a few trees in it, a road
// before the gate, and woods beyond. The old town and the great tank, Bindusagar, are left out.
export const SITE = { land: '#6d6a4c' };
const C0 = [0, -9];
export async function addDetails(g, { low, court: { x: X, z0, z1 }, spots }) {
  const r = (x, c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a - C0[0], b - C0[1], w, d); };
  const plan = (x) => { r(x, '#0000ff', -X, z0, X * 2, z1 - z0); r(x, '#ff0000', -X - 12, z0 - 14, X * 2 + 24, 9); r(x, '#ff0000', -X - 12, z1 + 5, X * 2 + 24, 9); for (const s of [-1, 1]) r(x, '#ff0000', s > 0 ? X + 4 : -X - 13, z0 - 14, 9, z1 - z0 + 28); r(x, '#ff0000', -6, z1, 12, 60); };
  const Rn = rng(6), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 135, centre: C0, plan, res: 1024, lush: 0.6, stone: '#a4b2ba', soilTint: '#e8d3b8' })]); g.add(gr.mesh); if (!low) g.add(grass(gr, { h: 0.08 }));
  const T = [[], [], []], L = []; let n = 0;
  for (let i = 0; i < 900 && n < (low ? 3 : 13); i++) { const x = (Rn() - 0.5) * 2 * (X - 6), z = z0 + 6 + Rn() * (z1 - z0 - 12); if (Math.abs(x) < 24 || x > 10 && z > -60 && z < 52 || L.some(([a, b]) => Math.hypot(a - x, b - z) < 22) || spots.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + 1.6)) continue; L.push([x, z]); T[n++ % 3].push([x, z, 7 + Rn() * 3]); }
  for (let i = 0; i < 600 && n < (low ? 9 : 40); i++) { const x = C0[0] + (Rn() - 0.5) * 262, z = C0[1] + (Rn() - 0.5) * 262; if (Math.abs(x) < X + 17 && z > z0 - 18 && z < z1 + 18 || Math.abs(x) < 12 && z > 0 || L.some(([a, b]) => Math.hypot(a - x, b - z) < 13)) continue; L.push([x, z]); T[n++ % 3].push([x, z, 9 + Rn() * 5]); }
  T.forEach((l, i) => l.length && g.add(plant(kit, ['neem', 'cashew', 'neem2'][i], l, { seed: 3 + i }))); g.add(plant(kit, 'palm', Array.from({ length: low ? 3 : 14 }, (_, i) => [-120 + i * 18 + Rn() * 8, z0 - 20 - Rn() * 14, 12 + Rn() * 5]), { seed: 5 }));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 450 : 1300); i++) { const a = Rn() * 6.28, d = 150 + 900 * Math.pow(Rn(), 1.4); far.push([C0[0] + Math.sin(a) * d, C0[1] + Math.cos(a) * d, 8 + Rn() * 7, Rn() < 0.3 ? 'palm' : Rn() < 0.6 ? 'neem' : 'cashew']); } g.add(farWoods(renderer, kit, far)); };
}
