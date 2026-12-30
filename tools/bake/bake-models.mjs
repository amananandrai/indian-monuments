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
      if (uv && !c) { const U = new Int16Array(N * 2); let m = 1; for (let i = 0; i < N * 2; i++) m = Math.max(m, Math.abs(uv.array[i])); for (let i = 0; i < N * 2; i++) U[i] = Math.round(uv.array[i] / m * 32767); H.um = m; H.u = put(U); }
      const I = N < 65536 ? new Uint16Array(g.index.array) : new Uint32Array(g.index.array); H.i = put(I); H.ni = I.length; H.w = N < 65536 ? 2 : 4; head.push(H);
    }
    const j = new TextEncoder().encode(JSON.stringify(head)), J = (j.length + 3) & ~3, out = new Uint8Array(4 + J + at); new DataView(out.buffer).setUint32(0, J, true); out.fill(32, 4, 4 + J); out.set(j, 4);
    let o = 4 + J; for (const c of chunks) { out.set(c, o); o += c.length; }
    let s = ''; for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode.apply(null, out.subarray(i, i + 32768));
    return { b64: btoa(s), info: head.map((h) => [h.n, h.ni / 3, h.sz.map((v) => +v.toFixed(2))]) };
  };`;
const JOBS = {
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
