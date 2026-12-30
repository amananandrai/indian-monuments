import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { nightState, V } from './helpers.js';
import { attachSurface, surface, waterTime, landColor, reflection, groundShade, SHADE_SPAN } from './surface.js';
import { blendIntoLand, siteLand } from './landscape.js';
import { separateCoplanar, separateMerged } from './coplanar.js';
import { frameBox } from './framing.js';
import { batchStatic } from './batch.js';
import { upgradeTrees, scatterGround } from './parts/realism.js';
import { naturalize } from './naturalize.js';
import { loadPhotoTextures } from './textures.js';
import { MONUMENTS } from './data.js';
import { createMap } from './map.js';
import { detail, chooseDetail } from './detail.js';
import { resetParts, collectParts } from './anatomy.js';
import { HOME_FOV, viewsFor, resolveView, flight } from './views.js';
import { createAnatomy } from './anatomy-ui.js';
import { createSky, sunlight } from './real/sky.js';

// Full models on desktops and laptops, lighter ones on phones (js/detail.js).
detail.level = chooseDetail();

/* ---------- scene ---------- */
const stage = document.getElementById('stage');
const canvas = document.getElementById('scene');
const statusEl = document.getElementById('status');
const statusText = document.getElementById('status-text'), progressEl = document.getElementById('progress'), progressBar = document.getElementById('progress-bar');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  // No multisampling on the canvas: the scene is drawn into the composer's own render target, so the
  // canvas only ever receives the finished image, a single full-screen quad.
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
} catch (e) {
  showStatus('Your browser could not start WebGL, which this page needs to draw the 3D models.');
  throw e;
}
// Ambient occlusion is skipped on phone-sized screens, where it costs too much.
const fancy = !matchMedia('(max-width: 760px)').matches;
// Sharpness: up to two device pixels per CSS pixel. Desktops used to stop at 1.5, to leave room for
// ambient occlusion; now they start at 2 and paceQuality() steps down if the frames come too slowly.
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// (Since the shadow box began to follow the view, see fitShadow(): the map is redrawn when the
// view moves to another step of zoom or another place, still not every frame.)
// The shadows are drawn once per monument, not every frame: the sun and the shadow box are fixed to
// the monument and nothing in the scene moves, so orbiting the camera never changes them.
// setEnvironment() asks for a new shadow map when a monument is shown.
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.AgXToneMapping;
loadPhotoTextures(renderer, { maps: !detail.low });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(HOME_FOV, 1, 0.5, 20000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.6;
controls.maxPolarAngle = Math.PI / 2 - 0.01;

// Where the sun stands, seen from the monument: the sun light and the sun in the sky share it.
// A monument may return its own (sun: [x, y, z], from its latitude and its best-known photograph's
// light); otherwise this one. SUN_DIR is shared with the sky's shader, so the sun in the sky follows.
const DEFAULT_SUN = V(-0.55, 0.85, 0.45).normalize();
const SUN_DIR = DEFAULT_SUN.clone();

// The sky: --sky-top fading to --sky-horizon, a haze band and a low line of distant hills on the
// skyline, the sun, and clouds by day; stars by night. Clouds drift unless the visitor has asked
// for reduced motion, when they stay where they are.
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: {
    top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, land: { value: new THREE.Color() },
    sunDir: { value: SUN_DIR }, night: { value: 0 }, time: { value: 0 }, pano: { value: null }, sunCol: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: /* glsl */ `
    uniform vec3 top, horizon, land, sunDir;
    uniform float night, time; uniform sampler2D pano; uniform vec3 sunCol;
    varying vec3 vDir;
    float kHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float kNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(kHash(i), kHash(i + vec2(1, 0)), f.x), mix(kHash(i + vec2(0, 1)), kHash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      vec3 dir = normalize(vDir);
      if (night < 0.5) {
        // By day, the panorama of js/real/sky.js, and the disc of the sun over it.
        vec2 q = vec2(atan(dir.z, dir.x) * 0.15915494 + 0.5, asin(clamp(dir.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        vec3 c = textureLod(pano, q, 0.0).rgb;
        float cl = smoothstep(0.99994, 0.99999, dot(dir, sunDir));
        gl_FragColor = vec4(c + sunCol * cl * 60.0 * smoothstep(12.0, 4.0, dot(c, vec3(0.333)) * 0.0 + 4.0), 1.0);
        return;
      }
      float h = dir.y, day = 1.0 - night;
      vec3 col = mix(horizon, top, pow(clamp(h, 0.0, 1.0), 0.55));
      col = mix(col, horizon * mix(vec3(1.06, 1.02, 0.95), vec3(1.0), night), (1.0 - smoothstep(0.0, 0.2, h)) * 0.6);
      float sd = max(dot(dir, sunDir), 0.0);
      col += day * (vec3(1.0, 0.93, 0.78) * pow(sd, 1500.0) * 2.0 + vec3(1.0, 0.9, 0.7) * pow(sd, 12.0) * 0.12);
      // Clouds on a plane overhead, thinning out towards the horizon.
      vec2 cuv = dir.xz / (h + 0.12);
      float n = kNoise(cuv * 1.6 + vec2(time * 0.01, 0.0)) * 0.6 + kNoise(cuv * 4.1 - vec2(0.0, time * 0.006)) * 0.4;
      col = mix(col, mix(vec3(1.0), horizon, 0.25), smoothstep(0.5, 0.75, n) * smoothstep(0.03, 0.25, h) * 0.7 * day);
      // Stars: one in a few hundred cells of a fine grid on the sky, round and fading near the horizon.
      vec3 sc = dir * 400.0, sf = fract(sc) - 0.5;
      float star = step(0.996, fract(sin(dot(floor(sc), vec3(12.9898, 78.233, 37.719))) * 43758.5453));
      col += vec3(0.9, 0.92, 1.0) * star * smoothstep(0.35, 0.1, length(sf)) * smoothstep(0.08, 0.3, h) * night * 0.9;
      // Distant hills: a soft ridge a degree or so above the horizon, all the way round.
      vec2 az = normalize(dir.xz + vec2(1e-5));
      float ridge = 0.006 + 0.024 * (kNoise(az * 3.0 + 7.0) * 0.65 + kNoise(az * 9.0 + 2.0) * 0.35);
      vec3 hills = mix(horizon, land, 0.38);
      col = mix(col, hills, 1.0 - smoothstep(ridge - 0.002, ridge, h));
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skyMat);
sky.renderOrder = -1;
sky.frustumCulled = false;
scene.add(sky);

const groundMat = surface(attachSurface(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.5 })), 'ground');
const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 96), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
// The ground sits behind everything in depth, so river sheets and lawns a few centimetres above it
// always win, even kilometres away where the depth buffer is coarse: the offset is in steps of the
// depth buffer, so it holds at any distance (4 steps were too few for a sea seen 5 km off).
groundMat.polygonOffset = true;
groundMat.polygonOffsetFactor = 2;
groundMat.polygonOffsetUnits = 32;
scene.add(ground);

// Aerial perspective: haze that thickens with distance (exponential squared), in the sky's colour
// at the horizon, so the monument stays clear while distant hills and skylines fade into the sky.
scene.fog = new THREE.FogExp2(0xffffff, 0.001);
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
scene.add(hemiLight);
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
// Desktops at full detail get a shadow map four times the size: crisp shadows under cornices,
// brackets and carved edges. It is drawn once per monument, so the size costs memory, not frames.
const hd = fancy && !detail.low;
const shadowSize = hd ? Math.min(4096, renderer.capabilities.maxTextureSize) : 2048;
sun.shadow.mapSize.set(shadowSize, shadowSize);
scene.add(sun, sun.target);
const flood = new THREE.DirectionalLight(0xffb36b, 0);
scene.add(flood, flood.target);

// An environment map rendered from the same sky and ground, so gold, bronze and polished
// marble reflect their surroundings; it also supplies soft ambient light.
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envGroundMat = new THREE.MeshBasicMaterial();
envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
const envGround = new THREE.Mesh(new THREE.CircleGeometry(10, 32), envGroundMat);
envGround.rotation.x = -Math.PI / 2;
envGround.position.y = -0.4;
envScene.add(envGround);
let envRT = null, panoRT = null;
function updateEnvironment() {
  if (envRT) envRT.dispose();
  envRT = panoRT && !isDark() ? pmrem.fromEquirectangular(panoRT.texture) : pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
}

// Post-processing: ambient occlusion in corners and under eaves, and a glow for lights at night.
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: fancy && !detail.low ? 4 : 0 }));
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, 1, 1);
gtao.enabled = fancy;
composer.addPass(gtao);
gtao.blendIntensity = 0.9;
// Leaves and grass are cut from cards the occlusion pass would see whole: it leaves them out.
{ const hide = gtao.overrideVisibility.bind(gtao); gtao.overrideVisibility = () => { hide(); scene.traverse((o) => { if (o.userData.noAO && o.visible) { gtao._visibilityCache.set(o, true); o.visible = false; } }); }; }
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.5, 0.9);
bloom.enabled = false;
composer.addPass(bloom);
// Antialiasing on desktops at full detail: SMAA smooths the stair-stepped edges of railings,
// spires and cornices. The scene is drawn into the composer's own target, which is not
// multisampled, so without this pass there is no antialiasing at all.
const smaa = new SMAAPass(1, 1);
smaa.enabled = false; // the composer's own target is multisampled
composer.addPass(smaa);
composer.addPass(new OutputPass());
// The last touch, after tone mapping: a photograph's contrast and depth of colour, and a little
// falling off of light towards the corners.
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, warm: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float warm; varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.34);
      c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.42);
      c *= mix(vec3(1.0), vec3(1.03, 1.0, 0.955), warm);
      vec2 q = vUv - 0.5; c *= 1.0 - 0.2 * pow(dot(q, q) * 2.0, 1.5);
      gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
    }`,
});
composer.addPass(grade);

// The open land: the theme's colour, or, where a monument's site is green or shaped terrain, that
// colour (siteLand in js/landscape.js), so a meadow or a forested hill does not end on a sandy
// plain. At night the site's colour darkens as the theme's own land does. The ground disc, the
// fade at the edges of lawns and pavements, the land band under the sky and the environment's
// ground all take it.
const DAY_GROUND = new THREE.Color('#b7a684'), themeGround = new THREE.Color(), land = new THREE.Color();
let siteGround = null;
function paintLand() {
  land.copy(themeGround);
  if (siteGround) land.setRGB(siteGround.r * themeGround.r / DAY_GROUND.r, siteGround.g * themeGround.g / DAY_GROUND.g, siteGround.b * themeGround.b / DAY_GROUND.b);
  skyMat.uniforms.land.value.copy(land);
  groundMat.color.copy(land);
  landColor.value.copy(land);
  envGroundMat.color.copy(land).multiplyScalar(0.8);
}

const isDark = () => document.documentElement.dataset.theme === 'dark';
// The hour. By day the sun stands where it does at the monument's latitude at that hour (solar time,
// in the cool season, unless the builder names the sun's declination: 23 in June), and everything follows from it: the sky, the colour of the light, the length of the
// shadows, the exposure. After seven in the evening it is night.
const clock = { hour: 15.5, lat: 22, north: [0, -1], decl: -11, cover: 0.44, seed: [0.2, 0.6] };
const skyMaker = createSky(renderer, { low: detail.low });
const DUSK = 18, DAWN = 6;
function sunAt(hour, lat, [nx, nz], out = new THREE.Vector3(), decl = -11) {
  const d = decl * Math.PI / 180, f = lat * Math.PI / 180, H = (hour - 12) * 15 * Math.PI / 180;
  const E = -Math.cos(d) * Math.sin(H), N = Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(H), U = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  return out.set(N * nx - E * nz, Math.max(U, 0.035), N * nz + E * nx).normalize();
}
let skyTimer = 0;
function applySun({ full = true } = {}) {
  const night = clock.hour > DUSK || clock.hour < DAWN;
  if (night !== isDark()) document.documentElement.dataset.theme = night ? 'dark' : 'light';
  if (night) { applyTheme(); shadowFit.extent = 0; fitShadow(); return; }
  sunAt(clock.hour, clock.lat, clock.north, SUN_DIR, clock.decl);
  skyMaker.set({ sun: SUN_DIR, land, cover: clock.cover, seed: clock.seed, haze: 1.15 });
  panoRT = skyMaker.quick();
  skyMat.uniforms.pano.value = panoRT.texture;
  applyTheme();
  shadowFit.extent = 0;
  fitShadow();
  clearTimeout(skyTimer);
  if (full) skyTimer = setTimeout(() => skyMaker.begin(), 60);
}
function applyTheme() {
  const cs = getComputedStyle(document.documentElement);
  const col = (n) => new THREE.Color(cs.getPropertyValue(n).trim() || '#888');
  const night = isDark();
  skyMat.uniforms.night.value = night ? 1 : 0;
  themeGround.copy(night ? col('--ground') : DAY_GROUND);
  paintLand();
  nightState.on = night;
  nightState.objects.forEach((o) => { o.visible = night; });
  // Lamps and lanterns shown or hidden: their shadows change with them.
  renderer.shadowMap.needsUpdate = true;
  if (night) {
    skyMat.uniforms.top.value.copy(col('--sky-top'));
    skyMat.uniforms.horizon.value.copy(col('--sky-horizon'));
    scene.fog.color.copy(col('--sky-horizon'));
    hemiLight.color.set('#8796c8'); hemiLight.groundColor.set('#2a2630'); hemiLight.intensity = 0.3;
    sun.color.set('#a9b8ff'); sun.intensity = 0.7;
    flood.intensity = 1.6;
    renderer.toneMappingExposure = 1.25;
    Object.assign(bloom, { enabled: true, strength: 0.7, radius: 0.5, threshold: 0.9 });
    grade.uniforms.warm.value = 0;
  } else {
    const c = sunlight(SUN_DIR, 1.15), up = SUN_DIR.y;
    sun.color.copy(c); sun.intensity = 22;
    skyMat.uniforms.sunCol.value.copy(c);
    hemiLight.intensity = 0; flood.intensity = 0;
    // The haze takes the colour of the sky near the horizon.
    const px = new Uint16Array(4 * 512), f = scene.fog.color.setRGB(0, 0, 0);
    if (panoRT) { renderer.readRenderTargetPixels(panoRT, 0, 131, 512, 1, px); for (let i = 0; i < 512; i++) { f.r += THREE.DataUtils.fromHalfFloat(px[i * 4]) / 512; f.g += THREE.DataUtils.fromHalfFloat(px[i * 4 + 1]) / 512; f.b += THREE.DataUtils.fromHalfFloat(px[i * 4 + 2]) / 512; } f.multiplyScalar(0.9); }
    // Exposed for the sunlit stone, as a camera would be: longer as the light goes.
    const lit = 22 * (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) * (0.35 + 0.65 * Math.min(1, up * 1.6)) + 2.4;
    renderer.toneMappingExposure = 6.1 / lit;
    Object.assign(bloom, { enabled: hd, strength: 0.09, radius: 0.7, threshold: 6 / (6.1 / lit) * 0.2 });
    grade.uniforms.warm.value = 1 - Math.min(1, up * 1.4);
  }
  updateEnvironment();
}

/* ---------- status and loading progress ---------- */
// The notice over the scene: a line of text and, while a monument loads, a progress bar under it.
// (Function declarations, so the WebGL check at the top of the file can call showStatus.)
function showStatus(text, withBar = false) {
  statusText.textContent = text;
  progressEl.classList.remove('is-waiting');
  progressEl.hidden = !withBar;
  if (!withBar) progressEl.removeAttribute('aria-valuenow');
  statusEl.hidden = false;
}
// Move the bar to fraction p over ms milliseconds (0: at once). A monument is built in a few long
// steps that hold the page's main thread, so the bar is sent towards the end of each step as the
// step starts: the browser carries a transform's transition on without the main thread, and the
// bar keeps moving while the model is built.
function setProgress(p, ms = 0) {
  progressBar.style.transitionDuration = `${ms}ms`;
  // Read the layout, so a bar set back to zero starts from zero and does not slide backwards.
  if (!ms) void progressBar.offsetWidth;
  progressBar.style.transform = `scaleX(${p})`;
  // Reading the style back starts the transition now, not at the next frame, which a long step may delay.
  void getComputedStyle(progressBar).transform;
  progressEl.setAttribute('aria-valuenow', String(Math.round(p * 100)));
}
// Let the browser paint (the notice, the bar's new target) before the next long step. The timer
// covers a tab in the background, where animation frames do not run.
const paintNow = () => new Promise((done) => {
  const t = setTimeout(done, 80);
  requestAnimationFrame(() => { clearTimeout(t); setTimeout(done, 0); });
});

// A monument's own hour, latitude and north. Where a builder gives no north, it is set so that the
// afternoon sun falls as the builder asked (r.sun).
function setClock(m, r) {
  clock.lat = m.lat;
  clock.decl = r.declination ?? -11;
  clock.seed = [Math.abs(m.lng * 7.31) % 1, Math.abs(m.lat * 3.77) % 1];
  if (r.north) clock.north = r.north;
  else { const s = r.sun ? V(...r.sun).normalize() : DEFAULT_SUN, w = sunAt(15.5, m.lat, [0, -1]), a = Math.atan2(s.x, s.z) - Math.atan2(w.x, w.z); clock.north = [-Math.sin(a), -Math.cos(a)]; }
  if (!clock.chosen) clock.hour = r.hour || 15.5;
  ground.visible = !r.lifelike;
  applySun();
}

/* ---------- framing & switching ---------- */
const built = new Map();
let current = -1, home = null, tween = null;

// A monument is built the first time it is opened: its module is fetched, the model built and
// finished (fuller trees, natural colour, depth offsets, the land round it), then kept. The promise
// is kept too, so asking twice while it loads builds it once.
const loading = new Map(), progress = new Map();
// The steps of a first open: the share of the bar each ends at, and about how long it takes (the
// bar's travel time; a step that ends sooner hands the bar on from wherever it has reached).
// The last step is the first frame: the model's shaders are compiled, its shadows drawn and its
// geometry sent to the graphics card, which can take as long as building it.
const STEPS = { fetch: [0.1, 500], build: [0.5, 2400], plant: [0.6, 700], colour: [0.7, 600], depth: [0.78, 500], land: [0.85, 400], draw: [1, 1200] };
function getBuilt(i) {
  if (built.has(i)) return Promise.resolve(built.get(i));
  if (!loading.has(i)) loading.set(i, (async () => {
    const m = MONUMENTS[i];
    const step = (name) => {
      progress.set(i, STEPS[name]);
      if (wanted === i && !statusEl.hidden) setProgress(...STEPS[name]);
      return paintNow();
    };
    try {
      await step('fetch');
      const mod = await m.load();
      await step('build');
      // Components the builder tags (js/anatomy.js) are numbered from 1 for each monument.
      resetParts();
      const r = await mod[m.fn]();
      r.focus = r.focus || r.group;
      // The colour of the land round the site, read before the seas are extended over it.
      r.land = r.lifelike ? new THREE.Color(r.site.land) : siteLand(r);
      if (r.group.userData.late) r.group.userData.late(renderer);
      // On desktops, grass tufts and stones on the open ground round it (js/parts/realism.js), then
      // fuller trees, each while the monument has triangles to spare under the desktop budget
      // (js/detail.js). Phones keep plain trees and bare ground.
      if (!detail.low && !r.lifelike) { await step('plant'); scatterGround(r, detail.budget); upgradeTrees(r.group, detail.budget); }
      await step('colour');
      if (!r.lifelike) naturalize(r.group);
      await step('depth');
      // Faces that share a plane get different depth offsets, so they don't flicker.
      if (!r.lifelike) separateCoplanar(r.group, 0.005);
      // The same for merged, instanced and turned parts, which the pass above cannot separate.
      if (!r.lifelike) separateMerged(r.group);
      await step('land');
      if (!r.lifelike) blendIntoLand(r);
      // The monument's named components: their vertices numbered for the shader, their boxes kept
      // for labels and close-ups (js/anatomy.js). null where the builder tagged none.
      r.anatomy = collectParts(r.group);
      // A part whose pieces are instanced is pointed out at the places its builder gives.
      if (r.anatomy) for (const d of r.parts || []) if (d.at) r.anatomy.boxes.set(d.key, d.at.map(([x, y, z, s]) => new THREE.Box3().setFromCenterAndSize(V(x, y, z), V(s, s, s))));
      // The box the home view frames, measured on the separate parts, before any are merged.
      r.frame = r.frame ? new THREE.Box3(V(...r.frame.slice(0, 3)), V(...r.frame.slice(3))) : frameBox(r.focus);
      // The box the camera views and the Anatomy view treat as the monument: the same, unless the
      // builder names a narrower one (subject: [x0, y0, z0, x1, y1, z1]).
      r.subject = Array.isArray(r.subject) ? new THREE.Box3(V(...r.subject.slice(0, 3)), V(...r.subject.slice(3))) : r.frame;
      // Monuments of many separate parts are merged into a few draw calls (js/batch.js).
      if (r.batch) { batchStatic(r.focus); if (r.focus !== r.group) batchStatic(r.group, r.focus); }
      r.mirror = findMirror(r.group);
      r.group.visible = false;
      scene.add(r.group);
      built.set(i, r);
      return r;
    } finally {
      loading.delete(i);
      progress.delete(i);
    }
  })());
  return loading.get(i);
}
// A built monument holds tens of megabytes of geometry, in the page's memory and again on the
// graphics card, so only the last few opened are kept: four on desktops, two on phones. An older one
// is taken out of the scene and its geometry freed; opening it again builds it afresh (its code is
// already fetched). Materials are shared between monuments and stay. Geometry that is cached and
// shared (sculpted figures, tree crowns) is only dropped from the graphics card, and is sent again
// when next drawn.
const KEEP = detail.low ? 2 : 4, recent = [];
function keepRecent(i) {
  const at = recent.indexOf(i);
  if (at >= 0) recent.splice(at, 1);
  recent.push(i);
  while (recent.length > KEEP) evict(recent.shift());
  // One that finished building after the visitor had moved on was never shown: free it as well.
  for (const k of [...built.keys()]) if (!recent.includes(k)) evict(k);
}
function evict(i) {
  const r = built.get(i);
  if (!r) return;
  built.delete(i);
  scene.remove(r.group);
  const gone = new Set();
  r.group.traverse((o) => {
    gone.add(o);
    if (o.geometry) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  nightState.objects = nightState.objects.filter((o) => !gone.has(o));
}

// Fetch a monument's code ahead of a likely click (hover, or the next and previous in the list),
// without building it.
const prefetch = (i) => { if (i !== undefined && !built.has(i)) MONUMENTS[i].load().catch(() => {}); };

function computeHome(r) {
  const box = r.frame || frameBox(r.focus);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const radius = size.length() / 2;
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  // A builder can ask for a closer home view (zoom < 1) where the whole site need not fit.
  // (The sphere round the box is a loose fit; 0.95 of its distance still holds the monument, and
  // shows it larger than the 1.1 used before.)
  const dist = (radius / Math.sin(Math.min(vfov, hfov) / 2)) * 0.95 * (r.zoom || 1);
  const dir = V(...(r.view || [0.9, 0.34, 1.25])).normalize();
  // A builder can aim the home view at a point of its own (target: [x, y, z]), to frame one
  // building in a larger site as its best-known photograph does.
  const target = r.target ? V(...r.target) : V(center.x, center.y * 0.95, center.z);
  // minElevation: for a monument in a pit or trench, how high the camera must stay to see in.
  return { target, pos: target.clone().addScaledVector(dir, dist), dist, radius, reach: sceneryReach(r, target, dir), minEl: r.minElevation || 0.01, fog: r.fog || 7, sun: r.sun ? V(...r.sun).normalize() : DEFAULT_SUN };
}

// How far the camera may pull back before it would enter the scenery round a monument (hills,
// peaks, cliffs, forests): rays from the target outward, at the home view's elevation and lower.
// Inside a hill the near plane slices it into floating layers, so the zoom stops short of it.
function sceneryReach(r, target, dir) {
  const inFocus = new Set(), others = [], b = new THREE.Box3();
  r.focus.traverse((o) => inFocus.add(o));
  r.group.traverse((o) => {
    if (!o.isMesh || !o.visible || inFocus.has(o)) return;
    b.setFromObject(o);
    if (b.max.y - Math.max(0, b.min.y) > 4) others.push(o);
  });
  // Kept for the camera views, which ask whether a line of sight is clear (clearRun).
  r.scenery = others;
  if (!others.length) return Infinity;
  const rc = new THREE.Raycaster(), el = Math.asin(dir.y);
  let near = Infinity;
  for (const e of [el, el * 0.5, 0.08]) for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    rc.set(target, V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)));
    const hit = rc.intersectObjects(others, false)[0];
    if (hit) near = Math.min(near, hit.distance);
  }
  return near;
}

// The lens. The home view and ordinary orbiting use a 38° lens; the elevations and the plan a long
// one from far off (js/views.js). Distances that were set for the home lens (how near and far the
// camera may go and can see, where the haze closes in, how wide the shadow map is) scale with how
// much longer the lens is, so a long-lens view is as clear and as sharp as the same framing close to.
const env = { near: 0.5, far: 20000, ground: 1, fog: 0, min: 0, max: Infinity };
// view.min: a close-up may come nearer than the orbit usually allows, and view.max: a view of the
// whole site may stand further off. view.floor: a view from the
// ground looks up, below the level of its target, and the camera is then kept above this height.
const view = { id: 'home', min: Infinity, max: 0, floor: null };
let lens = 1;
function applyLens() {
  lens = Math.tan(THREE.MathUtils.degToRad(HOME_FOV) / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  camera.near = env.near * Math.max(1, lens);
  camera.far = env.far * Math.max(1, lens);
  camera.updateProjectionMatrix();
  sky.scale.setScalar(camera.far * 0.9);
  ground.scale.setScalar(env.ground * Math.max(1, lens));
  // A view of the whole site from further off than the home view keeps the home view's clear air.
  scene.fog.density = env.fog / Math.max(1, lens) / Math.max(1, view.max / (1.2 * (home ? home.dist : Infinity)));
  controls.minDistance = Math.min(env.min, view.min) * lens;
  controls.maxDistance = Math.max(env.max, view.max) * Math.max(1, lens);
}
function setLens(fov) {
  if (Math.abs(camera.fov - fov) < 1e-4) return;
  camera.fov = fov;
  applyLens();
}

function setEnvironment(h) {
  const { dist, radius, target } = h;
  // The distances below are for the home lens; applyLens() scales them to the lens in use.
  // The land runs well past the end of the fog, so its edge is never seen.
  // fog: how many home distances off the haze closes in; mountain sites ask for clearer air.
  // Under 1% haze at the home distance, about two-fifths at h.fog home distances (mountain sites
  // ask for a larger h.fog, so their peaks stay clear), thickening fast beyond.
  Object.assign(env, {
    near: Math.max(0.1, dist / 300), far: dist * Math.max(14, h.fog * 2), ground: dist * Math.max(12, h.fog * 1.8), fog: 0.75 / (dist * h.fog),
    min: radius * 0.35, max: Math.max(dist * 1.15, Math.min(dist * 3, h.reach * 0.85)),
  });
  view.min = Infinity;
  view.max = 0;
  view.floor = null;
  applyLens();
  controls.maxPolarAngle = Math.PI / 2 - h.minEl;
  const sc = sun.shadow.camera;
  sc.near = radius * 0.5;
  sc.far = radius * 6;
  sun.shadow.bias = -0.0004;
  shadowFit.extent = 0;
  fitShadow();
  // Scale the occlusion radius to the monument: a kiosk and a 700 m bridge need very different reaches.
  gtao.updateGtaoMaterial({ radius: THREE.MathUtils.clamp(radius * 0.04, 0.8, 24), thickness: 1, distanceExponent: 1, scale: 1.1 });
  flood.position.copy(target).addScaledVector(V(0.35, 0.3, 1).normalize(), radius * 3);
  flood.target.position.copy(target);
}

// The shadow map follows the view. Its box was fixed at 1.4 times the monument's radius, so on a
// large site a texel of the map was most of a metre and carving cast no shadow. Now the box is as
// wide as the view needs: three-quarters of the camera's distance from the point it looks at,
// between an eighth of the monument's radius and the old 1.4 times. Zooming in on a doorway gives
// it the whole map; pulling back gives the site its shadows as before. So that shadows do not
// crawl as the camera moves, the box changes in steps (its size by a quarter at a time, its centre
// on a grid of a quarter of its size) and the map is redrawn only when a step is crossed.
const shadowFit = { extent: 0, cx: NaN, cy: NaN, cz: NaN };
function fitShadow() {
  if (!home) return;
  const d = camera.position.distanceTo(controls.target) / lens, r = home.radius;
  const want = THREE.MathUtils.clamp(d * 0.75, r * 0.125, r * 1.4);
  const extent = Math.min(r * 1.4, r * 0.125 * Math.pow(1.25, Math.ceil(Math.log(want / (r * 0.125)) / Math.log(1.25) - 1e-6)));
  const g = extent / 4, t = controls.target;
  const cx = Math.round(t.x / g) * g, cy = Math.round(t.y / g) * g, cz = Math.round(t.z / g) * g;
  if (extent === shadowFit.extent && cx === shadowFit.cx && cy === shadowFit.cy && cz === shadowFit.cz) return;
  Object.assign(shadowFit, { extent, cx, cy, cz });
  sun.position.set(cx, cy, cz).addScaledVector(SUN_DIR, r * 3);
  sun.target.position.set(cx, cy, cz);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -extent;
  sc.right = sc.top = extent;
  sc.updateProjectionMatrix();
  sun.shadow.normalBias = extent * 0.0016;
  renderer.shadowMap.needsUpdate = true;
}

// Keep the close camera out of the masonry. The orbit's nearest distance (minDistance) is a sphere
// round the target, and cannot follow a doorway: at India Gate it reached into the piers. So when
// the camera is close, a ray is cast from it towards the target against the monument:
// - if the first face it meets is the back of a solid (the camera is inside one), the camera steps
//   back out along the ray until it is not;
// - if a wall stands within 1.5 m in front of it, the camera backs off to 1.5 m, so the face of a
//   wall never fills the frame.
// A monument with nothing in the way (a statue, a bridge) still comes as close as minDistance.
// The models are large meshes with no search structure, so the ray is cast only within reach of
// the building (under 0.6 of the home distance) and at most ten times a second.
const clear = { ray: new THREE.Raycaster(), dir: new THREE.Vector3(), n: new THREE.Vector3(), at: 0 };
function keepClear(force = false) {
  const r = built.get(current);
  if (!r || !home || tween) return;
  const now = performance.now();
  if (!force && now - clear.at < 100) return;
  if (camera.position.distanceTo(controls.target) / lens > home.dist * 0.6) return;
  clear.at = now;
  if (!r.solid) {
    r.solid = [];
    r.focus.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible && !o.userData.dressing && !Array.isArray(o.material) && !o.material.transparent) r.solid.push(o); });
    r.solidMats = [...new Set(r.solid.map((o) => o.material))].filter((m) => m.side === THREE.FrontSide);
  }
  for (let pass = 0; pass < 8; pass++) {
    const dist = clear.dir.subVectors(controls.target, camera.position).length();
    if (dist < 1e-3) return;
    clear.dir.divideScalar(dist);
    clear.ray.set(camera.position, clear.dir);
    clear.ray.far = dist;
    // Both faces of every single-sided material for this one cast (nothing is drawn meanwhile),
    // so that the back of a wall is met from inside it.
    r.solidMats.forEach((m) => { m.side = THREE.DoubleSide; });
    const hit = clear.ray.intersectObjects(r.solid, false)[0];
    r.solidMats.forEach((m) => { m.side = THREE.FrontSide; });
    if (!hit || !hit.face) return;
    clear.n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    if (r.solidMats.includes(hit.object.material) && clear.n.dot(clear.dir) > 0.05) {
      // Inside a solid: out along the ray, past the face behind the camera, a step at a time.
      camera.position.addScaledVector(clear.dir, -Math.max(0.8, dist * 0.1));
      continue;
    }
    if (hit.distance < 1.5) camera.position.addScaledVector(clear.dir, -(1.5 - hit.distance));
    return;
  }
}

// The ground shade (js/surface.js, groundShade): the monument drawn once from straight above, each
// texel the height of the highest part of the building there. Trees and other dressing are left
// out (they cast real shadows), as is terrain. Drawn when a monument is shown; its mipmaps are the
// blur the surface shader reads.
const shadeRT = new THREE.WebGLRenderTarget(512, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
groundShade.map.value = shadeRT.texture;
const shadeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 100);
shadeCam.layers.set(1);
const shadeMat = new THREE.ShaderMaterial({
  fog: false,
  vertexShader: `varying float vY;
    void main() {
      #include <begin_vertex>
      #include <project_vertex>
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vY = (modelMatrix * wp).y;
    }`,
  fragmentShader: `varying float vY; void main() { gl_FragColor = vec4(vec3(clamp(vY / ${SHADE_SPAN.toFixed(1)}, 0.0, 1.0)), 1.0); }`,
});
function bakeGroundShade(r) {
  const box = r.frame;
  if (!box || box.isEmpty()) { groundShade.on.value = 0; return; }
  if (!r.shaders) {
    r.shaders = [];
    r.focus.traverse((o) => {
      const m = o.material;
      if (!o.isMesh || !o.visible || o.userData.dressing || !m || Array.isArray(m) || m.transparent || m.vertexColors || m.flatShading) return;
      if (m.userData.surface === 'water' || m.userData.surface === 'foliage') return;
      r.shaders.push(o);
    });
  }
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const hx = size.x * 0.6 + 8, hz = size.z * 0.6 + 8, top = box.max.y + 10;
  shadeCam.left = -hx; shadeCam.right = hx; shadeCam.top = hz; shadeCam.bottom = -hz;
  shadeCam.near = 1; shadeCam.far = top - Math.min(0, box.min.y) + 20;
  shadeCam.position.set(c.x, top, c.z);
  shadeCam.up.set(0, 0, -1);
  shadeCam.lookAt(c.x, 0, c.z);
  shadeCam.updateProjectionMatrix();
  r.shaders.forEach((o) => o.layers.enable(1));
  const shadowDue = renderer.shadowMap.needsUpdate, was = renderer.getClearColor(new THREE.Color()), wasA = renderer.getClearAlpha(), shown = r.group.visible;
  renderer.shadowMap.needsUpdate = false;
  r.group.visible = true;
  scene.overrideMaterial = shadeMat;
  renderer.setRenderTarget(shadeRT);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  renderer.render(scene, shadeCam);
  renderer.setRenderTarget(null);
  renderer.setClearColor(was, wasA);
  scene.overrideMaterial = null;
  r.group.visible = shown;
  renderer.shadowMap.needsUpdate = shadowDue;
  r.shaders.forEach((o) => o.layers.disable(1));
  groundShade.box.value.set(c.x - hx, c.z - hz, 2 * hx, 2 * hz);
  groundShade.on.value = 1;
}

// Fly the camera to `to` ({ pos, target, fov }): at once, or swinging round the monument
// (js/views.js, flight).
function flyTo(to, instant) {
  const fov = to.fov || HOME_FOV;
  if (instant || reduceMotion) {
    camera.position.copy(to.pos);
    controls.target.copy(to.target);
    setLens(fov);
    tween = null;
    controls.update();
    return;
  }
  const from = { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov }, dest = { pos: to.pos.clone(), target: to.target.clone(), fov };
  // Longer for a long way round, so the turn is never a blur.
  const turn = Math.abs(from.pos.clone().sub(from.target).setY(0).angleTo(dest.pos.clone().sub(dest.target).setY(0)) || 0);
  tween = { t0: performance.now(), dur: 1100 + 500 * (turn / Math.PI), at: flight(from, dest) };
}

/* ---------- camera views (js/views.js) ---------- */
// How far a ray from a point of the monument runs before it meets the scenery round it.
const sight = new THREE.Raycaster();
function clearRun(from, dir) {
  const r = built.get(current);
  if (!r || !r.scenery || !r.scenery.length) return Infinity;
  sight.set(from, dir);
  const hit = sight.intersectObjects(r.scenery.filter((o) => o.parent), false)[0];
  return hit ? hit.distance : Infinity;
}
// The picture's centre can stand to the right of the canvas's, to clear a panel over its left
// side (the Anatomy view's): `shift` pixels, eased towards shiftTo.
let shift = 0, shiftTo = 0;
function applyShift() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (Math.abs(shift) < 0.5 || !w || !h) camera.clearViewOffset();
  else camera.setViewOffset(w, h, -shift, 0, w, h);
}
const viewBar = document.getElementById('viewbar');
let views = [];
function markView(id) {
  view.id = id;
  viewBar.querySelectorAll('.vchip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === id)));
}
// The level direction from the monument to the camera.
function towardsCamera() {
  const d = camera.position.clone().sub(controls.target).setY(0);
  return d.lengthSq() < 1e-6 ? V(0, 0, 1) : d.normalize();
}
// Trees, lamps and traffic standing between the camera and the subject of a hand-placed view
// (one given by `pos`) step aside while it is shown: the copies of the dressing (InstancedMesh,
// js/parts/realism.js) close round the camera or within a wedge along the sight line are shrunk to nothing, and put
// back when another view is chosen.
const stoodAside = [], sightM = new THREE.Matrix4(), sightP = new THREE.Vector3(), NOTHING = new THREE.Matrix4().makeScale(0, 0, 0);
function restoreDressing() {
  for (const [im, i, m] of stoodAside) { im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; }
  stoodAside.length = 0;
}
function clearSight(r, pos, target) {
  const ax = target.x - pos.x, az = target.z - pos.z, len = Math.hypot(ax, az) || 1, ux = ax / len, uz = az / len;
  r.group.traverse((o) => {
    if (!o.isInstancedMesh || !o.userData.dressing || !o.visible) return;
    o.updateWorldMatrix(true, false);
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, sightM);
      sightP.setFromMatrixPosition(sightM).applyMatrix4(o.matrixWorld);
      const dx = sightP.x - pos.x, dz = sightP.z - pos.z, along = dx * ux + dz * uz, off = Math.abs(dx * uz - dz * ux);
      if (dx * dx + dz * dz < 144 || (along > 0 && along < len * 0.65 && off < 4 + 0.2 * along)) {
        stoodAside.push([o, i, sightM.clone()]);
        o.setMatrixAt(i, NOTHING);
        o.instanceMatrix.needsUpdate = true;
      }
    }
  });
}
// Go to a view: one of the monument's (by id) or one made on the spot (a close-up of a component).
function goView(v, instant = false) {
  const r = built.get(current);
  if (typeof v === 'string') v = views.find((x) => x.id === v);
  restoreDressing();
  if (!r || !home || !v) return;
  // Framed in the part of the canvas that no panel covers.
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const to = resolveView(v, { r, home, aspect: Math.max(0.4, (w - 2 * shiftTo) / h), towards: towardsCamera(), clear: clearRun });
  // A chosen view holds still: the turntable stops until it is asked for again.
  if (v.id !== 'home') setAutoRotate(false);
  // A close-up may come nearer than the orbit usually allows; a view from the ground may look up.
  const d = to.pos.distanceTo(to.target) * (Math.tan(THREE.MathUtils.degToRad(to.fov) / 2) / Math.tan(THREE.MathUtils.degToRad(HOME_FOV) / 2));
  view.min = v.id === 'home' ? Infinity : d * 0.5;
  view.max = v.id === 'home' ? 0 : d * 1.2;
  view.floor = to.pos.y < to.target.y ? Math.min(to.pos.y, 1.2) : null;
  controls.maxPolarAngle = view.floor === null ? Math.PI / 2 - home.minEl : Math.PI * 0.85;
  if (v.pos) clearSight(r, to.pos, to.target);
  applyLens();
  flyTo(to, instant);
  markView(v.id || '');
}
function buildViewBar(r) {
  // The measured elevations are left to the plainer models; the named places say more.
  views = viewsFor(r).filter((v) => !(r.lifelike && ['front', 'right', 'back', 'left', 'corner'].includes(v.id)));
  viewBar.replaceChildren(...views.map((v, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vchip';
    b.dataset.view = v.id;
    b.textContent = v.name;
    b.setAttribute('aria-pressed', 'false');
    if (k < 9) { b.title = `${v.name} view (press ${k + 1})`; b.setAttribute('aria-keyshortcuts', String(k + 1)); }
    return b;
  }));
  markView('home');
}
viewBar.addEventListener('click', (e) => { const b = e.target.closest('.vchip'); if (b) goView(b.dataset.view); });
// Dragging away from a chosen view: no view is the current one any more.
controls.addEventListener('start', () => { tween = null; markView(''); anatomy.pause(); });
controls.addEventListener('change', () => keepClear());
controls.addEventListener('end', () => keepClear(true));


let wanted = -1, firstFrame = false;
async function select(i, instant = false) {
  wanted = i;
  items.forEach((el, k) => el.setAttribute('aria-current', String(k === i)));
  if (i === current) return;
  // While a monument loads for the first time, say so; the one before stays in view.
  const slow = !built.has(i) && setTimeout(() => {
    if (wanted !== i) return;
    showStatus(`Loading ${MONUMENTS[i].name}…`, true);
    // The bar starts from zero and heads for the step the build has reached.
    setProgress(0);
    if (progress.has(i)) setProgress(...progress.get(i));
  }, 120);
  let r;
  try {
    r = await getBuilt(i);
  } catch (e) {
    clearTimeout(slow);
    if (wanted === i) showStatus(`${MONUMENTS[i].name} could not be loaded. Check the connection and try again.`);
    console.error(e);
    return;
  }
  clearTimeout(slow);
  // The visitor moved on while this one loaded: leave it built, show nothing.
  if (wanted !== i) return;
  // A notice on screen stays through the first frame, which is slow (STEPS.draw), and the bar runs
  // to its end meanwhile; the render loop takes the notice down once that frame is drawn.
  if (!statusEl.hidden && !progressEl.hidden) {
    setProgress(...STEPS.draw);
    await paintNow();
    if (wanted !== i) return;
    firstFrame = true;
  } else statusEl.hidden = true;
  built.forEach((b, k) => { b.group.visible = k === i; });
  const first = current === -1;
  current = i;
  keepRecent(i);
  // Switching between very different scales: start the flight from the same angle, scaled to the new size.
  if (!first && !instant) {
    const prevDist = camera.position.distanceTo(controls.target);
    home = computeHome(r);
    const off = camera.position.clone().sub(controls.target).normalize().multiplyScalar(Math.max(prevDist, home.dist * 1.6));
    controls.target.copy(home.target);
    camera.position.copy(home.target).add(off);
  } else {
    home = computeHome(r);
  }
  setEnvironment(home);
  buildViewBar(r);
  anatomy.show(MONUMENTS[i], r);
  bakeGroundShade(r);
  pace.skip = 90; pace.times = [];
  if (!(r.land ? siteGround && siteGround.equals(r.land) : !siteGround)) {
    siteGround = r.land;
    paintLand();
    updateEnvironment();
  }
  setClock(MONUMENTS[i], r);
  showHour();
  flyTo(home, first || instant);
  mirror = fancy ? r.mirror : null;
  reflection.on.value = mirror ? 1 : 0;
  // The neighbours in the list are the likeliest next clicks.
  const pos = order.indexOf(i);
  prefetch(order[(pos + 1) % order.length]);
  prefetch(order[(pos - 1 + order.length) % order.length]);
}

/* ---------- home: the names, a picture of each, the map ---------- */
const $ = (id) => document.getElementById(id);
const stageEl = $('stage');
const byId = new Map(MONUMENTS.map((m, i) => [m.id, i]));
const items = new Array(MONUMENTS.length);
// In the order they were built.
const order = MONUMENTS.map((_, i) => i).sort((a, b) => MONUMENTS[a].year - MONUMENTS[b].year);
const list = $('list'), hero = $('hero');
const when = (y) => (y < 0 ? `${-y} BCE` : y < 1000 ? `${y} CE` : `${y}`);

// The picture behind the names follows the one pointed at.
let shown = -1;
function showHero(i) {
  if (i === shown) return;
  shown = i;
  const m = MONUMENTS[i], img = new Image();
  items.forEach((el, k) => el.classList.toggle('is-shown', k === i));
  $('hn-local').textContent = m.local;
  $('hn-local').lang = m.lang;
  $('hn-place').textContent = m.place;
  img.alt = '';
  img.src = `assets/hero/${m.id}.webp`;
  img.decode().catch(() => {}).then(() => {
    if (shown !== i) return;
    hero.append(img);
    requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('in')));
    setTimeout(() => { while (hero.children.length > 1 && hero.firstChild !== img) hero.firstChild.remove(); }, 900);
  });
}
for (const i of order) {
  const mo = MONUMENTS[i], li = document.createElement('li'), b = document.createElement('button');
  li.dataset.i = i;
  b.type = 'button';
  b.className = 'item';
  b.innerHTML = '<span class="name"></span><span class="yr"></span>';
  b.querySelector('.name').textContent = mo.name;
  b.querySelector('.yr').textContent = when(mo.year);
  b.addEventListener('click', () => showMonument(i, { push: true }));
  const near = () => { showHero(i); map && map.highlight(mo.id); prefetch(i); }, far = () => map && map.highlight(null);
  b.addEventListener('pointerenter', near);
  b.addEventListener('focus', near);
  b.addEventListener('pointerleave', far);
  b.addEventListener('blur', far);
  items[i] = b;
  li.append(b);
  list.append(li);
}
const q = $('q');
q.addEventListener('input', () => {
  const s = q.value.trim().toLowerCase(), hit = (m) => `${m.name} ${m.place} ${m.state} ${m.style} ${m.material}`.toLowerCase().includes(s);
  let n = 0;
  list.querySelectorAll('li').forEach((li) => { li.hidden = !hit(MONUMENTS[+li.dataset.i]); if (!li.hidden) n++; });
  $('q-empty').hidden = n > 0;
  if (map) map.setFilter(s ? hit : null);
});
// The map is drawn the first time it is asked for.
let map = null;
$('map-toggle').addEventListener('click', () => {
  const on = $('mapview').hidden;
  $('mapview').hidden = !on;
  $('map-toggle').setAttribute('aria-pressed', String(on));
  $('map-toggle').textContent = on ? 'Show pictures' : 'Show on a map';
  $('home').classList.toggle('has-map', on);
  if (on && !map) map = createMap($('mapview'), MONUMENTS, { onSelect: (id) => showMonument(byId.get(id), { push: true }) });
  if (on) map.render();
});

/* ---------- a monument's name, and what there is to say about it ---------- */
function renderInfo(mo) {
  $('p-name').textContent = $('ab-name').textContent = mo.name;
  $('p-local').textContent = mo.local;
  $('p-local').lang = mo.lang;
  $('p-place').textContent = mo.place;
  $('p-built').textContent = $('ab-built').textContent = mo.built;
  $('p-stat-label').textContent = mo.stat[0];
  $('p-stat').textContent = mo.stat[1];
  $('p-style').textContent = mo.style;
  $('p-material').textContent = mo.material;
  $('p-facts').replaceChildren(...mo.facts.map((f) => { const li = document.createElement('li'); li.textContent = f; return li; }));
  // Where a model departs from true scale to fit the view, the panel says so.
  $('p-scale').textContent = mo.scaleNote ? `Scale: ${mo.scaleNote}` : '';
  $('p-scale').hidden = !mo.scaleNote;
  $('p-timeline').href = `https://historical-atlas-of-india.vercel.app/#${mo.year}`;
  $('p-timeline').textContent = `See India in ${when(mo.year)} in the Historical Atlas`;
}
function setAbout(open) {
  $('about').hidden = !open;
  $('about-toggle').setAttribute('aria-expanded', String(open));
  if (open) anatomy.close();
}
$('about-toggle').addEventListener('click', () => setAbout($('about').hidden));
$('about-close').addEventListener('click', () => { setAbout(false); $('about-toggle').focus(); });

/* ---------- the sun's path ---------- */
// An arc from sunrise to sunset, and past its end the night. Dragging moves the sun: the light follows
// at once, with the sky sketched small, and the full sky is drawn when the sun is let go.
const hour = $('hour'), RISE = 6, SET = 18, END = +hour.max;
const arcAt = (h) => { const x = 12 + (h - RISE) / (END - RISE) * 376, k = (h - RISE) / (SET - RISE); return [x, 78 - Math.sin(Math.min(1.12, k) * Math.PI) * 64]; };
{ const pts = []; for (let h = RISE; h <= SET + 0.01; h += 0.25) pts.push(arcAt(h).map((v) => v.toFixed(1)).join(' ')); $('sun-path').setAttribute('d', `M${pts.join('L')}`); }
function showHour() {
  const h = clock.hour, [x, y] = arcAt(h), night = h > DUSK, pts = [];
  for (let k = RISE; k < Math.min(h, SET); k += 0.2) pts.push(arcAt(k).map((v) => v.toFixed(1)).join(' '));
  pts.push(`${x.toFixed(1)} ${Math.min(y, 78).toFixed(1)}`);
  $('sun-done').setAttribute('d', night ? '' : `M${pts.join('L')}`);
  for (const id of ['sun-disc', 'sun-glow']) { $(id).setAttribute('cx', x); $(id).setAttribute('cy', night ? 56 : y); }
  $('sun').classList.toggle('is-night', night);
  hour.value = h;
  const m = Math.round(h * 60 / 5) * 5, hh = Math.floor(m / 60), text = night ? 'Night' : `${((hh + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
  $('hour-out').textContent = text;
  hour.setAttribute('aria-valuetext', text);
}
let sunDue = false;
hour.addEventListener('input', () => {
  clock.hour = +hour.value;
  clock.chosen = true;
  showHour();
  if (!sunDue) { sunDue = true; requestAnimationFrame(() => { sunDue = false; applySun({ full: false }); }); }
});
hour.addEventListener('change', () => applySun());

/* ---------- home and a monument's 3D scene ---------- */
let mode = 'home';
// The parts of the monument: tinted, labelled and listed (js/anatomy-ui.js).
const anatomy = createAnatomy({
  stage: stageEl, canvas, camera, controls, goView,
  setUrl: (part) => { if (mode === 'monument' && current !== -1) setUrl(part ? `${MONUMENTS[current].id}/${part}` : MONUMENTS[current].id, false); },
  setAutoRotate: (on) => setAutoRotate(on),
  setShift: (px) => { shiftTo = px; },
});
$('anatomy-toggle').addEventListener('click', () => { $('about').hidden = true; $('about-toggle').setAttribute('aria-expanded', 'false'); });

function setUrl(hash, push) {
  const url = hash ? `#${hash}` : location.pathname + location.search;
  try { history[push ? 'pushState' : 'replaceState'](null, '', url); } catch (e) { /* ignore */ }
}
function showMonument(i, { push = false, instant = false, part = null } = {}) {
  restoreDressing();
  mode = 'monument';
  stage.classList.remove('is-home');
  $('home').inert = true;
  $('chrome').inert = false;
  renderInfo(MONUMENTS[i]);
  startLoop();
  resize();
  // A link to a part (#taj-mahal/dome) opens the parts on it once the model is shown.
  anatomy.want(part);
  select(i, instant).then(() => { if (wanted === i && current === i) anatomy.arrive(); });
  setUrl(part ? `${MONUMENTS[i].id}/${part}` : MONUMENTS[i].id, push);
  document.title = `${MONUMENTS[i].name}, Indian Monuments`;
}
function showHome(push = false) {
  mode = 'home';
  // A monument still loading is not shown when it arrives.
  wanted = -1;
  firstFrame = false;
  statusEl.hidden = true;
  setAbout(false);
  stage.classList.add('is-home');
  $('home').inert = false;
  $('chrome').inert = true;
  showHero(current !== -1 ? current : byId.get('konark-sun-temple'));
  setUrl('', push);
  document.title = 'Indian Monuments';
  if (map && !$('mapview').hidden) map.render();
}
function route() {
  const [id, part = null] = decodeURIComponent(location.hash.slice(1)).split('/');
  const i = byId.get(id);
  if (i === undefined) showHome();
  else showMonument(i, { instant: current === -1, part });
}
addEventListener('popstate', route);
addEventListener('hashchange', route);

const step = (d) => { const pos = order.indexOf(wanted === -1 ? current : wanted); showMonument(order[(pos + d + order.length) % order.length]); };
$('to-home').addEventListener('click', () => showHome(true));
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
const rotBtn = $('rotate');
rotBtn.setAttribute('aria-pressed', String(controls.autoRotate));
function setAutoRotate(on) {
  controls.autoRotate = on;
  rotBtn.setAttribute('aria-pressed', String(on));
}
rotBtn.addEventListener('click', () => setAutoRotate(!controls.autoRotate));
addEventListener('keydown', (e) => {
  if (mode !== 'monument' || (e.target.closest && e.target.closest('input, textarea'))) return;
  // During a guided tour the arrows and the space bar are the tour's (js/anatomy-ui.js).
  if (anatomy.key(e)) { e.preventDefault(); return; }
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  // Escape steps back: out of a panel or a part, then to the names.
  if (e.key === 'Escape') { if (!$('about').hidden) setAbout(false); else if (!anatomy.back()) showHome(true); }
  // 1 to 9: the camera views, in the order of the view bar.
  if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && views[e.key - 1]) goView(views[e.key - 1].id);
});

/* ---------- reflections in seas, rivers and lakes ---------- */
// Each frame the scene is drawn once more, at half size, from a camera mirrored below the water and
// clipped to what stands above it. Pools are too small to bother; phones skip it, as they skip AO.
const reflectRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
reflection.map.value = reflectRT.texture;
const mirrorCam = new THREE.PerspectiveCamera();
const waterLine = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const toTexture = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
let mirror = null;

// The reflecting water of a monument: its sheets, and the height of the largest one.
function findMirror(root) {
  const meshes = [];
  let best = null, area = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.material.userData || !o.material.userData.reflect) return;
    meshes.push(o);
    const b = new THREE.Box3().setFromObject(o), a = (b.max.x - b.min.x) * (b.max.z - b.min.z);
    if (a > area) { area = a; best = b.max.y; }
  });
  return meshes.length ? { y: best, meshes } : null;
}

function renderReflection() {
  const h = mirror.y;
  mirrorCam.copy(camera);
  mirrorCam.position.y = 2 * h - camera.position.y;
  mirrorCam.up.set(0, -1, 0);
  mirrorCam.lookAt(controls.target.x, 2 * h - controls.target.y, controls.target.z);
  mirrorCam.updateMatrixWorld();
  reflection.matrix.value.copy(toTexture).multiply(mirrorCam.projectionMatrix).multiply(mirrorCam.matrixWorldInverse);
  waterLine.constant = -h;
  mirror.meshes.forEach((o) => { o.visible = false; });
  renderer.clippingPlanes = [waterLine];
  // Keep a pending shadow update for the main render, so the shadow map is drawn without the clip.
  const shadowDue = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false;
  sky.position.copy(mirrorCam.position);
  renderer.setRenderTarget(reflectRT);
  renderer.clear();
  renderer.render(scene, mirrorCam);
  renderer.setRenderTarget(null);
  renderer.clippingPlanes = [];
  renderer.shadowMap.needsUpdate = shadowDue;
  sky.position.copy(camera.position);
  mirror.meshes.forEach((o) => { o.visible = true; });
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  applyShift();
  const pr = renderer.getPixelRatio() * 0.5;
  reflectRT.setSize(Math.max(1, Math.round(w * pr)), Math.max(1, Math.round(h * pr)));
}
new ResizeObserver(resize).observe(canvas);
resize();

// Hold the frame rate on desktops: the scene starts at full sharpness, and if frames come slower
// than about 40 a second, measured over a second and a half of steady frames, it steps down (2,
// 1.5, 1.25, 1 device pixels per CSS pixel) and stays there for the visit. Frames just after a
// monument is shown or the window resized are left out, as are single long hitches. Phones are
// left alone: they have no occlusion pass to pay for.
const QUALITY = [2, 1.5, 1.25, 1].filter((q) => q <= Math.min(devicePixelRatio, 2) + 1e-6);
const pace = { last: 0, times: [], skip: 60 };
let noGrass = false;
function paceQuality(now) {
  const dt = now - pace.last;
  pace.last = now;
  if (!fancy || document.hidden) return;
  if (pace.skip > 0) { pace.skip--; return; }
  if (dt > 250) return;
  pace.times.push(dt);
  if (pace.times.length < 90) return;
  const median = pace.times.sort((a, b) => a - b)[45];
  pace.times = [];
  const at = QUALITY.findIndex((q) => q <= renderer.getPixelRatio() + 1e-6);
  if (median > 25 && at >= 0 && at < QUALITY.length - 1) {
    renderer.setPixelRatio(QUALITY[at + 1]);
    resize();
    pace.skip = 60;
  } else if (median > 34) {
    // Still slow at the lowest sharpness: the occlusion pass goes, then the grass.
    if (gtao.enabled) gtao.enabled = false; else noGrass = true;
    pace.skip = 60;
  }
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// The frame loop runs only while a monument is on screen: the map is plain HTML and SVG, and a
// loop left turning behind it would wake the page sixty times a second for nothing.
let looping = false;
function startLoop() {
  if (looping) return;
  looping = true;
  requestAnimationFrame(loop);
}
function loop(now) {
  if (mode !== 'monument') { looping = false; return; }
  requestAnimationFrame(loop);
  if (current === -1) return;
  if (!reduceMotion) waterTime.value = skyMat.uniforms.time.value = now / 1000;
  if (tween) {
    const k = Math.min(1, (now - tween.t0) / tween.dur), c = tween.at(ease(k));
    camera.position.copy(c.pos);
    controls.target.copy(c.target);
    setLens(c.fov);
    if (k >= 1) { tween = null; keepClear(true); }
  }
  if (Math.abs(shift - shiftTo) > 0.5) { shift = reduceMotion ? shiftTo : shift + (shiftTo - shift) * 0.2; applyShift(); }
  controls.update();
  // A view from the ground looks up from below its target; the camera stays above the ground.
  if (view.floor !== null && camera.position.y < view.floor) camera.position.y = view.floor;
  fitShadow();
  { const f = built.get(current); if (f && f.lifelike) f.group.traverse((o) => { if (o.userData.follow) { o.userData.follow(camera); if (noGrass) o.visible = false; } }); }
  if (skyMaker.busy) { const p = skyMaker.step(detail.low ? 1 : 2); if (p) skyMat.uniforms.pano.value = p.texture; }
  sky.position.copy(camera.position);
  if (mirror) renderReflection();
  composer.render();
  anatomy.frame();
  paceQuality(now);
  if (firstFrame) { firstFrame = false; statusEl.hidden = true; }
}

// For tools/shoot-hero.mjs.
window.setHour = (h) => { clock.hour = h; clock.chosen = true; applySun(); showHour(); };
window.skyReady = () => { if (current === -1) return false; clearTimeout(skyTimer); skyMaker.begin(); let p = null; while (!p) p = skyMaker.step(4); skyMat.uniforms.pano.value = p.texture; return true; };
route();
statusEl.hidden = true;
// Nothing is built while the map shows. The slowest sculpted figures used to be meshed here in
// idle moments, to make their monuments' first click fast; but meshing blocks the page, for 3 to
// 17 seconds a figure and longer on a slow machine, so the map froze a few seconds after it opened
// and browsers offered to close the tab. A figure is now meshed when its monument is opened,
// behind the Loading notice.
