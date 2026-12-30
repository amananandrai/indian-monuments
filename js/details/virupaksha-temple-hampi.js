import { rng } from '../helpers.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround } from '../real/ground.js';
import { boulderCountry } from '../real/southern.js';

// The Virupaksha temple's setting, kept plain: its paved courts and the head of the street, a few trees, and
// the bare granite of Hemakuta hill on the south. The bazaar and the hill's old shrines are left out.
export const SITE = { land: '#837458' };
const CZ = -60;
function plan(x) { const r = (c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a, b - CZ, w, d); }; r('#00a800', -210, -280, 420, 420); r('#0000ff', -31, -169, 62, 168); r('#0000ff', -17, 1, 34, 150); r('#ff0000', 33, -128, 12, 16); }

export async function addDetails(g, { S, low }) {
  const Rn = rng(17), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 210, centre: [0, CZ], plan, res: 1024, stone: '#d8d3c8', soilTint: '#ece4d6' })]); g.add(gr.mesh);
  const heaps = [[-150, -70, 62, 30], [-128, -160, 44, 20], [-160, 30, 46, 19], [-92, -112, 22, 9]], loose = [];
  for (let i = 0; i < (low ? 10 : 22); i++) { const a = i * 2.39996 + 1, d = 260 + 230 * Math.sqrt(i / 22), r = 24 + Rn() * 26 + d * 0.03; heaps.push([Math.sin(a) * d, CZ + Math.cos(a) * d * 1.1, r, r * (0.5 + Rn() * 0.45)]); }
  for (let i = 0; i < (low ? 40 : 130); i++) { const x = -46 - Rn() * 190, z = -230 + Rn() * 330; loose.push([x, z, 1 + Math.pow(Rn(), 3) * 7]); } for (let i = 0; i < 30; i++) { const x = 50 + Rn() * 170, z = -240 + Rn() * 330; if (Math.abs(z + 120) < 45 && x < 105) continue; loose.push([x, z, 1 + Rn() * 3]); }
  g.add(boulderCountry(S.hampi, heaps, loose, { low, seed: 9, each: 1.1 }));
  const T = [], Q = []; for (const [x, z] of [[8, -16], [-26, -66], [11, -62], [48, -40], [60, -20], [40, 24], [-36, 30]].slice(0, low ? 4 : 7)) T.push([x, z, 7 + Rn() * 3]); for (let i = 0; i < (low ? 4 : 11); i++) Q.push([98 + Rn() * 40, -170 + Rn() * 110, 11 + Rn() * 5]);
  g.add(plant(kit, 'neem', T, { seed: 3 }), plant(kit, 'palm', Q, { seed: 5 }));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 350 : 900); i++) { const a = Rn() * 6.28, d = 170 + 750 * Math.pow(Rn(), 1.3), x = Math.sin(a) * d, z = CZ + Math.cos(a) * d; if (Math.abs(x) < 40 && z > 0 && z < 200) continue; far.push([x, z, 5 + Rn() * 7, Rn() < 0.25 && x > 0 ? 'palm' : 'neem']); } g.add(farWoods(renderer, kit, far)); };
}
