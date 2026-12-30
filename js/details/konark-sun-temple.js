import * as THREE from 'three';
import { rng } from '../helpers.js';
import { asiBoard } from '../parts/realism.js';
import { plantKit, plant, farWoods } from '../real/plants.js';
import { siteGround, grass } from '../real/ground.js';
import { Masonry, noise } from '../real/masonry.js';

// The temple park at Konark: lawns with sandy paths trodden round the monument, the low laterite wall of its
// court, fallen stones set out in rows, coconut palms, casuarinas and cashew, and the coastal woods beyond.
export const SITE = { land: '#6b604a' };
const HALF = 130;

function plan(x) {
  const band = (c, w, pts, close) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (close) x.closePath(); x.stroke(); };
  const rect = (c, a, b, w, d) => { x.fillStyle = c; x.fillRect(a, b, w, d); };
  // Stone flags round the temple's foot and before the hall of dance.
  rect('#0000ff', -22, -48, 44, 92); rect('#0000ff', -17, 40, 34, 42); rect('#0000ff', -4, 78, 8, 24);
  // Sand paths: round the court, out to the gates, and across the lawns.
  band('#ff0000', 5, [[-36, -62], [36, -62], [36, 92], [-36, 92]], true);
  band('#ff0000', 5, [[0, 92], [0, 129]]); band('#ff0000', 3.4, [[36, 15], [70, 18], [129, 10]]); band('#ff0000', 3.4, [[-36, 15], [-66, 12], [-129, 24]]); band('#ff0000', 2.6, [[-22, 15], [-36, 15]]); band('#ff0000', 2.6, [[22, 15], [36, 15]]);
  // Bare ground, worn along the paths' edges and under the trees.
  x.filter = 'blur(6px)'; band('#00a000', 8, [[-36, -62], [36, -62], [36, 92], [-36, 92]], true); band('#009000', 7, [[-26, -50], [26, -50], [26, 86], [-26, 86]], true); x.filter = 'none';
}

export async function addDetails(g, { S, rub, M4, many, low }) {
  const R = rng(21), [kit, gr] = await Promise.all([plantKit({ low }), siteGround({ half: HALF, plan, res: low ? 1024 : 2048 })]);
  g.add(gr.mesh);
  if (!low) g.add(grass(gr));
  // The court's wall, low and broken, and the footings of the kitchen and of Mayadevi's temple.
  const w = new Masonry(0.09), run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.4); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = 0.5 + 1.5 * Math.pow(noise(x * 0.09, 3, z * 0.09), 1.3); w.at(x, 0, z, Math.atan2(-(z1 - z0), x1 - x0)).block(L / n + 0.05, h, 1.3, 0, 0, 0); if (h > 1.05) w.block(L / n + 0.05, 0.22, 1.6, 0, h, 0); } };
  run(-48, -78, 48, -78); run(-48, 108, -6, 108); run(6, 108, 48, 108); run(48, -78, 48, 8); run(48, 22, 48, 108); run(-48, -78, -48, 6); run(-48, 20, -48, 108);
  w.at(-34, 0, -70).block(13, 1.4, 10, 0, 0, 0); w.block(9, 1.5, 7, 0, 1.4, 0);
  g.add(w.mesh(S.laterite));
  // Fallen stones, some set out in rows by the path, some lying where they fell.
  const st = [[], [], []]; let k = 0;
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) if (R() < 0.8) st[k++ % 3].push(M4(s * (30 + R() * 0.5), 0.24, -44 + i * 1.75, [0.9 + R() * 0.7, 0.9 + R() * 0.5, 1 + R() * 0.4], (R() - 0.5) * 0.3));
  for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = 20 + R() * 9; st[k++ % 3].push(M4(Math.sin(a) * d, 0.12 + R() * 0.12, -30 + Math.cos(a) * d * 0.9, 0.5 + R() * 0.9, R() * 6.28, (R() - 0.5) * 0.7, (R() - 0.5) * 0.7)); }
  st.forEach((l, i) => { const o = many(rub[i], l, S.khondalite); o.userData.dressing = true; g.add(o); });
  g.add(asiBoard('Sun Temple, Konark', 9, 116, 0, { line2: 'WORLD HERITAGE SITE' }));
  // The trees of the park.
  const spots = { palm: [], casuarina: [], neem: [], neem2: [], cashew: [], shrub: [] }, taken = [], free = (x, z, d) => !taken.some(([a, b, e]) => Math.hypot(a - x, b - z) < d + e) && taken.push([x, z, d]);
  const put = (kind, n, r0, r1, h0, h1, gap) => { for (let t = 0; t < n * 30 && spots[kind].length < n; t++) { const a = R() * 6.28, d = r0 + (r1 - r0) * Math.sqrt(R()), x = Math.sin(a) * d * 0.92, z = 14 + Math.cos(a) * d; if ((Math.abs(x) < 42 && z > -70 && z < 128 && Math.abs(x) > -1 && !(Math.abs(x) > 39 && (z < 0 || z > 30))) || (Math.abs(z - 15) < 7) || Math.abs(x) < 9 || (Math.abs(Math.abs(x) - 48) < 2.5)) continue; if (x > 20 && z > 30 && x < 92 && z < 122) continue; if (free(x, z, gap)) spots[kind].push([x, z, h0 + R() * (h1 - h0)]); } };
  const q = low ? 0.35 : 1;
  put('neem', Math.round(9 * q), 55, 118, 10, 14, 5.5); put('neem2', Math.round(8 * q), 60, 122, 9, 13, 5.5); put('cashew', Math.round(10 * q), 62, 125, 7, 10, 5); put('casuarina', Math.round(22 * q), 80, 126, 13, 19, 3); put('palm', Math.round(26 * q), 54, 124, 13, 21, 3); put('shrub', Math.round(24 * q), 50, 120, 1.3, 2.6, 2);
  for (const [kind, l] of Object.entries(spots)) if (l.length) g.add(plant(kit, kind, l, { seed: kind.length }));
  // And the woods that run on to the sea.
  g.userData.late = (renderer) => {
    const far = []; const n = low ? 900 : 2600;
    for (let i = 0; i < n; i++) { const a = R() * 6.28, d = 128 + 700 * Math.pow(R(), 1.7), x = Math.sin(a) * d, z = 14 + Math.cos(a) * d; if (Math.abs(x) < 7 && z > 0 && d < 260) continue; if (noise(x * 0.012, 5, z * 0.012) < 0.3 && d < 420) continue; const u = R(), kind = u < 0.26 ? 'casuarina' : u < 0.56 ? 'palm' : u < 0.82 ? 'neem' : 'cashew'; far.push([x, z, { casuarina: 15, palm: 18, neem: 11, cashew: 8 }[kind] * (0.75 + R() * 0.5), kind]); }
    g.add(farWoods(renderer, kit, far));
  };
}
