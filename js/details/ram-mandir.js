import { plainSetting } from '../real/setting.js';

// The Ram Mandir's setting, kept plain: the paved court, and trees well beyond it. The walled enclosure is left out.
export const SITE = { land: '#74764e' };
export async function addDetails(g, { low }) {
  await plainSetting(g, { low, half: 125, centre: [0, 6], lush: 0.8, stone: '#f0f4f8', soilTint: '#d6c2a6', paint: (r) => { r('p', -56, -66, 112, 160); r('p', -10, 94, 20, 60); r('e', -125, 100, 115, 8); r('e', 10, 100, 115, 8); }, clear: (x, z) => (Math.abs(x) > 64 || z < -74 || z > 112) && Math.abs(x) > 16, n: 34, size: [8, 5], far: 135, seed: 23 });
}
