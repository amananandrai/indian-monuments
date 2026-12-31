import * as THREE from 'three';
import { patchPart } from '../surface.js';
import { lampPower } from './modern.js';

// The ceiling of Mumbai's Terminal 2, after the architects' drawing of one column bay (SOM): a bay 34 m by 32 m is
// twelve cells by twelve; near its middle the square grid turns into a lattice of diamonds which runs in towards the
// column and down its shaft, 24 to the round. Every cell is a leaf-shaped dish with a round lens of coloured glass at
// its back: yellow and green on the capital, then clear, sea-green and blue. Where the four quarters of the lattice
// meet on the axes, the panels are plain.
//
// In a quarter, u and v count cells from the column along +x and +z; s = u + v tells how far down the lattice a point
// lies (below 0: on the shaft), u - v how far round.
export const CELL = [34 / 12, 32 / 12];
const [CX, CZ] = CELL, PROF = [[-8, 2.62, -4.2], [-7, 2.62, -2.7], [-6, 2.62, -1.2], [-5, 2.65, 0.35], [-4, 2.7, 1.9], [-3, 2.8, 3.4], [-2, 2.97, 4.9], [-1, 3.25, 6.35], [0, 3.7, 7.8], [1, 4.35, 9.2], [2, 5.25, 10.6], [3, 6.5, 12.0], [4, 8.1, 13.35], [5, 10.2, 14.5], [6, 12.6, 15.0]]; // s, radius, height over the floor, 15 m below the ceiling
const lerp = (a, b, t) => a + (b - a) * t, prof = (s, k) => { const i = Math.min(PROF.length - 2, Math.max(0, Math.floor(s) + 8)), t = Math.min(1, s - (i - 8)), g = (j) => PROF[Math.min(PROF.length - 1, Math.max(0, j))][k], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
const point = (u, v, H) => {
  const s = u + v, x = Math.max(0, u) * CX, z = Math.max(0, v) * CZ; if (s >= 6) return new THREE.Vector3(x, H, z);
  const t = Math.max(0, (s - 2) / 4), w = 1 - t * t * (3 - 2 * t), a = (45 + (u - v) * 7.5) * Math.PI / 180, r = prof(s, 1), y = H - 15 + prof(s, 2);
  return new THREE.Vector3(lerp(x, Math.sin(a) * r, w), lerp(H, y, w), lerp(z, Math.cos(a) * r * CZ / CX * w + Math.cos(a) * r * (1 - w), w));
};
const WHITE = [0.66, 0.63, 0.58], LENS = { yellow: '#f0dc3c', green: '#7fd63a', sea: '#46c9ac', blue: '#6fc4f2', clear: '#fff6e2' };
export const lensOf = (s0, d) => (s0 < 0 ? null : s0 <= 2 ? 'yellow' : s0 <= 4 ? 'green' : s0 <= 6 ? (Math.abs(d) % 2 ? 'green' : 'clear') : s0 <= 7 ? 'clear' : s0 === 8 ? (d === 0 ? 'sea' : 'clear') : Math.abs(d) === 1 ? 'blue' : d === 0 && s0 === 10 ? 'clear' : 'blue');

class Cells {
  constructor(low) { this.low = low; this.p = []; this.c = []; this.g = []; this.i = []; }
  v(q, c, g = 0) { this.p.push(q.x, q.y, q.z); this.c.push(...c); this.g.push(g); return this.p.length / 3 - 1; }
  tri(a, b, c, f) { f > 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  // One dish. at(a, b): the surface at a, b in -1..1 over the cell (b along v); f: 1, or -1 where the quarter is mirrored.
  dish(at, f, lens, depthMax = 1.15, lean = 0) {
    const m = this.low ? 2 : 3, B = []; for (const [x0, y0, x1, y1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let k = 0; k < m; k++) B.push([lerp(x0, x1, k / m), lerp(y0, y1, k / m)]);
    const n = B.length, A = at(-1, -1), C = at(1, 1), D = at(1, -1), E = at(-1, 1), N = C.clone().sub(A).cross(E.clone().sub(D)), area = N.length() / 2; N.normalize().multiplyScalar(f); // into the hall
    const depth = Math.min(depthMax, 0.42 * Math.sqrt(area)), hr = lens ? 0.3 : 0.24, back = (q, k) => q.clone().addScaledVector(N, -depth * k), O = B.map(([a, b]) => { const e = Math.pow(Math.abs(a * b), 1.5), r = 0.88 * (1 - e * (a * b < 0 ? 0.3 : a > 0 ? 0.13 : 0.05)); return [a * r, b * r]; }), R = B.map(([a, b]) => { const l = Math.hypot(a, b); return [lean + a / l * hr, lean + b / l * hr]; });
    const shade = (k) => WHITE.map((x, i) => x * k * (i === 2 && k < 0.9 ? 0.96 : 1)), ring = (Q, k, c, g) => Q.map(([a, b]) => this.v(k ? back(at(a, b), k) : at(a, b), c, g)), join = (P, Q) => { for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.tri(P[j], P[k], Q[k], f); this.tri(P[j], Q[k], Q[j], f); } };
    join(ring(B, 0, shade(1), 0.3), ring(O, 0, shade(1), 0.3)); let L = ring(O, 0, shade(0.74), 0.24); if (!this.low) { const M = ring(O.map(([a, b], j) => [lerp(a, R[j][0], 0.42), lerp(b, R[j][1], 0.42)]), 0.62, shade(0.5), 0.3); join(L, M); L = M; } const Q = ring(R, 1, shade(0.52), 0.5); join(L, Q);
    const col = lens ? new THREE.Color(LENS[lens]).toArray() : shade(0.7), gl = lens ? 1 + (lens === 'clear' ? 0.5 : 0.25) : 0.2, S = ring(R, 1.0, col, gl), o = this.v(back(at(lean, lean), 1), col, gl); for (let j = 0; j < n; j++) this.tri(S[j], S[(j + 1) % n], o, f);
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
// The column and its bay, on the axis x = z = 0, the ceiling at H. { ceiling, column }: what lies flat, and what turns down.
export function bayGeometry(H, low) {
  const flat = new Cells(low), col = new Cells(low), from = low ? -5 : -6;
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const f = sx * sz, P = (u, v) => { const q = point(u, v, H); q.x *= sx; q.z *= sz; return q; };
    for (let i = -8; i <= 5; i++) for (let j = -8; j <= 5; j++) { const s = i + j, d = i - j; if (s < from || Math.abs(d) > 5) continue; (s >= 5 ? flat : col).dish((a, b) => P(i + (a + 1) / 2, j + (b + 1) / 2), f, lensOf(s, d), 1.15, s < 0 ? 0 : s < 6 ? 0.2 : 0.05); }
    // The plain half panels on the axes: from the lattice's edge to the seam, u - v from 5 to 6.
    const m = low ? 2 : 3; for (let i = -8; i <= -1; i++) { if (2 * i + 6 < from) continue; for (const turn of [0, 1]) { const at = (a, b) => (turn ? P(b, a) : P(a, b)), g = turn ? -f : f, T = [[i, i + 6], [i + 1, i + 6], [i + 1, i + 7]], id = [], c = new Cells(low); void c;
      const edge = [...Array.from({ length: m }, (_, k) => [lerp(T[0][0], T[1][0], k / m), T[0][1]]), ...Array.from({ length: m + 1 }, (_, k) => [T[1][0], lerp(T[1][1], T[2][1], k / m)])]; for (const [a, b] of edge) id.push(col.v(at(a, b), WHITE, 0.3)); const mid = Array.from({ length: m - 1 }, (_, k) => { const t = (k + 1) / m; return col.v(at(lerp(T[2][0], T[0][0], t), lerp(T[2][1], T[0][1], t)), WHITE, 0.3); });
      const loop = [...id, ...mid], o = col.v(at(i + 0.66, i + 6.33), WHITE, 0.3); for (let k = 0; k < loop.length; k++) col.tri(loop[k], loop[(k + 1) % loop.length], o, g); } }
  }
  return { ceiling: flat.geometry(), column: col.geometry() };
}
// A cell of the plain ceiling, centred on the origin at height 0; and the material of them all.
export function cellGeometry(low, lens, turn = 1) { const c = new Cells(low); c.dish((a, b) => new THREE.Vector3(turn * a * CX / 2, 0, b * CZ / 2), turn, lens, 1.15, 0.05); return c.geometry(); }
// glow: the light thrown back up from the floors and lamps of the hall, which the sky's light cannot reach.
export function cofferMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.8, shadowSide: THREE.DoubleSide }); m.userData.surface = 'real';
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = lampPower;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tint; attribute float glow; varying vec3 vT; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = tint; vG = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT; varying float vG; uniform float uGlow;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = vT;')
      // Dishes see less of the sky than the ribs between them.
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= clamp(vT.r * 1.5, 0.35, 1.0); reflectedLight.indirectSpecular *= 0.4;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vT * mix(vec3(1.0, 0.87, 0.7), vec3(1.0), step(1.0, vG)) * (vG < 1.0 ? vG * 1.75 : (vG - 0.95) * 14.0) * uGlow;');
    patchPart(s);
  };
  m.customProgramCacheKey = () => 'coffer'; return m;
}
