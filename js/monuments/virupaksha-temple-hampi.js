import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { mat, surface } from '../helpers.js';
import { detail } from '../detail.js';
import { loadBin } from '../real/load.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry } from '../real/masonry.js';
import { paintedMaterials, Towers, loadDeities, CREAM } from '../real/stucco.js';
import { box4, many, plainPillar, hallBuilder, closedHall, gateBase, wall, plinth, eave } from '../real/southern.js';
import { doorLeaves } from '../parts/doorways.js';
import { dwajasthambha } from '../parts/temples.js';
import { addDetails, SITE } from '../details/virupaksha-temple-hampi.js';

// The Virupaksha temple at Hampi, in worship since the 7th century and enlarged in the 15th and 16th. It
// faces east, here +z, down the old bazaar street; north is +x, towards the Tungabhadra. The east gopuram
// stands at z = 0 and two courts run back to z = -170 between walls at x = ±32. Metres.
const W = 32, L = 170, MID = -75, KZ = -120;
export const TANK = [66, KZ];

export async function buildVirupaksha() {
  const low = detail.low, [S, P, geos, B] = await Promise.all([stoneMaterials({ parallax: !low }), paintedMaterials(), loadDeities(), loadBin('hampi')]);
  const G = S.hampi, g = new THREE.Group(), f = new THREE.Group(), T = new Towers(P, geos), PI = Math.PI, H = hallBuilder({ T, low, seed: 5, tones: CREAM }), { hall } = H; g.add(f);
  const part = (o, key, to = f) => { if (key) tag(o, key, { keep: true }); to.add(o); return o; };

  /* ---------- the three gateways ---------- */
  // The great east gopuram has nine storeys, the lowest two of granite; the seven above are brick and stucco.
  const gb = new Masonry(0.03), gate = (x, z, a, w, d, bh, h, t) => { const pw = w * 0.2, ph = bh * 0.8; gateBase(gb, x, z, a, w, d, bh, { pw, ph }); T.tower({ x, y: bh, z, ry: a, w: w * 0.96, d: d * 0.94, h: h - bh, tones: CREAM, ...t }); const o = doorLeaves(pw - 0.8, ph * 0.9, { open: 1.42 }); o.position.set(x, 0.2, z); o.rotation.y = a; f.add(o); };
  gate(0, 0, 0, 27, 18, 11.2, 50, { tiers: 7, seed: 2, near: low ? 28 : 24, finials: 9, pitch: 1.35, taper: 0.52 });
  gate(0, MID, 0, 16, 10.5, 6.6, 19.5, { tiers: 3, seed: 5, near: 14, finials: 7, pitch: 1.3, taper: 0.4 });
  gate(W, KZ, PI / 2, 15, 9.5, 6.8, 26, { tiers: 5, seed: 7, near: 0, finials: 7, pitch: 1.35, taper: 0.48 });
  part(gb.mesh(G), 'gopuram');

  /* ---------- the walls and the cloister ---------- */
  const w = new Masonry(0.03), col = [], WH = 6;
  for (const s of [-1, 1]) { wall(w, s * (W + 13) / 2 + s * 0.2, 0, 0, W - 12.4, WH, 1.8); wall(w, s * (W + 7.6) / 2, MID, 0, W - 7.6, 5.4, 1.5); }
  wall(w, 0, -L, 0, 2 * W, WH, 1.8); wall(w, -W, -L / 2, PI / 2, L, WH, 1.8); wall(w, W, (KZ + 7) / 2, PI / 2, -KZ - 7, WH, 1.8); wall(w, W, (KZ - 7 - L) / 2, PI / 2, L + KZ - 7, WH, 1.8);
  const run = (x0, z0, x1, z1, nx, nz) => { const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(nx, nz), cx = (x0 + x1) / 2 + nx * 3.2, cz = (z0 + z1) / 2 + nz * 3.2, n = Math.round(len / (low ? 5 : 3.2)); w.at(cx, 0, cz, a).block(len, 0.8, 5.2, 0, 0, 0); w.loft(box4(len, 5.0), [{ y: 4.6, o: 0 }, { y: 4.61, o: 0.05, r: { l: C.petals } }, { y: 4.9, o: 0.05 }, { y: 4.92, o: 0.6 }, { y: 5.2, o: 0.55 }, { y: 5.35, o: 0.1 }]); w.under(len, 5.0, 0, 4.6, 0); for (let i = 0; i <= n; i++) for (const q of low ? [2.2] : [2.2, -0.4]) { const l = (i / n - 0.5) * (len - 0.8); col.push([cx + Math.cos(a) * l + Math.sin(a) * q, 0.8, cz - Math.sin(a) * l + Math.cos(a) * q, [3.6, 3.82, 3.6], a]); } };
  run(-W, -L + 1, -W, MID - 2, 1, 0); run(W, KZ + 9, W, MID - 2, -1, 0); run(-W + 6, -L, 10, -L, 0, 1); run(-W, MID + 2, -W, -3, 1, 0);
  part(w.mesh(G), 'prakara'); part(many(plainPillar(low), G, col), 'cloister');

  /* ---------- the inner court: the hall of 1510, the closed halls and the sanctum ---------- */
  const m = new Masonry(0.025), o = new Masonry(0.025);
  const [, HD] = hall(m, 0, -106, { cols: 6, rows: 7, step: 3.4, h: 4.4, ph: 1.4, clear: [1, 3], deep: 2.2, key: 'mandapa', sides: [0, PI / 2, -PI / 2], w: 3.4 });
  const zb = -106 - HD / 2; closedHall(m, 0, zb - 8.3, 16, 16, 5.8, { faces: [PI / 2, -PI / 2], ph: 1.4 }); closedHall(m, 0, zb - 22.6, 11.6, 12, 5.8, { ph: 1.4 });
  for (const s of [-1, 1]) m.at(s * 1.35, 1.4, zb + 0.15).block(0.5, 3.1, 0.5, 0, 0, 0, { r: { l: C.scroll, tile: 0.5 }, all: true }); m.at(0, 1.4, zb + 0.15).block(3.9, 0.6, 0.6, 0, 3.1, 0, { r: { l: C.petals }, all: true });
  T.tower({ x: 0, y: 6.7, z: zb - 22.6, w: 9.6, d: 9.6, h: 10.5, tiers: 3, seed: 6, square: true, taper: 0.42, fine: false, pitch: 1.3, key: 'garbhagriha', tones: CREAM });
  part(m.mesh(G), 'mandapa');
  // The shrines of Pampa and Bhuvaneshwari, north of the sanctum, each under a small tower.
  for (const z of [-140, -155]) { closedHall(o, 20.5, z, 7.4, 8, 4.2, { ph: 1.0, deep: 1.1, faces: [0, PI / 2, -PI / 2, PI] }); T.tower({ x: 20.5, y: 5.1, z, w: 5.8, d: 5.8, h: 6, tiers: 2, seed: 9 - z, square: true, taper: 0.4, fine: false, pitch: 1.3, key: 'shrine', tones: CREAM }); }
  part(o.mesh(G), 'shrine');

  /* ---------- the outer court: the hundred-pillared hall and the kitchens ---------- */
  const h = new Masonry(0.03); hall(h, -17, -44, { cols: 8, rows: 12, step: 2.45, h: 4.0, ph: 0.9, key: 'hundred', every: 0, kind: 'plain', deep: 1.4, sides: [0, PI / 2], w: 2.8, rich: false, parapet: false }); part(h.mesh(G), 'hundred');
  const k = new Masonry(0.03); closedHall(k, 23.5, -42, 12, 34, 5.2, { faces: [0, -PI / 2, PI], ph: 0.8, deep: 1.2 }); part(k.mesh(G), null);

  /* ---------- on the axis: lamp pillar, flagstaff, and the Nandi in its pavilion ---------- */
  { const b = new Masonry(0.02).at(0, 0, -81); b.loft(box4(1.9, 1.9), [{ y: 0, o: 0.35 }, { y: 0.35, o: 0.35 }, { y: 0.4, o: 0.05, r: { l: C.petals } }, { y: 0.75, o: 0.05 }, { y: 0.8, o: 0.2 }, { y: 1.0, o: 0.2 }]); b.turned([[0.4, 1.0], [0.34, 1.5], [0.46, 1.6], [0.32, 1.72], [0.28, 4.6], [0.42, 4.75], [0.27, 4.9], [0.24, 8.4], [0.6, 8.65], [0.6, 8.85], [0.2, 8.9], [0.2, 9.4], [0, 9.5]], { seg: 20 }); part(b.mesh(G), null);
    const n = new Masonry(0.02).at(0, 0, -89.6); plinth(n, box4(4.6, 4.8), 1.0); n.at(0, 0, -89.6); eave(n, box4(4.2, 4.4), 3.7, { deep: 1.0, h: 0.6, w: 3.6, d: 3.8 }); part(n.mesh(G), 'nandi'); part(many(plainPillar(low), G, [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * 1.85, 1.0, -89.6 + z * 1.95, [2.5, 2.75, 2.5]]))), 'nandi');
    part(many(B[low ? 6 : 5], S.chlorite, [[0, 1.05, -89.4, 0.52, PI]]), 'nandi'); part(dwajasthambha(0, -85, 11), null); }
  T.flush((x, key) => part(x, key)); H.flush(G, B, low ? 2 : 0, part, { mandapa: 'pillar' });

  /* ---------- the Manmatha tank, outside the north gateway ---------- */
  { const [TX, TZ] = TANK, t = new Masonry(0.03).at(TX, 0, TZ), R4 = (a, b, y) => box4(a * 2, b * 2).map(([x, z]) => new THREE.Vector3(x, y, z)), X = 21, Z = 28, y1 = 1.4; t.loft(box4(2 * X + 5, 2 * Z + 5), [{ y: 0 }, { y: y1 }], { holes: [R4(X, Z, y1)] }); for (let i = 0; i < 6; i++) { const a = X - i * 0.7, b = Z - i * 0.7, y = y1 - i * 0.22; t.loft(box4(2 * a, 2 * b), [{ y: y - 0.22 }, { y }], { cap: false, inward: true }); t.cap(R4(a, b, y - 0.22), [R4(a - 0.7, b - 0.7, y - 0.22)]); } part(t.mesh(G), 'tank', g);
    const wm = surface(mat('#4a5c40', 0.06, 0, { envMapIntensity: 0.3 }), 'water'); wm.userData.wave = [1.2, 0.2, 0.006]; wm.userData.reflect = true; const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * X - 6, 2 * Z - 6).rotateX(-PI / 2), wm); s.position.set(TX, 0.28, TZ); s.receiveShadow = true; g.add(s); }

  await addDetails(g, { S, low });
  return { lifelike: true, site: SITE, north: [1, 0], hour: 8.6, views: VIEWS, parts: NAMES, group: g, focus: f, frame: [-15, 0, -10, 15, 50, 10], view: [-0.62, 0.02, 1], zoom: 0.96, target: [0, 24.5, 0], fog: 6, minElevation: 0.01 };
}

const NAMES = [
  { key: 'hara', kind: 'hara', name: 'Parapet shrines', count: 1, note: 'Miniature shrines of brick and plaster along the edge of the roof.' },
  { key: 'gopuram', kind: 'gopuram', name: 'Gopurams', count: 3, at: [[0, 27, 0, 50], [0, 11, MID, 22], [32, 14, KZ, 28]], note: 'The east gopuram, about 50 m high in nine storeys, two of granite and seven of brick and stucco. Behind it stands the smaller Rayagopuram, given by Krishnadevaraya for his coronation in 1510, and to the north the Kanakagiri gopuram, on the way to the river.' },
  { key: 'mandapa', kind: 'mandapa', name: 'Ranga mandapa', count: 1, at: [[0, 4.5, -106, 28]], note: 'The open pillared hall Krishnadevaraya added in 1510, before the older closed halls and the sanctum.' },
  { key: 'pillar', kind: 'pillar', name: 'Composite pillars', at: [[6.8, 3.6, -96, 7]], note: 'Slender colonnettes are cut free round each shaft from the same block of granite.' },
  { key: 'yali', kind: 'pillar', name: 'Yali pillars', count: 1, at: [[10.2, 3.6, -97, 6], [-10.2, 3.6, -97, 6]], note: 'Rearing beasts with riders, each standing on a small elephant, along the edges of the hall.' },
  { key: 'garbhagriha', kind: 'garbhagriha', name: 'Sanctum', count: 1, at: [[0, 11, -141, 17]], note: 'The shrine of Virupaksha, a form of Shiva and consort of the river goddess Pampa, under a stucco tower with a gilt finial.' },
  { key: 'shrine', kind: 'garbhagriha', name: 'Shrines of the goddesses', count: 2, at: [[20.5, 6, -140, 12], [20.5, 6, -155, 12]], note: 'To Pampa and to Bhuvaneshwari, north of the sanctum.' },
  { key: 'nandi', kind: 'nandi', name: 'Nandi', count: 1, at: [[0, 2.6, -89.6, 7]], note: 'Shiva’s bull, in a little pavilion on the axis, faces the sanctum.' },
  { key: 'hundred', kind: 'mandapa', name: 'Hundred-pillared hall', count: 1, at: [[-17, 3.6, -44, 32]], note: 'In the outer court, on the south side.' },
  { key: 'cloister', kind: 'cloister', name: 'Pillared walk', at: [[-28, 3.2, -120, 20]], note: 'Roofed walks on granite pillars run along the inside of the walls.' },
  { key: 'prakara', kind: 'prakara', name: 'Enclosure', count: 1, at: [[-32, 4, -60, 26]], note: 'The granite wall round the two courts.' },
  { key: 'tank', kind: 'tank', name: 'Manmatha tank', count: 1, at: [[TANK[0], 1, TANK[1], 52]], note: 'A stepped tank outside the north gateway.' },
];
const VIEWS = [
  { id: 'bazaar', name: 'From the bazaar street', pos: [9, 2.0, 66], target: [0, 22, 0], fov: 56 },
  { id: 'figures', name: 'Stucco figures', pos: [7, 24, 27], target: [1, 20.5, 7], fov: 44 },
  { id: 'court', name: 'Outer court', pos: [7, 3.2, -22], target: [-3, 8, -75], fov: 52 },
  { id: 'hall', name: 'Ranga mandapa', pos: [-19, 3.6, -82], target: [-3.5, 4.2, -101], fov: 54 },
  { id: 'sanctum', name: 'Sanctum tower', pos: [-23, 17, -124], target: [1, 11.5, -140], fov: 44 },
  { id: 'tank', name: 'Across the tank', pos: [92, 4.2, -146], target: [30, 12, -112], fov: 50 },
  { id: 'above', name: 'The two courts', pos: [-85, 62, 62], target: [4, 2, -72], fov: 46 },
];
