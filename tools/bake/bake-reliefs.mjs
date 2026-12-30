// Draws the depth of every carved tile (reliefs.js) and of the wheel, as raw floats, into the folder
// given; tools/bake/reliefs.py turns those into the maps the site loads.
//   node bake/bake-reliefs.mjs <outdir> && python3 bake/reliefs.py <outdir>
import fs from 'node:fs';
import { openPage } from '../lib/browser.mjs';
const out = process.argv[2], mod = process.argv[3] || '/tools/bake/reliefs.js';
fs.mkdirSync(out, { recursive: true });
const page = await openPage({ gl: true });
const names = await page.run(`return Object.keys((await import(args.mod)).TILES);`, { mod });
for (const n of [...names, ...(process.argv[3] ? [] : ['wheel'])]) {
  const b64 = await page.run(`
    const THREE = await import('three'), R = await import(args.mod);
    const wheel = args.n === 'wheel', W = 2048, H = wheel ? 2048 : 1024;
    const scene = new THREE.Scene(), g = new THREE.Group();
    (wheel ? R.wheel() : R.TILES[args.n]()).forEach((o) => g.add(o));
    if (wheel) scene.add(g); else for (const dx of [-2, 0, 2]) { const c = g.clone(); c.position.x = dx; scene.add(c); }
    scene.overrideMaterial = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
      vertexShader: 'varying float vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vZ = w.z; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying float vZ; void main(){ gl_FragColor = vec4(vZ, 0.0, 0.0, 1.0); }' });
    const cam = wheel ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 4) : new THREE.OrthographicCamera(0, 2, 1, 0, 0, 4);
    cam.position.z = 2;
    const r = window.__r || (window.__r = new THREE.WebGLRenderer());
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat });
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, cam);
    const px = new Float32Array(W * H * 4), o = new Float32Array(W * H);
    r.readRenderTargetPixels(rt, 0, 0, W, H, px);
    for (let i = 0; i < o.length; i++) o[i] = Math.max(0, px[i * 4]);
    rt.dispose(); r.setRenderTarget(null);
    const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return btoa(s);`, { n, mod });
  fs.writeFileSync(`${out}/${n}.f32`, Buffer.from(b64, 'base64'));
  console.log(n);
}
fs.writeFileSync(`${out}/names.json`, JSON.stringify(names));
await page.close();
