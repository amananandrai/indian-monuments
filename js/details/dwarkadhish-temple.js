import { sheet, surface, mat } from '../helpers.js';
import { Masonry } from '../real/masonry.js';
import { town, townGround, townFloor } from '../real/city.js';

// Dwarkadhish's setting, kept plain: the paved bank below the terrace with its steps into the Gomti, and paved
// ground among plain houses for the town.
export const SITE = { land: '#8c8475' };
const C0 = [-8, 2];
export async function addDetails(g, { low, X, Z0, Z1, GZ, S }) {
  await townGround(g, { half: 112, centre: C0, earth: (r) => r(X, -110, 32, 224) }); await townFloor(g, C0[0] - 112, C0[0] + 112, C0[1] - 112, C0[1] + 112, { xmax: C0[0] + 100 });
  // The Gomti, here a tidal creek, and the last steps of the bank.
  const river = surface(mat('#46605c', 0.12, 0, { envMapIntensity: 0.9 }), 'water'); river.userData.wave = [5, 0.5, 0.03]; const a = X + 31; g.add(sheet(170, 2600, river, a + 85, 0.16, 0));
  { const b = new Masonry(0.03); for (let i = 0; i < 4; i++) b.at(0, 0, 0).block(0.6, 0.62 - i * 0.14, 220, a - 1.5 + i * 0.5, 0, 0); g.add(b.mesh(S.dwarka)); }
  await town(g, { low, near: 120, centre: C0, storeys: [2, 3], seed: 9, free: (x, z) => x < X + 6 && !(Math.abs(x) < X + 22 && z > Z0 - 14 && z < Z1 + 14) && !(Math.abs(z - GZ) < 7 && x < 0) });
}
