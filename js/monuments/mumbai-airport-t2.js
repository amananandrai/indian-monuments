import * as THREE from 'three';
import { tag } from '../anatomy.js';
import { detail } from '../detail.js';
import { many } from '../real/southern.js';
import { Modern, modernMaterials, lampsUnder, darkGlass, glassWall, glassSheet, normals, smooth } from '../real/modern.js';
import { CELL, bayGeometry, cellGeometry, cofferMaterial } from '../real/coffers.js';
import { addDetails, SITE } from '../details/mumbai-airport-t2.js';

// Terminal 2, Mumbai airport (Skidmore, Owings & Merrill; opened 2014). After the architects' published plans, section
// and drawing of the ceiling, and photographs. The front is north (+z), east is -x. One roof, 350 m by 274 m, a
// rounded triangle in plan, on thirty columns: 34 m apart from east to west, 64 m from north to south, in rows of nine,
// nine, seven and five. (The published plan is an early one and draws three in the last row; thirty is the number the
// architects give for the building.) The check-in hall stands on the fourth level behind a wall of glass hung on
// cables, and the front row of columns outside it, over the departures road. Behind, the concourses spread in an X.
// Levels from the section: departures at 14 m, the ceiling at 29 m. Metres, from the apron.
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const DECK = 14, CEIL = 29, TOP = 34.6, ROWS = [[96, 4], [32, 4], [-32, 3], [-96, 2]]; // rows: z, columns either side of the middle one
export const COLUMNS = ROWS.flatMap(([z, n]) => Array.from({ length: 2 * n + 1 }, (_, i) => [(i - n) * 34, z]));
// The roof's plan, east half mirrored from the west: [half its width, z].
const HALF = [[118, 135], [150, 124], [168, 102], [175, 68], [172, 38], [160, 8], [146, -14], [136, -34], [127, -56], [118, -76], [108, -96], [93, -115], [70, -128], [36, -136]];
const mirror = (P) => P.map(([x, z]) => [-x, z]).reverse(), plan = smooth([...mirror(HALF), [0, 137], ...HALF, [0, -138]].map((p) => p), 5, true);
const inset = (P, d) => { const N = normals(P, true); return P.map(([x, z], i) => [x - N[i][0] * d, z - N[i][1] * d]); };
const widthAt = (P, z) => { let w = 0; for (let i = 0; i < P.length; i++) { const [a, b] = [P[i], P[(i + 1) % P.length]]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) w = Math.max(w, a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); } return w; };
// The hall's glass line, and the plans of the concourses (each goes round from -x to +x along its +z side).
const SIDE = [[160, 48], [126, -9], [96, -58], [73, -96]];
export const ARMS = [
  { key: 'neck', h: 26.8, p: [[-104, -87], [-74, -98], [74, -98], [104, -87], [84, -127], [80, -157], [83, -200], [97, -236], [124, -286], [175, -329], [153, -355], [103, -313], [57, -297], [0, -290], [-57, -297], [-104, -313], [-150, -353], [-183, -383], [-211, -355], [-126, -286], [-97, -236], [-83, -200], [-80, -157], [-84, -127]] },
  { key: 'north', h: 17.6, p: [[213, 122], [240, 122], [224, 95], [205, 62], [187, 33], [150, -17], [104, -88], [74, -96], [97, -57], [127, -8], [161, 46], [177, 63], [196, 92]] },
  { key: 'south', h: 20.4, p: [[168, -323], [175, -329], [226, -373], [254, -389], [292, -413], [329, -444], [360, -468], [366, -480], [358, -490], [345, -492], [250, -492], [237, -480], [234, -455], [233, -427], [207, -398], [153, -355], [147, -349]] },
]; ARMS.splice(2, 0, { key: 'north', h: 17.6, p: mirror(ARMS[1].p) });

export async function buildMumbaiT2() {
  const low = detail.low, g = new THREE.Group(), f = new THREE.Group(), M = modernMaterials(); g.add(f); lampsUnder(178, -138, 139, DECK, CEIL);
  const part = (o, key) => { if (key) tag(o, key, { keep: true }); f.add(o); return o; }, lay = (b, key, m = M.panel) => part(b.mesh(m), key), quiet = (o) => { o.castShadow = false; return o; };

  /* ---------- the ceiling and its columns ---------- */
  const coffer = cofferMaterial(), bay = bayGeometry(CEIL, low), at = COLUMNS.map(([x, z]) => [x, 0, z]);
  part(quiet(many(bay.ceiling, coffer, at)), 'coffers'); part(many(bay.column, coffer, at), 'columns');
  { const [cx, cz] = CELL, inner = inset(plan, 6.4), b = new Modern('#d2cbc0'), fill = {}, z0 = -96 - 16 - 12 * cz, n = Math.round((96 + 16 + 12 * cz - z0) / cz), own = (x, z) => COLUMNS.some(([a, c]) => Math.abs(x - a) < 17 && Math.abs(z - c) < 16), H = CEIL;
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < n; j++) { const a = z0 + j * cz, c = a + cz, wa = widthAt(inner, a), wc = widthAt(inner, c), w = Math.min(wa, wc), k = w > 8 ? Math.floor((w - 0.3) / cx) : 0; for (let i = -k; i < k; i++) { const x = (i + 0.5) * cx, z = (a + c) / 2; if (own(x, z)) continue; const r = R(), id = `${r < 0.5 ? 'clear' : r < 0.72 ? 'blue' : r < 0.86 ? 'sea' : 'green'}|${(i + j) % 2 ? 1 : -1}`; (fill[id] ||= []).push([x, H, z]); }
      for (const s of [-1, 1]) { const q = [[s * k * cx, a], [s * wa, a], [s * wc, c], [s * k * cx, c]]; if (w > 1) b.sheet(q, H, true); } }
    for (const [id, l] of Object.entries(fill)) { const [lens, t] = id.split('|'); part(quiet(many(cellGeometry(low, lens, +t), coffer, l)), 'coffers'); }
    const g0 = b.geometry(); g0.setAttribute('glow', new THREE.Float32BufferAttribute(new Array(g0.attributes.position.count).fill(0.3), 1)); const o = new THREE.Mesh(g0, coffer); o.receiveShadow = true; part(o, 'coffers'); }

  /* ---------- the roof: a thick rounded rim, a pale deck, glass caps over the columns ---------- */
  { const b = new Modern('#cfcdc6'), prof = [[-7.6, 29.02], [-6.2, 29.05], [-4.6, 29.4], [-3.0, 29.95], [-1.6, 30.65], [-0.65, 31.45], [-0.12, 32.3], [0, 33.0], [-0.2, 33.65], [-0.75, 34.2], [-1.6, 34.55], [-2.8, 34.72], [-4.2, 34.7], [-4.3, TOP]], N = normals(plan, true), n = plan.length, id = [];
    for (let i = 0; i <= n; i++) id.push(prof.map(([o, y], j) => { const a = prof[Math.max(0, j - 1)], c = prof[Math.min(prof.length - 1, j + 1)], [x, z] = plan[i % n], [u, v] = N[i % n], k = V(u * (c[1] - a[1]), -(c[0] - a[0]), v * (c[1] - a[1])).normalize(); return b.vert(V(x + u * o, y, z + v * o), k); })); for (let i = 0; i < n; i++) for (let j = 0; j + 1 < prof.length; j++) b.i.push(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j], id[i + 1][j + 1], id[i][j + 1]);
    b.c('#b3ad9f').sheet(inset(plan, 4.2), TOP);
    // The seams of the roof run with its trusses, square and on the slant.
    b.c('#cbc6b9'); const I = inset(plan, 7), inside = (x, z) => Math.abs(x) < widthAt(I, z) && z < 129 && z > -130; for (const s of [-1, 1]) for (let o = -18; o <= 18; o++) { const pts = []; for (let t = -150; t <= 150; t += 2) { const x = o * 17 + s * (t * 17 / 16), z = t; if (inside(x, z)) pts.push([x, z]); } if (pts.length < 4) continue; const [a, c] = [pts[0], pts[pts.length - 1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); b.at((a[0] + c[0]) / 2, TOP, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0])).block(l, 0.22 + s * 0.03, 0.7); } b.at();
    lay(b, 'canopy');
    // Safety rail along the edge.
    const r = new Modern('#b9bdbe'), E = inset(plan, 3.4); r.run(E, [[0, TOP + 1.05], [0, TOP + 1.13]], true).run([...E].reverse(), [[0, TOP + 1.05], [0, TOP + 1.13]], true); for (let i = 0; i < E.length; i += low ? 2 : 1) r.at(E[i][0], TOP, E[i][1]).block(0.08, 1.1, 0.08); r.at(); part(quiet(r.mesh(M.panel)), 'canopy');
    // One cap: a cone of glass, ribbed, under a white lid.
    const glass = darkGlass('#33524a'); const RC = 12.4, HC = 3.7, c = new Modern(), k = new Modern('#d2d0c9'); c.at(0, 0, 0).lathe([[RC, 0.35], [2.4, HC]], { seg: 48 }); k.lathe([[RC + 0.5, 0], [RC + 0.5, 0.4], [RC - 0.1, 0.46]], { seg: 48 }).lathe([[2.9, HC - 0.32], [2.9, HC + 0.06], [1.2, HC + 0.42], [0, HC + 0.5]], { seg: 24 });
    const m = low ? 16 : 28; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, q = (rr, y, s) => V(Math.sin(a) * rr + Math.cos(a) * s, y, Math.cos(a) * rr - Math.sin(a) * s); k.quad(q(RC, 0.52, -0.13), q(RC, 0.52, 0.13), q(2.6, HC + 0.08, 0.1), q(2.6, HC + 0.08, -0.1), null, 0, 1); } if (!low) k.lathe([[7.55, 2.0], [7.4, 2.08]], { seg: 48 });
    const L = COLUMNS.map(([x, z]) => [x, TOP, z]); part(many(c.geometry(), glass, L), 'skylights'); part(many(k.geometry(), M.panel, L), 'skylights');
    // Between them, clusters of four small lights.
    const s4 = new Modern('#cfccc4'), p4 = []; s4.lathe([[1.5, 0], [1.5, 0.5], [1.25, 0.6]], { seg: 16 }); const d4 = new Modern(); d4.lathe([[1.27, 0.58], [0.7, 0.86], [0, 0.95]], { seg: 16 }); for (let r4 = 0; r4 <= 14; r4++) { if (r4 % 4 === 0) continue; const z = 112 - 16 * r4 + 0; void z; for (let i = -5; i <= 5; i++) { const x = (i + (r4 % 2 ? 0.5 : 0)) * 34, zz = 96 - 16 * r4; if (!inside(Math.abs(x) + 6, zz) || !inside(x, zz - 6) || !inside(x, zz + 6)) continue; for (const [u, v] of [[-3.4, 0], [3.4, 0], [0, -3.2], [0, 3.2]]) p4.push([x + u, TOP, zz + v]); } }
    part(quiet(many(s4.geometry(), M.panel, p4)), 'skylights'); part(quiet(many(d4.geometry(), glass, p4)), 'skylights'); }

  /* ---------- the hall behind its glass ---------- */
  { const cable = glassWall({ key: 'cable', w: 2.83, h: 1.88, line: 0.07, tone: '#24443e', bar: '#97a8a2', clear: 0.5 }), line = [...mirror(SIDE), ...SIDE], back = [...SIDE].reverse(); void back;
    const wall = glassSheet([[-160, 48], [160, 48], ...SIDE.slice(1)], DECK, CEIL, cable), east = glassSheet([...mirror(SIDE)], DECK, CEIL, cable); part(wall, 'glasswall'); part(east, 'glasswall'); void line;
    const b = new Modern('#b5a58c'); b.sheet([...mirror(SIDE), ...SIDE, [73, -128], [-73, -128]], DECK + 0.02); part(quiet(b.mesh(M.floor)), 'hall');
    // The bow trusses that hold the cables: slender uprights inside the glass, with a rail at head and foot.
    const t = new Modern('#aeb3b1'); for (const y of [DECK, CEIL - 0.55]) { t.at(0, y, 48).block(320, 0.5, 0.45); for (const s of [-1, 1]) for (let i = 0; i + 1 < SIDE.length; i++) { const [a, c] = [SIDE[i], SIDE[i + 1]]; t.at(s * (a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2, -s * Math.atan2(c[1] - a[1], c[0] - a[0])).block(Math.hypot(c[0] - a[0], c[1] - a[1]), 0.5, 0.45); } }
    for (let x = -153; x <= 153; x += 34) t.at(x + 17 * 0, DECK, 46.6).block(0.45, CEIL - DECK, 0.9);
    // Entrances: glazed porches with flat white lids, one to each bay.
    for (let i = -4; i < 4; i++) { const x = i * 34 + 17; t.at(x, DECK, 50.2).block(15, 0.45, 5.2, 0, 3.6, 0); for (const s of [-1, 1]) t.block(0.3, 3.6, 4.4, s * 7.2, 0, 0); t.block(0.2, 3.6, 0.2, 0, 0, 2); } t.at(); lay(t, 'glasswall');
    const d = new Modern('#26343a'); for (let i = -4; i < 4; i++) d.at(i * 34 + 17, DECK, 50).block(14, 3.6, 3.9); lay(d, 'glasswall', new THREE.MeshStandardMaterial({ color: '#2b3b40', roughness: 0.12, envMapIntensity: 1.2 })).material.userData.surface = 'real';
    // Inside: the check-in islands, their counters and signs, and the blocks of rooms towards the back.
    const c = new Modern(); for (let i = -3; i < 3; i++) { const x = i * 34 + 17; c.c('#a9a294').at(x, DECK, 1).block(6.4, 1.1, 34).c('#7d5f38').block(2.6, 3.0, 33).c('#20292e').block(7.6, 0.9, 30, 0, 3.6, 0).c('#9d998f').block(8, 0.18, 34, 0, 4.5, 0); } for (const s of [-1, 1]) { c.c('#8f8472').at(s * 84, DECK, -52).block(26, 6, 14).c('#785a36').at(s * 40, DECK, -54).block(20, 5, 9).c('#8f8472').at(s * 58, DECK, -80).block(18, 6.5, 24); } c.at(); lay(c, 'hall'); }

  /* ---------- the concourses ---------- */
  { const jali = glassWall({ key: 'jali', w: 1.42, h: 3.2, line: 0.1, bar: '#aeb6b4', tone: '#26383c', clear: 1, jali: true }), b = new Modern(), base = new Modern('#a7a296');
    for (const { h, p, key } of ARMS) { const P = smooth(p, 5, true); base.run(P, [[0, 0], [0, 4.8]], true); base.run(P, [[0.35, 4.55], [0.35, 4.95], [0, 4.95]], true).run([...P].reverse(), [[-0.35, 4.55], [0, 4.55]].reverse(), true); const o = glassSheet([...P, P[0]], 4.9, h - 1.5, jali); o.castShadow = true; part(o, 'concourse');
      const eave = [[0, h - 1.55], [1.1, h - 1.45], [1.5, h - 1.05], [1.5, h - 0.45], [1.15, h - 0.08], [0.5, h]]; b.c('#cbc8be').run(P, eave, true).c('#aea796').sheet(inset(P, -0.5), h); for (const y of key === 'neck' ? [7.8, DECK] : key === 'south' ? [7.8, DECK] : [7.8]) { b.c('#bfbdb5').run(P, [[0, y - 0.18], [0.7, y - 0.14], [0.7, y + 0.06], [0, y + 0.1]], true); }
      // Seams across the roof, and low plant along its middle.
      const Q = inset(P, 1.2); if (!low) b.c('#c2bcae').run(Q, [[0, h + 0.3], [0, h]].reverse(), true).run([...inset(P, 1.5)].reverse(), [[0, h], [0, h + 0.3]], true); }
    // Over the shops where the arms meet: three long skylights, as the site plan draws them.
    for (const [z, w] of [[-150, 92], [-184, 84], [-218, 88]]) { b.c('#e6e3da').at(0, 26.8, z).block(w, 0.9, 5); } b.at(); lay(b, 'concourse'); lay(base, 'concourse', M.concrete);
    const s = new Modern(); for (const [z, w] of [[-150, 92], [-184, 84], [-218, 88]]) { s.at(0, 27.7, z); for (const q of [-1, 1]) s.quad(...(q > 0 ? [V(-w / 2 + 0.4, 0, 2.1), V(w / 2 - 0.4, 0, 2.1), V(w / 2 - 0.4, 1.3, 0), V(-w / 2 + 0.4, 1.3, 0)] : [V(w / 2 - 0.4, 0, -2.1), V(-w / 2 + 0.4, 0, -2.1), V(-w / 2 + 0.4, 1.3, 0), V(w / 2 - 0.4, 1.3, 0)])); s.face([[-2.1, 0], [2.1, 0], [0, 1.3]], 0); } s.at(); lay(s, 'skylights', darkGlass('#33524a', { side: THREE.DoubleSide })); }

  await addDetails(g, { low, M, part, lay, quiet });
  return { lifelike: true, site: SITE, north: [0, 1], declination: 21, hour: 8.6, views: VIEWS, parts: NAMES, group: g, focus: f, front: 0, frame: [-175, 0, -138, 175, 38, 137], view: [-0.62, 0.012, 1], zoom: 0.26, target: [4, 26, 84], fog: 12, minElevation: 0.02 };
}

const NAMES = [
  { key: 'canopy', kind: 'canopy', name: 'The roof', count: 1, at: [[-60, 33, 136, 60]], note: 'About 70,000 m² of roof with no expansion joint, carried out as much as 40 m beyond the columns to keep sun and monsoon off the road below.' },
  { key: 'columns', kind: 'treecolumn', name: 'The thirty columns', count: 30, at: [[-34, 24, 96, 30], [34, 24, 96, 30]], note: 'Each is about 40 m tall from its footing and opens into the ceiling. The lattice of the ceiling runs down into the shaft.' },
  { key: 'coffers', kind: 'panel', name: 'Coffered ceiling', count: 1, at: [[-17, 29, 118, 26]], note: 'Some 8,500 moulded dishes, shaped after the eye of a peacock’s feather, each with a lens of coloured glass at its back.' },
  { key: 'skylights', kind: 'skylight', name: 'Skylights', count: 30, at: [[-68, 37, 96, 26]], note: 'A ribbed cone of glass over every column lets daylight down round its head.' },
  { key: 'glasswall', kind: 'facade', name: 'Cable wall', count: 1, at: [[17, 21, 48, 28]], note: 'Glass about 15 m high, hung on steel cables in place of posts. With its fellow it is counted the longest such wall in the world.' },
  { key: 'hall', kind: 'hall', name: 'Check-in hall', count: 1, at: [[51, 17, 2, 40]], note: 'International and domestic passengers alike start here, on the fourth level.' },
  { key: 'deck', kind: 'deck', name: 'Departures road', count: 1, at: [[-90, 14.5, 84, 34]], note: 'It arrives from either side on viaducts and splits into lanes with wide kerbs, for the families who come to say goodbye.' },
  { key: 'garage', kind: 'terrace', name: 'Car park and roof garden', count: 1, at: [[-60, 8, 222, 40]], note: 'Tiers of planting hang from the car park’s open floors; on top is a garden of trees.' },
  { key: 'concourse', kind: 'concourse', name: 'Concourses', count: 4, at: [[0, 20, -290, 60], [214, 12, 78, 40]], note: 'Four arms spread in an X from the hall, which shortens the walk to the gates. The plan fitted round the old terminal while that stayed open.' },
  { key: 'bridges', kind: 'walkway', name: 'Boarding bridges', count: 1, at: [[250, 7, 60, 26]], note: 'Fixed bridges lead out from the concourses, with a moving arm at the end of each.' },
];
const VIEWS = [
  { id: 'kerb', name: 'Departures kerb', pos: [-128, 16.6, 66], target: [20, 22.5, 92], fov: 58 },
  { id: 'capital', name: 'Under a column', pos: [-13, 16, 114], target: [0, 26.5, 95], fov: 70 },
  { id: 'glass', name: 'The cable wall', pos: [-62, 17, 118], target: [8, 21, 48], fov: 58 },
  { id: 'hall', name: 'Check-in hall', pos: [-60, 16.6, 40], target: [30, 22, -30], fov: 62 },
  { id: 'land', name: 'From the elevated road', pos: [-232, 26, 330], target: [-20, 18, 100], fov: 34 },
  { id: 'gates', name: 'At the gates', pos: [262, 13, -218], target: [176, 9, -372], fov: 52 },
  { id: 'roof', name: 'Over the roof', pos: [-210, 104, 240], target: [6, 26, 10], fov: 46 },
  { id: 'air', name: 'From the air', pos: [420, 330, 330], target: [40, 0, -150], fov: 48 },
];
