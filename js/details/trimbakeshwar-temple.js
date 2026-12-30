import { rng } from '../helpers.js';
import { heightField, rough, smooth } from '../parts/terrain.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, grass } from '../real/ground.js';

// Trimbakeshwar's setting, kept plain: the paved court, green fields and trees outside its wall, and to the
// south-west the flat-topped ridge of Brahmagiri, where the Godavari rises. The town is left out.
export const SITE = { land: '#6a7046' };
const C0 = [0, 8];
export async function addDetails(g, { low, X, Z0, Z1 }) {
  const r = (x, c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a - C0[0], b - C0[1], w, d); }, cz = (Z0 + Z1) / 2;
  const plan = (x) => { r(x, '#0000ff', -X, Z0, X * 2, Z1 - Z0); for (const s of [-1, 1]) { r(x, '#ff0000', s > 0 ? X + 3 : -X - 9, Z0 - 9, 6, Z1 - Z0 + 18); r(x, '#ff0000', -X - 9, s > 0 ? Z1 + 3 : Z0 - 9, X * 2 + 18, 6); } r(x, '#ff0000', X, cz - 4, 70, 8); };
  const Rn = rng(16), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 110, centre: C0, plan, res: 1024, lush: 0.95, stone: '#7a90a0', soilTint: '#c9b299' })]); g.add(gr.mesh); if (!low) g.add(grass(gr, { h: 0.09 }));
  // Brahmagiri: Deccan trap, worn into level cliffs over green slopes.
  g.add(heightField(2600, 1700, low ? 100 : 220, (x, z) => { const a = (x + 1000) / 620, b = (z + 780) / 300, e = Math.pow(Math.abs(a) ** 2.6 + Math.abs(b) ** 2.6, 1 / 2.6) + rough(x * 0.45, z * 0.45, 0.06, 0.5), k = smooth(1.5, 0.8, e) * 4, q = k - Math.floor(k), st = (Math.floor(k) + smooth(0.45, 1, q) * 0.85 + q * 0.15) / 4; return 205 * (0.5 * smooth(1.8, 0.8, e) + 0.5 * st) + rough(x * 0.5, z * 0.5, 9, 0.5) * smooth(1.8, 1.2, e) * smooth(0.5, 1.1, e) - 4; }, { cx: -1000, cz: -780, rock: ['#4d4a42', '#5b564b'], cover: '#5f7040', steep: 0.9, band: 26 }));
  const T = [[], [], []], L = []; let n = 0; for (let i = 0; i < 800 && n < (low ? 12 : 34); i++) { const x = C0[0] + (Rn() - 0.5) * 212, z = C0[1] + (Rn() - 0.5) * 212; if (Math.abs(x) < X + 12 && z > Z0 - 12 && z < Z1 + 12 || x > X && Math.abs(z - cz) < 10 || L.some(([a, b]) => Math.hypot(a - x, b - z) < 12)) continue; L.push([x, z]); T[n++ % 3].push([x, z, 8 + Rn() * 5]); }
  T.forEach((l, i) => l.length && g.add(plant(kit, ['neem', 'cashew', 'neem2'][i], l, { seed: 3 + i })));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 420 : 1100); i++) { const a = Rn() * 6.28, d = 122 + 800 * Math.pow(Rn(), 1.4), x = Math.sin(a) * d, z = C0[1] + Math.cos(a) * d; if (x < -40 && z < -190 || z < -220 && x < 160 || x < -330 && z < 60) continue; far.push([x, z, 7 + Rn() * 7, Rn() < 0.55 ? 'neem' : 'cashew']); } g.add(farWoods(renderer, kit, far)); };
}
