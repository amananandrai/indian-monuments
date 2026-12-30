import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { rng } from '../helpers.js';
import { detail } from '../detail.js';
import { loadBin } from '../real/load.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry, rathaPlan, wheelGeometry, rubbleGeometry, noise } from '../real/masonry.js';
import { addDetails, SITE } from '../details/konark-sun-temple.js';

// The Sun Temple at Konark, as it stands: the chariot's plinth on its twenty-four wheels, the
// Jagamohana whole to its crown, the stump of the great tower behind it, and the roofless hall of
// dance before it. The temple faces east (+z); north is +x. Metres.
const PLINTH = 4.6, JZ = 15, DZ = -25, NZ = 58, FRONT = 32.5;
const FIGS = ['dancer', 'drummer', 'cymbals', 'flute', 'mirror', 'branch', 'lover', 'guard'];

export async function buildKonark() {
  const low = detail.low, [S, wheel, figs, beasts] = await Promise.all([stoneMaterials({ parallax: !low }), wheelGeometry(low ? { rings: 22, seg: 88 } : {}), loadBin(low ? 'figures-low' : 'figures'), loadBin(low ? 'beasts-low' : 'beasts')]);
  const K = S.khondalite, G = S.chlorite, g = new THREE.Group(), f = new THREE.Group(), R = rng(11);
  g.add(f);
  const add = (o, key) => { if (key) tag(o, key, { keep: true }); f.add(o); return o; };
  const M4 = (x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  const many = (geo, list, m = K) => { const o = new THREE.InstancedMesh(geo, m, list.length); list.forEach((q, i) => o.setMatrixAt(i, q)); o.castShadow = o.receiveShadow = true; return o; };

  /* ---------- the chariot ---------- */
  const pl = new Masonry(), W = 15.4, plan = [];
  { // wider round the tower's platform, stepping in at the hall
    const side = [[W - 2.2, FRONT], [W - 2.2, FRONT - 1.6], [W - 0.8, FRONT - 1.6], [W - 0.8, FRONT - 3.6], [W, FRONT - 3.6], [W, -5], [W + 1.1, -5], [W + 1.1, -9], [W + 2.4, -9], [W + 2.4, -39], [W + 1.1, -39], [W + 1.1, -43], [W - 2, -43]];
    plan.push(...side.map(([x, z]) => [x, z]), ...side.slice().reverse().map(([x, z]) => [-x, z]));
  }
  pl.loft(plan, [
    { y: 0, o: 0.42 }, { y: 0.34, o: 0.42 }, { y: 0.42, o: 0.24, r: { l: C.elephants } }, { y: 0.98, o: 0.24 }, { y: 1.0, o: 0.36, r: { l: C.petals } }, { y: 1.2, o: 0.36 }, { y: 1.24, o: 0.05, r: { l: C.shrines, d: 0.24 } },
    { y: 3.36, o: 0.05 }, { y: 3.4, o: 0.22, r: { l: C.scroll } }, { y: 3.68, o: 0.22 }, { y: 3.7, o: 0.1, r: { l: C.march } }, { y: 4.16, o: 0.1 }, { y: 4.18, o: 0.34, r: { l: C.petals } }, { y: 4.42, o: 0.36 }, { y: PLINTH, o: 0.2 }]);
  // Weathered pilasters part the bays between the wheels.
  add(pl.mesh(K), 'jagati');
  const wheels = [], WR = 1.52, zs = [];
  for (let i = 0; i < 6; i++) zs.push(-37 + i * 5.2);
  zs.push(0.2, 5.2, 21.6, 25.6); // four beside the hall, parted by its side stairs
  const ends = [-7, 7, -11.2, 11.2]; // and two each side of the eastern stairs
  for (const s of [-1, 1]) for (const z of zs) { const x = z < -9 ? W + 2.4 : W; wheels.push(M4(s * (x + 0.34), 1.86, z, [WR, WR, WR * 0.8], s * Math.PI / 2)); }
  for (const x of ends) wheels.push(M4(x, 1.86, FRONT + 0.34, [WR, WR, WR * 0.8]));
  add(many(wheel, wheels), 'wheel');

  /* ---------- the stairs ---------- */
  const st = new Masonry(0.03), flight = (w, run, n = 20) => { for (let i = 0; i < n; i++) st.block(w, PLINTH * (n - i) / n, run / n + 0.02, 0, 0, (i + 0.5) * run / n); };
  st.at(0, 0, FRONT); flight(7.2, 8.4);
  for (const s of [-1, 1]) for (const [h, z0, d] of [[3.5, 0, 3.4], [1.9, 3.4, 3.2]]) st.block(1.5, h, d, s * 4.4, 0, z0 + d / 2, { r: { l: C.dancers }, all: true });
  for (const s of [-1, 1]) { st.at(s * W, 0, JZ, s * Math.PI / 2); flight(4.6, 7.6); for (const q of [-1, 1]) for (const [h, z0, d] of [[3.5, 0, 3.0], [1.8, 3.0, 2.9]]) st.block(1.2, h, d, q * 2.95, 0, z0 + d / 2, { r: { l: C.dancers }, all: true }); }
  add(st.mesh(K), 'stair');

  /* ---------- the Jagamohana ---------- */
  const jp = rathaPlan([[11.4, 11.4], [9.0, 10.9], [8.6, 12.5], [5.6, 12.0], [5.2, 14.0]]), j = new Masonry(), y0 = PLINTH;
  const pabhaga = (y) => [{ y, o: 0.62 }, { y: y + 0.5, o: 0.62 }, { y: y + 0.56, o: 0.34, r: { l: C.scroll } }, { y: y + 0.98, o: 0.36 }, { y: y + 1.04, o: 0.54, r: { l: C.petals } }, { y: y + 1.42, o: 0.56 }, { y: y + 1.48, o: 0.24, r: { l: C.medallions } }, { y: y + 1.92, o: 0.24 }, { y: y + 1.96, o: 0.46 }, { y: y + 2.3, o: 0.4, r: { l: C.petals } }, { y: y + 2.55, o: 0.3 }];
  j.at(0, 0, JZ).loft(jp, [...pabhaga(y0),
    { y: y0 + 2.62, o: 0, r: { l: C.shrines, d: 0.32 } }, { y: y0 + 5.75, o: 0 },
    { y: y0 + 5.82, o: 0.34, r: { l: C.petals } }, { y: y0 + 6.2, o: 0.36 }, { y: y0 + 6.26, o: 0.14, r: { l: C.scroll } }, { y: y0 + 6.68, o: 0.14 }, { y: y0 + 6.74, o: 0.36 }, { y: y0 + 7.05, o: 0.3 },
    { y: y0 + 7.12, o: 0.02, r: { l: C.couples, d: 0.3 } }, { y: y0 + 9.7, o: 0.02 },
    { y: y0 + 9.76, o: 0.22, r: { l: C.petals } }, { y: y0 + 10.1, o: 0.26 }, { y: y0 + 10.16, o: 0.12, r: { l: C.scroll } }, { y: y0 + 10.5, o: 0.14 }, { y: y0 + 10.56, o: 0.42, r: { l: C.medallions } }, { y: y0 + 10.95, o: 0.46 }, { y: y0 + 11.0, o: 0.3, r: { l: C.march } }, { y: y0 + 11.5, o: 0.34 }, { y: y0 + 11.55, o: 0.75 }, { y: y0 + 11.9, o: 0.85 }]);
  add(j.mesh(K), 'jagamohana');

  /* ---------- its roof: three tiers of pidhas, six, six and five ---------- */
  const rf = new Masonry(0.07), rp = rathaPlan([[11.4, 11.4], [8.8, 12.3], [5.4, 13.2]]);
  let y = y0 + 11.9; rf.at(0, 0, JZ);
  const tier = (s0, s1, n, h) => { const L = [{ y, s: s0 * 0.7 }]; for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * i / n, q = s0 + (s1 - s0) * (i + 1) / n, b = y + i * h; L.push({ y: b, s: s * 0.955 }, { y: b + h * 0.24, s: s * 0.955 }, { y: b + h * 0.24, s, o: 0.1, r: { l: i % 2 ? C.march : C.scroll } }, { y: b + h * 0.74, s, o: 0.1 }, { y: b + h * 0.8, s, o: 0.04 }, { y: b + h, s: q * 0.957 }); } rf.loft(rp, L); y += n * h; };
  const kanti = (s, h, l) => { rf.loft(rp, [{ y, s }, { y: y + 0.24, s }, { y: y + 0.26, s: s * 0.97, r: { l, d: 0.16 } }, { y: y + h - 0.2, s: s * 0.97 }, { y: y + h - 0.18, s: s * 1.02 }, { y: y + h, s: s * 1.02 }]); y += h; };
  const T = []; // where the musicians stand
  tier(1.19, 0.86, 6, 0.78); T.push([y, 0.78, 2.75, 5]); kanti(0.72, 1.95, C.dancers);
  tier(0.83, 0.56, 6, 0.7); T.push([y, 0.5, 2.35, 3]); kanti(0.45, 1.75, C.couples);
  tier(0.55, 0.32, 5, 0.66);
  add(rf.mesh(K), 'pidaroof');
  // The bell, the ribbed amla and the caps that crown it.
  const cr = new Masonry(0.05).at(0, 0, JZ), b = y - 0.1;
  cr.turned([[3.3, b], [3.3, b + 0.75], [3.7, b + 0.8], [3.75, b + 0.95]], { seg: low ? 48 : 96 });
  cr.turned([[3.95, b + 0.95, 1], [4.55, b + 1.05, 1], [4.7, b + 1.35, 1], [4.55, b + 1.75, 1], [4.1, b + 2.25, 1], [3.4, b + 2.75, 0.9], [2.6, b + 3.15, 0.7], [2.0, b + 3.35, 0.4]], { ribs: 32, amp: 0.07, seg: low ? 96 : 256 });
  cr.turned([[1.9, b + 3.3], [1.85, b + 3.95], [2.0, b + 4.0]], { seg: 48 });
  cr.turned([[1.9, b + 4.0, 0.3], [2.75, b + 4.1, 1], [3.15, b + 4.45, 1], [3.15, b + 4.85, 1], [2.7, b + 5.2, 1], [1.8, b + 5.36, 0.4]], { ribs: 40, amp: 0.1, seg: low ? 80 : 240 });
  cr.turned([[1.9, b + 5.3], [1.75, b + 5.6], [1.2, b + 5.95], [0.55, b + 6.15], [0.5, b + 6.4], [0.62, b + 6.5], [0.3, b + 6.72], [0, b + 6.75]], { seg: 48 });
  add(cr.mesh(K), 'amalaka');

  /* ---------- its doorways, of chlorite, walled up since 1903 ---------- */
  const dr = new Masonry(0.015), fill = new Masonry(0.05);
  for (const a of [0, Math.PI / 2, -Math.PI / 2]) {
    const X = Math.sin(a) * 14.0, Z = Math.cos(a) * 14.0; dr.at(X, PLINTH, JZ + Z, a); fill.at(X, PLINTH, JZ + Z, a);
    fill.block(3.0, 5.0, 0.5, 0, 0, 0.2);
    let w = 3.0; const top = 5.0, bands = [[0.26, 0.5, C.scroll], [0.2, 0.62, C.petals], [0.3, 0.72, C.dancers], [0.2, 0.84, C.scroll], [0.34, 0.94, C.couples], [0.24, 1.06, C.petals], [0.36, 1.16, C.scroll]];
    let up = 0;
    for (const [t, d, l] of bands) {
      for (const s of [-1, 1]) { const n = Math.max(2, Math.round((top + up) / (t * 2.2))), H = (top + up) / n; for (let i = 0; i < n; i++) dr.block(t, H, d, s * (w / 2 + t / 2), i * H, d / 2, { r: { l, d: 0.04, tile: H } }); }
      dr.block(w + 2 * t, t, d, 0, top + up, d / 2, { r: { l, d: 0.04 } }); w += 2 * t; up += t;
    }
    // The architrave of the nine planets.
    dr.block(w + 0.5, 0.18, 1.35, 0, top + up, 0.67); dr.block(w + 0.3, 0.85, 1.2, 0, top + up + 0.18, 0.6, { r: { l: C.shrines, d: 0.12 } }); dr.block(w + 0.7, 0.2, 1.5, 0, top + up + 1.03, 0.75);
  }
  add(dr.mesh(G), 'doorway'); f.add(fill.mesh(K));

  /* ---------- the stump of the great tower ---------- */
  const dp = rathaPlan([[10.8, 10.8], [8.4, 11.9], [5.0, 13.0]]), dl = new Masonry(0.07).at(0, 0, DZ), top = PLINTH + 6.2;
  const inn = [[-5, 5], [5, 5], [5, -5], [-5, -5]], ringIn = inn.map(([x, z]) => new THREE.Vector3(x, top, z));
  const outer = dl.loft(dp, [...pabhaga(PLINTH), { y: PLINTH + 2.62, o: 0, r: { l: C.shrines, d: 0.32 } }, { y: top, o: 0 }], { cap: false });
  dl.cap(outer[outer.length - 1], [ringIn]);
  dl.loft(inn, [{ y: PLINTH - 0.4 }, { y: top }], { cap: false, inward: true });
  // The throne of the lost image, in the open sanctum.
  dl.block(3.4, 1.1, 2.4, 0, PLINTH - 0.4, -1.5, { r: { l: C.elephants }, all: true });
  add(dl.mesh(K), 'garbhagriha');
  // Above, the core left standing in broken courses.
  const blocks = [], rub = [1, 2, 3].map((k) => rubbleGeometry(k, low)), cell = 1.02;
  for (let x = -12; x <= 12; x += cell) for (let z = -12; z <= 12; z += 0.66) {
    const ax = Math.abs(x), az = Math.abs(z); if (ax < 5.5 && az < 5.3) continue;
    const lim = Math.min(ax, az) < 5 ? 12.4 : Math.min(ax, az) < 8.4 ? 11.3 : 10.2; if (Math.max(ax, az) > lim) continue;
    const back = z < 0 ? 1 : 0, h = Math.floor(9.5 * Math.pow(noise(x * 0.16 + 3, 1, z * 0.16 + 8), 1.5) * (0.55 + 0.6 * back) + 2.2 * noise(x * 0.6, 2, z * 0.6) - 0.6);
    for (let k = 0; k < h; k++) { if (k < h - 1 && k > 0 && noise(x * 0.16 + 3 + 0.2, 1, z * 0.16 + 8) > 0.9) continue; blocks.push([x + (k % 2) * 0.5 + (R() - 0.5) * 0.08, top + 0.25 + k * 0.49, z + (R() - 0.5) * 0.08, 1.04 + R() * 0.06, (R() - 0.5) * 0.06]); }
  }
  rub.forEach((geo, q) => add(many(geo, blocks.filter((_, i) => i % 3 === q).map(([x, yy, z, s, ry]) => M4(x, yy, DZ + z, [s, 1.0, s * 1.07], ry))), 'garbhagriha'));
  // Its three images of the Sun, of green chlorite, each in a niche over the tower's middle face.
  const nc = new Masonry(0.02), suns = [];
  for (const a of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
    nc.at(Math.sin(a) * 13.0, PLINTH + 1.3, DZ + Math.cos(a) * 13.0, a);
    for (const s of [-1, 1]) { nc.block(0.5, 4.3, 0.9, s * 1.75, 0.5, 0.45, { r: { l: C.scroll, tile: 0.9 } }); nc.block(0.75, 0.3, 1.05, s * 1.75, 4.5, 0.52); }
    nc.block(4.6, 0.5, 1.5, 0, 0, 0.75, { r: { l: C.march } }); nc.block(4.7, 0.5, 1.2, 0, 4.8, 0.6, { r: { l: C.petals } }); nc.block(3.4, 0.45, 1.0, 0, 5.3, 0.5, { r: { l: C.medallions } }); nc.block(2.1, 0.45, 0.8, 0, 5.75, 0.4);
    nc.block(2.9, 4.2, 0.12, 0, 0.5, 0.06, { r: { l: C.couples, tile: 2.1 } });
    suns.push(M4(Math.sin(a) * 13.5, PLINTH + 1.8, DZ + Math.cos(a) * 13.5, 1.62, a));
  }
  add(nc.mesh(G), 'niche'); add(many(figs[6], suns, G), 'niche');

  /* ---------- the musicians of the roof ---------- */
  const byFig = FIGS.map(() => []); let q = 0;
  for (const [ty, s, h, n] of T) for (let a = 0; a < 4; a++) for (let k = 0; k < n; k++) {
    if (low && k % 2) continue;
    const u = (k - (n - 1) / 2) / ((n - 1) / 2) * 9.6 * s, au = Math.abs(u) / s, d = (au < 5.4 ? 13.2 : au < 8.8 ? 12.3 : 11.4) * s + 0.5, an = a * Math.PI / 2, x = Math.cos(an) * u + Math.sin(an) * d, z = -Math.sin(an) * u + Math.cos(an) * d;
    byFig[[1, 2, 0, 3, 1, 2, 4, 0][q++ % 8]].push(M4(x, ty + 0.12, JZ + z, h / 2, an + (R() - 0.5) * 0.2));
  }
  byFig.forEach((l, i) => l.length && add(many(figs[i], l), 'musicians'));
  const ped = new Masonry(0.03).at(0, 0, JZ); byFig.flat().forEach((m) => { const e = m.elements; ped.block(1.15, 0.2, 0.9, e[12], e[13] - 0.2, e[14] - JZ); }); f.add(ped.mesh(K));

  /* ---------- the seven horses, the guardians ---------- */
  const hs = [], hp = new Masonry(0.04);
  for (const [x, i] of [[-13.6, 0], [-10.6, 1], [-7.6, 0], [7.6, 1], [10.0, 0], [12.4, 1], [14.8, 0]]) { const z = FRONT + 5.4 + i * 1.3; hp.at(x, 0, z).block(2.0, 1.15, 5.0, 0, 0, 0, { r: { l: C.march }, all: true }); hp.block(2.25, 0.2, 5.25, 0, 1.15, 0); hs.push(M4(x, 1.35, z - 0.1, 0.92, 0)); }
  add(many(beasts[0], hs), 'horses');
  // War elephants before the northern stair, war horses before the southern, on their platforms.
  for (const [s, b1] of [[1, 1], [-1, 0]]) { const l = []; for (const d of [-1, 1]) { const x = s * (W + 14), z = JZ + d * 5.4; hp.at(x, 0, z, s * Math.PI / 2).block(3.2, 1.3, 6.2, 0, 0, 0, { r: { l: C.elephants, tile: 1.3 }, all: true }); l.push(M4(x, 1.3, z, b1 ? 0.95 : 0.9, s * Math.PI / 2)); } add(many(beasts[b1], l), 'guardians'); }

  /* ---------- the hall of dance ---------- */
  const np = rathaPlan([[10.6, 10.6], [7.6, 11.4], [4.2, 12.2]]), nt = new Masonry().at(0, 0, NZ), nh = 4.4;
  nt.loft(np, [{ y: 0, o: 0.5 }, { y: 0.4, o: 0.5 }, { y: 0.45, o: 0.26, r: { l: C.scroll } }, { y: 0.85, o: 0.26 }, { y: 0.9, o: 0.4, r: { l: C.petals } }, { y: 1.2, o: 0.4 }, { y: 1.25, o: 0, r: { l: C.dancers, d: 0.22 } }, { y: 3.1, o: 0 }, { y: 3.15, o: 0.22, r: { l: C.medallions } }, { y: 3.5, o: 0.22 }, { y: 3.55, o: 0.1, r: { l: C.march } }, { y: 3.95, o: 0.1 }, { y: 4.0, o: 0.38 }, { y: nh, o: 0.3 }]);
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { nt.at(Math.sin(a) * 12.4, 0, NZ + Math.cos(a) * 12.4, a); for (let i = 0; i < 16; i++) nt.block(4.0, nh * (16 - i) / 16, 0.36, 0, 0, i * 0.35 + 0.18); for (const s of [-1, 1]) nt.block(0.9, 1.9, 3.2, s * 2.45, 0, 1.7, { r: { l: C.dancers }, all: true }); }
  for (const x of [-7.4, -2.6, 2.6, 7.4]) for (const z of [-7.4, -2.6, 2.6, 7.4]) {
    const mid = Math.abs(x) < 3 && Math.abs(z) < 3, h = mid ? 5.6 + R() * 0.6 : 2.4 + 3.6 * R(), w = mid ? 1.7 : 1.45; nt.at(x, nh, NZ + z);
    nt.block(w + 0.5, 0.35, w + 0.5, 0, 0, 0); nt.block(w + 0.25, 0.3, w + 0.25, 0, 0.35, 0, { r: { l: C.petals }, all: true });
    let yy = 0.65, k = 0; while (yy < h) { const hh = Math.min([1.45, 0.3, 1.45, 0.3, 1.2][k % 5], h - yy); nt.block(k % 2 ? w + 0.22 : w, hh, k % 2 ? w + 0.22 : w, 0, yy, 0, { r: { l: k % 2 ? C.scroll : C.dancers, d: 0.1 }, all: true }); yy += hh; k++; }
  }
  // Two lintels still bridge the inner pillars.
  add(nt.mesh(K), 'natamandira');
  // The gajasimhas at its eastern stair: a lion rearing over an elephant.
  const gl = [], ge = [];
  for (const s of [-1, 1]) { const x = s * 5.6, z = NZ + 19.5; hp.at(x, 0, z).block(2.7, 1.2, 4.6, 0, 0, 0, { r: { l: C.scroll }, all: true }); ge.push(M4(x, 1.05, z + 0.2, [0.78, 0.62, 0.72])); gl.push(M4(x, 2.75, z - 0.35, 1.25, 0, -0.18)); }
  add(many(beasts[2], gl), 'gajasimha'); add(many(beasts[1], ge), 'gajasimha'); f.add(hp.mesh(K));

  await addDetails(g, { S, rub, M4, many, low });
  return { lifelike: true, site: SITE, north: [1, 0], hour: 9, views: VIEWS, parts: NAMES, group: g, focus: f, subject: [-20, 0, -46, 20, 39, 42], view: [-0.95, 0.15, 1.15], zoom: 0.5, target: [0, 15.5, 6], fog: 7, minElevation: 0.02 };
}

const NAMES = [
  { key: 'jagamohana', kind: 'mandapa', name: 'Jagamohana', note: 'The audience hall, and the only large building still standing: about 39 m to the top of its roof.' },
  { key: 'pidaroof', kind: 'pidaroof', name: 'Pidha roof', note: 'Seventeen slabs of stone in three tiers, with terraces between, where carved musicians stand.' },
  { key: 'musicians', count: 32, at: [[-4.6, 22.6, 26, 3], [11, 22.6, 19, 3], [-11, 22.6, 11, 3], [0, 28.6, 22.4, 2.6]], kind: 'sculpture', name: 'Musicians of the roof', note: 'Larger than life, with drums, cymbals and flutes, they play to the rising sun.' },
  { key: 'amalaka', kind: 'amalaka', name: 'Bell and amla', note: 'A ribbed bell and a ribbed disc, like the fruit they are named for, crown the roof.' },
  { key: 'wheel', count: 24, at: [[-15.9, 1.86, 5.2, 3.2], [15.9, 1.86, 5.2, 3.2], [-18.3, 1.86, -21.4, 3.2], [18.3, 1.86, -21.4, 3.2]], kind: 'wheel', name: 'Chariot wheels', note: 'Twenty-four, about 3 m across, with eight broad spokes and eight thin ones. The shadow of the axle tells the time of day.' },
  { key: 'horses', count: 1, at: [[-10.6, 3.4, 39, 4.4], [10, 3.4, 38, 4.4]], kind: 'sculpture', name: 'The seven horses', note: 'They draw the chariot of Surya eastward, towards the dawn.' },
  { key: 'jagati', kind: 'jagati', name: 'Chariot plinth', note: 'The platform is carved as the chariot of Surya, the Sun god. Its lowest band is a procession of elephants.' },
  { key: 'doorway', count: 3, at: [[0, 8, 29.4, 7], [14.4, 8, 15, 7], [-14.4, 8, 15, 7]], kind: 'doorway', name: 'Chlorite doorways', note: 'Frames of green-black stone in seven carved bands. The hall was filled with sand and its doors walled up in 1903 to hold it up.' },
  { key: 'garbhagriha', at: [[0, 9, -25, 22]], kind: 'garbhagriha', name: 'Deul (fallen)', note: 'The base of the main tower over the sanctum, which collapsed centuries ago.' },
  { key: 'niche', count: 3, at: [[13.8, 8, -25, 5], [-13.8, 8, -25, 5], [0, 8, -38.8, 5]], kind: 'niche', name: 'Images of Surya', note: 'The Sun god in green chlorite on three sides of the tower, lit by turns through the day.' },
  { key: 'natamandira', kind: 'mandapa', name: 'Nata Mandira', note: 'The hall of dance in front of the temple, on its own high platform; its roof is gone.' },
  { key: 'gajasimha', count: 2, at: [[-5.6, 3.6, 77.5, 4.4], [5.6, 3.6, 77.5, 4.4]], kind: 'statue', name: 'Gajasimha', note: 'A lion rearing over an elephant, at the foot of the eastern stairs.' },
  { key: 'guardians', count: 4, at: [[-29.4, 3, 9.6, 5], [-29.4, 3, 20.4, 5], [29.4, 3, 9.6, 5], [29.4, 3, 20.4, 5]], kind: 'sculpture', name: 'War elephants and horses', note: 'They stood before the northern and southern stairs.' },
  { key: 'stair', count: 3, at: [[0, 2.4, 36, 5], [18.6, 2.4, 15, 5], [-18.6, 2.4, 15, 5]], kind: 'steps', name: 'Stairs' },
];

const VIEWS = [
  { id: 'eye', name: 'From the dance hall', pos: [-15, 1.75, 52], target: [2, 14.5, 12], fov: 52 },
  { id: 'wheels', name: 'Chariot wheels', pos: [-21.6, 1.75, -4.6], target: [-16.6, 2.2, -15.5], fov: 50 },
  { id: 'wheel', name: 'One wheel', pos: [-19.9, 1.8, 6.5], target: [-15.4, 1.86, 5.2], fov: 46 },
  { id: 'musicians', name: 'Musicians on the roof', pos: [12, 22, 36], target: [2, 23.4, 22], fov: 40 },
  { id: 'walls', name: 'Carved walls', pos: [-21, 6.4, 33], target: [-9, 9.6, 21], fov: 46 },
  { id: 'horses', name: 'The seven horses', pos: [-19.5, 2.2, 47], target: [-6, 5.6, 32], fov: 50 },
  { id: 'sanctum', name: 'Ruined sanctum', pos: [-30, 17, -52], target: [0, 8, -20], fov: 44 },
];
