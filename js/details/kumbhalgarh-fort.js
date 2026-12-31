import { rng } from '../helpers.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, slopes } from '../real/ground.js';
import { fbm, ridged } from '../parts/terrain.js';

// The hill of Kumbhalgarh: the citadel's peak, about 70 m over the gate at its foot, the ridges the great wall
// runs along, drawn nearer together than they are, and the dry Aravallis beyond.
export const SITE = { land: '#7d6a48' };
export const TOP = 70;
const sm = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
// The line of the great wall: [x, z, height of the ridge under it], clockwise seen from above, its outer face on the left.
const LINE = [[34, 128, 0], [-34, 122, 1], [-98, 90, 8], [-168, 40, 26], [-232, -40, 44], [-250, -130, 34], [-210, -225, 58], [-110, -290, 72], [20, -300, 52], [140, -330, 78], [262, -280, 60], [318, -170, 74], [300, -70, 40], [240, 8, 46], [178, 62, 22], [112, 108, 7]];
function curve(n) { const N = LINE.length, out = []; for (let i = 0; i < N; i++) { const p = (k) => LINE[(i + k + N) % N], [a, b, c, d] = [p(-1), p(0), p(1), p(2)]; for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } return out; }
export const PATH = curve(6);
const PROFILE = (t) => TOP - 0.86 * t + 0.00182 * t * t;
// Level ground for the temples: [x, z, radius, height (set below)]. VEDI and NEEL are used by the model.
export const VEDI = [92, 66, 14, 10], NEEL = [150, 8, 14, 20];
export const SHRINES = [[118, 44, 6, 13], [176, -44, 7, 20], [104, -58, 7, 12], [66, 100, 5, 5], [-104, -76, 7, 26], [40, -128, 8, 20]];
// The road up from the gate, and its height.
const ROAD = [[34, 126], [30, 104], [2, 92], [-44, 80], [-82, 50], [-88, 10], [-68, -26], [-46, -34], [-28, -24], [-12, -18]].map(([x, z], i) => [x, z, i ? PROFILE(Math.hypot(x / 1.45, z) - 14) - 0.5 : 0]);
export const roadAt = (x, z) => { let b = [1e9, 0]; for (let i = 0; i + 1 < ROAD.length; i++) { const [p, q] = [ROAD[i], ROAD[i + 1]], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (d < b[0]) b = [d, p[2] + (q[2] - p[2]) * t]; } return b; };
// The nearest point of the wall's line, the height its ridge gives here, and whether this lies within it.
const near = (x, z) => { const far = Math.hypot(x - 30, z + 80); if (far > 620) return [far - 330, -1e9, false]; let b = 1e9, y = -1e9, ins = false; const n = PATH.length; for (let i = 0; i < n; i++) { const p = PATH[i], q = PATH[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); b = Math.min(b, d); y = Math.max(y, p[2] + (q[2] - p[2]) * t - 0.46 * Math.max(0, d - 4.5)); if ((p[1] > z) !== (q[1] > z) && x < dx * (z - p[1]) / dz + p[0]) ins = !ins; } return [b, y, ins]; };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };
export const peak = (x, z) => Math.hypot(x / 1.45, z) - 14; // how far down from the edge of the summit
function raw(x, z) {
  const [d, ry, ins] = near(x, z), n = fbm(x, z, { scale: 0.022, octaves: 4 }), r = Math.hypot(x - 30, z + 80), t = Math.max(0, peak(x, z)), t2 = Math.min(t, 240);
  let y = (ins ? 3 + 7 * n : -4 - Math.min(44, d * 0.34) + 9 * n * sm(0, 60, d)) + sm(430, 1300, r) * (250 * ridged(x + 300, z, { scale: 0.0011, octaves: 5 }) - 20) - sm(300, 480, r) * 16;
  y = smax(y, ry + 2.5 * n * sm(4, 20, d), 7);
  const rough = fbm(x, z, { scale: 0.07, octaves: 3 }) * 3.2 * sm(1, 9, t) * sm(120, 60, t); y = smax(y, PROFILE(t2) + rough, 6); if (t < 1) y = Math.min(y, TOP);
  return y;
}
for (const p of [VEDI, NEEL, ...SHRINES]) p[3] = raw(p[0], p[1]);
export function land(x, z) {
  let y = raw(x, z); const t = Math.max(0, peak(x, z));
  for (const [a, b, q, h] of [VEDI, NEEL, ...SHRINES]) { const e = Math.hypot(x - a, z - b); if (e < q + 15) y += (h - y) * sm(q + 15, q, e); }
  const [q, h] = roadAt(x, z); if (q < 11 && t > -3) y += (h - y) * sm(11, 3.4, q);
  { const e = Math.hypot(x - 34, z - 128); if (e < 26) y += (0 - y) * sm(26, 13, e); }
  return y;
}
export async function addDetails(g, { low }) {
  const plan = (x) => { const line = (c, w, p) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }, disc = (c, a, b, r) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 6.3); x.fill(); };
    line('#ff0000', 5.5, ROAD.slice(0, -1)); line('#ff0000', 8, [[34, 128], [42, 150], [30, 190], [-20, 230]]); line('#ff0000', 4, [[32, 108], [60, 92], [92, 82]]); line('#ff0000', 3, [[92, 66], [122, 36], [150, 22]]); line('#ff0000', 3, [[150, 8], [176, -44], [104, -58]]); disc('#0000ff', VEDI[0], VEDI[1], 12); disc('#0000ff', NEEL[0], NEEL[1], 11); x.save(); x.scale(1.45, 1); disc('#0000ff', 0, 0, 14); x.restore(); };
  const n = low ? 200 : 420, C = [25, 40], w = (u) => { const t = u * 2 - 1, a = Math.abs(t); return Math.sign(t) * (235 * a + 160 * a ** 3 + 4200 * a ** 9); }, at = (u, v) => [C[0] + w(u), C[1] + w(v)];
  const Rn = rng(31), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.5 }), siteGround({ half: 330, plan, res: 2048, stone: '#d5c9b8', soilTint: '#c9b094', geometry: slopes(n, n, at, land, 0.8), rock: ['#5c5146', '#776a5b', '#7b5a44'], dry: 1, scrub: 1 })]); g.add(gr.mesh);
  // Thorn and small trees among dry grass; a few larger ones by the temples.
  const T = [[], []], free = (x, z) => roadAt(x, z)[0] > 6 && peak(x, z) > 5 && near(x, z)[0] > 9 && ![VEDI, NEEL, ...SHRINES].some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 8) && Math.hypot(x - 34, z - 136) > 26; let k = 0;
  for (let i = 0; i < 1500 && k < (low ? 17 : 88); i++) { const a = Rn() * 6.28, d = 30 + 170 * Math.sqrt(Rn()), x = 15 + Math.sin(a) * d, z = 20 + Math.cos(a) * d; if (!free(x, z)) continue; T[k++ % 2].push([x, z, 1.8 + 3.4 * Math.pow(Rn(), 2), land(x, z)]); }
  for (const [x, z, h] of [[72, 84, 8], [112, 74, 7], [58, 70, 7.5], [128, 26, 8], [40, 4, 7], [52, 106, 6.5], [-60, 108, 6]]) T[0].push([x, z, h, land(x, z)]);
  T.forEach((l, i) => g.add(plant(kit, ['neem', 'neem2'][i], l, { seed: 5 + i })));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 2400 : 11000); i++) { const a = Rn() * 6.28, d = i % 9 === 0 ? 40 + 200 * Rn() : 60 + 1500 * Math.pow(Rn(), 1.5), x = 20 + Math.sin(a) * d, z = 20 + Math.cos(a) * d; if (d < 330 && !free(x, z)) continue; if (d > 330 && fbm(x, z, { scale: 0.006, octaves: 3 }) < -0.12) continue; far.push([x, z, (d < 330 ? 2 : 3) + 3.5 * Rn() * Rn(), Rn() < 0.5 ? 'neem' : 'cashew', land(x, z) - 0.15]); } g.add(farWoods(renderer, kit, far)); };
}
