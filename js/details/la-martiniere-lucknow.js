import { rng } from '../helpers.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, grass, slopes } from '../real/ground.js';

// La Martinière's setting, kept plain: lawns, the forecourt, the lake with the Lat, an avenue of palms in the
// garden behind, trees to the sides, and the flat country of the Gomti. The later school buildings are left out.
export const SITE = { land: '#71774c' };
export const LOW = -2.5, LAT = [0, 116, -2.7]; // the ground below the steps; the Lat: x, z, the height of its foot
const sm = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export function land(x, z) {
  const w = Math.max(0, Math.abs(x) - 44), y = LOW * sm(33.5 + Math.min(8, w * 0.6), 38.5 + Math.min(24, w * 1.4), z) - (w ? 0 : 0.5 * sm(33, 36, z) * sm(50, 46, z)), dx = Math.max(0, Math.abs(x) - 70), dz = Math.max(0, Math.abs(z - 122) - 28);
  return y - 1.5 * sm(6.5, 0, Math.hypot(dx, dz));
}
export async function addDetails(g, { low }) {
  const C0 = [0, 40], plan = (x) => { const r = (c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a - C0[0], b - C0[1], w, d); }, el = (c, a, b, p, q) => { x.fillStyle = c; x.beginPath(); x.ellipse(a - C0[0], b - C0[1], p, q, 0, 0, 7); x.fill(); };
    r('#0000ff', -44, 26, 88, 14); r('#0000ff', -21, -20, 42, 9); r('#ff0000', -48, 47, 96, 8); el('#ff0000', 0, 55, 40, 14); r('#ff0000', -3, 66, 6, 22); r('#ff0000', -3, -110, 6, 92); el('#ff0000', 0, -34, 27, 20); x.globalCompositeOperation = 'source-over'; el('#000000', 0, -34, 22, 15.5); r('#0000ff', -21, -20, 42, 9); x.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { el('#ff0000', s * 63, 13, 18, 18); x.globalCompositeOperation = 'source-over'; el('#000000', s * 63, 14, 14, 14); x.globalCompositeOperation = 'lighter'; } };
  const n = low ? 110 : 230, w = (u) => { const t = u * 2 - 1, a = Math.abs(t); return Math.sign(t) * (150 * a + 90 * a ** 3 + 4200 * a ** 9); };
  const Rn = rng(41), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 190, centre: C0, plan, res: 2048, lush: 0.75, stone: '#e2d3bd', soilTint: '#dcc3a2', geometry: slopes(n, n, (u, v) => [w(u), 60 + w(v)], land), rock: ['#6d5b45', '#7b6850', '#64533f'], bald: (x) => { x.fillRect(-190, 38 - C0[1], 380, 200); } })]); g.add(gr.mesh); if (!low) g.add(grass(gr, { h: 0.08 }));
  // The palm avenue, then trees where they do not hide the house.
  const P = []; for (const s of [-1, 1]) for (let i = 0; i < (low ? 4 : 8); i++) P.push([s * (13 + (i % 2) * 1.5), -62 - i * (low ? 13 : 6.5), 9 + Rn() * 2.5, 0]); for (const s of [-1, 1]) for (const z of [-22, -46]) P.push([s * 29, z, 9 + Rn() * 2, 0]); g.add(plant(kit, 'palm', P, { seed: 8 }));
  const T = [[], [], []], L = []; let k = 0; for (let i = 0; i < 1500 && k < (low ? 11 : 40); i++) { const x = (Rn() - 0.5) * 360, z = 40 + (Rn() - 0.5) * 360; if (Math.abs(x) < 40 && z < 0 && z > -140 && Math.abs(x) < 24 || Math.abs(x) < 128 && z > -26 && z < 86 || Math.abs(x) < 92 && z >= 86 || L.some(([a, b]) => Math.hypot(a - x, b - z) < 13)) continue; L.push([x, z]); T[k++ % 3].push([x, z, 9 + Rn() * 6, land(x, z)]); }
  T.forEach((l, i) => l.length && g.add(plant(kit, ['neem', 'cashew', 'neem2'][i], l, { seed: 4 + i })));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 700 : 2400); i++) { const a = Rn() * 6.28, d = 190 + 1300 * Math.pow(Rn(), 1.4), x = Math.sin(a) * d, z = 40 + Math.cos(a) * d; if (z > 150 && Math.abs(x) < 60 && z < 420) continue; far.push([x, z, 7 + Rn() * 8, Rn() < 0.12 ? 'palm' : Rn() < 0.5 ? 'neem' : 'cashew', land(x, z)]); } g.add(farWoods(renderer, kit, far)); };
}
