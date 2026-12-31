import { sheet, surface, mat, rng } from '../helpers.js';
import { Masonry } from '../real/masonry.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, grass } from '../real/ground.js';

// Dwarkadhish's setting, kept plain: the paved bank below the terrace with its steps into the Gomti, and dry
// coastal ground with a few trees. The town is left out.
export const SITE = { land: '#8a7d5c' };
const C0 = [-8, 2];
export async function addDetails(g, { low, X, Z0, Z1, GZ, S }) {
  const r = (x, c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a - C0[0], b - C0[1], w, d); };
  const plan = (x) => { r(x, '#0000ff', X, -110, 32, 224); r(x, '#ff0000', -X - 22, Z0 - 10, 9, Z1 - Z0 + 20); r(x, '#ff0000', -X - 60, GZ - 4, 46, 8); r(x, '#ff0000', -X - 22, Z0 - 14, X * 2 + 24, 8); r(x, '#ff0000', -X - 22, Z1 + 6, X * 2 + 24, 8); r(x, '#00ff00', -110, -110, 78, 224); };
  const Rn = rng(9), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 112, centre: C0, plan, res: 1024, lush: 0.35, stone: '#c2c4bc', soilTint: '#e6d5b6' })]); g.add(gr.mesh); if (!low) g.add(grass(gr, { h: 0.08 }));
  // The Gomti, here a tidal creek, and the last steps of the bank.
  const river = surface(mat('#46605c', 0.12, 0, { envMapIntensity: 0.9 }), 'water'); river.userData.wave = [5, 0.5, 0.03]; const a = X + 31; g.add(sheet(170, 2600, river, a + 85, 0.16, 0));
  { const b = new Masonry(0.03); for (let i = 0; i < 4; i++) b.at(0, 0, 0).block(0.6, 0.62 - i * 0.14, 220, a - 1.5 + i * 0.5, 0, 0); g.add(b.mesh(S.dwarka)); }
  const T = [[], []], L = []; let n = 0; for (let i = 0; i < 800 && n < (low ? 10 : 26); i++) { const x = C0[0] - 110 + Rn() * 138, z = C0[1] + (Rn() - 0.5) * 216; if (Math.abs(x) < X + 26 && z > Z0 - 18 && z < Z1 + 18 || Math.abs(z - GZ) < 9 && x < 0 || x > 20 || L.some(([p, q]) => Math.hypot(p - x, q - z) < 13)) continue; L.push([x, z]); T[n++ % 2].push([x, z, 6 + Rn() * 4]); }
  T.forEach((l, i) => l.length && g.add(plant(kit, ['neem', 'neem2'][i], l, { seed: 3 + i }))); g.add(plant(kit, 'palm', Array.from({ length: low ? 4 : 11 }, (_, i) => [-86 + i * 9 + Rn() * 5, Z0 - 24 - Rn() * 22, 9 + Rn() * 5]), { seed: 5 }));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 300 : 800); i++) { const q = Rn() * 6.28, d = 130 + 800 * Math.pow(Rn(), 1.3), x = C0[0] + Math.sin(q) * d, z = C0[1] + Math.cos(q) * d; if (x > 34 && x < a + 190) continue; far.push([x, z, 5 + Rn() * 6, Rn() < 0.35 ? 'palm' : 'neem']); } g.add(farWoods(renderer, kit, far)); };
}
