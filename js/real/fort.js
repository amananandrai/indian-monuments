import * as THREE from 'three';
import { Masonry, noise, rathaPlan } from './masonry.js';
import { Mughal, arch } from './mughal.js';
import { RELIEF as C } from './stone.js';
import { many } from './southern.js';
import { dressSmooth, soffit } from './house.js';

// The hill forts of Mewar: rubble walls that climb with the ground under round-headed merlons, bastions, gates,
// roofless rooms, and the bracketed balconies of the palaces. Frames as in js/real/masonry.js; metres.
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);

// A round-headed merlon, 1 wide and 1 high, `t` thick, with its loophole; its outer face is +z.
export function merlonGeometry(low, t = 0.45, w = 0.94) {
  const b = new Mughal(), n = low ? 3 : 7, P = [[-w / 2, 0]], cav = []; for (let i = 0; i <= n; i++) { const a = PI * (1 - i / n); P.push([Math.cos(a) * w / 2, 0.46 + Math.sin(a) * 0.54]); } P.push([w / 2, 0]);
  const fill = (v) => { while (cav.length < b.p.length / 3) cav.push(v); };
  for (const r of [0, PI]) { b.at(0, 0, 0, r); b.face(P, t / 2); } b.at(); for (let i = 0; i + 1 < P.length; i++) b.quad(V(P[i][0], P[i][1], t / 2), V(P[i + 1][0], P[i + 1][1], t / 2), V(P[i + 1][0], P[i + 1][1], -t / 2), V(P[i][0], P[i][1], -t / 2), null, 0, 1); fill(0.86);
  for (const r of [0, PI]) { b.at(0, 0, 0, r).rect(-0.1, 0.1, 0.36, 0.62, t / 2 + 0.012); } fill(0.02);
  const g = b.geometry(); g.setAttribute('cav', new THREE.Float32BufferAttribute(cav, 1)); return g;
}

export class Fort {
  // ground(x, z): the height of the land.
  constructor({ low, ground }) { Object.assign(this, { low, ground, sets: new Map() }); }
  builder(key) { if (!this.sets.has(key)) this.sets.set(key, { b: new Mughal(), m: [] }); const s = this.sets.get(key); s.b.worn = 0.12; return s; }
  // Even steps of about `step` along a line of points, rounded off (Catmull–Rom) when `curve` is set.
  static line(pts, step, { curve = true, closed = false } = {}) {
    if (!curve) { const out = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } out.push(pts[pts.length - 1]); return out; }
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), closed, 'centripetal'), n = Math.max(2, Math.round(c.getLength() / step)); c.arcLengthDivisions = Math.max(200, n * 4); c.updateArcLengths(); return c.getSpacedPoints(n).map((p) => [p.x, p.z]);
  }
  // A wall along `path` ([[x, z], ...]), its outer face on the left going along it. H: its height over the ground
  // to the walk; T: its thickness; tops: the height of the walk at each point, if it is not to follow the ground.
  wall(key, path, { H = 6, T = 3, tops = null, batter = 0.1, mh = 1.15, par = 0.9, sink = 3, smooth = 5, merlons = true, level = null, inner = true } = {}) {
    const S = this.builder(key), b = S.b, n = path.length, G = path.map(([x, z]) => this.ground(x, z)); b.at();
    const N = path.map((_, i) => { const a = path[Math.max(0, i - 1)], c = path[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
    let Y = tops || G.map((g) => g + H); if (!tops) for (let k = 0; k < smooth; k++) Y = Y.map((y, i) => (Y[Math.max(0, i - 1)] + 2 * y + Y[Math.min(n - 1, i + 1)]) / 4); if (level !== null) Y = Y.map((y) => Math.max(y, level));
    const at = (i, o, y) => V(path[i][0] + N[i][0] * o, y, path[i][1] + N[i][1] * o), foot = (i, o) => Math.min(G[i], this.ground(path[i][0] + N[i][0] * o, path[i][1] + N[i][1] * o)) - sink;
    const h = T / 2, F = (i) => { const y0 = foot(i, h + 2), y = Y[i]; return [at(i, h + Math.min(3.2, (y - y0) * batter), y0), at(i, h, y - 0.5), at(i, h + 0.16, y - 0.45), at(i, h + 0.16, y - 0.2), at(i, h, y - 0.15), at(i, h, y + par), at(i, h - 0.5, y + par), at(i, h - 0.5, y), at(i, -h, y), at(i, -h - 0.05, inner ? Math.min(G[i], this.ground(path[i][0] - N[i][0] * (h + 1), path[i][1] - N[i][1] * (h + 1))) - 1.2 : y - 0.4)]; };
    // Long faces are cut into lifts so the stones keep their shape and the wall its slight unevenness.
    let A = F(0); for (let i = 0; i + 1 < n; i++) { const B = F(i + 1); for (let j = 0; j + 1 < A.length; j++) { const lifts = j === 0 ? (this.low ? 1 : Math.max(1, Math.min(4, Math.round((A[1].y - A[0].y) / 5)))) : 1; for (let q = 0; q < lifts; q++) { const e = (P, t) => P[j].clone().lerp(P[j + 1], t); b.quad(e(B, q / lifts), e(A, q / lifts), e(A, (q + 1) / lifts), e(B, (q + 1) / lifts), null, 0, this.low ? 1 : 0); } } A = B; }
    for (const [i, f] of [[0, 1], [n - 1, -1]]) { const P = F(i); const q = (a, c, d, e) => (f > 0 ? b.quad(a, c, d, e) : b.quad(c, a, e, d)); q(P[0], P[9], P[8], P[1]); }
    if (merlons) { let s = 0; const st = 1.0; for (let i = 0; i + 1 < n; i++) { const a = at(i, h - 0.25, Y[i] + par), c = at(i + 1, h - 0.25, Y[i + 1] + par), l = Math.hypot(c.x - a.x, c.z - a.z), ry = Math.atan2(N[i][0], N[i][1]); for (; s < l; s += st) { const p = a.clone().lerp(c, s / l); S.m.push([p.x, p.y - 0.14, p.z, [1, mh + 0.14, 1], ry]); } s -= l; } }
    return Y;
  }
  // A round bastion of radius r: its walk at y. bell: how far it swells below its drum (0 for a plain taper).
  bastion(key, x, z, r, y, { bell = 0, drum = 3.6, par = 0.9, mh = 1.15, foot = null, taper = 0.09, sides = this.low ? 14 : 28, arc = null } = {}) {
    const S = this.builder(key), b = S.b; let g = Infinity; for (let k = 0; k < 12; k++) for (const q of [r, r * (1.2 + bell)]) g = Math.min(g, this.ground(x + Math.sin(k / 12 * 2 * PI) * q, z + Math.cos(k / 12 * 2 * PI) * q)); const y0 = foot ?? g - 2.5, d = Math.min(drum, (y - y0) * 0.6), P = [];
    if (bell) { const w = r * bell, h = Math.max(2, Math.min(y - d - y0, r * 1.5)), m = this.low ? 5 : 9; P.push([r + w, y0]); for (let i = 0; i <= m; i++) { const t = 1 - i / m; P.push([r + 0.12 + w * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2.1)) * (0.2 + 0.8 * Math.min(1, t * 3)), y - d - h * t]); } P.push([r + 0.12, y - d + 0.02]); }
    else P.push([r + (y - d - y0) * taper + 0.1, y0], [r + 0.1, y - d]);
    P.push([r, y - 0.5], [r + 0.18, y - 0.45], [r + 0.18, y - 0.2], [r, y - 0.15], [r, y + par], [r - 0.5, y + par], [r - 0.5, y], [0, y]); b.at().lathe(P, { x, z, sides });
    const n = Math.max(6, Math.round(2 * PI * r / 1.02)); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * 2 * PI; if (arc && !arc(a)) continue; const ap = (r - 0.25) * Math.cos(PI / sides) / Math.cos(((a / (2 * PI) * sides) % 1 - 0.5) * 2 * PI / sides); S.m.push([x + Math.sin(a) * ap, y + par - 0.14, z + Math.cos(a) * ap, [1, mh + 0.14, 1], a]); }
    return this;
  }
  // A ruined wall of rubble from (x0, z0) to (x1, z1), h high and t thick, its head broken; doors: [[along, width, height], ...].
  broken(key, x0, z0, x1, z1, h, { t = 0.8, y = null, seed = 1, wear = 0.5, step = 0.7, doors = [] } = {}) {
    const S = this.builder(key), b = S.b, L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / (this.low ? step * 2 : step))), ry = -Math.atan2(z1 - z0, x1 - x0), g = y ?? Math.min(this.ground(x0, z0), this.ground(x1, z1)), top = (u) => h * (1 - wear * Math.pow(noise(u * 0.13 + seed * 7.3, seed, 1), 1.2) * 1.3) + (noise(u * 1.1, seed * 3.1, 2) - 0.5) * 0.7 * Math.min(1, h / 3);
    b.at(x0, g, z0, ry); let last = null; for (let i = 0; i < n; i++) { const a = L * i / n, c = L * (i + 1) / n, d = doors.find(([m, w]) => (a + c) / 2 > m - w / 2 && (a + c) / 2 < m + w / 2), lo = d ? d[2] : -1, q = Math.max(d ? d[2] + 0.6 : 0.4, Math.round(top(a) / 0.24) * 0.24); b.block(c - a, q - lo, t, (a + c) / 2, lo, 0); if (d) b.under(c - a, t, (a + c) / 2, lo, 0); last = q; }
    b.at(); void last; return this;
  }
  mesh(put, mats) { const geo = merlonGeometry(this.low); for (const [key, { b, m }] of this.sets) { const M = mats(key); if (b.i.length) put(b.mesh(M), key); if (m.length) put(many(geo, M, m), key); } }
}

/* ---------- pieces placed many times: each stands on y = 0, facing +z ---------- */
// A balcony window (jharokha): brackets, a carved apron, two pillars in front, eave and little ribbed dome. 1.9 m wide, about 4.6 high.
export function jharokha(low, { dome = true, w = 1.9, d = 0.95 } = {}) {
  const b = new Mughal(); for (const s of [-1, 0, 1]) for (let i = 0; i < 3; i++) b.block(0.17, 0.2, 0.26 + i * 0.27, s * (w / 2 - 0.16), -0.62 + i * 0.2, (0.26 + i * 0.27) / 2); b.block(w + 0.16, 0.13, d + 0.1, 0, -0.02, d / 2).under(w + 0.16, d + 0.1, 0, -0.02, d / 2);
  b.block(w, 0.68, 0.14, 0, 0.11, d - 0.07, { r: { l: C.petals, tile: 0.68 } }); for (const s of [-1, 1]) b.block(0.14, 0.68, d, s * (w / 2 - 0.07), 0.11, d / 2); b.block(w + 0.1, 0.08, 0.24, 0, 0.79, d - 0.07);
  for (const s of [-1, 1]) for (const z of [d - 0.12, 0.08]) b.lathe([[0.1, 0.84], [0.075, 0.95], [0.07, 1.85], [0.12, 1.98], [0.15, 2.05]], { x: s * (w / 2 - 0.12), z, sides: 8 }); b.block(w, 0.24, d, 0, 2.04, d / 2, { r: { l: C.scroll }, all: true }).under(w, d, 0, 2.04, d / 2); eaves(b, w, d, 2.28, 0.42); b.block(w, 0.3, d, 0, 2.5, d / 2);
  if (dome) { const r = Math.min(w, d * 1.6) * 0.46; b.turned([[r, 2.8], [r * 1.04, 3.0], [r * 0.95, 3.28], [r * 0.68, 3.55], [r * 0.3, 3.7], [0.12, 3.74], [0.16, 3.84], [0.05, 3.95], [0, 4.2]], { z: d / 2, seg: low ? 12 : 32, ribs: low ? 0 : 12, amp: 0.08 }); } return b.geometry();
}
// A sloping eave round a block w × d whose back lies on z = 0 (or centred, with `free`).
export function eaves(b, w, d, y, out, { free = false, th = 0.07, drop = out * 0.45 } = {}) {
  const zc = free ? 0 : d / 2, X = w / 2, Z0 = zc - d / 2, Z1 = zc + d / 2, e = out, y1 = y - drop, a = [[-X, Z1], [X, Z1], [X, Z0], [-X, Z0]], o = [[-X - e, Z1 + e], [X + e, Z1 + e], [X + e, free ? Z0 - e : Z0], [-X - e, free ? Z0 - e : Z0]];
  for (let i = 0; i < 4; i++) { if (i === 2 && !free) continue; const k = (i + 1) % 4, p = (l, yy) => [V(l[i][0], yy, l[i][1]), V(l[k][0], yy, l[k][1])], [A0, B0] = p(o, y1), [A1, B1] = p(a, y + th), [A2, B2] = p(o, y1 - th), [A3, B3] = p(a, y); b.quad(A0, B0, B1, A1); b.quad(A2, B2, B0, A0); b.quad(B2, A2, A3, B3); }
  return b;
}
// An open kiosk (chhatri) on four or more pillars with a ribbed dome: r to the pillars, h to the eave.
export function kiosk(low, { r = 1, h = 2, n = 4, ribs = 12, rise = 1.1 } = {}) {
  const b = new Mughal(), sd = n === 4 ? 4 : n, R4 = r * 1.12; b.lathe([[R4 * 1.12, 0], [R4 * 1.12, 0.16], [R4, 0.18], [0, 0.18]], { sides: sd }); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * 2 * PI; b.lathe([[0.15, 0.18], [0.15, 0.34], [0.1, 0.4], [0.085, h * 0.8], [0.15, h * 0.88], [0.19, h * 0.94]], { x: Math.sin(a) * r, z: Math.cos(a) * r, sides: 8 }); }
  b.lathe([[r * 0.86, h * 0.94], [r * 1.14, h * 0.94], [r * 1.14, h * 1.08], [r * 1.62, h * 1.0], [r * 1.62, h * 1.03], [r * 1.12, h * 1.17], [r * 1.12, h * 1.27], [0, h * 1.28]], { sides: sd }); b.lathe([[0, h * 0.95], [r * 1.0, h * 0.95]].reverse(), { sides: sd });
  const y = h * 1.27, q = r * 0.98, k = r * rise; b.turned([[q * 0.94, y], [q, y + k * 0.18], [q * 0.98, y + k * 0.4], [q * 0.82, y + k * 0.68], [q * 0.52, y + k * 0.9], [q * 0.2, y + k], [0.1 * r, y + k * 1.02], [0.17 * r, y + k * 1.1], [0.06 * r, y + k * 1.2], [0.1 * r, y + k * 1.28], [0, y + k * 1.5]], { seg: low ? 16 : 48, ribs: low ? 0 : ribs, amp: 0.07 }); return b.geometry();
}
// A pierced stone screen 1 × 1 m of plus-shaped holes, n across, its back on z = 0.
export function screen(n = 4) { const b = new Mughal(), cav = [], fill = (v) => { while (cav.length < b.p.length / 3) cav.push(v); }; b.block(1, 1, 0.08, 0, 0, 0.04); fill(0.86); const u = 0.86 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -0.43 + (i + 0.5) * u, y = 0.07 + (j + 0.5) * u; b.rect(x - u * 0.34, x + u * 0.34, y - u * 0.13, y + u * 0.13, 0.09).rect(x - u * 0.13, x + u * 0.13, y + u * 0.13, y + u * 0.34, 0.09).rect(x - u * 0.13, x + u * 0.13, y - u * 0.34, y - u * 0.13, 0.09); } fill(0.02); const g = b.geometry(); g.setAttribute('cav', new THREE.Float32BufferAttribute(cav, 1)); return g; }
// A pot-and-foliage pilaster 1 high.
export function pilaster(low) { const b = new Masonry(0); b.block(0.2, 0.12, 0.14, 0, 0, 0.03).block(0.17, 0.2, 0.12, 0, 0.12, 0.03, { r: { l: C.scroll, tile: 0.2, d: 0.01 } }).block(0.21, 0.05, 0.16, 0, 0.32, 0.03); b.turned([[0.075, 0.37], [0.1, 0.42], [0.075, 0.48], [0.07, 0.68], [0.1, 0.72], [0.07, 0.76]], { z: 0.04, seg: low ? 8 : 14 }); b.block(0.2, 0.05, 0.16, 0, 0.76, 0.03).block(0.28, 0.1, 0.2, 0, 0.81, 0.04, { r: { l: C.petals, d: 0.008 } }).block(0.34, 0.09, 0.24, 0, 0.91, 0.05); return dressSmooth(b.geometry()); }

// A pointed gateway through a block w × h × d standing on y at (x, z): two bodies either side of the passage.
export function gatehouse(b, x, y, z, ry, w, h, d, pw, ph) {
  const P = arch(pw / 2, ph * 0.62, ph, 12), F = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  for (const r of [0, PI]) { b.m = F.clone().multiply(new THREE.Matrix4().makeRotationY(r)).multiply(new THREE.Matrix4().makeTranslation(0, 0, d / 2)); b.pierced(-w / 2, w / 2, 0, h, P, 0); b.rect(-w / 2, -pw / 2, -3, 0, 0).rect(pw / 2, w / 2, -3, 0, 0); b.archivolt(P, 0, 0.34, 0, 0.12); b.frame(-pw / 2 - 1.0, pw / 2 + 1.0, 0, ph + 0.9, 0.25, 0.12); }
  b.m = F.clone(); soffit(b, P, d / 2, -d / 2, 0); for (const s of [-1, 1]) b.quad(V(s * w / 2, -3, s * d / 2), V(s * w / 2, -3, -s * d / 2), V(s * w / 2, h, -s * d / 2), V(s * w / 2, h, s * d / 2)); b.quad(V(-w / 2, h, d / 2), V(w / 2, h, d / 2), V(w / 2, h, -d / 2), V(-w / 2, h, -d / 2)); return b;
}

// A flight of steps w wide going down h towards +z from (x, y + h, z).
export function flight(b, x, y, z, ry, w, h, { tread = 0.3, rise = 0.19, sink = 0.8 } = {}) { const n = Math.max(2, Math.round(h / rise)); b.at(x, y, z, ry); for (let i = 0; i < n; i++) b.block(w, h * (n - i) / n + sink, tread + 0.02, 0, -sink, (i + 0.5) * tread); return n * tread; }

// A small arched window 1 wide and 1.7 high, dark within its frame.
export function archWindow(low) { const b = new Mughal(), cav = [], P = arch(0.36, 0.95, 1.4, low ? 3 : 7); b.slab(-0.55, 0.55, -0.14, 0, 0, 0.16); b.archivolt(P, 0, 0.12, 0, 0.07); while (cav.length < b.p.length / 3) cav.push(0.86); b.face([[-0.36, 0], ...P, [0.36, 0]], 0.02); while (cav.length < b.p.length / 3) cav.push(0.02); const g = b.geometry(); g.setAttribute('cav', new THREE.Float32BufferAttribute(cav, 1)); return g; }

/* ---------- temples of Mewar ---------- */
// A shrine under a curved spire, its foot (half-width a) at (x, y, z), facing ry; H to the pot's tip. K: Kalinga; b: its stone.
export function nagara(K, b, key, x, y, z, ry, a, H, { wall = H * 0.3, low = false, ribs = 28 } = {}) {
  const P = rathaPlan([[a * 0.8, a * 0.8], [a * 0.6, a * 0.92], [a * 0.34, a * 1.03]]), at = (r) => { b.at(x, y, z, ry); return r; }, h = H - wall, th = h * 0.7, n = K.low ? 9 : 20, s = (t) => 1 - 0.18 * t - 0.44 * t ** 2.1, u = wall;
  at(); b.loft(P, [{ y: -0.6, o: a * 0.22 }, { y: u * 0.08, o: a * 0.22 }, { y: u * 0.09, o: a * 0.13, r: { l: C.petals } }, { y: u * 0.17, o: a * 0.14 }, { y: u * 0.18, o: a * 0.05, r: { l: C.scroll } }, { y: u * 0.27, o: a * 0.05 }, { y: u * 0.28, o: a * 0.1 }, { y: u * 0.33, o: 0.02 }, { y: u * 0.35, o: 0.02, r: { l: C.couples, d: 0.1 } }, { y: u * 0.72, o: 0.02 }, { y: u * 0.73, o: 0.09, r: { l: C.petals } }, { y: u * 0.82, o: 0.1 }, { y: u * 0.84, o: a * 0.2 }, { y: u * 0.88, o: a * 0.22 }, { y: u, o: 0.03 }]);
  const R = []; for (let i = 0; i < n; i++) { const c = th / n, q = u + i * c; R.push({ y: q + 0.01, s: s(i / n) * 0.97, r: i % 3 === 0 && !low ? { l: C.petals, d: 0.03 } : undefined }, { y: q + c * 0.68, s: s((i + 0.68) / n) * 0.97, o: 0.015 }, { y: q + c * 0.7, s: s((i + 0.7) / n) * 0.93 }, { y: q + c, s: s((i + 1) / n) * 0.93 }); } b.loft(P, R);
  const r = a * s(1), Y = u + th, k = h * 0.3; b.turned([[r * 0.8, Y - 0.05], [r * 0.7, Y + k * 0.1], [r * 0.7, Y + k * 0.16]], { seg: K.low ? 12 : 32 }).turned([[r * 0.6, Y + k * 0.13], [r * 1.06, Y + k * 0.18], [r * 1.18, Y + k * 0.3], [r * 1.04, Y + k * 0.42], [r * 0.55, Y + k * 0.46]], { seg: K.low ? 40 : ribs * 5, ribs, amp: 0.1 }).turned([[r * 0.55, Y + k * 0.44], [r * 0.6, Y + k * 0.5], [r * 0.22, Y + k * 0.58], [r * 0.4, Y + k * 0.7], [r * 0.38, Y + k * 0.8], [r * 0.12, Y + k * 0.86], [r * 0.16, Y + k * 0.91], [0, Y + k]], { seg: K.low ? 10 : 24 });
  const c = Math.cos(ry), e = Math.sin(ry), w = (px, pz) => [x + px * c + pz * e, z - px * e + pz * c]; for (const i of [-1, 1]) for (const j of [-1, 1]) { const [X, Z] = w(i * a * 0.72, j * a * 0.72); K.put('mini', key, X, y + u, Z, [a * 0.5, h * 0.3, a * 0.5], ry); } for (const f of [0, PI / 2, PI, -PI / 2]) for (const [d, hh, ww] of [[0.88, 0.36, 0.62], [0.62, 0.58, 0.72]]) { const [X, Z] = w(Math.sin(f) * a * d, Math.cos(f) * a * d); K.put('mini', key, X, y + u, Z, [a * ww, h * hh, a * ww], ry + f); }
  return y + H;
}
// An open pillared porch or hall w × d on a plinth ph high, pillars h high, under a stepped roof.
export function porch(K, b, key, x, y, z, ry, w, d, ph, h, { nx = 2, nz = 2, steps = 4, rise = w * 0.3, seat = true, stair = true, back = false, pillar = 'pillar' } = {}) {
  const B4 = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], c = Math.cos(ry), e = Math.sin(ry), W = (px, pz) => [x + px * c + pz * e, z - px * e + pz * c]; b.at(x, y, z, ry).loft(B4, [{ y: -0.8, o: 0.42 }, { y: ph * 0.25, o: 0.42 }, { y: ph * 0.27, o: 0.25, r: { l: C.petals } }, { y: ph * 0.6, o: 0.25 }, { y: ph * 0.62, o: 0.36 }, { y: ph, o: 0.34 }]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1 || w > 9) { const [X, Z] = W(-w / 2 + 0.3 + (w - 0.6) * i / (nx - 1), -d / 2 + 0.3 + (d - 0.6) * j / (nz - 1)); K.put(pillar, key, X, y + ph, Z, [Math.max(1.6, h * 0.62), h, Math.max(1.6, h * 0.62)], ry); }
  const T = ph + h; b.loft(B4, [{ y: T, o: 0.02, r: { l: C.scroll } }, { y: T + 0.38, o: 0.05 }, { y: T + 0.36, o: 0.95 }, { y: T + 0.46, o: 0.98 }, { y: T + 0.86, o: 0.1 }, { y: T + 0.88, o: 0.1, r: { l: C.petals } }, { y: T + 1.2, o: 0.12 }]); b.under(w, d, 0, T, 0); eaves(b, w, d, T + 0.37, 0.9, { free: true, th: 0.04, drop: 0.32 });
  if (seat) for (const s of [-1, 1]) b.block(0.5, 0.7, d - 1, s * (w / 2 - 0.2), ph, 0, { r: { l: C.medallions, tile: 0.7 }, all: true }); if (back) b.block(w - 0.2, h, 0.5, 0, ph, -d / 2 + 0.25);
  const R = [], n = steps, S = (t) => 0.98 - 0.72 * t; for (let i = 0; i < n; i++) { const q = T + 1.2 + rise * i / n, g = rise / n; R.push({ y: q, s: S(i / n), r: { l: C.petals, d: 0.03 } }, { y: q + g * 0.5, s: S(i / n) }, { y: q + g * 0.52, s: S(i / n) * 0.93 }, { y: q + g, s: S((i + 1) / n) * 0.97 }); } if (n) { b.loft(B4, R); const r = Math.min(w, d) * 0.13, Y = T + 1.2 + rise; b.turned([[r * 1.3, Y - 0.05], [r * 1.7, Y + r * 0.5], [r * 1.2, Y + r * 1.0], [r * 0.5, Y + r * 1.2], [r * 0.7, Y + r * 1.5], [r * 0.3, Y + r * 1.9], [0, Y + r * 2.5]], { seg: K.low ? 14 : 40, ribs: K.low ? 0 : 16, amp: 0.08 }); }
  if (stair) { const [X, Z] = W(0, d / 2 + 0.4); flight(b, X, y, Z, ry, Math.min(2.6, w * 0.6), ph); } return y + T + 1.2 + rise;
}
