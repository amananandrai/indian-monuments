import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { detail } from '../detail.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry } from '../real/masonry.js';
import { paintedMaterials, Painted, Towers, loadDeities } from '../real/stucco.js';
import { doorLeaves } from '../parts/doorways.js';
import { addDetails, SITE } from '../details/meenakshi-temple.js';

// The Meenakshi Amman temple at Madurai, mostly of the 16th and 17th centuries. The tallest tower stands
// over the south gate (+z); east is +x. Metres.
const OX = 120, OZ = 130, IX = 55, IZ = 62;
export const TANK = [-58, 90];

export async function buildMeenakshi() {
  const low = detail.low, [S, P, geos] = await Promise.all([stoneMaterials({ parallax: !low }), paintedMaterials(), loadDeities()]);
  const G = S.granite, g = new THREE.Group(), T = new Towers(P, geos), add = (o, key) => { if (key) tag(o, key, { keep: true }); g.add(o); return o; };
  const base = new Masonry(0.03);

  /* ---------- the gates: a carved granite base in two halves, and the painted tower on it ---------- */
  // Halls and lintels carry the tower across the passage, pw wide and ph high.
  const gate = (x, z, ry, w, d, bh, o) => {
    const pw = w * 0.2, ph = bh * 0.8, hw = (w - pw) / 2;
    for (const s of [-1, 1]) {
      const c = Math.cos(ry), n = Math.sin(ry), lx = s * (pw / 2 + hw / 2); base.at(x + c * lx, 0, z - n * lx, ry);
      const X = hw / 2, Z = d / 2, b = X * 0.36, e = 0.35, pl = [[-X, Z], [-b, Z], [-b, Z + e], [b, Z + e], [b, Z], [X, Z], [X, -Z], [b, -Z], [b, -Z - e], [-b, -Z - e], [-b, -Z], [-X, -Z]], q = bh / 10;
      base.loft(pl, [{ y: 0, o: 0.5 }, { y: 0.55 * q, o: 0.5 }, { y: 0.6 * q, o: 0.3, r: { l: C.petals } }, { y: 1.0 * q, o: 0.34 }, { y: 1.05 * q, o: 0.12, r: { l: C.march } }, { y: 1.55 * q, o: 0.12 }, { y: 1.6 * q, o: 0.34, r: { l: C.petals } }, { y: 1.95 * q, o: 0.3 },
        { y: 2.0 * q, o: 0, r: { l: C.shrines, d: 0.2 } }, { y: 4.6 * q, o: 0 }, { y: 4.65 * q, o: 0.3, r: { l: C.scroll } }, { y: 5.05 * q, o: 0.36 }, { y: 5.1 * q, o: 0.6 }, { y: 5.4 * q, o: 0.45 }, { y: 5.45 * q, o: 0.1, r: { l: C.march } }, { y: 5.9 * q, o: 0.1 },
        { y: 5.95 * q, o: -0.05, r: { l: C.shrines, d: 0.2 } }, { y: 8.5 * q, o: -0.05 }, { y: 8.55 * q, o: 0.2, r: { l: C.petals } }, { y: 8.95 * q, o: 0.26 }, { y: 9.0 * q, o: 0.85 }, { y: 9.35 * q, o: 0.8 }, { y: bh, o: 0.3 }]);
      // Engaged columns at the corners of each half.
      for (const sz of [-1, 1]) for (const cx of [-X + 0.35, X - 0.35]) { base.block(0.55, bh * 0.26, 0.34, cx, 2.0 * q, sz * (Z + 0.1), { r: { l: C.scroll, tile: 0.55 }, all: true }); base.block(0.5, bh * 0.25, 0.3, cx, 5.95 * q, sz * (Z + 0.05), { r: { l: C.scroll, tile: 0.5 }, all: true }); }
    }
    base.at(x, 0, z, ry).block(pw + 0.4, bh - ph - 0.02, d - 0.1, 0, ph, 0); base.block(pw - 0.02, 0.25, d + 1.4, 0, 0, 0);
    for (const s of [-1, 1]) for (const k of [0.42, 0.14, -0.14, -0.42]) base.block(0.4, ph, 0.7, s * (pw / 2 - 0.2), 0, k * d, { r: { l: C.scroll, tile: 0.7 }, all: true });
    for (const s of [-1, 1]) base.block(pw + 0.2, 0.7, 0.3, 0, ph - 0.7, s * (d / 2 + 0.02), { r: { l: C.petals, d: 0.05 }, all: true });
    const dl = doorLeaves(pw - 0.8, ph * 0.9, { open: 1.42 }); dl.position.set(x, 0.2, z); dl.rotation.y = ry; g.add(dl);
    T.tower({ x, y: bh, z, ry, w: w * 0.97, d: d * 0.95, h: o.h - bh, ...o.t });
  };
  const E = Math.PI / 2, pit = (p) => ({ pitch: p });
  gate(0, OZ, 0, 33, 20, 10.4, { h: 51.9, t: { tiers: 9, seed: 1, near: low ? 30 : 26, finials: 9, ...pit(1.3) } });
  gate(0, -OZ, Math.PI, 31, 18, 9.6, { h: 48.6, t: { tiers: 9, seed: 2, finials: 9, fine: false, ...pit(1.6) } });
  gate(OX, 0, E, 32, 19, 9.8, { h: 49, t: { tiers: 9, seed: 3, finials: 9, fine: false, ...pit(1.6) } });
  gate(-OX, 0, -E, 31, 19, 9.8, { h: 49.6, t: { tiers: 9, seed: 4, finials: 9, fine: false, ...pit(1.6) } });
  gate(0, IZ, 0, 19, 12, 7.4, { h: 30, t: { tiers: 5, seed: 5, finials: 7, fine: false, ...pit(1.6) } });
  gate(0, -IZ, Math.PI, 18, 11, 7.4, { h: 28, t: { tiers: 5, seed: 6, finials: 7, fine: false, ...pit(1.7) } });
  gate(IX, 0, E, 19, 12, 7.4, { h: 32, t: { tiers: 5, seed: 7, finials: 7, fine: false, ...pit(1.6) } });
  gate(-IX, 0, -E, 18, 11, 7.4, { h: 27, t: { tiers: 5, seed: 8, finials: 7, fine: false, ...pit(1.7) } });
  // The lesser towers, over the gates of the two shrines' own enclosures; the halls hide their bases.
  for (const [x, z, h, ry, s] of [[12, -3, 18, 0, 9], [12, -38, 16, Math.PI, 10], [30, -20, 16.5, E, 11], [-28, 43, 17, 0, 12], [-28, 13, 15, Math.PI, 13], [-13, 28, 16, E, 14]]) { base.at(x, 0, z, ry).block(12, 8.2, 7.6); T.tower({ x, y: 8.2, z, ry, w: 11.4, d: 7, h: h - 5.2, tiers: 3, seed: s, finials: 5, fine: false, pitch: 1.7 }); }

  /* ---------- the gilded vimanas ---------- */
  for (const [x, z, s] of [[12, -20, 1], [-28, 28, 0.86]]) { base.at(x, 0, z).block(12.5 * s, 8.4, 12.5 * s); T.tower({ x, y: 8.4, z, w: 10.5 * s, d: 10.5 * s, h: 14 * s, tiers: 2, seed: 20 + x, taper: 0.5, square: true, gold: true, fine: false, pitch: 1.5, key: 'vimana' }); }
  T.flush(add); add(base.mesh(G), 'gopuram');

  /* ---------- walls ---------- */
  const w = new Masonry(0.03), wall = (len, x, z, ry, H, t) => w.at(x, 0, z, ry).loft([[-len / 2, t / 2], [len / 2, t / 2], [len / 2, -t / 2], [-len / 2, -t / 2]], [{ y: 0, o: 0.3 }, { y: 0.7, o: 0.3 }, { y: 0.75, o: 0.12, r: { l: C.petals } }, { y: 1.05, o: 0.14 }, { y: 1.1, o: 0 }, { y: H - 0.9, o: 0 }, { y: H - 0.85, o: 0.16, r: { l: C.petals } }, { y: H - 0.5, o: 0.22 }, { y: H - 0.45, o: 0.38 }, { y: H - 0.2, o: 0.3 }, { y: H, o: 0.05 }]);
  for (const [X, Z, H, t, gx, gz] of [[OX, OZ, 8, 2, 16, 15.6], [IX, IZ, 8.2, 1.8, 9.3, 9.2]]) for (const s of [-1, 1]) for (const q of [-1, 1]) { wall(X - gx + 1, q * (X + gx + 1) / 2, s * Z, 0, H, t); wall(Z - gz - 1, s * X, q * (Z + gz - 1) / 2, E, H, t); }
  add(w.mesh(G), 'wall');

  await addDetails(g, { S, P, low, add });
  return { lifelike: true, site: SITE, north: [0, -1], hour: 9.3, views: VIEWS, parts: NAMES, group: g, frame: [-20, 0, 118, 20, 52, 142], view: [0.55, 0.0, 1], zoom: 0.86, target: [0, 24, 130], fog: 9, minElevation: 0.01 };
}

const NAMES = [
  { key: 'gopuram', kind: 'gopuram', name: 'Gopurams', count: 14, at: [[0, 27, 130, 52], [0, 25, -130, 50], [120, 25, 0, 50], [-120, 25, 0, 50]], note: 'Gateway towers, fourteen in all, of brick and plaster on granite bases. The southern one, 51.9 m high, is the tallest; it alone carries some 1,500 painted figures of gods, guardians, musicians and animals.' },
  { key: 'vimana', kind: 'vimana', name: 'Gilded vimanas', count: 2, at: [[12, 15, -20, 18], [-28, 14.5, 28, 16]], note: 'The gold-covered towers over the two sanctums, of Sundareswarar (Shiva) and of Meenakshi. They are far smaller than the gateway towers round them.' },
  { key: 'tank', kind: 'tank', name: 'Golden Lotus Tank', count: 1, at: [[TANK[0], 2, TANK[1], 48]], note: 'Potramarai Kulam, about 50 by 37 m, with steps down to the water, a pillared walk round it and a gilded lotus in the middle.' },
  { key: 'thousand-pillar-hall', kind: 'mandapa', name: 'Thousand Pillar Hall', count: 1, at: [[82, 5, -84, 46]], note: 'A hall of 985 carved granite pillars, now the temple’s museum. Fewer pillars are drawn here.' },
  { key: 'corridor', kind: 'colonnade', name: 'Pillared corridors', at: [[60, 5, 122, 30], [-60, 5, -122, 30]], note: 'Roofed walks on carved granite pillars run round the inside of the outer wall.' },
  { key: 'wall', kind: 'enclosure', name: 'Outer wall', at: [[70, 5, 130, 30]], note: 'High granite walls enclose the temple; the outer rectangle is about 254 by 237 m.' },
];
const VIEWS = [
  { id: 'figures', name: 'Painted figures', pos: [8, 27, 158], target: [1, 21.5, 138], fov: 42 },
  { id: 'gate', name: 'South gate', pos: [6, 2.2, 176], target: [0, 19, 134], fov: 62 },
  { id: 'crown', name: 'Crown of the south tower', pos: [17, 50, 160], target: [1, 45, 131], fov: 40 },
  { id: 'tank', name: 'Golden Lotus Tank', pos: [-84, 5.2, 72.5], target: [-26, 14, 112], fov: 58 },
  { id: 'vimana', name: 'Gilded vimanas', pos: [-16, 23, -33], target: [12, 13.5, -20], fov: 46 },
  { id: 'corridor', name: 'Pillared corridor', pos: [21, 2.4, 120.6], target: [70, 3.2, 121], fov: 58 },
  { id: 'towers', name: 'All the towers', pos: [165, 88, 235], target: [0, 8, 10], fov: 46 },
];
