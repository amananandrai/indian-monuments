import * as THREE from 'three';
import { Modern } from './modern.js';

// Visitors, for scale: plain figures 1.6 m tall, no one in particular, in saris or in shirt and trousers. Each stands
// at the origin facing +z. seated: cross-legged on the ground.
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
// Cloth and skin in daylight, not the pure colour.
const dull = (c) => { const k = new THREE.Color(c), g = k.r * 0.3 + k.g * 0.55 + k.b * 0.15; return `#${k.lerp(new THREE.Color(g, g, g), 0.3).multiplyScalar(0.62).getHexString()}`; };
export function personGeometry({ sari = false, top = '#e6e2d8', low = '#3a4050', skin = '#7a5038', seated = false, coarse = false }) {
  [top, low, skin] = [top, low, skin].map(dull); const b = new Modern(), n = coarse ? 6 : 10;
  // A limb or body over ovals [x, y, z, half width, half depth, colour].
  const tube = (L) => { const R = L[0][1] > L[L.length - 1][1] ? [...L].reverse() : L, id = R.map(([x, y, z, w, d, c]) => { b.c(c); return Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return b.vert(V(x + Math.sin(a) * w, y, z + Math.cos(a) * d), V(Math.sin(a) / Math.max(w, 0.02), 0.2, Math.cos(a) / Math.max(d, 0.02)).normalize()); }); }); for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) { const l = (k + 1) % n; b.i.push(id[i][k], id[i][l], id[i + 1][l], id[i][k], id[i + 1][l], id[i + 1][k]); } };
  const H = seated ? -0.72 : 0;
  if (seated) tube([[0, 0, 0.12, 0.34, 0.3, low], [0, 0.13, 0.12, 0.36, 0.31, low], [0, 0.22, 0.02, 0.2, 0.19, low]]);
  else if (sari) tube([[0, 0.02, 0, 0.21, 0.19, low], [0, 0.4, 0, 0.18, 0.16, low], [0, 0.86, 0, 0.19, 0.15, low], [0, 0.98, 0, 0.14, 0.11, low]]);
  else for (const s of [-1, 1]) tube([[s * 0.09, 0, 0.05, 0.05, 0.12, '#2a2320'], [s * 0.09, 0.07, 0, 0.055, 0.07, low], [s * 0.09, 0.48, 0.01, 0.065, 0.075, low], [s * 0.085, 0.86, 0, 0.09, 0.1, low]]);
  tube([[0, 0.84 + H, 0, 0.17, 0.125, sari ? low : top], [0, 1.02 + H, 0, 0.145, 0.11, top], [0, 1.24 + H, 0.01, 0.185, 0.12, top], [0, 1.34 + H, 0, 0.17, 0.1, top], [0, 1.39 + H, 0, 0.06, 0.06, skin], [0, 1.45 + H, 0.005, 0.05, 0.055, skin]]);
  for (const s of [-1, 1]) tube([[s * 0.19, 1.34 + H, 0, 0.05, 0.05, top], [s * 0.235, 1.12 + H, 0, 0.045, 0.048, top], [s * 0.25, 1.06 + H, 0.01, 0.036, 0.038, skin], [s * (seated ? 0.24 : 0.24), 0.84 + H, seated ? 0.2 : 0.06, 0.03, 0.034, skin], [s * 0.23, 0.77 + H, seated ? 0.24 : 0.08, 0.018, 0.03, skin]]);
  if (sari) tube([[0.1, 1.38 + H, -0.02, 0.09, 0.1, low], [0.02, 1.2 + H, 0.04, 0.17, 0.12, low], [-0.08, 0.98 + H, 0.03, 0.13, 0.12, low]]);
  const hair = '#17120f'; tube([[0, 1.43 + H, 0.02, 0.045, 0.05, skin], [0, 1.48 + H, 0.02, 0.072, 0.085, skin], [0, 1.56 + H, 0.01, 0.08, 0.095, skin], [0, 1.61 + H, -0.005, 0.079, 0.09, hair], [0, 1.665 + H, -0.01, 0.05, 0.06, hair], [0, 1.68 + H, -0.01, 0.004, 0.004, hair]]);
  tube([[0, sari ? 1.36 + H : 1.47 + H, -0.055, 0.035, 0.03, hair], [0, 1.54 + H, -0.045, 0.08, 0.065, hair], [0, 1.63 + H, -0.03, 0.065, 0.065, hair]]);
  return b.geometry();
}
// The kinds a crowd is drawn from.
export const CROWD = [
  { sari: true, top: '#8f2f3c', low: '#96342f' }, { sari: true, top: '#2c5a4b', low: '#a87a2c' }, { sari: true, top: '#5a3568', low: '#33586a', skin: '#8a5c40' }, { sari: true, top: '#b5863a', low: '#3d5f42' }, { sari: true, top: '#7c2a55', low: '#94506b' },
  { top: '#bdb9ae', low: '#2f3646' }, { top: '#7f9fb8', low: '#3b3a38', skin: '#8a5c40' }, { top: '#8a3d30', low: '#262a33' }, { top: '#b8b3a4', low: '#aaa492' }, { top: '#3c5a3f', low: '#4a4438' }, { top: '#a07238', low: '#b3ae9f' },
];
