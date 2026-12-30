// Stone set in stone, drawn flat: bands 1024 × 512 that repeat sideways, transparent where the wall's
// own stone shows; the arabesque of a spandrel; and the inscription round the Taj's great arches.
import { archPts } from '/tools/bake/mughal-reliefs.js';
const C = { black: '#26242a', red: '#a03a26', rust: '#b8633a', yellow: '#c99a45', green: '#4b6b4a', jade: '#7f9a7a', blue: '#33507f', grey: '#8d8a86', white: '#efe9dd', marble: '#f3eee4', dark: '#1c1a1b' };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function petal(x, cx, cy, r, a, col, w = 0.36) { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * 0.3, -r * w * 1.4, r * 0.85, -r * w, r, 0); x.bezierCurveTo(r * 0.85, r * w, r * 0.3, r * w * 1.4, 0, 0); x.fill(); x.restore(); }
function flower(x, cx, cy, r, n, cols, a0 = 0) { for (let k = 0; k < n; k++) petal(x, cx, cy, r, a0 + k / n * 6.283, cols[k % 2 ? 1 : 0] || cols[0]); x.fillStyle = C.yellow; x.beginPath(); x.arc(cx, cy, r * 0.24, 0, 7); x.fill(); }
const wrap = (x, f) => { for (const d of [-1024, 0, 1024]) { x.save(); x.translate(d, 0); f(); x.restore(); } };
export const BANDS = {
  // The black and yellow zigzag and lines that edge everything.
chevron(x) { x.fillStyle = C.black; x.fillRect(0, 34, 1024, 20); x.fillRect(0, 458, 1024, 20); for (const [o, c, w] of [[0, C.black, 26], [64, C.yellow, 16]]) { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'miter'; x.beginPath(); for (let k = -2; k <= 18; k++) x.lineTo(k * 64 + o * 0, (k % 2 ? 130 : 330) + (o ? 62 : 0)); x.stroke(); } },
  vine(x) { x.fillStyle = C.black; x.fillRect(0, 24, 1024, 18); x.fillRect(0, 470, 1024, 18); wrap(x, () => { x.strokeStyle = C.green; x.lineWidth = 13; x.beginPath(); for (let i = 0; i <= 256; i++) { const X = i * 4, Y = 256 + Math.sin(X / 1024 * 4 * Math.PI) * 120; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); for (let k = 0; k < 4; k++) { const X = k * 256 + 128, s = k % 2 ? -1 : 1, Y = 256 + s * 26; flower(x, X, Y - s * 60, 84, k % 2 ? 6 : 8, k % 2 ? [C.red, C.rust] : [C.blue, C.grey]); for (const [dx, dy, a] of [[-92, 70, 2.4], [92, 70, 0.7], [-60, 118, 2.0], [60, 118, 1.1]]) petal(x, X + dx, Y + s * dy, 58, s * a, C.jade, 0.3); } }); },
  // The joints of the minarets' marble, inlaid in black.
  courses(x) { x.fillStyle = '#3a3a42'; for (let r = 0; r < 4; r++) { x.fillRect(0, r * 128, 1024, 5); for (let k = 0; k < 4; k++) x.fillRect((k * 256 + (r % 2) * 128) % 1024, r * 128, 5, 128); } },
  // The terrace: eight-pointed stars of white in red.
  stars(x) { x.fillStyle = '#8e4a35'; x.fillRect(0, 0, 1024, 512); const P = 256; for (let j = 0; j <= 2; j++) for (let i = 0; i <= 4; i++) { const X = i * P, Y = j * P; x.fillStyle = '#d8cfbf'; for (const r of [0, Math.PI / 4]) { x.save(); x.translate(X, Y); x.rotate(r); x.fillRect(-78, -78, 156, 156); x.restore(); } x.fillStyle = '#9c5540'; x.beginPath(); for (let k = 0; k < 8; k++) x.lineTo(X + Math.cos(k * 0.785 + 0.39) * 66, Y + Math.sin(k * 0.785 + 0.39) * 66); x.fill(); x.save(); x.translate(X + P / 2, Y + P / 2); x.rotate(Math.PI / 4); x.fillStyle = '#d8cfbf'; x.fillRect(-46, -46, 92, 92); x.fillStyle = '#7d3f2d'; x.fillRect(-32, -32, 64, 64); x.restore(); } },
  // A pierced screen: hexagons and stars, dark where it is open.
  jali(x) { x.fillStyle = C.dark; x.fillRect(0, 0, 1024, 512); x.strokeStyle = C.marble; x.lineWidth = 15; const R = 1024 / 12 / 1.5, h = R * Math.sqrt(3); const ky = 512 / Math.round(512 / h); for (let i = -1; i <= 13; i++) for (let j = -1; j <= 7; j++) { const X = i * R * 1.5, Y = (j + (((i % 2) + 2) % 2) * 0.5) * ky; x.beginPath(); for (let k = 0; k <= 6; k++) x.lineTo(X + Math.cos(k * 1.0472) * R, Y + Math.sin(k * 1.0472) * R * ky / h); x.stroke(); x.lineWidth = 8; for (let k = 0; k < 3; k++) { const a = k * 1.0472 + 0.5236; x.beginPath(); x.moveTo(X - Math.cos(a) * R * 0.87, Y - Math.sin(a) * R * 0.87); x.lineTo(X + Math.cos(a) * R * 0.87, Y + Math.sin(a) * R * 0.87); x.stroke(); } x.lineWidth = 15; } },
  // White marble lines on sandstone: a band of cartouches.
  cartouche(x) { x.fillStyle = C.white; x.fillRect(0, 36, 1024, 26); x.fillRect(0, 450, 1024, 26); x.strokeStyle = C.white; x.lineWidth = 20; wrap(x, () => { for (let k = 0; k < 2; k++) { const X = k * 512 + 200; x.beginPath(); x.moveTo(X - 130, 150); x.lineTo(X + 130, 150); x.quadraticCurveTo(X + 190, 256, X + 130, 362); x.lineTo(X - 130, 362); x.quadraticCurveTo(X - 190, 256, X - 130, 150); x.stroke(); flower(x, X + 256, 256, 66, 8, [C.white]); flower(x, X, 256, 50, 6, [C.white]); } }); },
  // The painted wooden or plastered back of a recess: near black, a paler arch of light on it.
  door(x) { x.fillStyle = '#2a211c'; x.fillRect(0, 0, 1024, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { x.fillStyle = '#392c24'; x.fillRect(i * 128 + 10, j * 85 + 8, 108, 70); x.fillStyle = '#5d4a38'; x.beginPath(); x.arc(i * 128 + 64, j * 85 + 43, 9, 0, 7); x.fill(); } },
  lines(x) { x.fillStyle = C.black; for (const y of [60, 440]) x.fillRect(0, y, 1024, 14); x.fillStyle = C.yellow; for (const y of [84, 418]) x.fillRect(0, y, 1024, 8); },
};
// Half of the wall over an arch, 1024 square: the crown at the left edge, foot at the bottom right.
export function spandrel(white = false) {
  const [c, x] = cv(1024, 1024), V = white ? { s: C.white, f: [[C.white], [C.white]], l: C.white } : { s: C.green, f: [[C.red, C.rust], [C.blue, C.grey]], l: C.jade };
  const coil = (cx, cy, R, dir, turns, lw) => { x.strokeStyle = V.s; x.lineWidth = lw; x.beginPath(); for (let i = 0; i <= 90; i++) { const t = i / 90, a = dir * t * turns * 6.283 + 0.4, r = R * (1 - t * 0.82); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke(); for (let k = 0; k < 9; k++) { const a = k * 0.7; petal(x, cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98, R * 0.32, a + dir * 0.9, V.l, 0.3); } };
  const F = [[770, 250, 190, 1, 0], [420, 150, 120, -1, 1], [900, 560, 105, -1, 1], [610, 430, 70, 1, 0], [190, 95, 66, 1, 0], [945, 790, 58, 1, 0], [560, 90, 52, -1, 1], [945, 60, 56, -1, 1]];
  x.strokeStyle = V.s; x.lineWidth = 13; x.beginPath(); x.moveTo(60, 60); x.bezierCurveTo(300, 260, 520, 40, 640, 200); x.bezierCurveTo(760, 420, 960, 420, 930, 960); x.stroke();
  for (const [cx, cy, R, d, k] of F) { coil(cx, cy, R, d, 1.4, Math.max(7, R * 0.075)); flower(x, cx, cy, R * 0.52, R > 100 ? 10 : 6, V.f[k], 0.3); }
  return c;
}
// The opening of Surah Ya-Sin (36:1–8), which begins the inscriptions of the south arch, in four rows to be read
// one after another, right to left.
const YASIN = ['بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ يسٓ وَٱلْقُرْءَانِ ٱلْحَكِيمِ', 'إِنَّكَ لَمِنَ ٱلْمُرْسَلِينَ عَلَىٰ صِرَٰطٍ مُّسْتَقِيمٍ تَنزِيلَ ٱلْعَزِيزِ ٱلرَّحِيمِ', 'لِتُنذِرَ قَوْمًا مَّآ أُنذِرَ ءَابَآؤُهُمْ فَهُمْ غَٰفِلُونَ', 'لَقَدْ حَقَّ ٱلْقَوْلُ عَلَىٰٓ أَكْثَرِهِمْ فَهُمْ لَا يُؤْمِنُونَ'];
export async function inscription() {
  const f = new FontFace('Amiri', 'url(/tools/node_modules/@fontsource/amiri/files/amiri-arabic-700-normal.woff2)'); await f.load(); document.fonts.add(f);
  const [c, x] = cv(4096, 1024); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = C.black;
  YASIN.forEach((t, r) => { x.font = '700 122px Amiri'; const w = x.measureText(t).width; x.save(); x.translate(2048, r * 256 + 140); x.scale(3960 / w, 1); x.fillText(t, 0, 0); x.restore(); });
  return c;
}
export const band = (n) => { const [c, x] = cv(1024, 512); BANDS[n](x); return c; };
