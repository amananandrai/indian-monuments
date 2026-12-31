import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadBin, loadTex, GLSL_NOISE } from './load.js';
import { waterTime } from '../surface.js';
import { rng } from '../helpers.js';

// Trees with real leaves and bark, instanced: grown ones (EZ-Tree, baked) stand for neem, cashew and
// the feathery casuarina of the Odisha coast; coconut palms are built here, leaflet by leaflet.
// Beyond the park the same trees are drawn as pictures of themselves, by the thousand, so the
// horizon is a wood and not a bare plain.
const WIND = /* glsl */ `
uniform float uT;
vec3 sway(vec3 w, vec3 o, float k) { float a = uT * 1.1 + o.x * 0.13 + o.z * 0.17; w.xz += k * vec2(sin(a) + 0.4 * sin(a * 2.7 + w.y), cos(a * 0.8) * 0.6) ; return w; }`;

function leafMaterial(map, { tint = '#ffffff', through = 0.55, round = 0.65, wind = 0.05, tuft = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, color: tint, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, alphaTest: map ? 0.42 : 0, envMapIntensity: 0.85 });
  if (map) m.alphaToCoverage = true;
  m.userData.surface = 'real';
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = waterTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND}\nvarying vec3 vO; varying float vV;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  // Lit as a crown, not as loose cards: the normal leans outward from the middle of the tree.
  objectNormal = normalize(mix(objectNormal * sign(dot(objectNormal, position - vec3(0.0, 0.5, 0.0)) + 1e-4), normalize(position - vec3(0.0, 0.45, 0.0)), ${round.toFixed(2)}));`)
      .replace('#include <project_vertex>', `
  vec4 mvPosition = vec4(transformed, 1.0); vO = position;
  #ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition; vec3 oo = instanceMatrix[3].xyz;
  #else
  vec3 oo = vec3(0.0);
  #endif
  vV = fract(sin(dot(oo, vec3(12.98, 78.2, 37.7))) * 43758.5);
  mvPosition.xyz = sway(mvPosition.xyz, oo + position * 3.0, ${wind.toFixed(3)} * position.y);
  mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL_NOISE}\nvarying vec3 vO; varying float vV;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  #ifdef USE_MAP
  // Keep a crown as full far off as it is close by: coverage thins as the picture is shrunk.
  { vec2 tz = vec2(textureSize(map, 0)); vec2 ddx = dFdx(vMapUv * tz), ddy = dFdy(vMapUv * tz); float lv = max(0.0, 0.5 * log2(max(dot(ddx, ddx), dot(ddy, ddy)))); diffuseColor.a *= 1.0 + lv * 0.28; }
  #endif
  float cl = rN(vO * 9.0 + vV * 40.0);
  diffuseColor.rgb *= mix(vec3(0.72, 0.78, 0.62), vec3(1.2, 1.12, 0.85), cl * 0.6 + vV * 0.4);
  diffuseColor.rgb *= 0.55 + 0.45 * smoothstep(0.05, 0.42, length(vO.xz) + max(0.0, vO.y - 0.62) * 0.9);`)
      // Sunlight through the leaves, seen from their shaded side.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.directSpecular *= 0.08; reflectedLight.indirectSpecular *= 0.25;
  #if NUM_DIR_LIGHTS > 0
  { vec3 Ld = directionalLights[0].direction; float bk = pow(max(0.0, dot(normalize(vViewPosition), -Ld)), 2.0) * 0.8 + 0.25 * max(0.0, dot(-normal, Ld));
    float shd = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) * 4.0 + 0.35, 0.0, 1.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.15, 0.45) * directionalLights[0].color * bk * ${through.toFixed(2)} * 0.13 * shd; }
  #endif`);
  };
  m.customProgramCacheKey = () => `leaf${!!map}${through}${round}${wind}`;
  return m;
}
// Shadows with the leaves' own outline.
const depthFor = (map) => { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.35, side: THREE.DoubleSide }); return d; };

let kit = null;
export async function plantKit({ low = false, lift = 1 } = {}) {
  if (kit) return kit;
  const [T, ash, oak, pine, bark, barkN] = await Promise.all([loadBin('trees'), loadTex('leaf-ash.webp', { colour: true }), loadTex('leaf-oak.webp', { colour: true }), loadTex('leaf-pine.webp', { colour: true }), loadTex('bark.webp', { colour: true }), loadTex('bark-n.webp')]);
  const barkM = (c) => { const m = new THREE.MeshStandardMaterial({ map: bark, normalMap: barkN, color: c, roughness: 0.95 }); m.userData.surface = 'real'; return m; };
  const palmLeaf = leafMaterial(null, { tint: '#56692f', through: 0.7, round: 0.3, wind: 0.05 });
  const [trunk, fronds] = palmGeo();
  const kinds = {
    neem: { bark: T[0], leaf: T[1], bm: barkM('#a99a86'), lm: leafMaterial(ash, { tint: '#aebd80' }), map: ash },
    cashew: { bark: T[2], leaf: T[3], bm: barkM('#a08e78'), lm: leafMaterial(oak, { tint: '#8fa572' }), map: oak },
    neem2: { bark: T[4], leaf: T[5], bm: barkM('#a99a86'), lm: leafMaterial(ash, { tint: '#a8bd80' }), map: ash },
    casuarina: { bark: T[6], leaf: T[7], bm: barkM('#8d7c6b'), lm: leafMaterial(pine, { tint: '#8c9678', through: 0.35 }), map: pine },
    shrub: { bark: T[8], leaf: T[9], bm: barkM('#8d7c6b'), lm: leafMaterial(ash, { tint: '#a9bd7c', wind: 0.02 }), map: ash },
    cypress: { bark: T[8], leaf: cypressGeo(), bm: barkM('#8d7c6b'), lm: leafMaterial(pine, { tint: '#6f8453', through: 0.2, wind: 0.02 }), map: pine },
    palm: { bark: trunk, leaf: fronds, bm: barkM('#b5a690'), lm: palmLeaf, map: null },
  };
  for (const k of Object.values(kinds)) if (lift !== 1) k.lm.color.multiplyScalar(lift);
  for (const k of Object.values(kinds)) k.dm = k.map ? depthFor(k.map) : null;
  // Phones draw a little under half of each crown's leaf cards, each larger.
  if (low) for (const k of Object.values(kinds)) if (k.map) k.leaf = thinned(k.leaf, 0.42, 1.45);
  return (kit = kinds);
}

// A cypress of unit height: a close flame of sprays, all rising.
function cypressGeo(n = 520) {
  const R = rng(8), P = [], U = [], I = [];
  for (let k = 0; k < n; k++) {
    const h = 0.03 + 0.93 * Math.pow(k / n, 0.92), r = 0.085 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + h * 0.93)), 0.75) * (0.55 + 0.5 * R()), a = k * 2.39996, s = 0.075 * (0.8 + 0.5 * R()) * (1.12 - h * 0.6), x = Math.cos(a) * r, z = Math.sin(a) * r, t = a + 1.57 + (R() - 0.5) * 1.2, w = s * 0.62, lean = 0.22 * s, b = P.length / 3;
    for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x + Math.cos(t) * w * i + Math.cos(a) * lean * j, h - s * 0.6 + s * 1.7 * j, z + Math.sin(t) * w * i + Math.sin(a) * lean * j); U.push(i * 0.5 + 0.5, j); }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const top = P.reduce((m, v, i) => (i % 3 === 1 ? Math.max(m, v) : m), 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.map((v, i) => (i % 3 === 1 ? Math.max(0, v / top) : v)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Every so many leaf cards (four corners, two triangles each), grown about their middles.
function thinned(g, share, grow) {
  const p = g.attributes.position, I = [], ix = g.index.array, seen = new Set();
  for (let q = 0; q < p.count / 4; q++) {
    if (((q * 0.618) % 1) >= share) continue;
    seen.add(q);
    const c = [0, 1, 2].map((k) => [0, 1, 2, 3].reduce((s, j) => s + p.getComponent(q * 4 + j, k), 0) / 4);
    for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) p.setComponent(q * 4 + j, k, c[k] + (p.getComponent(q * 4 + j, k) - c[k]) * grow);
  }
  for (let t = 0; t < ix.length; t += 3) if (seen.has(Math.floor(ix[t] / 4))) I.push(ix[t], ix[t + 1], ix[t + 2]);
  g.setIndex(I);
  return g;
}

// A coconut palm of unit height: a leaning, ringed trunk; some twenty-four fronds, the young ones upright,
// the old ones hanging, each with ninety leaflets that fold and droop; the nuts.
function palmGeo() {
  const R = rng(4), curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.035, 0.3, 0.01], [0.075, 0.62, 0.015], [0.085, 0.93, 0]].map((p) => new THREE.Vector3(...p)));
  const S = 70, N = 9, pos = [], uv = [], idx = [];
  for (let i = 0; i <= S; i++) { const t = i / S, c = curve.getPoint(t), r = (0.0165 - 0.006 * t + 0.012 * Math.exp(-t * 22)) * (1 + 0.07 * ((i % 2) - 0.5)); for (let k = 0; k <= N; k++) { const a = k / N * Math.PI * 2; pos.push(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r); uv.push(k / N, t * 9); } }
  for (let i = 0; i < S; i++) for (let k = 0; k < N; k++) { const a = i * (N + 1) + k, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const trunk = new THREE.BufferGeometry(); trunk.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); trunk.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); trunk.setIndex(idx); trunk.computeVertexNormals();
  const P = [], I = [], top = curve.getPoint(1), up = new THREE.Vector3(0, 1, 0), F = 25;
  const strip = (pts, w, side) => { const b = P.length / 3; pts.forEach((p, i) => { const q = w * [0.5, 1, 0.8, 0.06][i]; P.push(p.x - side.x * q, p.y - side.y * q, p.z - side.z * q, p.x + side.x * q, p.y + side.y * q, p.z + side.z * q); }); for (let i = 0; i + 1 < pts.length; i++) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  for (let f = 0; f < F; f++) {
    const age = f / F, a = f * 2.39996 + R() * 0.2, out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), across = new THREE.Vector3(-out.z, 0, out.x), len = 0.33 + 0.07 * R() - 0.08 * Math.max(0, 0.25 - age), e0 = 1.35 - age * 1.55, bend = 1.1 + age * 0.75;
    const at = [top.clone()], n = 24; let p = top.clone();
    for (let i = 1; i <= n; i++) { const t = i / n, e = e0 - bend * t * t * 0.95 - 0.12 * t; p = p.clone().addScaledVector(out, Math.cos(e) * len / n).addScaledVector(up, Math.sin(e) * len / n); at.push(p); }
    for (let i = 0; i + 4 <= n; i += 4) { const q = [0, 1, 2, 4].map((j) => at[i + j]); strip(q, 0.0022 * (1 - i / n) + 0.0007, across); }
    for (let j = 0; j < 46; j++) {
      const t = 0.14 + 0.86 * (j / 46), x = t * n, i = Math.min(n - 1, Math.floor(x)), c = at[i].clone().lerp(at[i + 1], x - i), dir = at[i + 1].clone().sub(at[i]).normalize();
      const L = len * (0.27 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.16)) + 0.045) * (0.9 + 0.2 * R());
      for (const s of [-1, 1]) {
        const d0 = across.clone().multiplyScalar(s).addScaledVector(dir, 0.75 + 0.5 * t).normalize(), hang = 0.35 + age * 1.0 + R() * 0.25, pts = [0, 0.33, 0.67, 1].map((u) => c.clone().addScaledVector(d0, L * u * (1 - 0.18 * hang * u)).addScaledVector(up, L * (0.14 * u - hang * 0.62 * u * u)));
        strip(pts, 0.0031 * (1.1 - 0.4 * t), dir.clone().addScaledVector(up, 0.5 * s * 0).normalize());
      }
    }
  }
  const nut = new THREE.IcosahedronGeometry(0.0125, 1); nut.deleteAttribute('uv');
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); leaf.setIndex(I); leaf.computeVertexNormals();
  const nuts = []; for (let k = 0; k < 8; k++) { const a = k * 2.4; nuts.push(nut.clone().translate(top.x + Math.cos(a) * 0.02, top.y - 0.02 - (k % 3) * 0.008, top.z + Math.sin(a) * 0.02)); }
  const all = mergeGeometries([leaf.toNonIndexed(), ...nuts]);
  for (const g of [trunk, all]) g.scale(0.8, 0.8, 0.8); // the crown stands above the trunk: a unit high in all
  return [trunk, all];
}

// Plant a kind at [x, z, height] places.
export function plant(kit, kind, places, { seed = 1 } = {}) {
  const K = kit[kind], g = new THREE.Group(), R = rng(seed * 31 + 7), o = new THREE.Object3D();
  const mats = places.map(([x, z, h, y = 0]) => { o.position.set(x, y - 0.05, z); o.rotation.set((R() - 0.5) * 0.05, R() * 6.28, (R() - 0.5) * 0.05); const w = 0.92 + R() * 0.2; o.scale.set(h * w, h, h * w); o.updateMatrix(); return o.matrix.clone(); });
  for (const [geo, m, leaf] of [[K.bark, K.bm, false], [K.leaf, K.lm, true]]) {
    const im = new THREE.InstancedMesh(geo, m, mats.length);
    mats.forEach((M, i) => im.setMatrixAt(i, M));
    im.castShadow = im.receiveShadow = true; im.userData.dressing = true; im.frustumCulled = false;
    if (leaf) { im.userData.noAO = true; if (K.dm) im.customDepthMaterial = K.dm; }
    g.add(im);
  }
  return g;
}

// The far woods: pictures of the trees, each turned to the viewer, lit by the same sun.
export function farWoods(renderer, kit, places, tones = {}) {
  const names = ['neem', 'cashew', 'palm', 'casuarina'], W = 512, rt = new THREE.WebGLRenderTarget(W * 4, W, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.55, 0.55, 1.07, -0.03, 0.1, 10); cam.position.set(0, 0, 5);
  const was = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), tm = renderer.toneMapping, sh = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false; renderer.setClearColor('#4b5a35', 0); renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt); renderer.clear();
  names.forEach((n, i) => {
    const K = kit[n], g = new THREE.Group();
    // Each clump lit from above and dark within, so the picture has a crown's depth.
    const pic = (map, c, leaf) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { m: { value: map }, c: { value: c } }, vertexShader: 'varying vec2 u; varying vec3 o; varying vec3 n; void main() { u = uv; o = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D m; uniform vec3 c; varying vec2 u; varying vec3 o; varying vec3 n; ${GLSL_NOISE}
        void main() { vec4 t = ${map ? 'texture2D(m, u)' : 'vec4(1.0)'}; if (t.a < 0.45) discard; float k = 1.0; ${leaf ? 'k = (0.3 + 0.7 * smoothstep(0.03, 0.4, length(o.xz) + max(0.0, o.y - 0.6))) * mix(0.35, 1.45, smoothstep(0.32, 0.68, rN(o * 13.0) * 0.6 + rN(o * 31.0) * 0.4)) * mix(0.55, 1.15, smoothstep(0.25, 0.95, o.y + 0.25 * normalize(n).y));' : 'k = 0.8 + 0.3 * n.x;'} gl_FragColor = vec4(t.rgb * c * k, 1.0); }` });
    g.add(new THREE.Mesh(K.bark, pic(K.bm.map, K.bm.color, false)), new THREE.Mesh(K.leaf, pic(K.map, K.lm.color, true)));
    if (n === 'palm') g.position.x = -0.05;
    sc.clear(); sc.add(g); renderer.autoClear = false;
    rt.viewport.set(W * i, 0, W, W); renderer.setRenderTarget(rt); renderer.render(sc, cam);
  });
  renderer.autoClear = true; renderer.setRenderTarget(was); renderer.setClearColor(cc, ca); renderer.toneMapping = tm; renderer.shadowMap.needsUpdate = sh;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, alphaTest: 0.4, envMapIntensity: 0.8, side: THREE.DoubleSide }); m.alphaToCoverage = true; m.userData.surface = 'real';
  m.onBeforeCompile = (s) => {
    s.uniforms.tT = { value: rt.texture };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 at4; attribute vec2 kd; varying vec2 vU; varying float vK; varying float vS;')
      .replace('#include <beginnormal_vertex>', `vec3 rt = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), fw = normalize(cross(rt, vec3(0, 1, 0)));
  vec3 objectNormal = normalize(rt * position.x * 1.6 + vec3(0, 1, 0) * (position.y - 0.35) * 1.1 + fw * 0.55);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = at4.xyz + (rt * position.x * (kd.y > 0.5 ? 1.0 : -1.0) + vec3(0, 1, 0) * (position.y - 0.01)) * at4.w; vU = vec2(position.x / 1.1 + 0.5, (position.y + 0.03) / 1.1); vK = kd.x; vS = kd.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tT; varying vec2 vU; varying float vK; varying float vS;')
      .replace('#include <map_fragment>', 'vec4 tc = texture2D(tT, vec2((vK + clamp(vU.x, 0.004, 0.996)) / 4.0, vU.y)); diffuseColor = vec4(tc.rgb / max(tc.a, 0.3) * (0.62 + 0.45 * vS) * mix(vec3(0.95, 0.9, 0.8), vec3(1.08, 1.0, 0.72), fract(vS * 7.0)) * mix(0.5, 1.05, smoothstep(0.05, 0.6, vU.y)), tc.a);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); ')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.2;');
  };
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1.1, 1.1).translate(0, 0.52, 0), R = rng(12);
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('normal', q.attributes.normal); g.setAttribute('uv', q.attributes.uv);
  const a = new Float32Array(places.length * 4), k = new Float32Array(places.length * 2);
  places.forEach(([x, z, h, kind, y = 0], i) => { a.set([x, y, z, h], i * 4); k.set([names.indexOf(kind), R()], i * 2); });
  g.setAttribute('at4', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('kd', new THREE.InstancedBufferAttribute(k, 2)); g.instanceCount = places.length;
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = false; o.castShadow = false; o.userData.dressing = o.userData.noAO = true;
  return o;
}
