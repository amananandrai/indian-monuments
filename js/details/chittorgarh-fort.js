import { rng } from '../helpers.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, grass, slopes } from '../real/ground.js';
import { fbm } from '../parts/terrain.js';

// The hill of Chittor, drawn small: a flat top about 250 by 400 m behind a cliff of red-brown rock, slopes of
// scrub below it, and the plain. The real one is over 5 km long.
export const SITE = { land: '#6d6a45' };
const sm = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const C0 = [40, -10], DEEP = -105;
// [x, z, half its width, half its depth, water]
export const TANK = [-40, 88, 17, 15, -12.4], POOL = [92, 100, 32, 25, -3.4];
// The edge of the plateau as a distance from C0 at each bearing (Math.atan2(x, z)).
const EDGE = [[-62, -185], [-72, -128], [-62, -60], [-60, 0], [-64, 45], [-75, 88], [-62, 128], [-30, 162], [30, 186], [92, 176], [142, 132], [160, 60], [164, -10], [150, -90], [116, -152], [60, -194], [0, -212]].map(([x, z]) => [Math.atan2(x - C0[0], z - C0[1]), Math.hypot(x - C0[0], z - C0[1])]).sort((a, b) => a[0] - b[0]);
const reach = (a) => { const n = EDGE.length, t = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; let i = EDGE.findIndex(([b]) => b > t); if (i < 0) i = n; const p = (k) => { const q = ((k % n) + n) % n; return [EDGE[q][0] + Math.floor(k / n) * 2 * Math.PI, EDGE[q][1]]; }, [P0, P1, P2, P3] = [p(i - 2), p(i - 1), p(i), p(i + 1)], u = (t - P1[0]) / (P2[0] - P1[0]), m1 = (P2[1] - P0[1]) / (P2[0] - P0[0]) * (P2[0] - P1[0]), m2 = (P3[1] - P1[1]) / (P3[0] - P1[0]) * (P2[0] - P1[0]), v = u * u, w = v * u; return (2 * w - 3 * v + 1) * P1[1] + (w - 2 * v + u) * m1 + (3 * v - 2 * w) * P2[1] + (w - v) * m2; };
export const LOOP = (a) => { const r = reach(a) - 2.5; return [C0[0] + Math.sin(a) * r, C0[1] + Math.cos(a) * r]; };
const gA = Math.atan2(-72 - C0[0], -128 - C0[1]), G0 = LOOP(gA), gR = -Math.PI / 2;
const ROAD = [[G0[0] - 3, G0[1]], [G0[0] - 13, G0[1] - 1], [G0[0] - 19, G0[1] - 14], [G0[0] - 17, G0[1] - 40], [G0[0] - 8, G0[1] - 75], [G0[0] + 10, G0[1] - 104], [G0[0] + 30, G0[1] - 124]];
// Ram Pol: x, z, the way it faces, the line of the road and the side its parapet stands on.
export const GATE = [G0[0], G0[1], gR, ROAD, -1];
const RY = [0, 0, -0.8, -3.5, -9, -15.5, -21];
function road(x, z) { let best = [1e9, 0]; for (let i = 0; i + 1 < ROAD.length; i++) { const [a, b] = [ROAD[i], ROAD[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best[0]) best = [d, RY[i] + (RY[i + 1] - RY[i]) * t]; } return best; }
const box = (x, z, [cx, cz, hx, hz], r = 5) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
export function land(x, z) {
  const dx = x - C0[0], dz = z - C0[1], a = Math.atan2(dx, dz), R = reach(a), d = Math.hypot(dx, dz) - R, n = fbm(x, z, { scale: 0.09, octaves: 3 });
  // Sinking towards the reservoir's ledge on the west and south.
  const lw = Math.max(sm(-52, -61, x) * sm(52, 70, z) * sm(150, 118, z), sm(97, 103, z) * sm(6, -16, x) * sm(150, 128, z)); let y = -8.5 * lw + 0.12 * n * sm(0, 8, Math.min(Math.abs(x), Math.abs(z)));
  { const q = box(x, z, TANK) + n * 0.9; y = Math.min(y, -14.6 + 14.8 * sm(0.8, 7, q) * (0.8 + 0.2 * sm(3, 9, q))); if (q > 9) y = Math.max(y, -8.6); }
  { const q = box(x, z, POOL, 14) + n * 4; if (q < 14) { const s = sm(-3, 12, q) * 5.4, k = Math.round(s / 0.55) * 0.55; y = Math.min(y, -5.4 + s * 0.4 + k * 0.6); } }
  if (d > -1) { const b = fbm(x, z, { scale: 0.045, octaves: 4 }), b2 = fbm(x + 90, z, { scale: 0.17, octaves: 2 }), e = d + Math.min(0, n * 1.2) + sm(0, 5, d) * (b * 5 + b2 * 1.8), L = y; let o = L - 21 * (sm(0.4, 3.4, e) * 0.4 + sm(4.6 + b2, 7.4, e) * 0.36 + sm(8.6, 10.6 + b, e) * 0.24) - Math.max(0, e - 9) * 0.62 * (1 + 0.16 * fbm(x, z, { scale: 0.03, octaves: 3 })); const fl = DEEP + 3 * fbm(x, z, { scale: 0.006, octaves: 3 }); o = o < fl + 14 ? fl + 14 * Math.exp((o - fl - 14) / 14) : o; const [q, ry] = road(x, z); if (q < 14) { o = Math.max(o, ry - Math.max(0, q - 5) * 1.5); if (q < 5) o = Math.min(o, ry); else if (o > ry) o = Math.min(o, ry + (q - 5) * 2.2); } y = d < 0 ? L : o; }
  return y;
}
export async function addDetails(g, { low }) {
  const plan = (x) => { const r = (c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a - C0[0], b - C0[1], w, d); }, line = (c, w, p) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a - C0[0], b - C0[1]) : x.moveTo(a - C0[0], b - C0[1]))); x.stroke(); };
    r('#00c800', -62, 60, 48, 60); r('#00a000', 50, 62, 90, 80); r('#00b000', -52, -120, 82, 40); line('#0000ff', 3.2, [[0, 9], [0, 24], [-16, 27], [-16, 50]]); line('#ff0000', 5, [[0, 20], [14, 4], [12, -50], [-10, -84], [-40, -116], [G0[0], G0[1]]]); line('#ff0000', 7, ROAD); line('#ff0000', 3.4, [[14, 4], [60, 10], [100, -40], [104, -58]]); line('#ff0000', 3.4, [[36, 8], [58, 60], [72, 72]]); line('#ff0000', 3, [[12, -50], [20, -70]]); r('#0000ff', 104, -66, 16, 16); };
  const nu = low ? 260 : 760, nv = low ? 130 : 330, radial = (u, v) => { const a = u * 2 * Math.PI, R = reach(a), k = 0.58, s = v < k ? R * Math.pow(v / k, 0.85) : 0, t = (v - k) / (1 - k), d = v < k ? s : R + 60 * t + 5200 * Math.pow(t, 5); return [C0[0] + Math.sin(a) * d, C0[1] + Math.cos(a) * d]; };
  const Rn = rng(17), [kit, gr] = await Promise.all([plantKit({ low, lift: 1.8 }), siteGround({ half: 215, centre: C0, plan, res: 2048, lush: 0.35, stone: '#d8c6b2', soilTint: '#cdb7a4', geometry: slopes(nu, nv, radial, land), rock: ['#6d5647', '#8a7261', '#6d4636'], scrub: 1, dry: 0.12, bald: (x) => { const q = ([cx, cz, hx, hz], m) => x.fillRect(cx - C0[0] - hx - m, cz - C0[1] - hz - m, 2 * hx + 2 * m, 2 * hz + 2 * m); q(TANK, 9); q(POOL, 9); x.beginPath(); x.rect(-230, -230, 460, 460); for (let i = 0; i <= 200; i++) { const a = i / 200 * 2 * Math.PI, r = reach(a) - 2; x[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } x.fill('evenodd'); x.fillRect(-116, 62, 90, 90); } })]); g.add(gr.mesh); if (!low) g.add(grass(gr, { h: 0.1 }));
  // Trees: thick on the slopes and round the reservoir, thinner over the top.
  const keep = [[0, 0, 13], [-13, 39, 17], [-40, 88, 25], [92, 100, 36], [112, -58, 12], [111, -78, 13], [28, -70, 17], [-14, -108, 38], [G0[0], G0[1], 18], [20, 18, 9], [-27, 15, 7], [-49, 57, 5], [8, 58, 5], [23, 33, 5]], T = [[], [], []], sight = (x, z) => { const ax = -62, az = 118, bx = 0, bz = 0, t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2); return t > -0.6 && t < 1 && Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / Math.hypot(bx - ax, bz - az) < 14; }, L = []; let n = 0;
  for (let i = 0; i < 2600 && n < (low ? 20 : 96); i++) { const a = Rn() * 6.28, R = reach(a), d = Math.sqrt(Rn()) * (R - 9), x = C0[0] + Math.sin(a) * d, z = C0[1] + Math.cos(a) * d; if (keep.some(([p, q, r]) => Math.hypot(p - x, q - z) < r) || sight(x, z) || Math.abs(x - 12) < 6 && z < 20 && z > -60 || L.some(([p, q]) => Math.hypot(p - x, q - z) < 8)) continue; L.push([x, z]); T[n++ % 3].push([x, z, 5.5 + Rn() * 6.5, land(x, z)]); }
  for (const [x, z, h, k] of [[-55, 64, 9, 0], [-14, 74, 10, 1], [-10, 92, 11, 2], [-22, 112, 9, 0], [14, 76, 10, 1], [-58, 30, 9, 2], [-46, 22, 10, 0]].slice(0, low ? 4 : 7)) T[k].push([x, z, h, land(x, z)]);
  T.forEach((l, i) => g.add(plant(kit, ['neem', 'cashew', 'neem2'][i], l, { seed: 3 + i }))); const palms = [[-19, 66], [-52, 70], [2, 82], [24, 44], [70, 66], [122, 86], [118, 118]].slice(0, low ? 4 : 7).map(([x, z]) => [x, z, 9 + Rn() * 4, land(x, z)]); g.add(plant(kit, 'palm', palms, { seed: 9 }));
  g.userData.late = (renderer) => { const far = []; for (let i = 0; i < (low ? 1500 : 6500); i++) { const a = Rn() * 6.28, R = reach(a), near = Rn() < 0.6, d = R + (near ? 9 + 190 * Math.pow(Rn(), 0.9) : 200 + 1500 * Math.pow(Rn(), 1.5)), x = C0[0] + Math.sin(a) * d, z = C0[1] + Math.cos(a) * d; if (road(x, z)[0] < 8) continue; far.push([x, z, near ? 3.5 + Rn() * 5 : 6 + Rn() * 6, Rn() < 0.5 ? 'neem' : 'cashew', land(x, z) - 0.2]); } g.add(farWoods(renderer, kit, far)); };
}
