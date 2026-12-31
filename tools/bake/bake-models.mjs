// Bakes what is too slow to sculpt or grow in a visitor's browser into assets/real/*.bin: Konark's
// animals and figures (from the fields in js/parts/animals.js and figures.js) and the trees of the
// temple park (grown by EZ-Tree). js/real/load.js reads them back.
//   node bake/bake-models.mjs [name ...]
// A file is a list of geometries: positions in 16 bits over their box, normals in 8, a cavity shade
// or a pair of texture coordinates, and the index.
import fs from 'node:fs';
import { openPage } from '../lib/browser.mjs';
const only = process.argv.slice(2), page = await openPage({ gl: true });
const PACK = `
  const THREE = await import('three');
  const pack = (geos) => {
    const chunks = [], head = []; let at = 0;
    const put = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (u.length % 4)) % 4, o = at; chunks.push(u, new Uint8Array(pad)); at += u.length + pad; return o; };
    for (const g of geos) {
      g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, uv = g.attributes.uv, N = p.count;
      const lo = b.min.toArray(), sz = b.max.clone().sub(b.min).toArray().map((v) => v || 1), P = new Uint16Array(N * 3), Q = c ? new Int16Array(N * 3) : new Int8Array(N * 3), qm = c ? 32767 : 127, H = { n: N, lo, sz };
      for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = Math.round((p.getComponent(i, k) - lo[k]) / sz[k] * 65535); Q[i * 3 + k] = Math.round(n.getComponent(i, k) * qm); }
      if (c) H.qw = 2; H.p = put(P); H.q = put(Q);
      if (c) { const C = new Uint8Array(N); for (let i = 0; i < N; i++) C[i] = Math.max(0, Math.min(255, Math.round(c.getX(i) * 220))); H.c = put(C); }
      if (g.attributes.pw) H.k = put(g.attributes.pw.array);
      if (uv && !c) { const U = new Int16Array(N * 2); let m = 1; for (let i = 0; i < N * 2; i++) m = Math.max(m, Math.abs(uv.array[i])); for (let i = 0; i < N * 2; i++) U[i] = Math.round(uv.array[i] / m * 32767); H.um = m; H.u = put(U); }
      const I = N < 65536 ? new Uint16Array(g.index.array) : new Uint32Array(g.index.array); H.i = put(I); H.ni = I.length; H.w = N < 65536 ? 2 : 4; head.push(H);
    }
    const j = new TextEncoder().encode(JSON.stringify(head)), J = (j.length + 3) & ~3, out = new Uint8Array(4 + J + at); new DataView(out.buffer).setUint32(0, J, true); out.fill(32, 4, 4 + J); out.set(j, 4);
    let o = 4 + J; for (const c of chunks) { out.set(c, o); o += c.length; }
    let s = ''; for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode.apply(null, out.subarray(i, i + 32768));
    return { b64: btoa(s), info: head.map((h) => [h.n, h.ni / 3, h.sz.map((v) => +v.toFixed(2))]) };
  };`;
const JOBS = {
  // Each figure at three weights: for the storeys one stands before, for the rest, and for phones.
  // Its back, which faces the wall, is left out; the mesh is thinned by meshoptimizer.
  deities: `const F = await import('/tools/bake/deities.js'), { MeshoptSimplifier: Z } = await import('/tools/node_modules/meshoptimizer/meshopt_simplifier.js'); await Z.ready;
    const thin = (g, n) => { const p = g.attributes.position, m = g.attributes.normal, ix = [], I = g.index.array; for (let i = 0; i < I.length; i += 3) if (Math.max(m.getZ(I[i]), m.getZ(I[i + 1]), m.getZ(I[i + 2])) > -0.45) ix.push(I[i], I[i + 1], I[i + 2]);
      const w = g.attributes.pw, at = new Float32Array(p.count * 7); for (let i = 0; i < p.count; i++) { at.set([m.getX(i), m.getY(i), m.getZ(i)], i * 7); for (let k = 0; k < 4; k++) at[i * 7 + 3 + k] = w.getComponent(i, k); }
      const [r] = Z.simplifyWithAttributes(new Uint32Array(ix), new Float32Array(p.array), 3, at, 7, [0.12, 0.12, 0.12, 0.1, 0.1, 0.1, 0.1], null, n * 3, 1, []);
      const map = new Map(), keep = [], idx = [...r].map((v) => { if (!map.has(v)) { map.set(v, keep.length); keep.push(v); } return map.get(v); }), o = new THREE.BufferGeometry();
      for (const [k, q] of Object.entries(g.attributes)) { const s = q.itemSize, A = new q.array.constructor(keep.length * s); keep.forEach((v, i) => { for (let c = 0; c < s; c++) A[i * s + c] = q.array[v * s + c]; }); o.setAttribute(k, new THREE.BufferAttribute(A, s, q.normalized)); } o.setIndex(idx); return o; };
    const hi = F.DEITIES.map((p) => F.deity(p, 0.026)), mid = F.DEITIES.map((p) => F.deity(p, 0.045));
    return pack([...hi.map((g, i) => thin(g, F.DEITIES[i] === 'mask' ? 5000 : 2800)), ...mid.map((g, i) => thin(g, F.DEITIES[i] === 'mask' ? 1400 : 470)), ...mid.map((g) => thin(g, 205))]);`,
  // Vijayanagara's yali at three weights, the chariot's elephant at two, and a couchant Nandi at two.
  hampi: `const F = await import('/tools/bake/hampi.js'), { MeshoptSimplifier: Z } = await import('/tools/node_modules/meshoptimizer/meshopt_simplifier.js'), { mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js'); await Z.ready;
    const thin = (g0, n, back = false) => { let g = g0.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); if (!g.index) g = mergeVertices(g); const p = g.attributes.position, m = g.attributes.normal, ix = [], I = g.index.array; for (let i = 0; i < I.length; i += 3) if (!back || Math.max(p.getZ(I[i]), p.getZ(I[i + 1]), p.getZ(I[i + 2])) > 0.0) ix.push(I[i], I[i + 1], I[i + 2]);
      const at = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) at.set([m.getX(i), m.getY(i), m.getZ(i)], i * 3); const pos = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) pos.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3);
      const [r] = Z.simplifyWithAttributes(new Uint32Array(ix), pos, 3, at, 3, [0.15, 0.15, 0.15], null, n * 3, 1, []);
      const map = new Map(), keep = [], idx = [...r].map((v) => { if (!map.has(v)) { map.set(v, keep.length); keep.push(v); } return map.get(v); }), o = new THREE.BufferGeometry();
      for (const [k, q] of Object.entries(g.attributes)) { const s = q.itemSize, A = new Float32Array(keep.length * s); keep.forEach((v, i) => { for (let c = 0; c < s; c++) A[i * s + c] = q.getComponent(v, c); }); o.setAttribute(k, new THREE.BufferAttribute(A, s)); } o.setIndex(idx); return o; };
    const y = F.yali(0.03), e = F.elephant(0.055), n = F.nandi();
    return pack([thin(y, 5200, true), thin(y, 1500, true), thin(y, 420, true), thin(e, 9000), thin(e, 1400), thin(n, 9000), thin(n, 1200)].concat((() => { const s = F.naga(0.032); return [thin(s, 16000), thin(s, 2600), thin(n, 26000)]; })()));`,
  // The seated Shiva of Nageshwar: head, body and seat, at two weights, each vertex with its paint.
  shiva: `const F = await import('/tools/bake/shiva.js'), { MeshoptSimplifier: Z } = await import('/tools/node_modules/meshoptimizer/meshopt_simplifier.js'); await Z.ready;
    const thin = (g, n) => { const p = g.attributes.position, m = g.attributes.normal, w = g.attributes.pw, at = new Float32Array(p.count * 6), pos = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { pos.set([p.getX(i), p.getY(i), p.getZ(i)], i * 3); at.set([m.getX(i), m.getY(i), m.getZ(i), w.getX(i), w.getY(i), w.getZ(i)], i * 6); }
      const [r] = Z.simplifyWithAttributes(new Uint32Array(g.index.array), pos, 3, at, 6, [0.25, 0.25, 0.25, 0.5, 0.5, 0.5], null, n * 3, 1, []);
      const map = new Map(), keep = [], idx = [...r].map((v) => { if (!map.has(v)) { map.set(v, keep.length); keep.push(v); } return map.get(v); }), o = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'color', 'pw']) { const q = g.attributes[k], s = q.itemSize, A = new q.array.constructor(keep.length * s); keep.forEach((v, i) => { for (let c = 0; c < s; c++) A[i * s + c] = q.array[v * s + c]; }); o.setAttribute(k, new THREE.BufferAttribute(A, s, q.normalized)); } o.setIndex(idx); return o; };
    const g = F.shiva(1); console.log(g.map((x) => x.index.count / 3).join()); return pack([thin(g[0], 46000), thin(g[1], 76000), thin(g[2], 36000), thin(g[0], 13000), thin(g[1], 20000), thin(g[2], 9000)]);`,
  // The Adiyogi bust and its cobra, at two weights, then the lines its mala and third eye follow on the skin.
  ...Object.fromEntries([['adiyogi', 150000, 7000], ['adiyogi-low', 42000, 1800]].map(([n, N, C]) => [n, `const F = await import('/tools/bake/adiyogi.js'), { MeshoptSimplifier: Z } = await import('/tools/node_modules/meshoptimizer/meshopt_simplifier.js'); await Z.ready;
    const thin = (g, n) => { const p = g.attributes.position, m = g.attributes.normal, c = g.attributes.color, at = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) at.set([m.getX(i), m.getY(i), m.getZ(i), c.getX(i)], i * 4);
      const [r] = Z.simplifyWithAttributes(new Uint32Array(g.index.array), new Float32Array(p.array), 3, at, 4, [0.3, 0.3, 0.3, 0.15], null, n * 3, 1, []);
      const map = new Map(), keep = [], idx = [...r].map((v) => { if (!map.has(v)) { map.set(v, keep.length); keep.push(v); } return map.get(v); }), o = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'color']) { const q = g.attributes[k], A = new Float32Array(keep.length * 3); keep.forEach((v, i) => { for (let c = 0; c < 3; c++) A[i * 3 + c] = q.array[v * 3 + c]; }); o.setAttribute(k, new THREE.BufferAttribute(A, 3)); } o.setIndex(idx); return o; };
    const a = F.adiyogi(${process.env.QUALITY || 1}); return pack([thin(a.bust, ${N}), thin(a.snake, ${C}), a.mala, a.eye]);`])),
  figures: `const F = await import('/tools/bake/figures.js'); return pack(F.FIGURES.map((p) => F.dancerGeo(p, 0.021).clone()));`,
  'figures-low': `const F = await import('/tools/bake/figures.js'); return pack(F.FIGURES.map((p) => F.dancerGeo(p, 0.046).clone()));`,
  beasts: `const A = await import('/js/parts/animals.js'), { M } = await import('/js/helpers.js');
    const { mergeVertices, mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
    const one = (o) => { o.updateMatrixWorld(true); const l = []; o.traverse((m) => { if (m.isMesh && m.geometry.attributes.color) { const g = m.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(m.matrixWorld); l.push(g); } }); return l.length > 1 ? mergeGeometries(l) : l[0]; };
    return pack([one(A.horse(M.khond)), one(A.elephant(M.khond, 1)), one(A.lion(1.3, M.khond))]);`,
  'beasts-low': `const A = await import('/js/parts/animals.js'), { M } = await import('/js/helpers.js'); const { detail } = await import('/js/detail.js'); detail.level = 'low';
    const one = (o) => { o.updateMatrixWorld(true); let g; o.traverse((m) => { if (m.isMesh && m.geometry.attributes.color) { g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); } }); return g; };
    const r = pack([one(A.horse(M.khond, { coarse: true })), one(A.elephant(M.khond, 1, { coarse: true })), one(A.lion(1.3, M.khond))]); detail.level = 'high'; return r;`,
  trees: `const { Tree, TreePreset } = await import('/tools/node_modules/@dgreenheck/ez-tree/build/ez-tree.es.js');
    const grow = (preset, seed, edit) => { const t = new Tree(); t.options.copy(JSON.parse(JSON.stringify(TreePreset[preset]))); t.options.seed = seed; edit && edit(t.options); t.generate();
      const b = t.branchesMesh.geometry, l = t.leavesMesh.geometry; b.computeBoundingBox(); l.computeBoundingBox(); const H = Math.max(b.boundingBox.max.y, l.boundingBox.max.y);
      [b, l].forEach((g) => { g.scale(1 / H, 1 / H, 1 / H); }); if (!l.attributes.normal) l.computeVertexNormals(); return [b, l]; };
    return pack([
      ...grow('Ash Medium', 11, (o) => { o.leaves.count = Math.round(o.leaves.count * 1.5); o.leaves.size *= 1.15; }),
      ...grow('Oak Medium', 5, (o) => { o.leaves.size *= 1.1; }),
      ...grow('Ash Medium', 77, (o) => { o.leaves.count = Math.round(o.leaves.count * 1.5); o.leaves.size *= 1.2; o.branch.angle[1] += 12; }),
      ...grow('Ash Medium', 23, (o) => { o.leaves.type = 'pine'; o.leaves.count = Math.round(o.leaves.count * 1.3); o.leaves.size *= 0.95; o.branch.angle[1] = 38; o.branch.angle[2] = 34; o.branch.length[0] *= 1.45; o.branch.length[1] *= 0.72; o.branch.start[1] = 0.28; o.branch.children[0] = Math.round(o.branch.children[0] * 1.6); }),
      ...grow('Bush 1', 9),
    ]);`,
};
for (const [n, code] of Object.entries(JOBS)) {
  if (only.length && !only.includes(n)) continue;
  const r = await page.run(PACK + code, {});
  fs.writeFileSync(new URL(`../../assets/real/${n}.bin`, import.meta.url), Buffer.from(r.b64, 'base64'));
  console.log(n, (r.b64.length * 0.75 / 1024).toFixed(0) + ' KB', JSON.stringify(r.info));
}
await page.close();
