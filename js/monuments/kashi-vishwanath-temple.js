import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { flag, M, at } from '../helpers.js';
import { detail } from '../detail.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry, rathaPlan } from '../real/masonry.js';
import { Mughal } from '../real/mughal.js';
import { paintedMaterials, Towers, loadDeities } from '../real/stucco.js';
import { box4 } from '../real/southern.js';
import { Kalinga, FACES4, courses, miniRekha, mundi, potGeometry } from '../real/kalinga.js';
import { addDetails, SITE } from '../details/kashi-vishwanath-temple.js';

// The Kashi Vishwanath Temple, built by Ahilyabai Holkar in 1780. East is +z, north +x. After M. A. Sherring
// (The Sacred City of the Hindus, 1868): a quadrangle with a dome at each corner, and in it, in one row, a
// plain spire, a large gilded dome and the gilded tower over the linga, 51 ft (15.5 m) high. The gallery is
// the one of buff Chunar stone laid round it since 2021. Plan and lesser sizes are judged from photographs,
// and so is which end of the row is north. Metres.
const PI = Math.PI, E = PI / 2, GX = 6.5, SX = -6.3, Y = 0.7, QX = 17.5, QZ = 12.5, QD = 3.6, QH = 4.9;

export async function buildKashiVishwanath() {
  const low = detail.low, [S, P, geos] = await Promise.all([stoneMaterials({ parallax: !low }), paintedMaterials(), loadDeities()]);
  P.gold.envMapIntensity = P.goldPiece.envMapIntensity = 1.2;
  const G = S.redstone, B = S.chunar, g = new THREE.Group(), f = new THREE.Group(); g.add(f);
  const T = new Towers({ ...P, plain: G, plainPiece: G }, geos), K = new Kalinga({ T, low });
  const part = (o, key, to = f) => { if (key) tag(o, key, { keep: true }); to.add(o); return o; };
  const P2 = (cx, cz, a, l, d) => [cx + Math.sin(a) * d + Math.cos(a) * l, cz + Math.cos(a) * d - Math.sin(a) * l];
  let gn = 0; const god = (key, x, y, z, a, h, near) => K.god(key, [0, 1, 2, 3, 0, 5, 1, 4][gn++ % 8], x, y, z, a, h, near);

  /* ---------- the platform ---------- */
  { const p = new Masonry(0.02); p.at(1, 0, 0).loft(box4(22, 9.4), [{ y: 0, o: 0.3 }, { y: 0.18, o: 0.3 }, { y: 0.2, o: 0.1, r: { l: C.petals } }, { y: 0.5, o: 0.1 }, { y: 0.52, o: 0.2 }, { y: Y, o: 0.18 }]); K.steps(p, 0, 4.9, 0, 4, Y, { cheek: false }); K.steps(p, 12.2, 0, E, 3, Y, { cheek: false }); part(p.mesh(S.marble), 'platform'); }

  /* ---------- the shrines at either end, each under its spire ---------- */
  const WH = 5.0, bands = [{ y: Y, o: 0.34 }, { y: Y + 0.2, o: 0.34 }, { y: Y + 0.22, o: 0.2, r: { l: C.petals } }, { y: Y + 0.42, o: 0.22 }, { y: Y + 0.44, o: 0.1, r: { l: C.elephants, d: 0.04 } }, { y: Y + 0.78, o: 0.1 }, { y: Y + 0.8, o: 0.24 }, { y: Y + 0.94, o: 0.24 }, { y: Y + 0.96, o: 0.08, r: { l: C.scroll } }, { y: Y + 1.2, o: 0.08 }, { y: Y + 1.22, o: 0 }, { y: Y + 3.35, o: 0 }, { y: Y + 3.38, o: 0.1, r: { l: C.medallions } }, { y: Y + 3.65, o: 0.1 }, ...courses(Y + 3.7, Y + 4.3, 2, 0.06, 0.18, [C.scroll, C.petals]), { y: Y + 4.32, o: 0.62 }, { y: Y + 4.42, o: 0.66 }, { y: Y + 4.7, o: 0.22 }, { y: Y + WH, o: 0.06 }];
  const shrine = (x, mat, rk, key, wkey, k, H, CR, ribs) => {
    const pl = rathaPlan([[2.55, 2.55], [1.95, 2.8], [1.15, 3.05]]).map(([a, c]) => [a * k, c * k]), b = new Masonry(0.02), y0 = Y + WH; b.at(x, 0, 0).loft(pl, bands);
    for (const a of FACES4) { if ((x > 0 && a === -E) || (x < 0 && a === E)) continue; const [dx, dz] = P2(x, 0, a, 0, 3.05 * k); K.door(b, dx, Y, dz, a, 1.0, 2.1, 3, 0.13, 0.26); for (const s of [-1, 1]) { const [u, v] = P2(x, 0, a, s * 2.22 * k, 2.55 * k); K.put('mundiP', wkey, u, Y + 1.25, v, [1.15, 2.0, 1.25], a); const [p, q] = P2(x, 0, a, s * 2.22 * k, 2.55 * k + 0.1); god(wkey, p, Y + 1.45, q, a, 0.86, true); } }
    part(b.mesh(G), wkey);
    // The spire: a tall ribbed core, half-spires leaning on its four faces, small ones stacked at its corners.
    const c = (t) => 0.98 - 0.12 * t - 0.5 * Math.pow(t, 2.2), m = new Masonry(0.012), top = K.gandi(m, x, y0, 0, pl, H, low ? 16 : 34, c, { cut: 0.05, d: 0.02, L: [0, C.petals, 0, C.medallions] });
    // A moulded skirt under them, so that nothing overhangs.
    m.at(x, 0, 0).loft(pl, [{ y: y0 - 0.08, o: 0.16 }, { y: y0 + 0.12, o: 0.18, r: { l: C.petals } }, { y: y0 + 0.36, o: 0.16 }, { y: y0 + 0.4, o: -0.1 }]);
    K.mastaka(m, x, top - 0.04, 0, 3.0 * k * c(1), CR, { ribs, wide: 1.3, seg: low ? 72 : 160 }); part(m.mesh(mat), key);
    for (const a of FACES4) { for (const [o, w, h, r] of [[2.35, 2.5, 0.8, 0], [2.72, 1.75, 0.55, 0.0], [3.0, 1.1, 0.34, 0.0]]) { const [u, v] = P2(x, 0, a, 0, (o - 0.36) * k); K.put(rk, 'urus', u, y0 + 0.1 + r, v, [w * k, h * H, w * k * 0.9], a, -0.05); }
      for (const [l, o, w, h] of [[1.55, 2.5, 1.05, 0.44], [1.5, 2.2, 0.95, 0.66]]) for (const s of [-1, 1]) { const [u, v] = P2(x, 0, a, s * l * k, (o - 0.25) * k); K.put(rk, 'urus', u, y0 + 0.1, v, [w * k, h * H, w * k], a, -0.06); }
      for (const [t, w] of [[0, 1.0], [0.2, 0.92], [0.38, 0.82], [0.54, 0.7]]) { const r = 2.62 * k * c(t), y = y0 + 0.1 + t * H; K.put(rk, 'urus', x + Math.sin(a + PI / 4) * r * 1.27, y, Math.cos(a + PI / 4) * r * 1.27, [w * k, H * 0.27, w * k], a); }
      const [u, v] = P2(x, 0, a, 0, 3.12 * k); T.put(rk === 'rekhaG' ? true : 'plain', 'urus', 'kudu', new THREE.Matrix4().compose(new THREE.Vector3(u, y0 + 0.1, v), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(0.95 * k, 0.8 * k, 0.5)), '#fff', '#fff', '#fff'); }
    return top;
  };
  const gt = shrine(GX, P.gold, 'rekhaG', 'spire', 'garbhagriha', 1, 7.0, 2.8, 28); shrine(SX, G, 'rekha', 'mahadeva', 'mahadevawall', 0.93, 6.2, 2.4, 24);
  // The trident and the flag over the gilded spire.
  { const t = new THREE.Group(), bar = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, 0), M.gold); m.castShadow = true; t.add(m); }; t.position.set(GX, gt + 2.55, 0); bar(0.05, 0.95, 0.05, 0, 0); bar(0.46, 0.05, 0.05, 0, 0.48); for (const s of [-1, 1]) bar(0.045, 0.36, 0.045, s * 0.21, 0.5); part(t, 'spire'); part(at(flag(2.1, M.saffron), GX - 0.75, gt + 1.0, 0), 'flag'); }

  /* ---------- the hall between them, under the gilded dome ---------- */
  { const HW = 3.0, b = new Mughal(), H = Y + WH; for (const a of [0, PI]) { b.at(P2(0, 0, a, 0, HW)[0], 0, P2(0, 0, a, 0, HW)[1], a); b.cell(-1.35, 1.35, Y, Y + 4.1, { a: 1.0, ys: 2.1, yt: 3.2, d: 0.5, cusps: 9, open: true }); for (const s of [-1, 1]) b.cell(Math.min(s * 1.35, s * HW), Math.max(s * 1.35, s * HW), Y, Y + 4.1, { a: 0.52, sill: 0.8, ys: 2.2, yt: 2.9, d: 0.4, cusps: 7, open: true }); }
    part(b.mesh(G), 'mandapa'); const c = new Masonry(0.02); for (const s of [-1, 1]) for (const z of [-1, 1]) for (const l of [1.35, 2.9]) { const [u, v] = [s * l, z * (HW + 0.02)]; c.at(u, Y, v, z > 0 ? 0 : PI).block(0.34, 4.0, 0.3, 0, 0, 0, { r: { l: C.scroll, tile: 0.34 }, all: true }).block(0.46, 0.3, 0.42).block(0.46, 0.18, 0.42, 0, 3.6, 0); }
    c.at(0, 0, 0).loft(box4(6.2, 6.0), [{ y: Y + 3.95, o: 0.05, r: { l: C.medallions } }, { y: Y + 4.3, o: 0.08 }, { y: Y + 4.32, o: 0.6 }, { y: Y + 4.42, o: 0.64 }, { y: Y + 4.7, o: 0.2 }, { y: H + 0.1, o: 0.05 }]); c.under(6, 6, 0, Y + 4.0, 0); c.block(0.5, 4, 5.0, 2.95, Y, 0).block(0.5, 4, 5.0, -2.95, Y, 0); part(c.mesh(G), 'mandapa');
    const d = new Masonry(0.008), y = H + 0.1, seg = low ? 96 : 240, r = 2.72; d.at(0, 0, 0); const oct = Array.from({ length: 8 }, (_, i) => { const a = -PI / 8 - i * -PI / 4; return [Math.sin(a) * 2.95, Math.cos(a) * 2.95]; });
    d.loft(oct, [{ y, o: 0 }, { y: y + 0.2, o: 0.02 }, { y: y + 0.22, o: -0.12, r: { l: C.petals, d: 0.03 } }, { y: y + 0.62, o: -0.12 }, { y: y + 0.64, o: 0.03, r: { l: C.scroll, d: 0.03 } }, { y: y + 0.9, o: 0.03 }]);
    const q = y + 0.9, dome = []; for (let i = 0; i <= (low ? 12 : 26); i++) { const t = i / (low ? 12 : 26), a = -0.24 + t * (PI / 2 + 0.24 - 0.12); dome.push([Math.cos(a) * r * (1 - 0.05 * t ** 3), q + 0.66 + Math.sin(a) * r * 1.02 + 0.34 * t ** 5, 1 - 0.9 * t ** 7]); } d.turned(dome, { ribs: 32, amp: 0.028, seg });
    d.turned([[0.32, q + 3.68], [0.82, q + 3.66], [0.9, q + 3.76], [0.72, q + 3.92], [0.4, q + 4.0], [0.26, q + 4.08]], { seg: 48, ribs: 16, amp: 0.1 }); part(d.mesh(P.gold), 'dome'); K.gilt('dome', 0, q + 4.0, 0, [2.3, 1.75, 2.3]);
    // Gilded cupolas at the corners of its roof.
    for (const s of [-1, 1]) for (const z of [-1, 1]) K.put('cupola', 'dome', s * 2.62, y, z * 2.55, 0.86); }

  /* ---------- the quadrangle: a covered gallery of arches with a dome at each corner ---------- */
  const q = new Mughal(), r = new Masonry(0.02), side = (a, len, dist, o) => { // the court face and the outer face of one range
    const n = Math.round((len - o) / 2 / 2.75), w = (len - o) / 2 / n; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x0 = s > 0 ? o / 2 + i * w : -o / 2 - (i + 1) * w, F = (u, d, ry) => { const [x, z] = P2(0, 0, a, u, d); q.at(x, 0, z, ry); };
      const c = x0 + w / 2; F(-c, dist, a + PI); q.cell(-w / 2, w / 2, 0.25, 4.0, { a: w * 0.4, ys: 2.15, yt: 3.3, d: 0.42, cusps: 9, open: true }); F(c, dist + 0.42, a); q.cell(-w / 2, w / 2, 0.25, 4.0, { a: w * 0.4, ys: 2.15, yt: 3.3, d: 0.02, cusps: 9, open: true });
      F(c, dist + QD, a); q.cell(-w / 2, w / 2, 0.25, 4.0, { a: w * 0.33, sill: 0.7, ys: 2.1, yt: 3.0, d: 0.2, cusps: 7 }); const [p, v] = P2(0, 0, a, x0, dist - 0.02); r.at(p, 0.25, v, a + PI).block(0.36, 0.5, 0.34, 0, 0, 0, { r: { l: C.petals }, all: true }).block(0.28, 1.65, 0.24, 0, 0.5, 0).block(0.44, 0.16, 0.38, 0, 2.05, 0, { r: { l: C.petals }, all: true }).block(0.26, 1.5, 0.12, 0, 2.2, 0); const [p2, v2] = P2(0, 0, a, x0, dist + QD); r.at(p2, 0.25, v2, a).block(0.3, 3.7, 0.2); } };
  const O = 6.4; for (const [a, len, dist] of [[0, QX * 2, QZ], [PI, QX * 2, QZ], [E, QZ * 2, QX], [-E, QZ * 2, QX]]) { side(a, len, dist, O);
    for (const s of [-1, 1]) { const L = (len - O) / 2 + (Math.abs(Math.sin(a)) < 0.5 ? QD : 0), c = O / 2 + L / 2, [x, z] = P2(0, 0, a, s * c, dist + QD / 2), pl = Math.abs(Math.sin(a)) > 0.5 ? box4(QD, L) : box4(L, QD); // floor, back wall, roof, eave and parapet of each arm
      r.at(x, 0, z).loft(pl, [{ y: 0, o: 0.12 }, { y: 0.25, o: 0.1 }]); const [u, v] = P2(0, 0, a, s * c, dist + QD - 0.4); r.at(u, 0.25, v, a).block(L, 3.8, 0.2); r.at(x, 0, z).loft(pl, [{ y: 3.98, o: 0, r: { l: C.scroll } }, { y: 4.25, o: 0.03 }, { y: 4.27, o: 0.6 }, { y: 4.36, o: 0.63 }, { y: 4.62, o: 0.14 }, { y: 4.64, o: 0.04, r: { l: C.medallions } }, { y: QH, o: 0.04 }]); r.under(Math.abs(Math.sin(a)) > 0.5 ? QD : L, Math.abs(Math.sin(a)) > 0.5 ? L : QD, 0, 4.0, 0);
      for (const d of [0.1, QD - 0.1]) { const [m, n] = P2(0, 0, a, s * c, dist + d); q.at(m, 0, n, a); q.kanguras(-L / 2, L / 2, QH - 0.02, 0.5, 0.6, 0.16); } } }
  for (const s of [-1, 1]) for (const z of [-1, 1]) { q.at(s * (QX + QD), 0, z * (QZ + QD / 2), s * E); q.cell(-QD / 2, QD / 2, 0.25, 4.0, { a: 1.05, sill: 0.7, ys: 2.1, yt: 3.0, d: 0.2, cusps: 7 }); r.at(s * (QX + QD - 0.35), 0.25, z * (QZ + QD / 2)).block(0.1, 3.8, QD); }
  // The domes at its corners.
  const cd = (x, z, y, s, key) => { const m = new Masonry(0.01), p = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = -0.22 + t * (PI / 2 + 0.1); p.push([Math.cos(a) * 1.6 * s, y + (0.95 + Math.sin(a) * 1.7) * s + 0.2 * t ** 5, 1 - 0.9 * t ** 6]); } m.at(x, 0, z).loft(box4(3.7 * s, 3.7 * s), [{ y: y - 0.02, o: 0.1 }, { y: y + 0.12 * s, o: 0.1 }, { y: y + 0.14 * s, o: -0.05, r: { l: C.petals } }, { y: y + 0.42 * s, o: -0.05 }]); m.turned([[1.7 * s, y + 0.4 * s], [1.7 * s, y + 0.6 * s], [1.56 * s, y + 0.62 * s]], { seg: 40 }); m.turned(p, { ribs: 20, amp: 0.035, seg: low ? 60 : 120 }); m.turned([[0.4 * s, y + 2.62 * s], [0.52 * s, y + 2.72 * s], [0.3 * s, y + 2.86 * s], [0.14 * s, y + 2.95 * s]], { seg: 24 }); part(m.mesh(B), key); K.gilt(key, x, y + 2.85 * s + 0.12, z, [1.5 * s, 1.15 * s, 1.5 * s]); };
  for (const s of [-1, 1]) for (const z of [-1, 1]) cd(s * (QX + QD / 2), z * (QZ + QD / 2), QH, 0.92, 'cornerdomes');
  // A gate in the middle of each side.
  for (const [a, dist] of [[0, QZ], [PI, QZ], [E, QX], [-E, QX]]) { const D = QD + 1.6, H = 7.4, W = O; for (const [d, ry] of [[dist + D - 0.8, a], [dist - 0.8, a + PI]]) { const [x, z] = P2(0, 0, a, 0, d); q.at(x, 0, z, ry); q.cell(-1.95, 1.95, 0, H - 1.2, { a: 1.45, ys: 3.0, yt: 4.7, d: D / 2, cusps: 9, open: true }); for (const s of [-1, 1]) { const x0 = Math.min(s * 1.95, s * W / 2), x1 = x0 + W / 2 - 1.95; q.cell(x0, x1, 0.2, 2.9, { a: 0.4, sill: 0.6, ys: 1.7, yt: 2.3, d: 0.22, cusps: 7 }); q.cell(x0, x1, 2.9, H - 1.2, { a: 0.4, sill: 0.4, ys: 1.9, yt: 2.5, d: 0.22, cusps: 7 }); r.at(x + Math.cos(ry) * s * 1.95, 0, z - Math.sin(ry) * s * 1.95, ry).block(0.3, H - 1.25, 0.24, 0, 0, 0, { r: { l: C.scroll, tile: 0.3 }, all: true }); r.at(x + Math.cos(ry) * s * (W / 2 - 0.12), 0, z - Math.sin(ry) * s * (W / 2 - 0.12), ry).block(0.3, H - 1.25, 0.26, 0, 0, 0); } }
    const [cx, cz] = P2(0, 0, a, 0, dist + D / 2 - 0.8), turn = Math.abs(Math.sin(a)) > 0.5, pl = turn ? box4(D, W) : box4(W, D); for (const s of [-1, 1]) { const [x, z] = P2(cx, cz, a, s * (W / 2 - 0.02), 0); r.at(x, 0, z, a).block(0.06, H - 1.2, D - 0.02); }
    r.at(cx, 0, cz).loft(pl, [{ y: H - 1.22, o: 0.02, r: { l: C.scroll } }, { y: H - 0.85, o: 0.05 }, { y: H - 0.82, o: 0.7 }, { y: H - 0.7, o: 0.74 }, { y: H - 0.38, o: 0.18 }, { y: H - 0.35, o: 0.05, r: { l: C.medallions } }, { y: H, o: 0.05 }]); for (const d of [0, PI]) { const [x, z] = P2(cx, cz, a + d, 0, D / 2 - 0.12); q.at(x, 0, z, a + d); q.kanguras(-W / 2, W / 2, H - 0.02, 0.55, 0.7, 0.18); }
    cd(cx, cz, H, 0.86, 'gateway'); for (const s of [-1, 1]) { const [x, z] = P2(cx, cz, a, s * 2.45, 0); cd(x, z, H, 0.4, 'gateway'); } }
  part(q.mesh(B), 'gallery'); part(r.mesh(B), 'gallery');

  // Four small shrines in the corners of the court.
  const sm = (() => { const m = new Masonry(0.015), pl = rathaPlan([[0.75, 0.75], [0.42, 0.84]]); m.loft(pl, [{ y: 0, o: 0.2 }, { y: 0.25, o: 0.2 }, { y: 0.28, o: 0, r: { l: C.petals } }, { y: 0.5, o: 0 }, { y: 1.75, o: 0 }, { y: 1.8, o: 0.24 }, { y: 1.95, o: 0.16 }]); const c = (t) => 1 - 0.15 * t - 0.45 * t ** 2.2, t = K.gandi(m, 0, 1.95, 0, pl, 1.8, low ? 6 : 12, c, { cut: 0.025, d: 0.015 }); m.turned([[0.28, t], [0.46, t + 0.08], [0.48, t + 0.18], [0.28, t + 0.3], [0.1, t + 0.38], [0.16, t + 0.48], [0, t + 0.72]], { seg: 32, ribs: 12, amp: 0.1 }); return m.geometry(); })();
  for (const [x, z, a] of [[14.6, 9.4, PI], [-14.6, 9.4, PI], [14.6, -9.4, 0], [-14.6, -9.4, 0]]) { K.put('shrine', 'shrines', x, 0, z, 1.05, a); K.opening(x + Math.sin(a) * 0.9, 0.35, z + Math.cos(a) * 0.9, 0.62, 1.25, a); }

  const cup = (() => { const m = new Masonry(0.004); m.loft(box4(0.9, 0.9), [{ y: 0, o: 0.06 }, { y: 0.1, o: 0.06 }, { y: 0.12, o: -0.04 }, { y: 0.7, o: -0.04 }, { y: 0.72, o: 0.14 }, { y: 0.8, o: 0.14 }, { y: 0.9, o: 0 }]); m.turned([[0.42, 0.88], [0.5, 1.05], [0.5, 1.2], [0.4, 1.42], [0.22, 1.6], [0.08, 1.7], [0.14, 1.8], [0.05, 1.92], [0, 2.15]], { seg: low ? 16 : 40, ribs: 10, amp: 0.05 }); return m.geometry(); })();
  const dark = new THREE.MeshStandardMaterial({ color: '#0c0706', roughness: 1 }); dark.userData.surface = 'real';
  T.flush((o, key) => part(o, key)); K.flush({ rekha: [miniRekha(low, 14), G], rekhaG: [miniRekha(low, 14), P.gold], mundiP: [mundi('pidha', low), G], cupola: [cup, P.gold], pot: [potGeometry(low), G], shrine: [sm, B] }, part, dark);
  await addDetails(g, { low, X: QX + QD, Z: QZ + QD });
  return { lifelike: true, site: SITE, north: [1, 0], hour: 8.2, declination: 23, views: VIEWS, parts: NAMES, group: g, focus: f, frame: [-12, 0, -7, 13, 16, 7], view: [0.85, 0.4, 1], zoom: 0.72, target: [0.4, 6.8, 0], fog: 16, minElevation: 0.02 };
}

const NAMES = [
  { key: 'spire', kind: 'shikhara', name: 'Golden spire', count: 1, at: [[GX, 11, 0, 11]], note: 'It rises 15.5 m over the shrine of the linga. Ranjit Singh of the Punjab gave the gold, laid over copper sheets, in 1835.' },
  { key: 'dome', kind: 'dome', name: 'Golden dome', count: 1, at: [[0, 8.6, 0, 9]], note: 'The gilded dome covers the hall between the two shrines.' },
  { key: 'mahadeva', kind: 'shikhara', name: 'Plain spire', count: 1, at: [[SX, 10, 0, 10]], note: 'The spire of a second Shiva temple, at the other end of the row, left in bare stone.' },
  { key: 'urus', kind: 'urushringa', name: 'Clustered little spires', count: 1, at: [[GX, 8, 3, 5], [SX, 8, 3, 5]], note: 'Small copies of the spire lean on its faces and stand in tiers at its corners.' },
  { key: 'flag', kind: 'flag', name: 'Flag', count: 1, at: [[GX - 0.4, 14, 0, 4]], note: 'It flies beside Shiva’s trident.' },
  { key: 'garbhagriha', kind: 'garbhagriha', name: 'Sanctum', count: 1, at: [[GX, 3.2, 3.2, 7]], note: 'The jyotirlinga stands here in a silver altar set in the floor. Doors open on three sides.' },
  { key: 'mahadevawall', kind: 'jangha', name: 'Second shrine', count: 1, at: [[SX, 3.2, 3.2, 7]], note: 'Walls of red sandstone with gods in niches.' },
  { key: 'mandapa', kind: 'mandapa', name: 'Hall', count: 1, at: [[0, 3, 3.2, 7]], note: 'A small hall open through cusped arches, joining the two shrines.' },
  { key: 'platform', kind: 'plinth', name: 'Marble platform', count: 1, at: [[1, 0.4, 5, 10]], note: 'The whole row stands on one low platform.' },
  { key: 'gallery', kind: 'cloister', name: 'Arcaded gallery', count: 1, at: [[-12, 3, QZ + 2, 12], [QX + 2, 3, -8, 10]], note: 'A covered walk of cusped arches in buff Chunar sandstone runs round the court.' },
  { key: 'cornerdomes', kind: 'dome', name: 'Corner domes', count: 4, at: [[QX + 1.8, 6.4, QZ + 1.8, 6], [-QX - 1.8, 6.4, QZ + 1.8, 6]], note: 'One over each corner of the quadrangle.' },
  { key: 'gateway', kind: 'gateway', name: 'Gates', count: 4, at: [[0, 6, QZ + 2, 10], [QX + 2, 6, 0, 10]], note: 'One in the middle of each side. The way from the Ganga comes up from the east.' },
  { key: 'shrines', kind: 'shikhara', name: 'Lesser shrines', count: 4, at: [[14.6, 2.4, 9.4, 5], [-14.6, 2.4, 9.4, 5]], note: 'Other gods have small shrines round the court; these four are placed by eye.' },
];
const VIEWS = [
  { id: 'gold', name: 'Gold spire and dome', pos: [13.5, 11.5, 12.5], target: [3.4, 9.6, 0], fov: 50 },
  { id: 'crown', name: 'Trident and crown', pos: [12.5, 14.6, 6.4], target: [GX, 13.6, 0], fov: 46 },
  { id: 'row', name: 'The row from the court', pos: [5.4, 1.9, 10.8], target: [0.6, 6.4, 0], fov: 72 },
  { id: 'door', name: 'Sanctum door', pos: [9.8, 2.1, 9.2], target: [2.6, 5.2, -4.4], fov: 56 },
  { id: 'plain', name: 'The plain spire', pos: [-1.2, 11, 12], target: [SX, 9, 0], fov: 50 },
  { id: 'gallery', name: 'Arcaded gallery', pos: [15.4, 2, 6.8], target: [10.6, 3.2, -13], fov: 60 },
  { id: 'gate', name: 'Eastern gate', pos: [8, 2.6, 33], target: [0.6, 6.4, 12], fov: 50 },
  { id: 'above', name: 'The quadrangle', pos: [26, 24, 30], target: [0, 3.5, 0], fov: 46 },
];
