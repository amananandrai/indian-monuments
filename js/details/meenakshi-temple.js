import * as THREE from 'three';
import { mat, rng, surface } from '../helpers.js';
import { RELIEF as C } from '../real/stone.js';
import { Masonry } from '../real/masonry.js';
import { Painted } from '../real/stucco.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround } from '../real/ground.js';
import { TANK } from '../monuments/meenakshi-temple.js';

// Meenakshi's halls, corridors and tank, on plain ground: the town round its walls is left out.
export const SITE = { land: '#7d7458' };
function plan(x) {
  const r = (c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a, b, w, d); };
  // the paved courts and street round the walls, and the roads out
  r('#0000ff', -148, -158, 296, 316); r('#0000ff', -12, -260, 24, 520); r('#0000ff', -260, -12, 520, 24);
}

export async function addDetails(g, { S, P, low, add }) {
  const G = S.granite, Rn = rng(12), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 260, plan, res: 1024, stone: '#e4dfd6', soilTint: '#f0e2cc' })]);
  g.add(gr.mesh);
  // The carved granite pillar of the south, 1 high: square blocks, an eight-sided shaft between them,
  // and brackets that end in hanging lotus buds.
  const pm = new Masonry(0), pil = []; pm.block(0.15, 0.24, 0.15, 0, 0, 0, { r: { l: C.couples, tile: 0.24 }, all: true });
  const oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI * 2; return [Math.sin(a) * r, Math.cos(a) * r]; });
  if (!low) for (const [y, h] of [[0.24, 0.13], [0.5, 0.13]]) pm.loft(oct(0.064), [{ y }, { y: y + h }], { cap: false }); else pm.block(0.1, 0.7, 0.1, 0, 0.2, 0);
  for (const [y, h] of [[0.37, 0.13], [0.63, 0.14]]) pm.block(0.142, h, 0.142, 0, y, 0, { r: { l: C.medallions, tile: h }, all: true });
  pm.block(0.11, 0.09, 0.11, 0, 0.77, 0); pm.block(0.2, 0.035, 0.2, 0, 0.85, 0); for (const [a, b] of [[0.52, 0.1], [0.1, 0.52]]) pm.block(a, 0.07, b, 0, 0.885, 0, { taper: -0.01 }); pm.block(0.6, 0.05, 0.12, 0, 0.95, 0);
  for (const [w, d, y] of [[0.142, 0.142, 0.37], [0.142, 0.142, 0.63], [0.2, 0.2, 0.85], [0.52, 0.1, 0.885], [0.1, 0.52, 0.885], [0.6, 0.12, 0.95]]) pm.under(w, d, 0, y, 0);
  const pg = pm.geometry(), pillars = (key, list) => { const o = new THREE.InstancedMesh(pg, G, list.length), m = new THREE.Matrix4(); list.forEach(([x, y, z, h, ry = 0], i) => o.setMatrixAt(i, m.makeRotationY(ry).scale(new THREE.Vector3(h * 0.74, h, h * 0.74)).setPosition(x, y, z))); o.castShadow = o.receiveShadow = true; add(o, key); };
  // A flat granite roof with its curved eave, limewashed on top.
  const st = new Masonry(0.02), rf = new Painted(0.02), roof = (x, z, w, d, y) => { const pl = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
    st.at(x, 0, z).loft(pl, [{ y, o: -0.3 }, { y: y + 0.02, o: 0.1, r: { l: C.scroll } }, { y: y + 0.42, o: 0.12 }, { y: y + 0.36, o: 1.0 }, { y: y + 0.5, o: 1.06 }, { y: y + 0.72, o: 0.8 }, { y: y + 0.92, o: 0.3 }], { cap: false }); st.at(x, y - 0.02, z).loft(pl.map(([a, b]) => [a, b]), [{ y: 0.02 }, { y: 0.03 }], { cap: false });
    st.under(w, d, 0, 0.0, 0); // (its ceiling: st stands at y here)
    for (let k = 0, n = Math.round(Math.max(w, d) / 4.4); k <= n; k++) { const t = -0.5 + k / n; w > d ? st.block(0.5, 0.45, d, t * w * 0.98, -0.45, 0) && st.under(0.5, d, t * w * 0.98, -0.45, 0) : st.block(w, 0.45, 0.5, 0, -0.45, t * d * 0.98) && st.under(w, 0.5, 0, -0.45, t * d * 0.98); }
    rf.colour('#b9b09c').at(x, 0, z).loft(pl, [{ y: y + 0.9, o: 0.25 }, { y: y + 1.5, o: 0.25 }, { y: y + 1.5, o: -0.15 }, { y: y + 1.15, o: -0.16 }], { cap: true }); };

  /* ---------- the corridors inside the outer wall ---------- */
  const cor = [], sp = low ? 7 : 4.4;
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    roof(q * 65, s * 122.6, 96, 11.4, 7.2); roof(s * 112.6, q * 67, 11.2, 101, 7.2);
    for (let t = 18; t <= 112; t += sp) { cor.push([q * t, 0, s * 118, 7.2], [q * t, 0, s * 124.4, 7.2]); if (t < 114) cor.push([s * 108, 0, q * t, 7.2, 1.571], [s * 114.4, 0, q * t, 7.2, 1.571]); }
  }
  pillars('corridor', cor);

  /* ---------- the inner halls: one low roof over the shrines, stepped about their towers ---------- */
  roof(0, 0, 107, 121, 7.0); for (const [x, z, w, d] of [[12, -20, 30, 28], [-28, 28, 26, 25], [22, 38, 40, 34], [-26, -36, 44, 36]]) roof(x, z, w, d, 7.6);

  /* ---------- the Thousand Pillar Hall ---------- */
  const [HX, HZ] = [80, -86], tp = []; st.at(HX, 0, HZ).loft([[-24, 21], [24, 21], [24, -21], [-24, -21]], [{ y: 0, o: 0.5 }, { y: 0.5, o: 0.5 }, { y: 0.55, o: 0.25, r: { l: C.elephants } }, { y: 1.2, o: 0.25 }, { y: 1.25, o: 0.45, r: { l: C.petals } }, { y: 1.5, o: 0.45 }]);
  const n = low ? 9 : 16; for (let i = 0; i < n; i++) for (let j = 0; j < n - 2; j++) tp.push([HX - 22.4 + i * 44.8 / (n - 1), 1.5, HZ - 19.4 + j * 38.8 / (n - 3), 5.6]); pillars('thousand-pillar-hall', tp); roof(HX, HZ, 47, 41, 7.1);
  for (const x of [-2.6, 2.6]) st.at(HX + x, 0, HZ + 23).block(1, 1.5, 4, 0, 0, 0, { r: { l: C.scroll }, all: true }); for (let k = 0; k < 5; k++) st.at(HX, 0, HZ + 21.6 + k * 0.6).block(4.2, 1.5 - k * 0.3, 0.6);

  /* ---------- the Golden Lotus Tank ---------- */
  const [TX, TZ] = TANK, tk = new Masonry(0.02).at(TX, 0, TZ), W = 1.6, R4 = (a, b, y) => [[-a, b], [a, b], [a, -b], [-a, -b]].map(([x, z]) => new THREE.Vector3(x, y, z)), pl = (a, b) => [[-a, b], [a, b], [a, -b], [-a, -b]];
  tk.loft(pl(31, 24.6), [{ y: 0 }, { y: W }], { holes: [R4(25, 18.5, W)] });
  for (let k = 0; k < 7; k++) { const a = 25 - k * 0.55, b = 18.5 - k * 0.55, y = W - k * 0.22; tk.loft(pl(a, b), [{ y: y - 0.22 }, { y }], { cap: false, inward: true }); tk.cap(R4(a, b, y - 0.22), [R4(a - 0.55, b - 0.55, y - 0.22)]); }
  add(tk.mesh(G), 'tank');
  const wm = surface(mat('#3f5a3c', 0.06, 0, { envMapIntensity: 0.25 }), 'water'); wm.userData.wave = [1.2, 0.2, 0.006]; wm.userData.reflect = true;
  { const o = new THREE.Mesh(new THREE.PlaneGeometry(44, 31).rotateX(-Math.PI / 2), wm); o.position.set(TX, 0.3, TZ); o.receiveShadow = true; g.add(o); }
  const cl = []; for (let k = 0; k <= 14; k++) for (const s of [-1, 1]) cl.push([TX - 26 + k * 52 / 14, W, TZ + s * 20.2, 4.6]); for (let k = 1; k < 10; k++) for (const s of [-1, 1]) cl.push([TX + s * 26.4, W, TZ - 20.2 + k * 4.04, 4.6, 1.571]); pillars('tank', cl);
  for (const s of [-1, 1]) { roof(TX, TZ + s * 22.1, 60, 4.4, W + 4.6); roof(TX + s * 28.3, TZ, 4.4, 39.6, W + 4.6); }
  // The back walls of its cloister, painted in broad stripes of red and white.
  const bw = new Painted(0.01); for (const [x, z, len, ry] of [[TX, TZ + 24.4, 62, Math.PI], [TX, TZ - 24.4, 62, 0], [TX + 30.8, TZ, 48, -Math.PI / 2], [TX - 30.8, TZ, 48, Math.PI / 2]]) { const c = Math.round(len / 1.1); for (let i = 0; i < c; i++) bw.colour(i % 2 ? '#d9d1bd' : '#9c3b2c').at(x, 0, z, ry).block(len / c, W + 4.8, 0.4, -len / 2 + (i + 0.5) * len / c, 0, 0); } add(bw.mesh(P.paint), 'tank');
  // The lotus of gold on its pillar.
  const lo = new Masonry(0).at(TX, 0, TZ); lo.turned([[1.5, 0.2], [1.5, 0.7], [0.5, 0.8], [0.32, 1.1], [0.3, 2.7], [0.55, 2.8], [0.6, 2.95]], { seg: 24 }); for (const [r, y, k, up] of [[1.2, 2.95, 12, 0.5], [0.95, 3.0, 12, 0.95], [0.6, 3.05, 8, 1.3]]) for (let i = 0; i < k; i++) { const a = (i + (up > 0.9 ? 0.5 : 0)) / k * Math.PI * 2, q = Math.PI / k * 1.15, v = (R0, A, Y) => new THREE.Vector3(Math.sin(A) * R0, Y, Math.cos(A) * R0), m0 = v(r * 0.75, a, y + up * 0.5); for (const f of [0, 1]) { const A = v(0.2, a - q * 0.4, y), B = v(0.2, a + q * 0.4, y), L = v(r * 0.72, a - q, y + up * 0.55), Q = v(r * 0.72, a + q, y + up * 0.55), tip = v(r, a, y + up); f ? (lo.quad(A, B, Q, L), lo.quad(L, Q, tip, tip.clone().add(new THREE.Vector3(0.001, 0, 0)))) : (lo.quad(B, A, L, Q), lo.quad(Q, L, tip, tip.clone().add(new THREE.Vector3(0.001, 0, 0)))); } }
  lo.turned([[0.32, 3.0], [0.4, 3.5], [0.3, 3.9], [0, 4.1]], { seg: 16 }); add(lo.mesh(P.gold), 'tank');
  add(st.mesh(G), 'corridor'); g.add(rf.mesh(P.paint));

  /* ---------- the setting, kept plain ---------- */
  const palms = [], neems = []; for (let i = 0; i < (low ? 5 : 12); i++) { const a = Rn() * 6.28, r = 185 + Rn() * 55, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) > 40 || z < 0) palms.push([x, z, 11 + Rn() * 6]); }
  for (const [x, z] of [[88, 78], [-92, -84]]) neems.push([x, z, 9 + Rn() * 3]);
  g.add(plant(kit, 'palm', palms, { seed: 4 }), plant(kit, 'neem', neems, { seed: 5 }));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 600 : 1500); i++) { const a = Rn() * 6.28, d = 330 + 1200 * Math.pow(Rn(), 1.4), x = Math.sin(a) * d, z = Math.cos(a) * d; far.push([x, z, 9 + Rn() * 8, Rn() < 0.35 ? 'palm' : 'neem']); } g.add(farWoods(renderer, kit, far)); };
}
