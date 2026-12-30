import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { flag, M, at } from '../helpers.js';
import { detail } from '../detail.js';
import { loadBin } from '../real/load.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry, rathaPlan } from '../real/masonry.js';
import { paintedMaterials, Towers, loadDeities } from '../real/stucco.js';
import { box4, wall, gateBase } from '../real/southern.js';
import { Kalinga, FACES4, courses, miniRekha, mundi, porchPillar, potGeometry } from '../real/kalinga.js';
import { addDetails, SITE } from '../details/trimbakeshwar-temple.js';

// Trimbakeshwar, below Brahmagiri near Nashik, built in black basalt by the Peshwa Balaji Bajirao between
// 1755 and 1786. It faces east (+z); north is +x. A star-shaped sanctum under a tower of the Bhumija kind
// (rows of little towers between four bands), and a square hall with porches on its three free sides. The
// court (80.77 × 66.45 m, a gate on each side, the main one on the north under a music gallery), the Nandi's
// pavilion and the lamp tower before the temple follow the Archaeological Survey; the height, 96 ft, is as
// commonly given; everything else is judged from photographs. Metres.
const PI = Math.PI, E = PI / 2, SZ = -15, HZ = 4.6, HW = 9.4, X = 33.2, Z0 = -32, Z1 = 48.8;

// A star of right-angled points round a circle r, with a broad flat face w wide, d out, on each axis.
function starPlan(r, w, d, tips = [30.5, 45, 59.5]) {
  const out = [], rad = PI / 180, del = 7.25 * rad, rv = r / (Math.sin(del) + Math.cos(del)), p = (a, q) => [Math.sin(a) * q, Math.cos(a) * q];
  for (let k = 0; k < 4; k++) { const a = k * E, q = ([x, z]) => [Math.sin(a) * z + Math.cos(a) * x, Math.cos(a) * z - Math.sin(a) * x]; out.push(q([-w / 2, d - 0.75]), q([-w / 2, d]), q([w / 2, d]), q([w / 2, d - 0.75])); out.push(p(a + tips[0] * rad - del, rv)); for (const t of tips) out.push(p(a + t * rad, r), p(a + t * rad + del, rv)); }
  return out;
}

export async function buildTrimbakeshwar() {
  const low = detail.low, [S, P, geos, figs, hampi] = await Promise.all([stoneMaterials({ parallax: !low }), paintedMaterials(), loadDeities(), loadBin('figures-low'), loadBin('hampi')]);
  const G = S.basalt, g = new THREE.Group(), f = new THREE.Group(); g.add(f);
  const T = new Towers({ ...P, plain: G, plainPiece: G }, geos), K = new Kalinga({ T, low });
  const part = (o, key, to = f) => { if (key) tag(o, key, { keep: true }); to.add(o); return o; };
  const P2 = (cx, cz, a, l, d) => [cx + Math.sin(a) * d + Math.cos(a) * l, cz + Math.cos(a) * d - Math.sin(a) * l];
  let fig = 0, gn = 0; const lady = (key, x, y, z, a, h) => K.put('fig' + [0, 3, 1, 4, 5, 2, 6, 7][fig++ % 8], key, x, y, z, h / 2.0, a), god = (key, x, y, z, a, h, near) => K.god(key, [0, 1, 2, 3, 4, 0, 5, 1][gn++ % 8], x, y, z, a, h, near);
  // The walls: bands of horses, men and scrolls at the foot, two storeys, and a deep sill of mouldings on top.
  const bands = (H) => [{ y: 0, o: 0.75 }, { y: 0.3, o: 0.75 }, { y: 0.34, o: 0.55, r: { l: C.petals } }, { y: 0.62, o: 0.6 }, { y: 0.66, o: 0.4, r: { l: C.elephants, d: 0.07 } }, { y: 1.1, o: 0.4 }, { y: 1.14, o: 0.52 }, { y: 1.3, o: 0.52 }, { y: 1.34, o: 0.3, r: { l: C.march, d: 0.06 } }, { y: 1.72, o: 0.3 }, { y: 1.76, o: 0.44, r: { l: C.petals } }, { y: 2.05, o: 0.46 }, { y: 2.09, o: 0.12, r: { l: C.scroll } }, { y: 2.42, o: 0.14 }, { y: 2.46, o: 0.34 }, { y: 2.6, o: 0.2 }, { y: 2.64, o: 0 }, { y: 4.7, o: 0 }, { y: 4.74, o: 0.16, r: { l: C.medallions } }, { y: 5.05, o: 0.18 }, { y: 5.08, o: 0.02, r: { l: C.couples, d: 0.1 } }, { y: H - 1.25, o: 0.02 }, ...courses(H - 1.2, H - 0.45, 2, 0.12, 0.3, [C.scroll, C.petals]), { y: H - 0.42, o: 0.85 }, { y: H - 0.3, o: 0.9 }, { y: H - 0.05, o: 0.45 }, { y: H, o: 0.1 }];

  /* ---------- the sanctum and its tower ---------- */
  const BH = 7.3, TH = 13.6, R = 7.5, FD = 7.7, sp = starPlan(R, 4.4, FD), b = new Masonry(0.03); b.at(0, 0, SZ).loft(sp, bands(BH));
  const curve = (t) => 1 - 0.2 * t - 0.4 * Math.pow(t, 2.1), tw = new Masonry(0.03), top = K.gandi(tw, 0, BH, SZ, sp, TH, 30, (t) => 0.97 * curve(t), { cut: 0.1, d: 0.04, L: [0, C.petals, 0, C.scroll] });
  // The four bands (latas), raised over the tower's middle faces and carved with a net of scrolls.
  for (const a of FACES4) { tw.at(0, 0, SZ, a); const n = 15; for (let i = 0; i < n; i++) { const t0 = i / n, s = curve(t0) * 0.97, s1 = curve((i + 1) / n) * 0.97, w = 3.1 * s, h = TH / n, z = FD * s; const V = (x, y, q) => new THREE.Vector3(x, y, q), y0 = BH + i * h, y1 = y0 + h - 0.06, w1 = 3.1 * s1, zz = FD * s1, o = 0.34; const rl = { l: i % 2 ? C.medallions : C.scroll, h, d: 0.07 }; tw.quad(V(-w / 2, y0, z + o), V(w / 2, y0, z + o), V(w1 / 2, y1, zz + o), V(-w1 / 2, y1, zz + o), rl, 1.5); tw.quad(V(w / 2, y0, z + o), V(w / 2, y0, z - 0.5), V(w1 / 2, y1, zz - 0.5), V(w1 / 2, y1, zz + o)); tw.quad(V(-w / 2, y0, z - 0.5), V(-w / 2, y0, z + o), V(-w1 / 2, y1, zz + o), V(-w1 / 2, y1, zz - 0.5)); tw.quad(V(-w1 / 2, y1, zz + o), V(w1 / 2, y1, zz + o), V(w1 / 2, y1, zz - 0.4), V(-w1 / 2, y1, zz - 0.4)); } }
  part(tw.mesh(G), 'shikhara');
  // Seven rows of little towers, three to each quarter, each on its own post, growing smaller as they climb.
  { const N = 7, q = 0.885, u = (1 - q) / (1 - q ** N); let t = 0; for (let i = 0; i < N; i++) { const h = u * q ** i, s0 = curve(t) * 0.97, s1 = curve(Math.min(1, t + h)) * 0.97; for (let k = 0; k < 4; k++) for (const d of [30.5, 45, 59.5]) { const a = k * E + d * PI / 180, r = (R - 0.42) * s0; K.put('rekha', 'urus', Math.sin(a) * r, BH + t * TH - (i ? 0 : 0.42), SZ + Math.cos(a) * r, [1.85 * s0, h * TH * 1.1 + (i ? 0 : 0.42), 1.85 * s0], a, -Math.atan2((R - 0.72) * (s0 - s1), h * TH) * 0.7); } t += h; } }
  // Over each middle face, at the foot of its band, a horseshoe gable with a god in it.
  for (const a of FACES4) { if (a === 0) continue; const [x, z] = P2(0, SZ, a, 0, FD + 0.05); T.put('plain', 'shikhara', 'kudu', new THREE.Matrix4().compose(new THREE.Vector3(x, BH + 0.1, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(2.5, 1.9, 1.0)), '#fff', '#fff', '#fff'); const [u, v] = P2(0, SZ, a, 0, FD + 0.42); god('shikhara', u, BH + 0.2, v, a, 1.3, true); }
  { const c = new Masonry(0.02), r = 7.3 * curve(1); c.at(0, 0, SZ); c.turned([[r * 0.95, top - 0.05], [r * 0.95, top + 0.15], [r * 0.78, top + 0.2], [r * 0.78, top + 0.75], [r * 0.9, top + 0.8]], { seg: 48 }); c.turned([[r * 0.7, top + 0.75, 0.3], [r * 1.12, top + 0.9, 1], [r * 1.34, top + 1.35, 1], [r * 1.36, top + 1.75, 1], [r * 1.2, top + 2.25, 1], [r * 0.8, top + 2.6, 0.6], [r * 0.5, top + 2.7, 0.3]], { ribs: 36, amp: 0.12, seg: low ? 108 : 252 }); c.turned([[r * 0.6, top + 2.6], [r * 0.62, top + 2.8], [r * 0.78, top + 2.9], [r * 0.7, top + 3.15], [r * 0.4, top + 3.4], [r * 0.3, top + 3.5]], { seg: 48, ribs: 16, amp: 0.08 }); part(c.mesh(G), 'amalaka'); }
  K.gilt('kalasha', 0, top + 3.4, SZ, [5.2, 5.0, 5.2]);
  { const fl = at(flag(3.4, M.saffron), 1.3, top + 3.0, SZ - 0.4); part(fl, 'flag'); }
  // Gods on the points of the star and figures in its hollows; on each middle face, a niche under a canopy.
  for (let k = 0; k < 4; k++) for (const d of [23.25, 37.75, 52.25, 66.75]) { const a = k * E + d * PI / 180, r = 6.74 + 0.28; if (Math.abs(Math.sin(a)) * r < 5.2 && Math.cos(a) > 0.6) continue; { const [px, pz] = [Math.sin(a) * r, SZ + Math.cos(a) * r]; b.at(px, 2.6, pz, a).block(0.7, 0.18, 0.5).block(0.56, 0.12, 0.42, 0, 0.18); b.block(0.8, 0.14, 0.62, 0, 2.02, 0).block(0.6, 0.12, 0.5, 0, 2.16, 0).block(0.4, 0.12, 0.38, 0, 2.28, 0); b.under(0.8, 0.62, 0, 2.02, 0); lady('sculpture', px, 2.9, pz, a, 1.62); } }
  part(b.mesh(G), 'garbhagriha');
  const balcony = (m, x, z, a, w, key) => { m.at(x, 0, z, a).block(w + 0.7, 0.3, 1.1, 0, 2.3, 0.5, { r: { l: C.petals }, all: true }).block(w + 0.3, 0.35, 0.9, 0, 1.95, 0.4, { r: { l: C.scroll }, all: true }); m.under(w + 0.7, 1.1, 0, 2.3, 0.5); for (const s of [-1, 1]) { m.turned([[0.16, 2.6], [0.18, 2.75], [0.12, 2.9], [0.12, 3.9], [0.2, 4.1], [0.2, 4.25], [0.13, 4.4]], { x: s * w / 2, z: 0.75, seg: low ? 10 : 20 }); m.block(0.34, 2.1, 0.3, s * w / 2, 2.6, 0.15, { r: { l: C.scroll, tile: 0.34 }, all: true }); } m.block(w + 0.8, 0.28, 1.25, 0, 4.4, 0.55, { r: { l: C.medallions }, all: true }); m.under(w + 0.8, 1.25, 0, 4.4, 0.55); for (let i = 0; i < 5; i++) m.block(w + 0.9 - i * 0.42, 0.16, 1.25 - i * 0.2, 0, 4.7 + i * 0.2, 0.5 - i * 0.08, { r: { l: C.petals } }).block(w + 0.6 - i * 0.42, 0.05, 1.0 - i * 0.2, 0, 4.86 + i * 0.2, 0.4 - i * 0.06); m.turned([[0.2, 5.65], [0.34, 5.75], [0.36, 5.9], [0.2, 6.05], [0.12, 6.15], [0, 6.45]], { z: 0.25, seg: 16 }); K.opening(x, 2.62, z, w * 0.72, 1.75, a); const [u, v] = [x + Math.sin(a) * 0.35, z + Math.cos(a) * 0.35]; god(key, u, 2.62, v, a, 1.6, true); };
  const nb = new Masonry(0.02); for (const a of [E, PI, -E]) { const [x, z] = P2(0, SZ, a, 0, FD); balcony(nb, x, z, a, 2.2, 'niche'); } part(nb.mesh(G), 'niche');

  /* ---------- the hall under its stepped dome ---------- */
  const hp = rathaPlan([[8.4, 8.4], [6.3, 8.8], [4.0, 9.2]]), h = new Masonry(0.03), HH = 7.1; h.at(0, 0, SZ + 8.4).block(7.4, HH, 4.6, 0, 0, 0); h.at(0, 0, HZ).loft(hp, bands(HH));
  // Pilasters at the corners of its steps, gods between them.
  for (const a of [E, -E, PI, 0]) for (const s of [-1, 1]) { for (const [l, d] of [[7.35, 8.4], [5.15, 8.8]]) { if (a === PI && l < 6) continue; const [x, z] = P2(0, HZ, a, s * l, d); K.put('mundiP', 'jangha', x, 2.62, z, [1.35 / 0.56, 2.15, 2.3], a); const [u, v] = P2(0, HZ, a, s * l, d + 0.14); god('jangha', u, 2.85, v, a, 0.92, a !== PI); } for (const [l, d] of [[8.28, 8.4], [6.42, 8.4], [6.18, 8.8], [4.12, 8.8]]) { if (a === PI && l < 6) continue; const [x, z] = P2(0, HZ, a, s * l, d); h.at(x, 2.62, z, a).block(0.24, 2.1, 0.2, 0, 0, 0.04, { r: { l: C.scroll, tile: 0.24 }, all: true }).block(0.36, 0.14, 0.32, 0, 1.75, 0.04); } }
  part(h.mesh(G), 'mandapa');
  const dm = new Masonry(0.03), dtop = K.stepDome(dm, 'dome', 0, HH - 0.02, HZ, hp, 5.0, 12, { s1: 0.2, half: 9.2 }); K.bell(dm, 0, dtop - 0.05, HZ, 0.42); part(dm.mesh(G), 'dome');

  /* ---------- the three porches ---------- */
  const pm = new Masonry(0.03), PW = 6.4, PD = 5.0, FL = 0.9, PH = 5.2, porch = (a, main) => {
    const [x, z] = P2(0, HZ, a, 0, 9.2 + PD / 2 - 0.2), turn = Math.abs(Math.sin(a)) > 0.5, pl = turn ? box4(PD, PW) : box4(PW, PD), pt = (l, o) => P2(x, z, a, l, o);
    pm.at(x, 0, z).loft(pl, [{ y: 0, o: 0.4 }, { y: 0.25, o: 0.4 }, { y: 0.28, o: 0.2, r: { l: C.elephants } }, { y: 0.66, o: 0.2 }, { y: 0.7, o: 0.32 }, { y: FL, o: 0.25 }]);
    // Seat walls with sloping backs between the pillars; the front left open.
    for (const s of [-1, 1]) { const [u, v] = pt(s * (PW / 2 - 0.2), -0.1); pm.at(u, FL, v, a).block(0.42, 0.95, PD - 0.5, 0, 0, 0, { r: { l: C.dancers, tile: 0.95 }, all: true }).block(0.62, 0.12, PD - 0.4, 0, 0.95, 0); const [p, q] = pt(s * 2.35, PD / 2 - 0.25); pm.at(p, FL, q, a).block(1.5, 0.95, 0.42, 0, 0, 0, { r: { l: C.couples }, all: true }).block(1.6, 0.12, 0.6, 0, 0.95, 0); }
    for (const l of [-PW / 2 + 0.45, -1.35, 1.35, PW / 2 - 0.45]) for (const o of [PD / 2 - 0.4, -PD / 2 + 0.75]) { if (Math.abs(l) < 2 && o < 0) continue; const [u, v] = pt(l, o); K.put('pillar', 'porch', u, FL, v, [(PH - FL) * 0.92, PH - FL, (PH - FL) * 0.92], a); }
    pm.at(x, 0, z).loft(pl, [{ y: PH, o: 0 }, { y: PH + 0.02, o: 0.05, r: { l: C.scroll } }, { y: PH + 0.4, o: 0.08 }, { y: PH + 0.36, o: 0.85 }, { y: PH + 0.5, o: 0.9 }, { y: PH + 0.85, o: 0.35 }, { y: PH + 0.9, o: 0.1, r: { l: C.medallions } }, { y: PH + 1.25, o: 0.1 }]); pm.at(x, 0, z).under(turn ? PD : PW, turn ? PW : PD, 0, PH, 0);
    const dt = K.stepDome(pm, 'porch', x, PH + 1.2, z, pl, 2.3, 7, { s1: 0.24, pots: true, half: PD / 2 }); K.bell(pm, x, dt - 0.05, z, 0.24);
    const [u, v] = P2(0, HZ, a, 0, 9.22); K.door(pm, u, FL, v, a, main ? 1.7 : 1.5, main ? 2.9 : 2.7, 4, 0.2, 0.62); const [p, q] = pt(0, PD / 2 + 0.35); K.steps(pm, p, q, a, 2.4, FL);
    for (const s of [-1, 1]) { const [c, d] = P2(0, HZ, a, s * 2.2, 9.95); god('porch', c, FL, d, a, 1.6, true); }
  }; porch(0, true); porch(E); porch(-E); part(pm.mesh(G), 'porch');

  /* ---------- the Nandi's pavilion and the lamp tower ---------- */
  { const nz = 29.5, n = new Masonry(0.02), pl = rathaPlan([[2.7, 2.7], [1.5, 3.1]]); n.at(0, 0, nz).loft(pl, [{ y: 0, o: 0.45 }, { y: 0.3, o: 0.45 }, { y: 0.34, o: 0.2, r: { l: C.march } }, { y: 0.75, o: 0.2 }, { y: 0.8, o: 0.36, r: { l: C.petals } }, { y: 1.1, o: 0.36 }, { y: 1.2, o: 0.2 }]);
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const [u, v] of [[2.35, 2.35], [1.05, 2.72]]) K.put('pillar', 'nandi', i * u, 1.2, nz + j * v, [2.9, 3.2, 2.9], 0);
    n.at(0, 0, nz).loft(pl, [{ y: 4.4, o: 0 }, { y: 4.42, o: 0.05, r: { l: C.scroll } }, { y: 4.72, o: 0.08 }, { y: 4.68, o: 0.65 }, { y: 4.8, o: 0.7 }, { y: 5.05, o: 0.3 }, { y: 5.08, o: 0.05, r: { l: C.medallions } }, { y: 5.35, o: 0.05 }]); n.under(5.4, 5.4, 0, 4.4, 0); n.under(3.0, 6.2, 0, 4.4, 0); n.under(6.2, 3.0, 0, 4.4, 0); const t = K.stepDome(n, 'nandi', 0, 5.3, nz, pl, 2.5, 8, { s1: 0.24, half: 3.1 }); K.bell(n, 0, t - 0.05, nz, 0.26); n.at(0, 1.2, nz).block(1.9, 0.35, 3.0, 0, 0, 0, { r: { l: C.petals }, all: true }); part(n.mesh(G), 'nandi'); K.put('bull', 'nandi', 0, 1.55, nz, 0.42, PI); K.steps(n, 0, nz + 3.4, 0, 2, 1.1); }
  { const n = new Masonry(0.03).at(-7.6, 0, 30); n.loft(rathaPlan([[1.5, 1.5], [0.9, 1.75]]), [{ y: 0, o: 0.35 }, { y: 0.35, o: 0.35 }, { y: 0.4, o: 0.1, r: { l: C.petals } }, { y: 0.8, o: 0.1 }, { y: 0.85, o: 0, r: { l: C.dancers } }, { y: 1.7, o: 0 }, { y: 1.75, o: 0.2 }, { y: 2.0, o: 0.1 }]); const Q = [[1.1, 2.0]]; for (let i = 0; i < 9; i++) { const y = 2.2 + i * 0.82, r = 1.0 - i * 0.062; Q.push([r, y], [r, y + 0.62], [r + 0.16, y + 0.68], [r + 0.16, y + 0.78]); } Q.push([0.42, 9.6], [0.6, 9.75], [0.62, 9.95], [0.3, 10.1], [0.2, 10.3], [0, 10.7]); n.turned(Q, { seg: low ? 24 : 48 });
    for (let i = 0; i < 9; i++) for (let k = 0; k < 8; k++) { const a = (k + (i % 2) / 2) * PI / 4, r = 1.08 - i * 0.062, y = 2.2 + i * 0.82 + 0.42; const m = n.m.clone(); n.at(-7.6 + Math.sin(a) * (r + 0.12), y, 30 + Math.cos(a) * (r + 0.12), a).block(0.16, 0.12, 0.5, 0, 0, 0).block(0.26, 0.07, 0.26, 0, 0.12, 0.16); n.under(0.16, 0.5, 0, 0, 0); n.m.copy(m); } part(n.mesh(G), 'deepmala'); }

  /* ---------- the court's walls and gates ---------- */
  const w = new Masonry(0.05), WH = 5.0, WT = 1.8, cz = (Z0 + Z1) / 2, run = (x, z, ry, len) => wall(w, x, z, ry, len, WH, WT);
  const GH = 5.4, gap = 3.6; run(-(X + gap) / 2, Z1, 0, X - gap); run((X + gap) / 2, Z1, 0, X - gap); run(-(X + gap) / 2, Z0, 0, X - gap); run((X + gap) / 2, Z0, 0, X - gap); for (const s of [-1, 1]) { const o = s > 0 ? 5.6 : gap; run(s * X, (Z0 + cz - o) / 2, E, cz - o - Z0 + WT); run(s * X, (Z1 + cz + o) / 2, E, Z1 - cz - o + WT); }
  const crest = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.15), ry = Math.atan2(x1 - x0, z1 - z0) + E; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; w.at(x, WH - 0.02, z, ry).block(0.72, 0.5, 0.42).block(0.44, 0.24, 0.42, 0, 0.5, 0); } };
  crest(-X, Z1, -gap, Z1); crest(gap, Z1, X, Z1); crest(-X, Z0, -gap, Z0); crest(gap, Z0, X, Z0); for (const s of [-1, 1]) { const o = s > 0 ? 5.6 : gap; crest(s * X, Z0, s * X, cz - o); crest(s * X, cz + o, s * X, Z1); } part(w.mesh(G), 'prakara');
  const gb = new Masonry(0.03); for (const [x, z, a] of [[0, Z1, 0], [0, Z0, PI], [-X, cz, -E]]) { gateBase(gb, x, z, a, 7.2, 4.2, GH, { pw: 2.4, ph: 3.8 }); const pl = Math.abs(Math.sin(a)) > 0.5 ? box4(3.6, 5) : box4(5, 3.6); const t = K.stepDome(gb, 'gateway', x, GH, z, pl, 1.6, 5, { pots: false, half: 1.8 }); K.bell(gb, x, t, z, 0.2); }
  part(gb.mesh(G), 'gateway');
  // The north gate, with the gallery (nagarkhana) over it where drums and pipes were played.
  { const n = new Masonry(0.03); gateBase(n, X, cz, E, 11.6, 4.6, 6.0, { pw: 3.0, ph: 4.3 }); const pl = box4(4.6, 11.6); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) K.put('pillar', 'nagarkhana', X + s * 1.85, 6.0, cz + (i - 2.5) * 2.12, [2.5, 2.9, 2.5], E); for (const s of [-1, 1]) n.at(X + s * 1.95, 6.0, cz).block(0.22, 0.7, 11, 0, 0, 0, { r: { l: C.medallions, tile: 0.7 }, all: true }); n.at(X, 0, cz).loft(pl, [{ y: 8.9, o: -0.1 }, { y: 9.2, o: 0 }, { y: 9.15, o: 0.8 }, { y: 9.28, o: 0.85 }, { y: 9.6, o: 0.2 }, { y: 9.65, o: 0, r: { l: C.petals } }, { y: 10.05, o: 0 }]); n.under(4.4, 11.4, 0, 8.9, 0); for (const l of [-3.9, 0, 3.9]) { const t = K.stepDome(n, 'nagarkhana', X, 10.0, cz + l, box4(3, 3), l ? 1.1 : 1.6, 5, { pots: false, half: 1.5 }); K.bell(n, X, t, cz + l, l ? 0.12 : 0.17); } part(n.mesh(G), 'nagarkhana'); }
  // Little shrines along the walls, each with a linga.
  const sm = (() => { const m = new Masonry(0.02), pl = rathaPlan([[0.8, 0.8], [0.45, 0.9]]); m.loft(pl, [{ y: 0, o: 0.2 }, { y: 0.25, o: 0.2 }, { y: 0.28, o: 0, r: { l: C.petals } }, { y: 0.5, o: 0 }, { y: 1.9, o: 0 }, { y: 1.95, o: 0.25 }, { y: 2.1, o: 0.2 }]); const c = (t) => 1 - 0.2 * t - 0.4 * t ** 2, q = K.gandi(m, 0, 2.1, 0, pl, 1.9, low ? 6 : 10, c, { cut: 0.03, d: 0.02 }); m.turned([[0.3, q], [0.5, q + 0.08], [0.52, q + 0.2], [0.3, q + 0.32], [0.12, q + 0.4], [0.18, q + 0.5], [0, q + 0.75]], { seg: 32, ribs: 12, amp: 0.1 }); return m.geometry(); })();
  for (const [x, z, a] of [[-28, -24, E], [-28, -14, E], [-28, 22, E], [28, -24, -E], [28, -14, -E], [28, 26, -E], [-17, -27, 0], [17, -27, 0], [-19, 43, PI], [19, 43, PI], [-28, 34, E], [28, 38, -E]]) { K.put('shrine', 'shrines', x, 0, z, 1.25, a); K.opening(x + Math.sin(a) * 1.12, 0.45, z + Math.cos(a) * 1.12, 0.85, 1.6, a); }

  const dark = new THREE.MeshStandardMaterial({ color: '#070606', roughness: 1 }); dark.userData.surface = 'real';
  const kinds = { rekha: [miniRekha(low), G], mundiP: [mundi('pidha', low), G], pillar: [porchPillar(low), G], pot: [potGeometry(low), G], bull: [hampi[low ? 6 : 5], S.marble], shrine: [sm, G] }; figs.forEach((q, i) => { kinds['fig' + i] = [q, G]; });
  T.flush((o, key) => part(o, key)); K.flush(kinds, part, dark);
  await addDetails(g, { low, X, Z0, Z1 });
  return { lifelike: true, site: SITE, north: [1, 0], hour: 8, declination: 23, views: VIEWS, parts: NAMES, group: g, focus: f, frame: [-15, 0, -23, 15, 29, 22], view: [0.95, 0.16, 1], zoom: 0.62, target: [0, 11, -2], fog: 9, minElevation: 0.02 };
}

const NAMES = [
  { key: 'shikhara', kind: 'shikhara', name: 'Bhumija tower', count: 1, at: [[0, 15, SZ, 20]], note: 'Four broad bands climb the middle of each side; between them stand rows of little towers.' },
  { key: 'urus', kind: 'urushringa', name: 'Rows of little towers', count: 84, at: [[5, 13, SZ + 5, 9], [5, 13, SZ - 5, 9], [-5, 13, SZ - 5, 9]], note: 'Seven rows, three to each quarter in this model, each a small copy of the whole.' },
  { key: 'amalaka', kind: 'amalaka', name: 'Amalaka', count: 1, at: [[0, 22.6, SZ, 8]], note: 'A great ribbed disc of stone.' },
  { key: 'kalasha', kind: 'kalasha', name: 'Golden pot', count: 1, at: [[0, 26.6, SZ, 7]], note: 'A gilded pot crowns the tower, about 29 m above the court.' },
  { key: 'flag', kind: 'flag', name: 'Flag', count: 1, at: [[1.6, 26, SZ, 6]], note: 'The saffron flag; the real one bears a Nandi.' },
  { key: 'garbhagriha', kind: 'garbhagriha', name: 'Sanctum', count: 1, at: [[0, 4, SZ, 18]], note: 'Star-shaped outside, square within. In place of a standing linga there is a hollow with three small ones, for Brahma, Vishnu and Shiva.' },
  { key: 'sculpture', kind: 'sculpture', name: 'Figures in the star', count: 1, at: [[5, 3.6, SZ - 5, 6], [-5, 3.6, SZ - 5, 6]], note: 'Figures stand in the hollows between the points of the star.' },
  { key: 'niche', kind: 'niche', name: 'Canopied niches', count: 3, at: [[8.4, 4, SZ, 6], [0, 4, SZ - 8.4, 6], [-8.4, 4, SZ, 6]], note: 'On the middle of each free side of the sanctum, a god under a stepped canopy.' },
  { key: 'mandapa', kind: 'mandapa', name: 'Hall', count: 1, at: [[0, 5, HZ, 20]], note: 'A massive square hall with a door on every side, one of them into the sanctum.' },
  { key: 'jangha', kind: 'jangha', name: 'Gods on the walls', count: 1, at: [[9, 4, HZ - 6, 6], [-9, 4, HZ - 6, 6], [7, 4, HZ + 8.6, 6]], note: 'Images in niches over bands of elephants, horses and scrolls.' },
  { key: 'dome', kind: 'pidaroof', name: 'Stepped dome', count: 1, at: [[0, 10, HZ, 18]], note: 'The hall’s roof rises in steps, each edged with petals and set with little pots.' },
  { key: 'porch', kind: 'ardhamandapa', name: 'Porches', count: 3, at: [[0, 4, HZ + 11.6, 11], [11.6, 4, HZ, 11], [-11.6, 4, HZ, 11]], note: 'On the east, north and south, with carved pillars, seats along the sides and a stepped dome.' },
  { key: 'nandi', kind: 'nandi', name: 'Nandi pavilion', count: 1, at: [[0, 4, 29.5, 10]], note: 'Shiva’s bull, in white marble, faces the temple from a pavilion of its own.' },
  { key: 'deepmala', kind: 'deepmala', name: 'Lamp tower', count: 1, at: [[-7.6, 5.4, 30, 11]], note: 'Lit on festival nights with a lamp on every bracket.' },
  { key: 'nagarkhana', kind: 'gateway', name: 'North gate and music gallery', count: 1, at: [[X, 5.5, (Z0 + Z1) / 2, 15]], note: 'The main way in from the town, with the nagarkhana above, where drums and pipes were played.' },
  { key: 'gateway', kind: 'gateway', name: 'Lesser gates', count: 3, at: [[0, 4, Z1, 10], [-X, 4, (Z0 + Z1) / 2, 10]], note: 'One on each of the other sides.' },
  { key: 'shrines', kind: 'shikhara', name: 'Wall shrines', count: 12, at: [[28, 2.4, 26, 6], [-28, 2.4, 22, 6]], note: 'Small shrines stand along the walls of the court; their number and places are a guess.' },
  { key: 'prakara', kind: 'prakara', name: 'Court wall', count: 1, at: [[-20, 3, Z1, 10], [X, 3, -20, 10]], note: 'A wall like a rampart, about 5 m high, round a paved court of 80.8 by 66.5 m.' },
];
const VIEWS = [
  { id: 'tower', name: 'Black stone tower', pos: [27, 12, 0], target: [0, 14, SZ + 1], fov: 50 },
  { id: 'crown', name: 'Golden pot', pos: [11, 26, -31], target: [0, 23, SZ], fov: 46 },
  { id: 'star', name: 'Star-shaped walls', pos: [15.5, 3.8, -7.5], target: [5, 4.8, SZ + 0.5], fov: 48 },
  { id: 'porch', name: 'Front porch', pos: [5.6, 2.6, 25], target: [0, 5.4, 12], fov: 58 },
  { id: 'side', name: 'Hall and tower', pos: [25, 6, 20.5], target: [0, 9.4, -4], fov: 52 },
  { id: 'nandi', name: 'Nandi and lamp tower', pos: [7.4, 3.2, 24.6], target: [-0.8, 3.7, 30], fov: 52 },
  { id: 'gate', name: 'Main gate, on the north', pos: [51, 3.4, 20], target: [30, 7.4, 6], fov: 54 },
  { id: 'court', name: 'The whole court', pos: [48, 34, 62], target: [0, 4, 4], fov: 46 },
];
