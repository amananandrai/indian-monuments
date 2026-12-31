import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { flag, M, at } from '../helpers.js';
import { detail } from '../detail.js';
import { loadBin } from '../real/load.js';
import { stoneMaterials, RELIEF as C } from '../real/stone.js';
import { Masonry, rathaPlan } from '../real/masonry.js';
import { Mughal, cusped } from '../real/mughal.js';
import { paintedMaterials, Towers, loadDeities } from '../real/stucco.js';
import { box4 } from '../real/southern.js';
import { Kalinga, FACES4, courses, miniRekha, mundi, porchPillar } from '../real/kalinga.js';
import { soffit, shifted } from '../real/house.js';
import { addDetails, SITE } from '../details/ram-mandir.js';

// The Ram Mandir at Ayodhya, in pink sandstone from Bansi Paharpur, 2020-25, designed by the Sompura family: on a
// plinth 21 ft high, three storeys of about 20 ft, five halls in a cross and a spire 161 ft (49 m) up. Drawn from
// the published measures and photographs of 2024; the finished upper works, and the count and place of the pillars,
// are in part the modeller's. +z is east, the entrance. The walled enclosure round it is left out. Metres.
const PI = Math.PI, E = PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z), Y = 6.4, F = 6.1, SZ = -27, S0 = 9.2;
// The halls: [x, z, half width, half depth, storeys, roof height, name]
const HALLS = [[0, -5, 11.5, 11.5, 3, 7.6], [17.2, -5, 5.6, 7.2, 2, 5.2], [-17.2, -5, 5.6, 7.2, 2, 5.2], [0, 14.4, 9, 7.8, 2, 6.6], [0, 30.4, 7.6, 7.6, 1, 6.6]];
const PLAN = [[-9, 52], [9, 52], [9, 44], [15, 44], [15, 24], [18, 24], [18, 8], [29, 8], [29, -18], [17, -18], [17, -42], [-17, -42], [-17, -18], [-29, -18], [-29, 8], [-18, 8], [-18, 24], [-15, 24], [-15, 44], [-9, 44]];

export async function buildRamMandir() {
  const low = detail.low, [S, P, geos, figs, beasts] = await Promise.all([stoneMaterials({ parallax: !low }), paintedMaterials(), loadDeities(), loadBin('figures-low'), loadBin(low ? 'beasts-low' : 'beasts')]);
  const G = S.bansi, g = new THREE.Group(), f = new THREE.Group(); g.add(f); const T = new Towers({ ...P, plain: G, plainPiece: G }, geos), K = new Kalinga({ T, low }), part = (o, key, to = f) => { if (key) tag(o, key, { keep: true }); to.add(o); return o; }, B = {}, b = (k) => (B[k] = B[k] || new Mughal()); let gn = 0;
  const god = (key, x, y, z, a, h, near) => K.god(key, [0, 1, 3, 2, 5, 4][gn++ % 6], x, y, z, a, h, near);

  /* ---------- the plinth in two tiers, and the stair of 32 steps ---------- */
  const pl = b('plinth'); pl.loft(PLAN, [{ y: 0, o: 4.2 }, { y: 0.35, o: 4.2 }, { y: 0.4, o: 3.9 }, { y: 0.75, o: 3.9, r: { l: C.petals } }, { y: 1.05, o: 3.8 }, { y: 1.1, o: 3.5 }, { y: 2.5, o: 3.5 }, { y: 2.55, o: 3.75 }, { y: 2.95, o: 3.8 }]); pl.loft(PLAN, [{ y: 2.9, o: 1.5 }, { y: 3.2, o: 1.5 }, { y: 3.25, o: 1.2, r: { l: C.petals } }, { y: 3.6, o: 1.2 }, { y: 3.65, o: 0.9, r: { l: C.couples, d: 0.1 } }, { y: 5.0, o: 0.9 }, { y: 5.05, o: 1.15, r: { l: C.scroll } }, { y: 5.4, o: 1.2 }, { y: 5.45, o: 0.95 }, { y: 5.95, o: 1.0 }, { y: 6.0, o: 1.35 }, { y: Y, o: 1.35 }]);
  { const s = b('stair'), n = 32, tr = 0.42, z0 = 53.3; for (let i = 0; i < n; i++) s.at(0, 0, z0 + (i + 0.5) * tr).block(12, Y * (n - i) / n, tr + 0.02); for (const q of [-1, 1]) { [[0, 4.2, 6.9], [4.2, 4.6, 4.7], [8.8, 5.4, 2.5]].forEach(([d, l, h], i) => { s.at(q * 7.5, 0, z0 + d + l / 2).block(2.8, h, l, 0, 0, 0, { r: { l: C.shrines, tile: Math.min(h, 2.4) }, all: true }).block(3.1, 0.25, l + 0.2, 0, h, 0); K.put(i === 1 ? 'lion' : i ? 'elephant' : 'guard' + (q > 0 ? 1 : 0), 'guardians', q * 7.5, h + 0.25, z0 + d + l / 2, i === 1 ? 0.85 : i ? 0.62 : 1.45, 0); }); s.at(q * 1.9, 0, z0 + n * tr * 0.52); } }

  /* ---------- the storeys: galleries of carved pillars under cusped arches ---------- */
  const storey = (key, x, z, hx, hz, y, solid, skip, n0) => {
    const w = b('walls'), e = b('eaves'), ix = hx - 2.5, iz = hz - 2.5, H = F - 0.9; w.at(x, 0, z).loft(rathaPlan([[Math.min(ix, iz) * 0.9, Math.min(ix, iz) * 0.9], [Math.min(ix, iz) * 0.5, Math.min(ix, iz)]]).map(([a, c]) => [a * ix / Math.min(ix, iz), c * iz / Math.min(ix, iz)]), [{ y, o: 0.2 }, { y: y + 0.4, o: 0.2, r: { l: C.petals } }, { y: y + 0.8, o: 0.15 }, { y: y + 0.82, o: 0 }, { y: y + H - 1.2, o: 0 }, { y: y + H - 1.18, o: 0.08, r: { l: C.couples } }, { y: y + H, o: 0.1 }]);
    for (const a of FACES4) { const side = Math.abs(Math.sin(a)) > 0.5, hw = side ? hz : hx, d = side ? hx : hz, u = Math.sin(a), v = Math.cos(a), n = Math.max(2, Math.round(hw * 2 / 3.1)), W = hw * 2 / n, P2 = (l, o) => [x + u * o + v * l, z + v * o - u * l]; const open = !skip.includes(a);
      if (open) { K.door(w, ...((q) => [q[0], y, q[1]])(P2(0, (side ? ix : iz) + 0.05)), a, 1.7, 3.0, 3, 0.2, 0.05); for (const s of [-1, 1]) if (hw > 6) { const [p, q] = P2(s * hw * 0.42, (side ? ix : iz) + 0.02); K.put('niche', 'sculpture', p, y + 0.85, q, [2.4, 3.0, 1.7], a); god('sculpture', p + u * 0.14, y + 1.15, q + v * 0.14, a, 1.35, y < Y + 1); } }
      if (!open) continue;
      for (let i = 0; i < n; i++) { const [p, q] = P2((i + 0.5 - n / 2) * W, d - 0.45); K.put('arch', 'arches', p, y, q, [W / 3, 1, 1], a); if (solid || (i !== Math.floor(n / 2) && !(n % 2 === 0 && i === n / 2 - 1))) K.put('rail', 'balconies', p, y, q, [W / 3, 1, 1], a); }
      for (let i = 0; i <= n; i++) { const [p, q] = P2((i - n / 2) * W, d - 0.45); if (i < n || skip.includes(a + E > PI ? a - 3 * E : a + E)) K.put('pillar', 'pillars', p, y, q, [H * 0.92, H * 0.86, H * 0.92], a); if (i && i < n && n0 && !low) K.put('fig' + (i * 2 + n0) % 6, 'sculpture', p + u * 0.42, y + H * 0.44, q + v * 0.42, 0.42, a); }
      }
    const q = box4(hx * 2, hz * 2); e.at(x, 0, z).loft(q, [{ y: y + H - 0.7, o: -0.12 }, { y: y + H - 0.68, o: 0.02, r: { l: C.scroll } }, { y: y + H - 0.2, o: 0.04 }, { y: y + H - 0.18, o: 0.2 }, { y: y + H, o: 0.25 }, { y: y + H - 0.12, o: 1.25 }, { y: y + H + 0.04, o: 1.3 }, { y: y + H + 0.5, o: 0.3 }, { y: y + H + 0.52, o: 0.1, r: { l: C.medallions } }, { y: y + F, o: 0.12 }]); e.under(hx * 2 - 0.2, hz * 2 - 0.2, 0, y + H - 0.72, 0); return y + F; };
  const roof = (x, z, hx, hz, y, h, key = 'roofs') => { const r = b(key), pq = rathaPlan([[0.86, 0.86], [0.64, 0.94], [0.36, 1]]).map(([a, c]) => [a * hx, c * hz]); r.at(x, 0, z).loft(pq, [{ y: y - 0.05, o: 0.3 }, { y: y + 0.25, o: 0.3, r: { l: C.petals } }, { y: y + 0.6, o: 0.2 }]); const n = Math.max(5, Math.round(h * (low ? 1.1 : 1.7))), t = ((R, u, m = h * 0.74) => { for (let i = 0; i < n; i++) { const p = i / n, a = y + 0.55 + m * p, q = m / n, s = 1 - 0.8 * Math.pow(p, 0.94); R.push({ y: a, s, o: 0.05, r: { l: i % 2 ? C.petals : C.scroll, d: 0.05 } }, { y: a + q * 0.55, s, o: 0.09 }, { y: a + q * 0.57, s, o: -0.08 }, { y: a + q, s, o: -0.08 }); } r.at(x, 0, z).loft(pq, R); return u + m; })([], y + 0.55), k = h * 0.036; K.bell(r, x, t - 0.06, z, k);
    // Little bells ride the steps on every side, rising to the middle.
    for (const a of FACES4) { const side = Math.abs(Math.sin(a)) > 0.5, d = side ? hx : hz, u = Math.sin(a), v = Math.cos(a), l = side ? hz : hx; for (const [i, o, c] of [[0, 0.86, 1], [1, 0.66, 0.9], [2, 0.44, 0.75]]) for (let j = -2 + i; j <= 2 - i; j++) { const e = j * l * [0.36, 0.3, 0.2][i], q = d * o; K.put('bellet', key, x + u * q + v * e, y + 0.6 + h * 0.74 * [0.14, 0.4, 0.66][i], z + v * q - u * e, h * 0.13 * c, a); } } return t + 8.2 * k; };
  HALLS.forEach(([x, z, hx, hz, n, rh], i) => { let y = Y; const skip = i === 0 ? [PI, 0] : i === 1 ? [-E] : i === 2 ? [E] : i === 3 ? [PI, 0] : [PI]; for (let k = 0; k < n; k++) y = storey('s', x, z, hx, hz, y, k > 0, k >= 2 && i === 0 ? [PI] : k === 1 && i === 3 ? [PI] : i === 0 && k === 1 ? [PI] : skip, i + k + 1); roof(x, z, hx - 0.3, hz - 0.3, y, rh); });
  // Porches, a storey high, each under a roof of its own.
  const porch = (x, z, a, w, d) => { const u = Math.sin(a), v = Math.cos(a), P2 = (l, o) => [x + u * o + v * l, z + v * o - u * l], side = Math.abs(u) > 0.5, H = F - 1.4, e = b('eaves'); for (const l of [-w / 2 + 0.4, w / 2 - 0.4]) for (const o of [0.5, d - 0.5]) { const [p, q] = P2(l, o); K.put('pillar', 'pillars', p, Y, q, [H * 1.0, H * 0.86, H * 1.0], a); } for (const [l, o, r, L] of [[0, d - 0.45, a, w - 0.8], [-w / 2 + 0.4, d / 2, a - E, d - 0.9], [w / 2 - 0.4, d / 2, a + E, d - 0.9]]) { const [p, q] = P2(l, o); K.put('arch', 'arches', p, Y - 0.5, q, [L / 3, 1, 1], r); } const [cx, cz] = P2(0, d / 2), q = side ? box4(d, w) : box4(w, d); e.at(cx, 0, cz).loft(q, [{ y: Y + H - 0.7, o: -0.1 }, { y: Y + H - 0.68, o: 0.02, r: { l: C.scroll } }, { y: Y + H - 0.2, o: 0.2 }, { y: Y + H - 0.3, o: 0.95 }, { y: Y + H - 0.16, o: 1.0 }, { y: Y + H + 0.2, o: 0.2 }, { y: Y + H + 0.22, o: 0.05, r: { l: C.medallions } }, { y: Y + H + 0.6, o: 0.05 }]); e.under(side ? d : w, side ? w : d, 0, Y + H - 0.71, 0); roof(cx, cz, (side ? d : w) / 2 - 0.1, (side ? w : d) / 2 - 0.1, Y + H + 0.55, 3.2, 'porches'); };
  porch(0, 38, 0, 6.4, 5); for (const s of [-1, 1]) { porch(s * 7.6, 30.4, s * E, 6, 4.4); porch(s * 9, 14.4, s * E, 6.4, 4.6); porch(s * 22.8, -5, s * E, 6.4, 4.4); }

  /* ---------- the sanctum, three storeys of niches, and the great spire ---------- */
  const sp = rathaPlan([[S0 * 0.84, S0 * 0.84], [S0 * 0.64, S0 * 0.92], [S0 * 0.38, S0]]), top = Y + F * 3; { const w = b('sanctum'); w.at(0, 0, SZ + 9.6).block(15, F * 3, 6); for (let k = 0; k < 3; k++) { const y = Y + k * F; w.at(0, 0, SZ).loft(sp, [{ y, o: 0.45 }, { y: y + 0.3, o: 0.45 }, { y: y + 0.33, o: 0.25, r: { l: C.petals } }, { y: y + 0.65, o: 0.28 }, { y: y + 0.68, o: 0.12, r: { l: k ? C.scroll : C.elephants } }, { y: y + 1.1, o: 0.12 }, { y: y + 1.13, o: 0 }, { y: y + F - 1.7, o: 0 }, { y: y + F - 1.68, o: 0.08, r: { l: C.couples, d: 0.08 } }, { y: y + F - 1.1, o: 0.08 }, ...courses(y + F - 1.08, y + F - 0.55, 2, 0.12, 0.25, [C.scroll, C.petals]), { y: y + F - 0.5, o: 1.0 }, { y: y + F - 0.36, o: 1.05 }, { y: y + F - 0.02, o: 0.35 }]); for (const a of [E, PI, -E]) { const u = Math.sin(a), v = Math.cos(a); for (const [l, d, W, h] of [[0, 1, 2.9, 3.4], [-0.51, 0.92, 2.1, 3.0], [0.51, 0.92, 2.1, 3.0]]) { const p = u * d * S0 + v * l * S0, q = SZ + v * d * S0 - u * l * S0; K.put('niche', 'sculpture', p, y + 1.15, q, [W, h, W * 0.72], a); god('sculpture', p + u * 0.2, y + 1.5, q + v * 0.2, a, h * 0.44, k === 0); } for (const l of [-0.75, 0.75]) K.put('fig' + (k * 2 + (l > 0)) % 6, 'sculpture', u * 0.84 * S0 + v * l * S0 + u * 0.15, y + 1.2, SZ + v * 0.84 * S0 - u * l * S0 + v * 0.15, 0.95, a); } } }
  { const s = S0 * 0.96, SH = 17.6, P2 = (a, l, d) => [Math.sin(a) * d + Math.cos(a) * l, SZ + Math.cos(a) * d - Math.sin(a) * l], c = (t) => 0.94 - 0.16 * t - 0.44 * Math.pow(t, 2.0), m = b('shikhara'), pq = rathaPlan([[s * 0.84, s * 0.84], [s * 0.64, s * 0.92], [s * 0.38, s]]), tp = K.gandi(m, 0, top, SZ, pq, SH, low ? 24 : 44, c, { cut: 0.12, d: 0.03, L: [0, C.petals, 0, C.medallions] }); m.at(0, 0, SZ).loft(pq, [{ y: top - 0.1, o: 0.3 }, { y: top + 0.2, o: 0.35, r: { l: C.petals } }, { y: top + 0.7, o: 0.3 }, { y: top + 0.75, o: -0.1 }]);
    const cr = b('amalaka'), tip = K.mastaka(cr, 0, tp - 0.05, SZ, s * 0.98 * c(1), 49 - tp, { ribs: 36, wide: 1.25 }); K.gilt('kalasha', 0, tip - 1.6, SZ, [2.4, 2.4, 2.4]);
    for (const a of FACES4) { for (const [o, w, h] of [[0.78, 0.8, 0.78], [0.92, 0.57, 0.53], [1.04, 0.36, 0.32]]) { const [u, v] = P2(a, 0, o * s - 0.05 * s); K.put('uru', 'urus', u, top + 0.02, v, [w * s, h * SH, w * s * 0.92], a, -0.05); } for (const [l, o, w, h] of [[0.52, 0.86, 0.34, 0.38], [0.5, 0.75, 0.32, 0.6]]) for (const q of [-1, 1]) { const [u, v] = P2(a, q * l * s, o * s); K.put('rekha', 'urus', u, top + 0.02, v, [w * s, h * SH, w * s], a, -0.055); } for (const [t, w] of [[0, 0.33], [0.17, 0.31], [0.33, 0.28], [0.48, 0.25], [0.61, 0.21]]) { const r = 0.77 * s * c(t); K.put('rekha', 'urus', (Math.sin(a) + Math.cos(a)) * r, top + t * SH, SZ + (Math.cos(a) - Math.sin(a)) * r, [w * s, SH * 0.22, w * s], a); } }
    const pole = new Masonry(0); pole.at(2.2, 0, SZ - 1.4).turned([[0.12, tp - 3], [0.1, 53], [0, 53.2]], { seg: 10 }); part(pole.mesh(new THREE.MeshStandardMaterial({ color: '#b08a3c', metalness: 0.8, roughness: 0.35 })), 'flag'); part(at(flag(6.5, M.saffron), 2.25, 46.4, SZ - 1.4), 'flag'); }

  /* ---------- the shared pieces ---------- */
  const archPanel = () => { const n = new Mughal(), Q = cusped(1.24, 3.05, 4.45, 9, low ? 2 : 4); for (const q of [0, PI]) { n.at(0, 0, 0, q); shifted(n, 0, 0, 0.2, () => { n.pierced(-1.5, 1.5, 3.05, 4.6, Q); if (!low) n.archivolt(Q, 3.05, 0.1, 0, 0.05); }); } n.at(); soffit(n, Q, 0.2, -0.2); return n.geometry(); };
  const railing = () => { const n = new Masonry(0.0); n.block(2.6, 0.22, 0.4).block(2.6, 0.62, 0.22, 0, 0.22, 0, { r: { l: C.dancers, tile: 0.62 }, all: true }).block(2.7, 0.16, 0.44, 0, 0.84, 0); return n.geometry(); };
  const bellet = () => { const n = new Masonry(0); n.block(1.5, 0.35, 1.5, 0, -0.1, 0).turned([[0.8, 0.25], [0.86, 0.4], [0.72, 0.8], [0.45, 1.15], [0.3, 1.22], [0.5, 1.3], [0.5, 1.45], [0.25, 1.55], [0.3, 1.7], [0.08, 1.85], [0, 2.1]], { seg: low ? 8 : 18, ribs: low ? 0 : 9, amp: 0.08 }); return n.geometry(); };
  const kinds = { uru: [miniRekha(low, 22), G], rekha: [miniRekha(low), G], niche: [mundi('pidha', low), G], pillar: [porchPillar(low), G], arch: [archPanel(), G], rail: [railing(), G], bellet: [bellet(), G], lion: [beasts[2], G], elephant: [beasts[1], G], guard0: [figs[0], G], guard1: [figs[3], G] }; figs.forEach((q, i) => { kinds['fig' + i] = [q, G]; });
  const dark = new THREE.MeshStandardMaterial({ color: '#1a100c', roughness: 1 }); dark.userData.surface = 'real';
  for (const [k, o] of Object.entries(B)) part(o.mesh(G), k); T.flush((o, key) => part(o, key)); K.flush(kinds, part, dark);
  await addDetails(g, { low });
  return { lifelike: true, site: SITE, north: [1, 0], hour: 8.8, declination: 12, views: VIEWS, parts: NAMES, group: g, focus: f, frame: [-31, 0, -44, 31, 50, 66], view: [0.95, 0.24, 1], zoom: 0.72, target: [0, 17, 4], fog: 9, minElevation: 0.02 };
}
const NAMES = [
  { key: 'shikhara', kind: 'shikhara', name: 'Main spire', count: 1, at: [[0, 36, SZ, 26]], note: 'It rises to 161 ft, about 49 m, over the sanctum of the child Ram.' },
  { key: 'urus', kind: 'urushringa', name: 'Clustered spires', count: 1, at: [[8, 32, SZ, 14]], note: 'Copies of the spire lean on its faces and climb its corners.' },
  { key: 'amalaka', kind: 'amalaka', name: 'Amalaka', count: 1, at: [[0, 44.6, SZ, 9]], note: 'The ribbed cushion under the pot.' },
  { key: 'kalasha', kind: 'kalasha', name: 'Kalasha', count: 1, at: [[0, 48.4, SZ, 6]], note: 'The gilded pot at the top.' },
  { key: 'flag', kind: 'flag', name: 'Flag', count: 1, at: [[5, 51, SZ, 9]], note: 'The saffron flag was first raised on 25 November 2025.' },
  { key: 'sanctum', kind: 'garbhagriha', name: 'Sanctum', count: 1, at: [[S0, 13, SZ, 18]], note: 'Ram as a child is worshipped on the ground floor; his court, the Ram Darbar, is above.' },
  { key: 'roofs', kind: 'pidaroof', name: 'Roofs of the halls', count: 5, at: [[0, 29, -5, 18], [0, 22, 14.4, 15], [0, 16.4, 30.4, 14]], note: 'Five halls, the Nritya, Rang, Sabha, Prarthana and Kirtan mandaps, each under a stepped roof set with bells.' },
  { key: 'porches', kind: 'ardhamandapa', name: 'Porches', count: 7, at: [[0, 12.6, 40.4, 10], [9.8, 12.6, 30.4, 10]], note: 'Small roofed porches mark the entrances.' },
  { key: 'pillars', kind: 'column', name: 'Carved pillars', count: 1, at: [[7.4, 9, 37.6, 6]], note: 'The real temple has 392, carved with gods and dancers.' },
  { key: 'arches', kind: 'torana', name: 'Cusped arches', count: 1, at: [[4, 10.4, 37.6, 6]], note: 'One between each pair of pillars.' },
  { key: 'balconies', kind: 'balcony', name: 'Balconies', count: 1, at: [[10, 13.4, 14.4, 8]], note: 'Carved parapets close the galleries of the upper floors.' },
  { key: 'eaves', kind: 'chhajja', name: 'Eaves', count: 1, at: [[11.5, 17.6, 2, 8]], note: 'A sloping stone shade over each storey.' },
  { key: 'walls', kind: 'mandapa', name: 'Inner walls', count: 1, at: [[9, 9.4, -9, 9]], note: 'Doors and niches stand behind the pillars. The temple has 44 doors.' },
  { key: 'sculpture', kind: 'sculpture', name: 'Images', count: 1, at: [[S0, 9.4, SZ - 5, 8]], note: 'Gods in niches on every floor.' },
  { key: 'plinth', kind: 'plinth', name: 'Plinth', count: 1, at: [[18, 4, 20, 14]], note: 'About 21 ft high, in moulded tiers.' },
  { key: 'stair', kind: 'steps', name: 'Lion Gate steps', count: 1, at: [[0, 3, 60, 14]], note: 'Thirty-two steps climb to the Singh Dwar on the east.' },
  { key: 'guardians', kind: 'sculpture', name: 'Guardians', count: 1, at: [[7.5, 5, 59, 8]], note: 'Elephants and lions beside the stair, and figures at its head.' },
];
const VIEWS = [
  { id: 'steps', name: 'From the steps', pos: [9, 2.6, 92], target: [0, 19, 10], fov: 50 },
  { id: 'porchview', name: 'Entrance hall', pos: [14, 10, 58], target: [0, 12.6, 34], fov: 52 },
  { id: 'spireview', name: 'Main spire', pos: [40, 30, -12], target: [0, 34, SZ], fov: 46 },
  { id: 'halls', name: 'Roofs of the halls', pos: [32, 38, 52], target: [0, 20, 8], fov: 46 },
  { id: 'gallery', name: 'Carved gallery', pos: [19, 9, 26], target: [6, 11, 12], fov: 58 },
];
