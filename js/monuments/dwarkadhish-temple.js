import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { clothGeometry, clothZ, doubleSided, surface, mat, mesh, cyl, at, M } from '../helpers.js';
import { detail } from '../detail.js';
import { loadBin } from '../real/load.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry, rathaPlan } from '../real/masonry.js';
import { paintedMaterials, Towers, loadDeities } from '../real/stucco.js';
import { box4, wall, gateBase } from '../real/southern.js';
import { Kalinga, FACES4, courses, miniRekha, mundi, porchPillar, potGeometry } from '../real/kalinga.js';
import { addDetails, SITE } from '../details/dwarkadhish-temple.js';

// The Dwarkadhish temple (Jagat Mandir) at Dwarka, of the 15th and 16th centuries. It faces west (+z); the
// Gomti lies to the south (+x). A sanctum under a tall spire, and before it a hall of five pillared storeys,
// together about 29 m from east to west and 23 m across. The height is given as anything from 43 to 78 m;
// 170 ft (51.8 m), the figure that fits a building of that length in photographs, is used here. The rest is
// judged from photographs. y = 0 is the court, TER above the riverside. Metres.
const PI = Math.PI, E = PI / 2, TER = 6, P0 = 1.6, F = 3.8, TZ = -8.7, X = 31, Z0 = -33, Z1 = 37, GZ = 5;
const lift = (l) => l.map(([x, y, z, s]) => [x, y + TER, z, s]);

export async function buildDwarkadhish() {
  const low = detail.low, [S, P, geos, figs] = await Promise.all([stoneMaterials({ parallax: !low }), paintedMaterials(), loadDeities(), loadBin('figures-low')]);
  const G = S.dwarka, g = new THREE.Group(), f = new THREE.Group(); f.position.y = TER; g.add(f);
  const T = new Towers({ ...P, plain: G, plainPiece: G }, geos), K = new Kalinga({ T, low });
  const part = (o, key, to = f) => { if (key) tag(o, key, { keep: true }); to.add(o); return o; };
  const P2 = (cx, cz, a, l, d) => [cx + Math.sin(a) * d + Math.cos(a) * l, cz + Math.cos(a) * d - Math.sin(a) * l];
  let fig = 0, gn = 0; const lady = (key, x, y, z, a, h) => K.put('fig' + [0, 3, 1, 4, 5, 2, 6, 7][fig++ % 8], key, x, y, z, h / 2.0, a), god = (key, x, y, z, a, h, near) => K.god(key, [0, 1, 3, 2, 0, 5, 1, 4][gn++ % 8], x, y, z, a, h, near);

  /* ---------- the plinth ---------- */
  { const p = new Masonry(0.03), pl = [[-10.6, 14.6], [-3.6, 14.6], [-3.6, 15.6], [3.6, 15.6], [3.6, 14.6], [10.6, 14.6], [10.6, -2.2], [7.4, -2.2], [7.4, -15.8], [-7.4, -15.8], [-7.4, -2.2], [-10.6, -2.2]]; p.at(0, 0, 0).loft(pl, [{ y: 0, o: 0.7 }, { y: 0.25, o: 0.7 }, { y: 0.28, o: 0.45, r: { l: C.petals } }, { y: 0.5, o: 0.48 }, { y: 0.52, o: 0.25, r: { l: C.elephants, d: 0.06 } }, { y: 0.95, o: 0.25 }, { y: 0.97, o: 0.4 }, { y: 1.1, o: 0.4 }, { y: 1.12, o: 0.25, r: { l: C.march, d: 0.05 } }, { y: 1.42, o: 0.25 }, { y: 1.44, o: 0.45 }, { y: P0, o: 0.42 }]); part(p.mesh(G), 'plinth'); }

  /* ---------- the sanctum: five storeys of wall ---------- */
  const TW = 6.2, sp = rathaPlan([[5.5, 5.5], [4.25, 5.85], [2.5, TW]]), b = new Masonry(0.03), WT = P0 + 5 * F, R = [{ y: P0, o: 0.35 }, { y: P0 + 0.3, o: 0.35 }, { y: P0 + 0.34, o: 0.15, r: { l: C.petals } }, { y: P0 + 0.6, o: 0.15 }, { y: P0 + 0.62, o: 0 }];
  for (let k = 1; k <= 5; k++) { const y = P0 + k * F; R.push({ y: y - 0.85, o: 0, r: { l: k % 2 ? C.scroll : C.medallions, d: 0.05 } }, { y: y - 0.45, o: 0.04 }, { y: y - 0.43, o: 0.55 }, { y: y - 0.3, o: 0.6 }, { y: y - 0.04, o: 0.18 }, { y, o: 0 }); }
  b.at(0, 0, TZ).loft(sp, R); b.at(0, 0, -2.2).block(8, WT - 0.1, 2.4); part(b.mesh(G), 'garbhagriha');
  const bal = new Masonry(0.02); for (const a of [E, PI, -E]) for (let k = 0; k < 5; k++) { const y = P0 + k * F; // on each storey a balcony, and gods in niches either side
    { const [x, z] = P2(0, TZ, a, 0, TW); bal.at(x, y, z, a); if (k) { bal.block(3.4, 0.22, 1.35, 0, -0.02, 0.6, { r: { l: C.petals }, all: true }); bal.under(3.4, 1.35, 0, -0.02, 0.6); for (const s of [-1, 1]) bal.block(0.3, 0.5, 0.9, s * 1.2, -0.5, 0.4, { r: { l: C.scroll, tile: 0.5 }, all: true }); }
      bal.block(3.2, 0.72, 0.18, 0, 0.2, 1.14, { r: { l: C.dancers }, all: true }).block(3.3, 0.1, 0.32, 0, 0.92, 1.14); for (const s of [-1, 1]) { bal.block(0.16, 0.72, 1.0, s * 1.52, 0.2, 0.6); const [u, v] = P2(x, z, a, s * 1.42, 1.08); K.put('pillar', 'balcony', u, y + 0.2, v, [2.1, 2.5, 2.1], a); }
      bal.block(3.7, 0.16, 1.5, 0, 2.7, 0.62); bal.under(3.7, 1.5, 0, 2.7, 0.62); bal.block(3.2, 0.14, 1.2, 0, 2.86, 0.5, { r: { l: C.petals } }).block(2.5, 0.14, 0.95, 0, 3.0, 0.4).block(1.8, 0.14, 0.7, 0, 3.14, 0.3); K.opening(x, y + 0.2, z, 1.5, 2.3, a); }
    for (const s of [-1, 1]) { const [x, z] = P2(0, TZ, a, s * 3.38, 5.85); K.put('mundiP', 'sculpture', x, y + 0.72, z, [2.3, 2.2, 2.0], a); const [u, v] = P2(0, TZ, a, s * 3.38, 6.02); god('sculpture', u, y + 0.95, v, a, 0.95, k < 2); if (!low || k < 2) { const [p, q] = P2(0, TZ, a, s * 4.9, 5.68); lady('sculpture', p, y + 0.75, q, a, 1.45); bal.at(p, y + 0.6, q, a).block(0.7, 0.15, 0.5); bal.block(0.8, 0.12, 0.55, 0, 1.75, 0).block(0.55, 0.12, 0.4, 0, 1.87, 0); } } }
  part(bal.mesh(G), 'balcony');

  /* ---------- the spire ---------- */
  const SH = 23.6, curve = (t) => 1 - 0.1 * t - 0.47 * Math.pow(t, 2.3), sm = new Masonry(0.03), top = K.gandi(sm, 0, WT, TZ, sp, SH, 52, (t) => 0.95 * curve(t), { cut: 0.12, d: 0.04, L: [0, C.petals, 0, 0, C.medallions] }); part(sm.mesh(G), 'shikhara');
  const cr = new Masonry(0.02); K.mastaka(cr, 0, top - 0.05, TZ, 5.9 * curve(1), 51.8 - top + 0.05, { ribs: 40, wide: 1.22 }); part(cr.mesh(G), 'amalaka');
  for (const a of FACES4) { // half-spires one over another on each face, little ones up the corners
    for (const [o, w, h] of [[4.7, 4.9, 0.74], [5.35, 3.5, 0.48], [5.95, 2.2, 0.27]]) { const [x, z] = P2(0, TZ, a, 0, o - 0.05); K.put('uru', 'urus', x, WT - 0.02, z, [w, h * SH, w * 0.92], a, -0.045); }
    for (const s of [-1, 1]) for (const [l, o, w, h] of [[3.15, 5.2, 2.0, 0.3], [2.95, 4.75, 1.9, 0.5]]) { const [x, z] = P2(0, TZ, a, s * l, o - 0.05); K.put('rekha', 'urus', x, WT - 0.02, z, [w, h * SH, w], a, -0.05); }
    for (const [t, w] of [[0, 1.9], [0.16, 1.75], [0.31, 1.6], [0.45, 1.45], [0.58, 1.3], [0.7, 1.1]]) { const r = 5.1 * 0.95 * curve(t) - 0.05; K.put('rekha', 'urus', (Math.sin(a) + Math.cos(a)) * r, WT + t * SH, TZ + (Math.cos(a) - Math.sin(a)) * r, [w, SH * 0.19, w], a); }
    const [x, z] = P2(0, TZ, a, 0, 6.0); T.put('plain', 'shikhara', 'kudu', new THREE.Matrix4().compose(new THREE.Vector3(x, WT + 0.05, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(1.9, 1.7, 0.9)), '#fff', '#fff', '#fff'); }
  // The flag, on a staff 25 ft high, streaming inland on the sea wind.
  { const d = new THREE.Group(), h = 7.6, w = 11.5, fh = 6.2, cl = (c) => doubleSided(surface(mat(c, 0.75), 'none')); d.add(cyl(0.07, 0.11, h, M.wood, 0, 0, 0, 8)); ['#c8402f', '#e0a323', '#3d7f4d', '#cf5a2c'].forEach((c, i) => d.add(at(mesh(clothGeometry(w, fh, { taper: 0.94, y0: (fh / 4) * i, y1: (fh / 4) * (i + 1), ny: 3 }), cl(c)), 0.05, h - 0.1, 0)));
    const moon = new THREE.Shape(); moon.absarc(0, 0, 0.6, -PI * 0.42, PI * 1.42, false); moon.absarc(0.3, 0.42, 0.58, PI * 1.25, -PI * 0.25, true); for (const [x, geo] of [[1.5, new THREE.CircleGeometry(0.6, 24)], [3.4, new THREE.ShapeGeometry(moon, 12)]]) { const y = -fh / 2 - (x / w) ** 2 * fh * 0.08; for (const s of [-1, 1]) d.add(mesh(geo, cl('#efe8d4'), x, h - 0.1 + y, clothZ(w, fh, x, y) + s * 0.05)); }
    part(at(d, 0.9, 50.0, TZ).rotateY(PI * 0.42), 'flag'); }

  /* ---------- the hall: five storeys of pillars, each smaller than the one below ---------- */
  const cross = (w, d, pw, pe, i = 0) => { const X1 = w / 2 - i, D = d / 2 - i, q = pw / 2 - i, z = Math.min(q, D - 1.2 + i), e = pe; return [[-X1, D], [-q, D], [-q, D + e], [q, D + e], [q, D], [X1, D], [X1, z], [X1 + e, z], [X1 + e, -z], [X1, -z], [X1, -D], [-X1, -D], [-X1, -z], [-X1 - e, -z], [-X1 - e, z], [-X1, z]]; };
  const W = [20.4, 18.8, 16.8, 14.8, 12.6], D = [15.2, 14.2, 13.0, 11.6, 10.0], BACK = -1.4, h = new Masonry(0.03), rail = new Masonry(0.025); let n0 = 0;
  W.forEach((w, k) => { const d = D[k], pw = w * 0.36, pe = k ? 1.1 : 1.3, y = P0 + k * F, cz = BACK + d / 2, pl = cross(w, d, pw, pe), ph = F - 1.05, yt = y + ph; h.at(0, 0, cz);
    h.loft(pl, [{ y: yt, o: -0.28, r: { l: C.scroll } }, { y: yt + 0.32, o: -0.24 }, { y: yt + 0.3, o: 0.62 }, { y: yt + 0.42, o: 0.68 }, { y: yt + 0.66, o: 0.12 }, { y: yt + 0.68, o: 0, r: { l: k % 2 ? C.petals : C.march, d: 0.05 } }, { y: y + F, o: 0.02 }]); h.under(w - 0.4, d - 0.4, 0, yt, 0); h.under(w + 2 * pe - 0.6, Math.min(pw, d - 2.4) - 0.3, 0, yt + 0.001, 0); h.under(pw - 0.3, d + 2 * pe - 0.6, 0, yt + 0.001, 0);
    // The core within, carved, with a dark door on each open side.
    const cw = w - 5.4, cd = d - 3.2, c0 = -1.2; h.at(0, 0, cz + c0).loft(box4(cw, cd), [{ y, o: 0.12 }, { y: y + 0.3, o: 0.12 }, { y: y + 0.32, o: 0, r: { l: C.shrines, d: 0.1 } }, { y: y + 1.7, o: 0 }, { y: y + 1.72, o: 0.06, r: { l: C.scroll } }, { y: y + 2.0, o: 0.06 }, { y: y + 2.02, o: 0 }, { y: yt + 0.05, o: 0 }]); K.opening(0, y, cz + c0 + cd / 2 + 0.1, 1.7, 2.3, 0); for (const s of [-1, 1]) K.opening(s * (cw / 2 + 0.1), y, cz + c0, 1.6, 2.3, s * E);
    const q = cross(w, d, pw, pe, 0.5), seen = new Set(), post = (x, z) => { const id = `${x.toFixed(1)},${z.toFixed(1)}`; if (seen.has(id)) return; seen.add(id); K.put('pillar', 'pillars', x, y, cz + z, [ph * 0.92, ph, ph * 0.92], 0); if (!k) n0++; };
    q.forEach(([x, z], i) => { if (i === 10) return; const [u, v] = q[(i + 1) % q.length], len = Math.hypot(u - x, v - z), m = Math.max(1, Math.round(len / 1.95)), a = Math.atan2(-(v - z), u - x), front = !k && (i === 2 || i === 7 || i === 13); for (let j = 0; j <= m; j++) post(x + (u - x) * j / m, z + (v - z) * j / m); for (let j = 0; j < m; j++) { if (front && Math.abs(j + 0.5 - m / 2) < 0.9) continue; const t = (j + 0.5) / m; rail.at(x + (u - x) * t, y, cz + z + (v - z) * t, a).block(len / m - 0.2, 0.72, 0.18, 0, 0.02, 0, { r: { l: k % 2 ? C.dancers : C.couples, d: 0.05 }, all: true }).block(len / m - 0.1, 0.1, 0.34, 0, 0.74, 0); } });
    // A ring of pillars inside on the ground floor.
    if (!k) for (const s of [-1, 1]) for (let j = 0; j < 6; j++) post(s * (cw / 2 + 1.1), -5 + j * 2.2);
    // Little domed kiosks on the shoulders of each terrace.
    if (k < 4) for (const s of [-1, 1]) for (const e of [-1, 1]) K.put('pot', 'terrace', s * (w / 2 - 0.4), y + F, cz + e * (d / 2 - 0.4), 0.9); });
  part(h.mesh(G), 'mandapa'); part(rail.mesh(G), 'rails');
  { const m = new Masonry(0.025), y = P0 + 5 * F, cz = BACK + D[4] / 2, pl = cross(W[4] - 0.6, D[4] - 0.6, W[4] * 0.36, 0.9), t = K.stepDome(m, 'roof', 0, y - 0.02, cz, pl, 4.4, 11, { s1: 0.2, half: 5.2 }); K.bell(m, 0, t - 0.05, cz, 0.36); part(m.mesh(G), 'roof'); }
  // The door of the western front, with its guardians.
  { const m = new Masonry(0.02), z = BACK + D[0] / 2 - 1.2 + (D[0] - 3.2) / 2; K.door(m, 0, P0, z, 0, 1.7, 2.0, 2, 0.16, 0.3); for (const s of [-1, 1]) god('mandapa', s * 1.7, P0, z + 0.6, 0, 1.5, true); part(m.mesh(G), 'mandapa'); const st = new Masonry(0.02); K.steps(st, 0, 16.0, 0, 5.4, P0); for (const s of [-1, 1]) { K.steps(st, s * 11.0, BACK + D[0] / 2, s * E, 4.4, P0); } part(st.mesh(G), 'plinth'); }

  /* ---------- the terrace, its wall and gates ---------- */
  { const t = new Masonry(0.05), pl = [[-X - 1, Z1 + 1], [X + 1, Z1 + 1], [X + 1, Z0 - 1], [-X - 1, Z0 - 1]]; t.loft(pl, [{ y: -TER, o: 0.6 }, { y: -TER + 0.8, o: 0.6 }, { y: -TER + 0.85, o: 0.3 }, { y: -0.75, o: 0.05 }, { y: -0.7, o: 0.3, r: { l: C.petals } }, { y: -0.3, o: 0.35 }, { y: -0.06, o: 0.35 }]); part(t.mesh(G), 'terrace');
    // Flagstones over the court.
    const pv = new Masonry(0.01); let i = 0; for (let z = Z0; z < Z1 - 0.1; z += 1.75) { i++; for (let x = -X + (i % 2 ? 0 : -1.2); x < X; x += 2.4) { const x0 = Math.max(-X, x), x1 = Math.min(X, x + 2.36), y = ((i * 7 + Math.round(x * 3)) % 5) * 0.004; if (x1 - x0 < 0.3) continue; const V = (a, c, d) => new THREE.Vector3(a, c, d); pv.quad(V(x0, y, z + 1.71), V(x1, y, z + 1.71), V(x1, y, z), V(x0, y, z)); } } part(pv.mesh(G), 'terrace'); }
  const w = new Masonry(0.04), WH = 3.8, run = (x, z, ry, len) => wall(w, x, z, ry, len, WH, 1.3); run(0, Z1, 0, X * 2 + 1.3); run(0, Z0, 0, X * 2 + 1.3); for (const s of [-1, 1]) { run(s * X, (Z0 + GZ - 5) / 2, E, GZ - 5 - Z0); run(s * X, (Z1 + GZ + 5) / 2, E, Z1 - GZ - 5); } part(w.mesh(G), 'prakara');
  for (const [s, key] of [[1, 'swarga'], [-1, 'moksha']]) { const m = new Masonry(0.03); gateBase(m, s * X, GZ, s * E, 10.4, 5.2, 7.2, { pw: 3.0, ph: 4.8 }); const pl = box4(4.6, 9.4), t = K.stepDome(m, key, s * X, 7.2, GZ, pl, 2.9, 8, { s1: 0.24, half: 2.4 }); K.bell(m, s * X, t - 0.05, GZ, 0.24);
    // Steps down from it: fifty-six to the Gomti on the south, a shorter flight to the town.
    const N = s > 0 ? 56 : 30, tr = s > 0 ? 0.33 : 0.34, x0 = X + 2.6; for (let i = 0; i < N; i++) { const h1 = TER * (N - i) / N; m.at(s * (x0 + (i + 0.5) * tr), -TER, GZ, s * E).block(8.4, h1, tr + 0.02); } for (const q of [-1, 1]) for (let i = 0; i < 7; i++) { const L = N * tr / 7, h1 = TER * (7 - i) / 7 + 0.55; m.at(s * (x0 + (i + 0.5) * L), -TER, GZ + q * 4.75, s * E).block(1.1, h1, L + 0.02, 0, 0, 0).block(1.3, 0.16, L + 0.06, 0, h1, 0); } m.at(s * (X + 1.8), -TER, GZ).block(2.2, TER, 10.6); part(m.mesh(G), key); }

  /* ---------- the lesser shrines ---------- */
  const shrine = (hall) => { const m = new Masonry(0.025), pl = rathaPlan([[1.9, 1.9], [1.35, 2.05], [0.75, 2.2]]), H = 4.0, c = (t) => 1 - 0.12 * t - 0.44 * t ** 2.3; m.at(0, 0, 0).loft(pl, [{ y: 0, o: 0.45 }, { y: 0.3, o: 0.45 }, { y: 0.33, o: 0.25, r: { l: C.petals } }, { y: 0.65, o: 0.27 }, { y: 0.68, o: 0.1, r: { l: C.scroll } }, { y: 0.95, o: 0.1 }, { y: 0.98, o: 0, r: { l: C.shrines, d: 0.1 } }, { y: 2.9, o: 0 }, ...courses(2.95, 3.5, 2, 0.06, 0.16), { y: 3.52, o: 0.5 }, { y: 3.62, o: 0.54 }, { y: 3.85, o: 0.15 }, { y: H, o: 0 }]); const q = K.gandi(m, 0, H, 0, pl, 5.6, low ? 9 : 20, c, { cut: 0.06, d: 0.03 }); K.mastaka(m, 0, q, 0, 2.05 * c(1), 2.2, { ribs: low ? 12 : 20, wide: 1.2, seg: low ? 36 : 100 });
    if (hall) { const p = box4(4.4, 3.8), z = 4.0; m.at(0, 0, z).loft(p, [{ y: 0, o: 0.4 }, { y: 0.3, o: 0.4 }, { y: 0.33, o: 0.2, r: { l: C.petals } }, { y: 0.7, o: 0.2 }, { y: 0.72, o: 0, r: { l: C.dancers, d: 0.07 } }, { y: 1.7, o: 0 }]); for (const s of [-1, 1]) for (const e of [-1, 1]) m.at(s * 2.0, 1.7, z + e * 1.7).block(0.36, 1.6, 0.36, 0, 0, 0, { r: { l: C.scroll, tile: 0.36 }, all: true }); m.at(0, 0, z).loft(p, [{ y: 3.2, o: 0, r: { l: C.scroll } }, { y: 3.5, o: 0.03 }, { y: 3.48, o: 0.5 }, { y: 3.6, o: 0.54 }, { y: 3.85, o: 0.1 }, { y: 4.0, o: 0 }]); m.under(4.4, 3.8, 0, 3.2, 0); const pots = K.stepDome(m, 'x', 0, 4.0, z, p, 1.7, 6, { s1: 0.24, pots: false }); K.bell(m, 0, pots, z, 0.18, low ? 24 : 72); }
    return m.geometry(); }, sg = [shrine(false), shrine(true)];
  for (const [x, z, s, a, t] of [[-21, -9, 1.25, 0, 1], [21, -13, 1.25, 0, 1], [-22, -26, 0.95, 0, 0], [-11, -27, 0.95, 0, 0], [0, -27, 1.0, 0, 0], [11, -27, 0.95, 0, 0], [22, -27, 0.95, 0, 0], [-25, 20, 0.85, E, 0], [-25, 29, 0.85, E, 0], [24, 26, 0.95, -E, 0]]) { K.put('shrine' + t, 'shrines', x, 0, z, s, a); const o = (t ? 5.95 : 2.24) * s; K.opening(x + Math.sin(a) * o, 0.7 * s, z + Math.cos(a) * o, 1.1 * s, 1.9 * s, a); }

  const dark = new THREE.MeshStandardMaterial({ color: '#0d0b09', roughness: 1 }); dark.userData.surface = 'real';
  const kinds = { uru: [miniRekha(low, 24), G], rekha: [miniRekha(low), G], mundiP: [mundi('pidha', low), G], pillar: [porchPillar(low), G], pot: [potGeometry(low), G], shrine0: [sg[0], G], shrine1: [sg[1], G] }; figs.forEach((q, i) => { kinds['fig' + i] = [q, G]; });
  T.flush((o, key) => part(o, key)); K.flush(kinds, part, dark);
  await addDetails(g, { low, X, Z0, Z1, GZ, S, part: (o, k) => part(o, k, g) });
  return { lifelike: true, site: SITE, north: [-1, 0], hour: 15.6, views: VIEWS, parts: NAMES, group: g, focus: f, frame: [-12, TER, -16, 12, TER + 52, 16], view: [1, 0.12, 0.85], zoom: 0.88, target: [0, TER + 27, -2], fog: 11, minElevation: 0.02 };
}

const NAMES = [
  { key: 'shikhara', kind: 'shikhara', name: 'Spire', count: 1, at: [[0, 34, TZ, 38]], note: 'The spire over Krishna’s sanctum stands 170 ft (52 m) above the court. Figures from 43 to 78 m are also quoted.' },
  { key: 'urus', kind: 'urushringa', name: 'Clustered little spires', count: 1, at: [[6, 26, TZ, 16], [0, 26, TZ - 6, 16]], note: 'Half-spires lean one over another on each face, and little ones climb the corners.' },
  { key: 'amalaka', kind: 'amalaka', name: 'Amalaka and pot', count: 1, at: [[0, 47, TZ, 10]], note: 'A ribbed stone cushion and a pot crown the spire.' },
  { key: 'flag', kind: 'flag', name: 'The great flag', count: 1, at: [[1, 54, TZ - 4, 14]], note: 'Fifty-two yards of cloth, with the sun and the moon on it. It is changed several times a day.' },
  { key: 'garbhagriha', kind: 'garbhagriha', name: 'Sanctum', count: 1, at: [[6.4, 10, TZ, 24]], note: 'Five storeys of wall stand beside the five of the hall. Krishna is worshipped here as king of Dwarka.' },
  { key: 'balcony', kind: 'jharokha', name: 'Balconies', count: 15, at: [[7.2, 11, TZ, 8], [0, 11, TZ - 7.2, 8]], note: 'One on each storey, on three sides of the sanctum.' },
  { key: 'sculpture', kind: 'sculpture', name: 'Figures on the walls', count: 1, at: [[6, 3.6, TZ - 3.4, 6], [3.4, 3.6, TZ - 6, 6]], note: 'Gods in niches, and dancers between them.' },
  { key: 'mandapa', kind: 'mandapa', name: 'Five-storeyed hall', count: 1, at: [[0, 11, 14, 26]], note: 'Five pillared floors, one over another, each standing back from the one below.' },
  { key: 'pillars', kind: 'column', name: 'Pillars', count: 1, at: [[9, 3.4, 13, 8], [8, 7, 12, 8]], note: 'The building is said to rest on 72 pillars (some accounts say 60).' },
  { key: 'rails', kind: 'balustrade', name: 'Balustrades', count: 1, at: [[6, 6, 13.6, 8]], note: 'Carved panels run between the pillars of every floor.' },
  { key: 'roof', kind: 'pidaroof', name: 'Stepped roof', count: 1, at: [[0, 23.5, 3.6, 14]], note: 'A roof of small steps, set with little pots, over the topmost floor.' },
  { key: 'plinth', kind: 'plinth', name: 'Plinth', count: 1, at: [[8, 0.8, 15, 8]], note: 'Bands of petals, elephants and marching men run round it.' },
  { key: 'swarga', kind: 'gateway', name: 'Swarga Dwar and its 56 steps', count: 1, at: [[X + 8, 1, GZ, 24]], note: 'The gate of heaven, on the south. Pilgrims climb its fifty-six steps from the Gomti.' },
  { key: 'moksha', kind: 'gateway', name: 'Moksha Dwar', count: 1, at: [[-X, 5, GZ, 14]], note: 'The gate of liberation, on the north, towards the town.' },
  { key: 'shrines', kind: 'shikhara', name: 'Lesser shrines', count: 10, at: [[21, 6, -11, 14], [-21, 6, -7, 14], [0, 5, -27, 12]], note: 'Krishna’s kin have shrines of their own round the court; their places here are judged by eye.' },
  { key: 'prakara', kind: 'prakara', name: 'Court wall', count: 1, at: [[-14, 2, Z1, 10], [X, 2, 24, 10]], note: 'It runs round the terrace, about 6 m above the river front.' },
  { key: 'terrace', kind: 'terrace', name: 'Terrace', count: 1, at: [[X, -3, -18, 12]], note: 'The court stands on a walled mound over the Gomti.' },
].map((n) => ({ ...n, at: lift(n.at) }));
const VIEWS = [
  { id: 'river', name: 'From the Gomti', pos: [104, 3, 40], target: [0, 15.5, -2], fov: 46 },
  { id: 'spire', name: 'Spire and flag', pos: [33, 27, 9], target: [0, 36, TZ], fov: 56 },
  { id: 'storeys', name: 'Five storeys of pillars', pos: [22, 8, 29], target: [1, 11.5, 5], fov: 54 },
  { id: 'porch', name: 'Western porch', pos: [5.5, 2.6, 25.5], target: [0, 5, 13], fov: 56 },
  { id: 'wall', name: 'Balconies and gods', pos: [20.5, 6.5, -1.5], target: [6, 7.6, TZ - 0.6], fov: 50 },
  { id: 'steps', name: 'Fifty-six steps', pos: [58, -4, 13], target: [30, 5.5, 4], fov: 52 },
  { id: 'court', name: 'Court of shrines', pos: [47, 25, -34], target: [0, 5, -11], fov: 50 },
].map((v) => ({ ...v, pos: [v.pos[0], v.pos[1] + TER, v.pos[2]], target: [v.target[0], v.target[1] + TER, v.target[2]] }));
