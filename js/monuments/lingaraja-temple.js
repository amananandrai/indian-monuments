import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { rng } from '../helpers.js';
import { detail } from '../detail.js';
import { loadBin } from '../real/load.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry, rathaPlan } from '../real/masonry.js';
import { paintedMaterials, Towers, loadDeities } from '../real/stucco.js';
import { box4, wall, gateBase } from '../real/southern.js';
import { Kalinga, FACES4, pabhaga, courses, miniRekha, mundi, potGeometry } from '../real/kalinga.js';
import { addDetails, SITE } from '../details/lingaraja-temple.js';

// The Lingaraja at Bhubaneswar, of the eleventh century. It faces east (+z); north is +x. Four halls stand
// in a line, about 76 m from end to end: the great tower (deul), the assembly hall (jagamohana), and, added
// later, the dance hall (natamandira) and the hall of offerings (bhogamandapa). Height, length and court
// follow the Archaeological Survey's listing (45.11 m, 75.65 m, 158 × 142 m); the rest is judged from
// photographs. The lesser shrines are placed by eye, not surveyed. Metres.
const PI = Math.PI, E = PI / 2, DZ = -28.6, JZ = -11.2, NZ = 6.4, BZ = 24.6;
const COURT = { x: 70, z0: -88, z1: 70 };

export async function buildLingaraja() {
  const low = detail.low, [S, P, geos, figs, beasts, hampi] = await Promise.all([stoneMaterials({ parallax: !low }), paintedMaterials(), loadDeities(), loadBin('figures-low'), loadBin(low ? 'beasts-low' : 'beasts'), loadBin('hampi')]);
  const G = S.bhubaneswar, g = new THREE.Group(), f = new THREE.Group(), R = rng(8); g.add(f);
  const T = new Towers({ ...P, plain: G, plainPiece: G }, geos), K = new Kalinga({ T, low });
  const part = (o, key, to = f) => { if (key) tag(o, key, { keep: true }); to.add(o); return o; };
  const P2 = (cx, cz, a, l, d) => [cx + Math.sin(a) * d + Math.cos(a) * l, cz + Math.cos(a) * d - Math.sin(a) * l];
  let fig = 0; const lady = (key, x, y, z, a, h) => K.put('fig' + [0, 3, 4, 5, 2, 6, 1, 7][fig++ % 8], key, x, y, z, h / 2.0, a);
  let gn = 0; const god = (key, x, y, z, a, h, near) => K.god(key, [0, 1, 3, 2, 0, 5, 1, 4][gn++ % 8], x, y, z, a, h, near);
  const lion = (key, x, y, z, a, h) => K.put('lion', key, x, y - 0.2 * h, z, h / 2.85, a);

  /* ---------- the great tower ---------- */
  const BH = 11.8, TH = 24.6, dp = rathaPlan([[7.9, 7.9], [6.35, 7.15], [5.55, 8.3], [3.45, 7.55], [2.75, 8.8]]), b = new Masonry(0.05);
  b.at(0, 0, DZ).loft(dp, [...pabhaga(0, 2.7), { y: 2.72, o: 0, r: { l: C.shrines, d: 0.2 } }, { y: 5.7, o: 0 }, ...courses(5.75, 6.75, 3, 0.16, 0.3), { y: 6.78, o: 0, r: { l: C.couples, d: 0.2 } }, { y: 9.3, o: 0 }, ...courses(9.35, BH, 8, 0.1, 0.55), { y: BH, o: 0.3 }]);
  const curve = (t) => 1 - 0.12 * t - 0.33 * Math.pow(t, 3.4), top = K.gandi(b, 0, BH, DZ, dp, TH, 50, curve);
  // Ribbed discs at its corners mark ten storeys; four miniature towers climb either side of the middle.
  for (let k = 1; k <= 10; k++) { const t = (k * 5 - 0.65) / 50, s = curve(t), y = BH + t * TH, r = 1.02 * s; for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.at(0, y, DZ).turned([[0.05, -0.26], [r * 0.8, -0.24], [r, 0], [r * 0.8, 0.24], [0.05, 0.26]], { x: sx * 7.0 * s, z: sz * 7.0 * s, seg: low ? 14 : 36, ribs: 12, amp: 0.13 }); }
  part(b.mesh(G), 'deul');
  for (const a of FACES4) {
    const climb = [[0, 0.33, 2.5], [0.33, 0.27, 2.35], [0.6, 0.21, 2.2], [0.81, 0.155, 2.0]];
    for (const l of [-1, 1]) for (const [t, h, w] of climb) { const s0 = curve(t), s1 = curve(t + h), [x, z] = P2(0, DZ, a, l * 4.5 * (s0 + s1) / 2, 8.3 * s0 - 0.32); K.put('rekha', 'anga', x, BH + t * TH + 0.1, z, [w * s0, h * TH * 1.02, 2.1 * s0], a, -Math.atan2(8.3 * (s0 - s1), h * TH)); }
    // On the middle face: a horseshoe medallion at its foot, and the lion springing out over it.
    const [mx, mz] = P2(0, DZ, a, 0, 8.86); for (const [y, s, q] of [[BH + 0.3, 2.9, 0.98], [BH + 3.6, 2.0, 0.96]]) { const [kx, kz] = P2(0, DZ, a, 0, 8.8 * q); T.put('plain', 'lion', 'kudu', new THREE.Matrix4().compose(new THREE.Vector3(kx, y, kz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(s * 1.15, s, s * 0.9)), '#fff', '#fff', '#fff'); } void mx; void mz;
    { const [x, z] = P2(0, DZ, a, 0, 8.8 * curve(0.5) + 1.0), y = BH + 0.45 * TH, m = new Masonry(0.03).at(x, y, z, a); m.block(2.4, 0.5, 3.2, 0, -0.5, -0.4, { r: { l: C.petals }, all: true }).block(1.9, 0.6, 2.4, 0, -1.1, -0.5, { r: { l: C.scroll }, all: true }).block(1.4, 0.6, 1.6, 0, -1.7, -0.6); m.under(2.4, 3.2, 0, -0.5, -0.4); m.under(1.9, 2.4, 0, -1.1, -0.5); part(m.mesh(G), 'lion'); lion('lion', x, y, z - 0.0, a, 3.6); }
  }
  // Its crown: the neck with four lions and four seated figures, the ribbed disc, the cap, the pot and the trident.
  const cr = new Masonry(0.03), rt = 8.6 * curve(1); cr.at(0, 0, DZ).loft(dp, [{ y: top - 0.02, s: curve(1), o: 0.05 }, { y: top + 0.3, s: curve(1), o: 0.16 }, { y: top + 0.36, s: curve(1), o: -0.1 }, { y: top + 0.5, s: curve(1), o: -0.1 }]);
  const tip = K.mastaka(cr, 0, top + 0.45, DZ, rt, 7.6, { ribs: 44, wide: 1.12 }); part(cr.mesh(G), 'amalaka');
  for (const a of FACES4) { const [x, z] = P2(0, DZ, a, 0, rt * 0.82); god('amalaka', x, top + 0.5, z, a, 1.35); if (!low) { const [u, v] = P2(0, DZ, a + PI / 4, 0, rt * 1.02); lion('amalaka', u, top + 0.5, v, a + PI / 4, 1.5); } }
  { const iron = new THREE.MeshStandardMaterial({ color: '#4a4640', roughness: 0.55, metalness: 0.7 }), t = new THREE.Group(); t.position.set(0, tip - 1.0, DZ); const bar = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, 0), iron); m.castShadow = true; t.add(m); }; bar(0.09, 1.65, 0.09, 0, 0); bar(1.0, 0.09, 0.09, 0, 0.85); for (const s of [-1, 1]) bar(0.08, 0.65, 0.08, s * 0.46, 0.85); part(t, 'amalaka'); }

  // Niches in two storeys on the walls, gods in them, and women and lovers in the recesses between.
  const dress = (key, cz, faces, spots, recess, rows) => { for (const a of faces) { for (const [l, d, w] of spots) for (const s of [-1, 1]) rows.forEach(([y, h, kind], i) => { const [x, z] = P2(0, cz, a, s * l, d - 0.02); K.put(kind, key, x, y, z, [w / 0.56, h, w / 0.56 * 0.95], a); const [u, v] = P2(0, cz, a, s * l, d + 0.12); god(key, u, y + h * 0.1, v, a, h * 0.43, i === 0); });
    for (const [l, d] of recess) for (const s of [-1, 1]) for (const [y, h] of rows) { if (low && y > 4) continue; const [x, z] = P2(0, cz, a, s * l, d + 0.12); lady(key, x, y + 0.2, z, a, Math.min(1.75, h * 0.64)); } } };
  dress('bada', DZ, [E, PI, -E], [[7.12, 7.9, 1.25], [4.5, 8.3, 1.5]], [[5.95, 7.15], [3.1, 7.55]], [[2.75, 2.9, 'mundiP'], [6.8, 2.45, 'mundiR']]);
  // On three sides, a small shrine for the god of that side.
  { const m = new Masonry(0.03); for (const a of [E, PI, -E]) { const [x, z] = P2(0, DZ, a, 0, 10.2), pl = box4(...(Math.abs(Math.sin(a)) > 0.5 ? [3.2, 4.4] : [4.4, 3.2])); m.at(x, 0, z).loft(pl, [...pabhaga(0, 1.3, -0.15), { y: 1.32, o: 0, r: { l: C.shrines, d: 0.12 } }, { y: 3.9, o: 0 }, ...courses(3.92, 4.6, 3, 0.1, 0.35), { y: 4.6, o: 0.2 }]); let y = K.pidhas(m, x, 4.6, z, pl, 1.14, 0.42, 5, 0.42); y = K.bell(m, x, y, z, 0.2); const [u, v] = P2(0, DZ, a, 0, 11.82); K.door(m, u, 1.0, v, a, 1.1, 2.1, 3, 0.16, 0.42); K.steps(m, u + Math.sin(a) * 0.42, v + Math.cos(a) * 0.42, a, 1.8, 1.0, { cheek: false }); } part(m.mesh(G), 'nisha'); }

  /* ---------- the assembly hall ---------- */
  const jp = rathaPlan([[7.9, 7.9], [6.1, 7.2], [5.4, 8.5], [3.7, 7.9], [3.1, 9.3]]), j = new Masonry(0.05), JH = 8.6;
  j.at(0, 0, JZ).loft(jp, [...pabhaga(0, 2.3), { y: 2.32, o: 0, r: { l: C.shrines, d: 0.18 } }, { y: 4.8, o: 0 }, ...courses(4.84, 5.4, 2, 0.14, 0.24), { y: 5.42, o: 0, r: { l: C.couples, d: 0.18 } }, { y: 7.1, o: 0 }, ...courses(7.14, JH, 5, 0.1, 0.6), { y: JH, o: 0.4 }]);
  part(j.mesh(G), 'jagamohana'); dress('jagamohana', JZ, [E, -E], [[6.98, 7.9, 1.2], [4.55, 8.5, 1.35]], [[5.72, 7.2], [3.38, 7.9]], [[2.35, 2.4, 'mundiP'], [5.42, 1.65, 'mundiR']]);
  const jr = new Masonry(0.05); let y = K.pidhas(jr, 0, JH, JZ, jp, 1.2, 0.8, 9, 0.5); const y1 = y; y = K.kanti(jr, 0, y, JZ, jp, 0.68, 1.5); y = K.pidhas(jr, 0, y, JZ, jp, 0.76, 0.4, 7, 0.47); part(jr.mesh(G), 'pidaroof'); const jc = new Masonry(0.04); K.bell(jc, 0, y - 0.1, JZ, 0.84); part(jc.mesh(G), 'bell');
  for (const a of [0, E, -E]) { const [x, z] = P2(0, JZ, a, 0, 9.3 * 0.68 + 0.75); if (!low || a === E) lion('pidaroof', x, y1 + 0.05, z, a, 2.0); for (const l of [-3.4, 3.4]) { const [u, v] = P2(0, JZ, a, l, 8.5 * 0.68 + 0.5); lady('pidaroof', u, y1 + 0.02, v, a, 1.4); } }
  // Its window of stone balusters to the north, and the door that pilgrims use to the south.
  const dr = new Masonry(0.02); { dr.at(9.3, 2.35, JZ, E); for (const s of [-1, 1]) dr.block(0.5, 3.6, 0.5, s * 1.85, 0, 0.2, { r: { l: C.scroll, tile: 0.5 }, all: true }); dr.block(4.6, 0.45, 0.7, 0, 3.6, 0.25, { r: { l: C.medallions }, all: true }).block(4.6, 0.4, 0.7, 0, -0.1, 0.25, { r: { l: C.petals }, all: true }); for (let k = -2; k <= 2; k++) dr.turned([[0.17, 0.3], [0.2, 0.45], [0.12, 0.6], [0.17, 0.9], [0.19, 1.4], [0.13, 1.8], [0.19, 2.2], [0.17, 2.8], [0.12, 3.1], [0.2, 3.3], [0.17, 3.6]], { x: k * 0.62, z: 0.22, seg: low ? 10 : 20 }); K.opening(9.3, 2.6, JZ, 3.2, 3.4, E);
    const Q = K.door(dr, -9.32, 0.9, JZ, -E, 1.7, 3.2, 5, 0.22, 0.6); void Q; K.steps(dr, -9.95, JZ, -E, 3.2, 0.9); }

  /* ---------- the dance hall and the hall of offerings ---------- */
  const np = rathaPlan([[7.3, 7.3], [4.7, 8.3]]), n = new Masonry(0.05); n.at(0, 0, NZ).loft(np, [{ y: 0, o: 0.7 }, { y: 0.35, o: 0.7 }, { y: 0.4, o: 0.5, r: { l: C.elephants } }, { y: 0.9, o: 0.5 }, { y: 0.95, o: 0.65 }, { y: 1.1, o: 0.6 }, { y: 1.12, o: 0.1, r: { l: C.petals } }, { y: 1.5, o: 0.12 }, { y: 1.55, o: 0, r: { l: C.dancers, d: 0.12 } }, { y: 2.9, o: 0 }, { y: 2.95, o: 0.12, r: { l: C.scroll } }, { y: 3.3, o: 0.12 }, { y: 3.34, o: 0, r: { l: C.shrines, d: 0.14 } }, { y: 5.3, o: 0 }, ...courses(5.34, 6.5, 4, 0.1, 0.5), { y: 6.5, o: 0.3 }]); K.pidhas(n, 0, 6.5, NZ, np, 1.16, 0.82, 4, 0.5);
  // Open bays between piers on its long sides.
  for (const s of [-1, 1]) { for (const l of [-2.9, 2.9]) { n.at(s * 8.3, 1.5, NZ + l, s * E); for (const q of [-1, 1]) n.block(0.45, 3.7, 0.45, q * 1.05, 0, 0.2, { r: { l: C.couples, tile: 0.9 }, all: true }); n.block(2.9, 0.4, 0.6, 0, 3.7, 0.2, { r: { l: C.petals }, all: true }); for (let k = -1; k <= 1; k++) n.turned([[0.13, 0], [0.15, 0.3], [0.09, 0.5], [0.14, 0.9], [0.09, 1.2], [0.13, 1.4]], { x: k * 0.5, z: 0.2, seg: 10 }); n.block(1.8, 0.15, 0.4, 0, 1.4, 0.2); K.opening(s * 8.3, 1.5, NZ + l, 1.7, 3.7, s * E); } K.door(n, s * 8.32, 1.1, NZ, s * E, 1.3, 2.9, 3, 0.18); K.steps(n, s * 8.6, NZ, s * E, 2.2, 1.1); }
  part(n.mesh(G), 'natamandira');
  const bp = rathaPlan([[7.8, 7.8], [5.9, 7.2], [5.2, 8.4], [3.5, 7.9], [2.9, 9.0]]), h = new Masonry(0.05), HB = 7.6; h.at(0, 0, BZ).loft(bp, [{ y: 0, o: 0.7 }, { y: 0.4, o: 0.7 }, { y: 0.45, o: 0.5, r: { l: C.elephants } }, { y: 1.0, o: 0.5 }, ...pabhaga(1.0, 1.7, -0.1), { y: 2.72, o: 0, r: { l: C.dancers, d: 0.18 } }, { y: 4.7, o: 0 }, ...courses(4.74, 5.2, 2, 0.12, 0.2), { y: 5.22, o: 0, r: { l: C.shrines, d: 0.14 } }, { y: 6.4, o: 0 }, ...courses(6.44, HB, 4, 0.1, 0.5), { y: HB, o: 0.35 }]);
  let yb = K.pidhas(h, 0, HB, BZ, bp, 1.16, 0.74, 7, 0.46); yb = K.kanti(h, 0, yb, BZ, bp, 0.62, 1.0, C.couples); yb = K.pidhas(h, 0, yb, BZ, bp, 0.68, 0.38, 5, 0.42); K.bell(h, 0, yb - 0.1, BZ, 0.66);
  part(h.mesh(G), 'bhogamandapa'); dress('bhogamandapa', BZ, [0, E, -E], [[6.85, 7.8, 1.15], [4.35, 8.4, 1.3]], [[5.55, 7.2], [3.2, 7.9]], [[2.75, 2.3, 'mundiP']]);
  { K.door(dr, 0, 1.0, BZ + 9.02, 0, 2.0, 3.5, 6, 0.24, 0.6); K.steps(dr, 0, BZ + 9.65, 0, 4.6, 1.0); for (const s of [-1, 1]) { K.door(dr, s * 9.02, 1.0, BZ, s * E, 1.6, 3.1, 4, 0.2, 0.6); K.steps(dr, s * 9.65, BZ, s * E, 3, 1.0); const l = new Masonry(0.03).at(s * 3.9, 0, BZ + 11.7); l.block(1.7, 1.2, 2.6, 0, 0, 0, { r: { l: C.march }, all: true }).block(1.9, 0.18, 2.8, 0, 1.2, 0); part(l.mesh(G), 'guardians'); lion('guardians', s * 3.9, 1.36, BZ + 11.5, 0, 2.3); } }
  part(dr.mesh(G), 'doorway');
  // The pillar before it, with Shiva's bull on its head.
  { const p = new Masonry(0.02).at(0, 0, 42.5); p.loft(box4(2.4, 2.4), [{ y: 0, o: 0.3 }, { y: 0.5, o: 0.3 }, { y: 0.55, o: 0.05, r: { l: C.petals } }, { y: 1.1, o: 0.05 }, { y: 1.15, o: 0.2 }, { y: 1.35, o: 0 }]); p.turned([[0.72, 1.3], [0.8, 1.6], [0.55, 1.8], [0.5, 2.2], [0.46, 8.6], [0.75, 8.9], [0.95, 9.2], [0.95, 9.4]], { seg: 32, ribs: 16, amp: 0.05 }); p.block(2.0, 0.25, 2.0, 0, 9.4, 0, { r: { l: C.petals }, all: true }); p.under(2, 2, 0, 9.4, 0); part(p.mesh(G), 'vrisha'); K.put('nandi', 'vrisha', 0, 9.63, 42.5, 0.22, PI); }

  /* ---------- the court: its wall, gates and the lesser shrines ---------- */
  const { x: X, z0, z1 } = COURT, w = new Masonry(0.06), len = z1 - z0, cz = (z0 + z1) / 2, WH = 5.4;
  wall(w, 0, z0, 0, X * 2 + 2.3, WH, 2.3); for (const s of [-1, 1]) { wall(w, s * (X + 6.6) / 2, z1, 0, X - 6.6 + 1.1, WH, 2.3); for (const [a, c] of [[z0, 5.4], [14.6, z1]]) wall(w, s * X, (a + c) / 2, E, c - a, WH, 2.3); } void len; void cz; part(w.mesh(S.laterite), 'prakara');
  const gt = new Masonry(0.04), gate = (x, z, ry, W, D, H, pw, ph) => { gateBase(gt, x, z, ry, W, D, H, { pw, ph }); const pl = Math.abs(Math.sin(ry)) > 0.5 ? box4(D, W) : box4(W, D); let q = K.pidhas(gt, x, H, z, pl, 1.08, 0.44, 7, 0.5); K.bell(gt, x, q - 0.1, z, 0.42); };
  gate(0, z1, 0, 13, 7, 7.2, 3.6, 5.2); for (const s of [-1, 1]) gate(s * X, 10, s * E, 9.4, 6, 5.8, 2.8, 4.2); part(gt.mesh(G), 'gateway');
  for (const s of [-1, 1]) { const m = new Masonry(0.03).at(s * 4.6, 0, z1 + 5.6); m.block(2.0, 1.3, 3.0, 0, 0, 0, { r: { l: C.elephants }, all: true }).block(2.2, 0.2, 3.2, 0, 1.3, 0); part(m.mesh(G), 'gateway'); lion('gateway', s * 4.6, 1.48, z1 + 5.4, 0, 2.6); }
  // Three patterns of shrine, 4 m wide: a curved tower; the same with a porch before it; a stepped roof alone.
  const shrine = (kind) => { const m = new Masonry(0.03), pl = rathaPlan([[1.9, 1.9], [1.35, 2.05], [0.65, 2.2]]), H = 3.7; m.at(0, 0, 0).loft(pl, [...pabhaga(0, 0.95, -0.25).filter((_, i) => !low || i % 2 === 0 || i < 2), { y: 0.97, o: 0, r: { l: C.shrines, d: 0.08 } }, { y: 2.9, o: 0 }, ...courses(2.93, H, 3, 0.05, 0.25), { y: H, o: 0.1 }]);
    if (kind === 'C') { const q = K.pidhas(m, 0, H, 0, pl, 1.18, 0.42, low ? 4 : 6, low ? 0.45 : 0.3); K.bell(m, 0, q, 0, 0.2, low ? 24 : 72); }
    else { const c = (t) => 1 - 0.12 * t - 0.36 * t ** 3, q = K.gandi(m, 0, H, 0, pl, 6.0, low ? 7 : 20, c, { cut: 0.07, d: 0.03 }); K.mastaka(m, 0, q, 0, 2.1 * c(1), 2.5, { ribs: low ? 12 : 20, seg: low ? 36 : 100 }); }
    if (kind === 'B') { const p2 = rathaPlan([[2.1, 2.1], [1.2, 2.35]]); m.at(0, 0, 4.2).loft(p2, [{ y: 0, o: 0.3 }, { y: 0.3, o: 0.3 }, { y: 0.33, o: 0.15, r: { l: C.petals } }, { y: 0.8, o: 0.15 }, { y: 0.83, o: 0, r: { l: C.shrines, d: 0.08 } }, { y: 2.5, o: 0 }, ...courses(2.52, 3.0, 2, 0.08, 0.22), { y: 3.0, o: 0.1 }]); const q = K.pidhas(m, 0, 3.0, 4.2, p2, 1.18, 0.42, low ? 4 : 7, low ? 0.5 : 0.3); K.bell(m, 0, q, 4.2, 0.22, low ? 24 : 72); }
    const zf = kind === 'B' ? 6.56 : 2.22; m.at(0, 0, zf); for (const s of [-1, 1]) m.block(0.22, 2.0, 0.22, s * 0.56, 0, 0.08, { r: { l: C.scroll, tile: 0.22 }, all: true }); m.block(1.7, 0.3, 0.4, 0, 2.0, 0.1, { r: { l: C.petals }, all: true }); return [m.geometry(), zf]; };
  const sh = { A: shrine('A'), B: shrine('B'), C: shrine('C') };
  const stand = (kind, key, x, z, s, a) => { K.put('shrine' + kind, key, x, 0, z, s, a); const d = (sh[kind][1] + 0.04) * s; K.dark.push([x + Math.sin(a) * d, 0.12, z + Math.cos(a) * d, [0.9 * s, 1.85 * s, 1], a]); K.spots.push([x, z, (kind === 'B' ? 5.4 : 3.0) * s]); };
  // The Parvati temple, the largest of them, north of the hall; then the chief shrines; then scores of small ones.
  stand('B', 'parvati', 35, -27, 1.85, 0); for (const [k, x, z, s, a] of [['B', -31, -40, 1.25, 0], ['B', 33, 24, 1.1, 0], ['A', -34, -8, 1.3, 0], ['B', -36, 28, 1.15, 0], ['A', 26, -56, 1.2, 0], ['A', -16, -58, 1.25, 0], ['C', 30, 47, 1.2, -E], ['A', -28, 52, 1.05, E], ['A', 55, -48, 1.1, 0], ['B', -56, -62, 1.0, 0], ['A', 54, 36, 1.0, -E]]) stand(k, 'shrines', x, z, s, a);
  for (let i = 0, c = 0; i < 4000 && c < (low ? 40 : 104); i++) { const x = (R() - 0.5) * 2 * (X - 5), z = z0 + 6 + R() * (z1 - z0 - 12), s = 0.4 + R() * R() * 0.62; if (Math.abs(x) < 24 && z > -44 || Math.abs(x) > X - 12 && Math.abs(z - 10) < 9 || Math.abs(x) < 9 && z > 30) continue; if (Math.abs(z - 10) < 3 || K.spots.some(([a, b2, r]) => Math.hypot(a - x, b2 - z) < r + 2.6 * s + 1.3)) continue; stand(R() < 0.72 ? 'A' : R() < 0.5 ? 'C' : 'B', 'shrines', x, z, s, R() < 0.72 ? 0 : x > 0 ? -E : E); c++; }

  const dark = new THREE.MeshStandardMaterial({ color: '#0b0807', roughness: 1 }); dark.userData.surface = 'real';
  const kinds = { rekha: [miniRekha(low), G], mundiP: [mundi('pidha', low), G], mundiR: [mundi('rekha', low), G], lion: [beasts[2], G], nandi: [hampi[6], S.chlorite], pot: [potGeometry(low), G], shrineA: [sh.A[0], G], shrineB: [sh.B[0], G], shrineC: [sh.C[0], G] }; figs.forEach((q, i) => { kinds['fig' + i] = [q, G]; });
  T.flush((o, key) => part(o, key)); K.flush(kinds, part, dark);
  await addDetails(g, { S, low, court: COURT, spots: K.spots });
  return { lifelike: true, site: SITE, north: [1, 0], hour: 7.9, declination: 23, views: VIEWS, parts: NAMES, group: g, focus: f, frame: [-11, 0, -38, 12, 45, 34], view: [1, 0.2, 0.62], zoom: 0.6, target: [0, 18.5, -13], fog: 5, minElevation: 0.02 };
}

const NAMES = [
  { key: 'deul', kind: 'shikhara', name: 'Sri Mandira (deul)', count: 1, at: [[0, 22, DZ, 44]], note: 'The great tower over the sanctum. It climbs almost upright in ten storeys and curves in only near the top. The Archaeological Survey lists it as 45 m high; the figure of 55 m is often quoted.' },
  { key: 'amalaka', kind: 'amalaka', name: 'Neck, amla and pot', count: 1, at: [[0, 40.5, DZ, 13]], note: 'A ribbed stone disc, like the amla fruit, on a narrow neck guarded by lions; over it a cap, a pot and Shiva’s trident.' },
  { key: 'anga', kind: 'urushringa', name: 'Miniature towers', count: 32, at: [[8, 16, DZ - 4.4, 8], [8, 16, DZ + 4.4, 8]], note: 'Anga-shikharas: copies of the tower itself, four one above another either side of each face.' },
  { key: 'lion', kind: 'sculpture', name: 'Springing lions', count: 4, at: [[9, 24, DZ, 6], [0, 24, DZ - 9, 6], [-9, 24, DZ, 6]], note: 'A lion leaps from the middle of each face, over medallions framed like horseshoe windows.' },
  { key: 'bada', kind: 'jangha', name: 'Carved walls', count: 1, at: [[8.4, 6, DZ - 6, 8], [-8.4, 6, DZ - 6, 8]], note: 'Two storeys of niches with gods, and women and lovers in the recesses between them.' },
  { key: 'nisha', kind: 'niche', name: 'Side shrines', count: 3, at: [[10.4, 4, DZ, 8], [0, 4, DZ - 10.4, 8], [-10.4, 4, DZ, 8]], note: 'Added later before the images of the side gods: Ganesha on the south, Kartikeya on the west, Parvati on the north.' },
  { key: 'jagamohana', kind: 'mandapa', name: 'Jagamohana', count: 1, at: [[9, 5, JZ, 14], [-9, 5, JZ, 14]], note: 'The assembly hall, built with the tower. Its northern window has bars turned in stone.' },
  { key: 'pidaroof', kind: 'pidaroof', name: 'Pidha roof', count: 1, at: [[0, 15, JZ, 16]], note: 'Sixteen slabs of stone in two flights, with a storey of figures and lions between.' },
  { key: 'bell', kind: 'ghanta', name: 'Bell and amla', count: 1, at: [[0, 21.5, JZ, 8]], note: 'A ribbed bell, a ribbed disc and a pot over the hall’s roof.' },
  { key: 'natamandira', kind: 'mandapa', name: 'Natamandira', count: 1, at: [[8.5, 4, NZ, 14], [-8.5, 4, NZ, 14]], note: 'The hall of dance, low and open at the sides; added after the first two halls.' },
  { key: 'bhogamandapa', kind: 'mandapa', name: 'Bhogamandapa', count: 1, at: [[0, 9, BZ, 18]], note: 'The hall of offerings, the last of the four.' },
  { key: 'doorway', kind: 'doorway', name: 'Doorways', count: 4, at: [[0, 3.5, BZ + 9.4, 7], [-9.6, 3, JZ, 7]], note: 'Frames in carved bands under a lintel of the nine planets.' },
  { key: 'guardians', kind: 'sculpture', name: 'Guardian lions', count: 2, at: [[-3.9, 2.6, BZ + 11.3, 4], [3.9, 2.6, BZ + 11.3, 4]], note: 'They rear up either side of the eastern steps.' },
  { key: 'vrisha', kind: 'column', name: 'Bull pillar', count: 1, at: [[0, 6, 42.5, 12]], note: 'Shiva’s bull looks to the sanctum from the head of a pillar.' },
  { key: 'parvati', kind: 'shikhara', name: 'Parvati temple', count: 1, at: [[35, 10, -24, 24]], note: 'The finest of the lesser temples, with a tower and halls of its own.' },
  { key: 'shrines', kind: 'shikhara', name: 'Lesser shrines', count: 1, at: [[-34, 6, -8, 14], [33, 5, 26, 14], [-31, 6, -36, 14]], note: 'The court holds more than a hundred. Here they are placed by eye, not to a survey.' },
  { key: 'gateway', kind: 'gateway', name: 'Lion gate', count: 3, at: [[0, 7, 71, 18], [70, 5, 10, 14], [-70, 5, 10, 14]], note: 'The main gate, on the east, under a stepped roof; smaller gates open north and south.' },
  { key: 'prakara', kind: 'prakara', name: 'Laterite wall', count: 1, at: [[-40, 3, 70, 12], [70, 3, -40, 12]], note: 'About 158 by 142 m, and 2.3 m thick.' },
];
const VIEWS = [
  { id: 'deul', name: 'The great tower', pos: [31, 8, -49], target: [0, 20.5, -27], fov: 52 },
  { id: 'crown', name: 'Lions and crown', pos: [20, 39, -47], target: [0, 35.5, DZ], fov: 46 },
  { id: 'wall', name: 'Carved walls', pos: [18.5, 6, -39.5], target: [7, 6, -31.5], fov: 50 },
  { id: 'halls', name: 'Four halls in a line', pos: [28, 10, 38], target: [0, 14, -5], fov: 50 },
  { id: 'door', name: 'Hall of offerings', pos: [7.5, 3.2, 49], target: [0, 5.4, 33], fov: 52 },
  { id: 'dance', name: 'Hall and window', pos: [23, 5, 0], target: [6, 6, -8], fov: 54 },
  { id: 'shrines', name: 'Court of shrines', pos: [62, 24, -66], target: [8, 8, -22], fov: 48 },
  { id: 'gate', name: 'Lion gate', pos: [12, 3, 92], target: [0, 11, 60], fov: 54 },
];
