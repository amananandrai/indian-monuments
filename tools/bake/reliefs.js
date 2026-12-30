// The carved bands of Konark, sculpted as scenes of small 3D figures and seen square on. Each is a
// tile 2 wide and 1 high that repeats sideways; tools/bake/bake-reliefs.mjs draws its depth from the
// front and turns that into a map of normals and height (assets/real/reliefs.webp).
import * as THREE from 'three';
import { dancerGeo } from '/tools/bake/figures.js';
import { elephant, horse, lion } from '/js/parts/animals.js';
import { M } from '/js/helpers.js';

const mt = new THREE.MeshBasicMaterial();
const mk = (g, x, y, z = 0) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); return o; };
const B = (w, h, d, x, y, z = 0) => mk(new THREE.BoxGeometry(w, h, d), x, y, z);
const S = (r, x, y, z = 0, sx = 1, sy = 1, sz = 1) => { const o = mk(new THREE.SphereGeometry(r, 20, 14), x, y, z); o.scale.set(sx, sy, sz); return o; };
const T = (R, r, x, y, z = 0, arc = Math.PI * 2, rz = 0) => { const o = mk(new THREE.TorusGeometry(R, r, 10, 40, arc), x, y, z); o.rotation.z = rz; return o; };
const tube = (pts, r, n = 60) => mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8), 0, 0);
function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A figure h tall standing at (x, y), flattened to `d` deep.
const AS = { dancer: 'dancer', musician: 'drummer', mirror: 'mirror', chauri: 'cymbals', thorn: 'branch', standing: 'lover', leader: 'guard', seated: 'flute' };
function fig(pose, h, x, y, d = 0.5, flip = 1) {
  const o = mk(dancerGeo(AS[pose] || pose, 0.02), x, y, 0.02), k = h / 2.05;
  o.scale.set(k * 1.12 * flip, k, k * d);
  return o;
}
// An animal in profile (its +z turned to +x), scaled to height h.
function beast(o, h, x, y, dir = 1, squash = 0.5) {
  const g = new THREE.Group(), b = new THREE.Box3().setFromObject(o), s = h / (b.max.y - b.min.y);
  o.scale.multiplyScalar(s); o.position.set(0, -b.min.y * s, 0); o.rotation.y = dir * Math.PI / 2;
  g.add(o); g.scale.z = squash; g.position.set(x, y, 0.02);
  return g;
}
const beads = (y, r, n = 40) => Array.from({ length: n }, (_, k) => S(r, (k + 0.5) * 2 / n, y, 0.01));
const border = (h = 0.05, d = 0.05) => [B(2, h, d, 1, h / 2), B(2, h, d, 1, 1 - h / 2)];
// A wide-eaved tree between figures, as in the friezes' forest scenes.
const tree = (x, h) => [B(0.03, h * 0.6, 0.05, x, h * 0.3 + 0.05), ...Array.from({ length: 16 }, (_, k) => { const a = k * 2.4, r = 0.03 + 0.011 * k * 0.8; return S(0.045, x + Math.cos(a) * r, h * 0.78 + Math.sin(a) * r * 1.1, 0.02, 1, 0.7, 0.7); })];

const pot = (x, y, s) => [S(0.09 * s, x, y + 0.09 * s, 0.03, 1, 0.85, 0.6), T(0.05 * s, 0.018 * s, x, y + 0.17 * s, 0.05), ...[-1, 0, 1].map((k) => S(0.04 * s, x + k * 0.05 * s, y + 0.21 * s, 0.04, 0.6, 1.2, 0.6))];
// A vegetal scroll: a waving stem with a coil in every bay, leaves curling off it.
function scroll(y0, y1, bays, r = 0.014) {
  const out = [], mid = (y0 + y1) / 2, half = (y1 - y0) / 2, L = 2 / bays, R0 = Math.min(L * 0.43, half * 0.86);
  const pts = []; for (let i = -8; i <= bays * 8 + 8; i++) { const t = i / 8; pts.push([t * L, mid + Math.sin(t * Math.PI) * half * 0.8, 0.02]); }
  out.push(tube(pts, r, bays * 50));
  for (let b = -1; b <= bays; b++) {
    const s = b % 2 ? 1 : -1, cx = (b + 0.5) * L, cy = mid + s * half * 0.1, coil = [];
    for (let k = 0; k <= 34; k++) { const a = k * 0.33, R = R0 * (1 - k / 40); coil.push([cx + Math.cos(a - s * 1.2) * R, cy + s * Math.sin(a - s * 1.2) * R, 0.02 + k * 0.0012]); }
    out.push(tube(coil, r * 0.9, 90), S(R0 * 0.17, cx, cy, 0.04));
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3, l = S(R0 * 0.17, cx + Math.cos(a) * R0 * 0.62, cy + Math.sin(a) * R0 * 0.62, 0.02, 1.7, 0.6, 0.45); l.rotation.z = a + 0.8; out.push(l); }
    for (const q of [-1, 1]) for (let k = 0; k < 3; k++) { const l = S(R0 * 0.15, (b + (q > 0 ? 1 : 0)) * L + (k - 1) * R0 * 0.2, mid - s * q * half * 0 + (k - 1) * half * 0.55, 0.01, 1.8, 0.7, 0.4); l.rotation.z = 0.8 * q + k; out.push(l); }
  }
  return out;
}
// A petalled medallion.
const lotus = (x, y, R, n = 12) => [T(R, R * 0.09, x, y, 0.03), S(R * 0.24, x, y, 0.04, 1, 1, 0.6), ...Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, o = S(R * 0.2, x + Math.cos(a) * R * 0.58, y + Math.sin(a) * R * 0.58, 0.02, 1.7, 0.75, 0.45); o.rotation.z = a; return o; })];
// A miniature shrine (khakhara mundi) carved against a wall, about w wide and h high, a figure in it.
function mundi(x, w, h, pose, y0 = 0.02) {
  const o = [];
  o.push(B(w, h * 0.07, 0.16, x, y0 + h * 0.035), B(w * 0.86, h * 0.05, 0.12, x, y0 + h * 0.1), B(w * 0.94, h * 0.03, 0.15, x, y0 + h * 0.15));
  for (const s of [-1, 1]) { o.push(B(w * 0.15, h * 0.48, 0.13, x + s * w * 0.36, y0 + h * 0.4), B(w * 0.07, h * 0.48, 0.17, x + s * w * 0.36, y0 + h * 0.4)); for (let k = 0; k < 5; k++) o.push(S(w * 0.035, x + s * w * 0.36, y0 + h * (0.22 + k * 0.09), 0.09)); }
  o.push(B(w * 0.5, h * 0.03, 0.12, x, y0 + h * 0.18), fig(pose, h * 0.4, x, y0 + h * 0.19, 0.55));
  for (let k = 0; k < 6; k++) o.push(B(w * (1.02 - k * 0.13), h * 0.028, 0.17 - k * 0.012, x, y0 + h * (0.66 + k * 0.042)));
  o.push(S(w * 0.24, x, y0 + h * 0.93, 0.03, 1.5, 0.55, 0.5), S(w * 0.07, x, y0 + h * 0.985, 0.03));
  o.push(T(w * 0.16, w * 0.03, x, y0 + h * 0.72, 0.09), S(w * 0.08, x, y0 + h * 0.72, 0.09));
  return o;
}

export const TILES = {
  // Elephants walking in file, their riders and mahouts, trees between them: the lowest band of the plinth.
  elephants() {
    const o = [...border(0.05)];
    [[0.42, 0.68], [1.42, 0.62]].forEach(([x, h]) => { o.push(beast(elephant(M.khond, 1, {}), h, x, 0.05, 1, 0.42), fig('leader', 0.36, x - 0.1, 0.05 + h * 0.74, 0.6), fig('dancer', 0.3, x - 0.32, 0.05 + h * 0.7, 0.6)); });
    for (const x of [0.96, 1.94]) o.push(...tree(x, 0.86));
    return o;
  },
  // Dancers and musicians between slender pilasters.
  dancers() {
    const o = [...border(0.06), ...beads(0.03, 0.017, 48), ...beads(0.97, 0.017, 48)], P = ['dancer', 'musician', 'mirror', 'chauri', 'dancer', 'thorn', 'musician', 'standing'];
    P.forEach((p, k) => { const x = (k + 0.5) / 4; o.push(fig(p, 0.8, x, 0.08, 0.6, k % 3 === 2 ? -1 : 1), B(0.035, 0.88, 0.08, k / 4, 0.5), B(0.06, 0.05, 0.1, k / 4, 0.86), B(0.06, 0.05, 0.1, k / 4, 0.1), T(0.1, 0.012, x, 0.8, 0.0, Math.PI)); });
    return o;
  },
  scroll() { return [...border(0.07), ...beads(0.035, 0.02, 40), ...beads(0.965, 0.02, 40), ...scroll(0.08, 0.92, 4, 0.02)]; },
  // Horsemen, foot soldiers and a palanquin: the king's army on the march.
  march() {
    const o = [...border(0.05)];
    for (const [x, h] of [[0.32, 0.86], [1.32, 0.82]]) { o.push(beast(horse(M.khond), h * 0.86, x, 0.05, 1, 0.4), fig('leader', 0.5, x - 0.05, 0.36, 0.7)); }
    for (const [x, p] of [[0.7, 'standing'], [0.84, 'chauri'], [0.97, 'standing'], [1.7, 'musician'], [1.84, 'dancer'], [1.97, 'standing']]) o.push(fig(p, 0.7 + (x * 7 % 1) * 0.08, x, 0.05, 0.5));
    return o;
  },
  // A lotus-petal moulding: a row of upright petals, a row of hanging ones, beads between.
  petals() {
    const o = [...beads(0.5, 0.035, 26), B(2, 0.03, 0.07, 1, 0.43), B(2, 0.03, 0.07, 1, 0.57)];
    for (let k = 0; k < 14; k++) for (const s of [-1, 1]) { const x = (k + 0.5) * 2 / 14, y = 0.5 + s * 0.27; o.push(S(0.07, x, y, 0.0, 0.95, 2.4, 1.0), T(0.045, 0.01, x, y + s * 0.04, 0.05), S(0.035, k * 2 / 14, 0.5 + s * 0.4, 0, 0.8, 2, 0.8)); }
    return o;
  },
  // The walls: miniature shrines with figures, scrolls and figures between them.
  shrines() {
    const o = [...border(0.03)];
    o.push(...mundi(0.3, 0.44, 0.93, 'dancer'), ...mundi(1.3, 0.44, 0.93, 'mirror'));
    for (const [x, p] of [[0.8, 'chauri'], [1.8, 'thorn']]) {
      o.push(B(0.3, 0.05, 0.13, x, 0.07), B(0.24, 0.04, 0.1, x, 0.12), fig(p, 0.52, x, 0.14, 0.7), B(0.34, 0.03, 0.13, x, 0.72), B(0.26, 0.03, 0.12, x, 0.76), S(0.1, x, 0.8, 0.02, 1.3, 0.6, 0.5), ...lotus(x, 0.89, 0.055, 8));
      for (const s of [-1, 1]) { o.push(B(0.05, 0.9, 0.06, x + s * 0.2, 0.5)); for (let k = 0; k < 13; k++) o.push(S(0.02, x + s * 0.2, 0.09 + k * 0.068, 0.03, 1, 1.2, 1)); }
    }
    return o;
  },
  // Loving couples and maidens under trees.
  couples() {
    const o = [...border(0.04)], P = [['mirror', 'standing'], ['dancer', 'chauri'], ['thorn', 'standing'], ['chauri', 'mirror']];
    P.forEach(([a, b], k) => { const x = (k + 0.5) / 2; o.push(fig(a, 0.74, x - 0.075, 0.09, 0.6), fig(b, 0.79, x + 0.085, 0.09, 0.6, -1), B(0.42, 0.05, 0.12, x, 0.06), T(0.17, 0.02, x, 0.76, 0.01, Math.PI), T(0.2, 0.012, x, 0.76, 0.01, Math.PI)); for (let j = 0; j < 9; j++) o.push(S(0.022, x + Math.cos(j / 8 * Math.PI) * 0.185, 0.76 + Math.sin(j / 8 * Math.PI) * 0.185, 0.03)); o.push(...[0.12, 0.3, 0.5, 0.7, 0.88].map((y) => S(0.028, k / 2, y, 0.02, 1, 1.6, 1)), B(0.03, 0.9, 0.06, k / 2, 0.5)); });
    return o;
  },
  // Lotus medallions joined by garlands.
  medallions() {
    const o = [...border(0.08), ...beads(0.04, 0.022, 36), ...beads(0.96, 0.022, 36)];
    for (let k = 0; k < 4; k++) { const x = (k + 0.5) / 2; o.push(...lotus(x, 0.5, 0.2, 14), ...lotus(k / 2, 0.5, 0.06, 6)); for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const t = j / 6; o.push(S(0.022, x - 0.25 + t * 0.5, 0.5 + s * (0.36 - 0.1 * Math.sin(t * Math.PI) * -1 * 0.3), 0.01)); } }
    return o;
  },
};

// The great wheel, seen square on: radius 1, about the origin. A broad rim carved with a scroll and
// beads, eight wide spokes swelling to medallions with a figure in each, eight thin beaded spokes
// between them, and the hub with its petals and axle.
export function wheel() {
  const o = [], TAU = Math.PI * 2;
  const annulus = (r0, r1, d, z = 0) => { const s = new THREE.Shape().absarc(0, 0, r1, 0, TAU); s.holes.push(new THREE.Path().absarc(0, 0, r0, 0, TAU, true)); return mk(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 160 }), 0, 0, z); };
  o.push(annulus(0.78, 0.985, 0.2), T(0.975, 0.022, 0, 0, 0.2), T(0.79, 0.02, 0, 0, 0.2), T(0.83, 0.008, 0, 0, 0.205), T(0.935, 0.008, 0, 0, 0.205));
  for (let k = 0; k < 84; k++) { const a = k / 84 * TAU; o.push(S(0.0125, Math.cos(a) * 0.81, Math.sin(a) * 0.81, 0.205), S(0.0135, Math.cos(a) * 0.955, Math.sin(a) * 0.955, 0.205)); }
  const N = 32; { const pts = []; for (let i = 0; i <= N * 8; i++) { const a = i / (N * 8) * TAU, r = 0.883 + Math.sin(a * N / 2) * 0.028; pts.push([Math.cos(a) * r, Math.sin(a) * r, 0.205]); } o.push(tube(pts, 0.008, 1200)); }
  for (let k = 0; k < N; k++) { const a = (k + 0.5) / N * TAU, r = 0.883 - (k % 2 ? -1 : 1) * 0.012; o.push(T(0.021, 0.006, Math.cos(a) * r, Math.sin(a) * r, 0.207), S(0.011, Math.cos(a) * r, Math.sin(a) * r, 0.212)); for (let j = 0; j < 4; j++) { const b = a + j * 1.57 + 0.6, l = S(0.012, Math.cos(a) * r + Math.cos(b) * 0.034, Math.sin(a) * r + Math.sin(b) * 0.034, 0.205, 1.6, 0.7, 0.6); l.rotation.z = b; o.push(l); } }
  const P = ['dancer', 'seated', 'mirror', 'musician', 'chauri', 'seated', 'thorn', 'standing'];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU, g = new THREE.Group();
    const sh = new THREE.Shape([[0.2, -0.05], [0.33, -0.042], [0.41, -0.09], [0.5, -0.125], [0.59, -0.09], [0.67, -0.042], [0.79, -0.06], [0.79, 0.06], [0.67, 0.042], [0.59, 0.09], [0.5, 0.125], [0.41, 0.09], [0.33, 0.042], [0.2, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    g.add(mk(new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.008, bevelSegments: 3 }), 0, 0));
    g.add(T(0.09, 0.011, 0.5, 0, 0.155), T(0.074, 0.005, 0.5, 0, 0.155));
    for (let j = 0; j < 20; j++) g.add(S(0.007, 0.5 + Math.cos(j / 20 * TAU) * 0.1, Math.sin(j / 20 * TAU) * 0.1, 0.152));
    for (const [x0, x1] of [[0.25, 0.38], [0.62, 0.77]]) for (let j = 0; j < 7; j++) { const x = x0 + (x1 - x0) * j / 6; g.add(S(0.011, x, 0.012, 0.15, 1.3, 0.7, 0.6), S(0.011, x, -0.012, 0.15, 1.3, 0.7, 0.6)); }
    g.rotation.z = a; o.push(g);
    const f = fig(P[k], P[k] === 'seated' ? 0.12 : 0.145, Math.cos(a) * 0.5, Math.sin(a) * 0.5 - 0.07, 0.6); f.position.z = 0.15; o.push(f);
    const t = new THREE.Group();
    t.add(B(0.6, 0.03, 0.1, 0.5, 0, 0.03));
    for (let j = 0; j < 19; j++) t.add(S(j % 3 ? 0.012 : 0.019, 0.25 + j * 0.028, 0, 0.075, 1, j % 3 ? 1 : 1.2, 0.9));
    t.rotation.z = a + TAU / 16; o.push(t);
  }
  o.push(mk(new THREE.CylinderGeometry(0.2, 0.225, 0.22, 64).rotateX(Math.PI / 2), 0, 0, 0.11), T(0.195, 0.014, 0, 0, 0.215), T(0.11, 0.01, 0, 0, 0.23));
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, l = S(0.026, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.22, 1.35, 0.72, 0.6); l.rotation.z = a; o.push(l); }
  o.push(mk(new THREE.CylinderGeometry(0.085, 0.1, 0.34, 48).rotateX(Math.PI / 2), 0, 0, 0.17), T(0.075, 0.01, 0, 0, 0.34), S(0.055, 0, 0, 0.335, 1, 1, 0.4));
  return o;
}
