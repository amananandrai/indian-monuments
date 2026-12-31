import * as THREE from 'three';
import { rng } from '../helpers.js';
import { House } from './house.js';
import { siteGround } from './ground.js';
import { paintedMaterials } from './stucco.js';

// A plain town round a monument that stands in one: limewashed houses of a few storeys in blocks, streets between,
// thinning into the haze. No house is a real one. free(x, z): where houses may stand.
const PI = Math.PI, TONES = ['#a89b82', '#9f8f74', '#aea492', '#978770', '#a39280', '#8c938a', '#a88b72', '#99927f'], V = (x, y, z) => new THREE.Vector3(x, y, z);
function house(b, x, z, w, d, n, F, tone, r, low) {
  const h = n * F + 0.9; b.c(tone).at(x, 0, z).block(w, h - 0.9, d); b.c(tone); for (const s of [-1, 1]) b.block(w, 0.9, 0.2, 0, h - 0.9, s * (d / 2 - 0.1)).block(0.2, 0.9, d - 0.4, s * (w / 2 - 0.1), h - 0.9, 0);
  if (r() < 0.5) b.block(2.6, 2.4, 2.8, (r() - 0.5) * (w - 4), h - 0.9, (r() - 0.5) * (d - 4)); // the stair-head
  for (let k = 0; k < 4; k++) { const a = k * PI / 2, side = k % 2, W = side ? d : w, D = (side ? w : d) / 2, m = Math.max(2, Math.round(W / 2.7)), u = W / m; b.at(x, 0, z, a); for (let f = 0; f < n; f++) { if (!low) b.c(tone).slab(-W / 2, W / 2, (f + 1) * F - 0.12, (f + 1) * F, D, 0.16); for (let i = 0; i < m; i++) { const c = (i + 0.5 - m / 2) * u, y = f * F; if (f === 0) b.c(['#5b6a63', '#6a5142', '#77807c', '#4d4a45'][Math.floor(r() * 4)]).rect(c - u * 0.38, c + u * 0.38, 0.1, 2.5, D + 0.02); else { if (r() < 0.12) continue; b.c('#2b2824').rect(c - 0.5, c + 0.5, y + 0.9, y + 2.3, D + 0.02); if (!low) b.c('#d6ccb8').slab(c - 0.62, c + 0.62, y + 2.34, y + 2.44, D, 0.4); } } } }
}
export async function town(g, { low, free, near = 110, far = 850, centre = [0, 0], storeys = [2, 4], F = 3.1, seed = 5, block = [46, 34], street = 7 }) {
  const { paint } = await paintedMaterials(), r = rng(seed), b = new House(), sets = TONES.slice(0, 6).map(() => []), [bw, bd] = block, R = low ? Math.min(far, 520) : far;
  for (let bx = -Math.ceil(R / (bw + street)); bx <= R / (bw + street); bx++) for (let bz = -Math.ceil(R / (bd + street)); bz <= R / (bd + street); bz++) { const x0 = centre[0] + bx * (bw + street), z0 = centre[1] + bz * (bd + street), dist = Math.hypot(x0 - centre[0], z0 - centre[1]); if (dist > R || dist > near * 2 && r() < 0.06 + 0.4 * (dist / R) ** 2) continue;
    for (const s of [-1, 1]) { const row = []; let x = x0 - bw / 2; while (x < x0 + bw / 2 - 5) { const w = Math.min(8 + r() * 8, x0 + bw / 2 - x), d = bd / 2 - 0.4 - r() * 2.5, cx = x + w / 2, cz = z0 + s * (bd / 4 + 0.2), n = storeys[0] + Math.floor(r() * (storeys[1] - storeys[0] + 1)); x += w + 0.05; let ok = true; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (!free(cx + i * w / 2, cz + j * d / 2)) ok = false; if (ok) row.push([cx, cz, w, d, n]); }
      if (row.length > 1) for (const [cx, cz, w, d, n] of row) {
      const nearBy = Math.hypot(cx - centre[0], cz - centre[1]) < near; if (nearBy) house(b, cx, cz, w - 0.1, d, n, F, TONES[Math.floor(r() * TONES.length)], r, low); else sets[Math.floor(r() * sets.length)].push(new THREE.Matrix4().makeScale(w, n * F + 0.6, d).setPosition(cx, 0, cz)); } } }
  const o = b.mesh(paint); g.add(o); sets.forEach((L, i) => { if (!L.length) return; const q = new House().c(TONES[i]); q.block(1, 1, 1); q.c('#4a443c'); for (let k = 0; k < 4; k++) { q.at(0, 0, 0, k * PI / 2); for (let f = 0; f < 3; f++) if (low) q.quad(V(-0.42, 0.14 + f * 0.3, 0.502), V(0.42, 0.14 + f * 0.3, 0.502), V(0.42, 0.24 + f * 0.3, 0.502), V(-0.42, 0.24 + f * 0.3, 0.502), null, 0, 1); else for (let c = 0; c < 4; c++) q.quad(V((c - 1.7) * 0.24, 0.12 + f * 0.3, 0.502), V((c - 1.3) * 0.24, 0.12 + f * 0.3, 0.502), V((c - 1.3) * 0.24, 0.28 + f * 0.3, 0.502), V((c - 1.7) * 0.24, 0.28 + f * 0.3, 0.502), null, 0, 1); } const m = new THREE.InstancedMesh(q.geometry(), paint, L.length); L.forEach((v, j) => m.setMatrixAt(j, v)); m.receiveShadow = true; g.add(m); });
}
// Bare ground from the square a0..a1 by c0..c1 out to the haze, leaving out what lies beyond zmin or xmax (the sea, a river).
export async function townFloor(g, a0, a1, c0, c1, { zmin = -1600, xmax = 1600, xmin = -1600 } = {}) { const { paint } = await paintedMaterials(), b = new House().c('#a39a8b'), q = (x0, x1, z0, z1) => { if (x1 > x0 && z1 > z0) b.quad(V(x0, 0.03, z1), V(x1, 0.03, z1), V(x1, 0.03, z0), V(x0, 0.03, z0), null, 0, 8); }; q(xmin, a0, zmin, 1600); q(a1, xmax, zmin, 1600); q(a0, a1, zmin, c0); q(a0, a1, c1, 1600); const o = b.mesh(paint); o.castShadow = false; g.add(o); }
// Paved ground right across, with no turf.
export async function townGround(g, { half = 110, centre = [0, 0], stone = '#ccd6da', soilTint = '#cfc3b0', earth = () => {} }) { const plan = (x) => { x.fillStyle = '#0000ff'; x.fillRect(-half * 2, -half * 2, half * 4, half * 4); x.fillStyle = '#ff0000'; earth((a, b, w, d) => x.fillRect(a - centre[0], b - centre[1], w, d)); }; const gr = await siteGround({ half, centre, plan, res: 1024, lush: 0, stone, soilTint }); g.add(gr.mesh); return gr; }
