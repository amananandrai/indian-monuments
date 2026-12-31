import { town, townGround, townFloor } from '../real/city.js';

// Kashi Vishwanath's setting, kept plain: the paved court and square, and the close-built old city as plain houses.
// The new corridor and the ghats of the Ganga are left out.
export const SITE = { land: '#8c8475' };
export async function addDetails(g, { low, X, Z }) {
  await townGround(g, { half: 80 }); await townFloor(g, -80, 80, -80, 80);
  await town(g, { low, near: 95, storeys: [2, 3], F: 2.9, seed: 12, block: [38, 26], street: 4, free: (x, z) => !(Math.abs(x) < X + 14 && Math.abs(z) < Z + 14 || Math.abs(x) < 6 && z > 0 || x > 4 && z > 8 && x < 80 && z < 80) });
}
