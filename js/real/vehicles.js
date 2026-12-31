import * as THREE from 'three';
import { Modern } from './modern.js';

// Airliners and cars, in plain colours: no airline's name or badge. Nose to +x, wheels on y = 0.
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
// A skin over rings of points, each ring the same count; colour by (ring, point).
function skin(b, rings, colour, closed = true) {
  const n = rings[0].length, P = (i, k) => rings[Math.min(rings.length - 1, Math.max(0, i))][closed ? (k + n) % n : Math.min(n - 1, Math.max(0, k))], id = [];
  for (let i = 0; i < rings.length; i++) { id.push([]); for (let k = 0; k < n; k++) { const t = P(i, k + 1).clone().sub(P(i, k - 1)), u = P(i + 1, k).clone().sub(P(i - 1, k)), N = t.cross(u); if (N.lengthSq() < 1e-10) N.set(1, 0, 0); b.c(colour(i, k)); id[i].push(b.vert(P(i, k), N.normalize())); } }
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < (closed ? n : n - 1); k++) { const l = (k + 1) % n; b.i.push(id[i][k], id[i][l], id[i + 1][l], id[i][k], id[i + 1][l], id[i + 1][k]); }
}
// size 'narrow' (37.6 m long, 35.8 m across) or 'wide' (57 m, 60 m).
export function airlinerGeometry({ size = 'narrow', tail = '#b8322a', engine = '#d9dcde', belly = '#c9cdd0', low = false }) {
  const wide = size === 'wide', L = wide ? 57 : 37.6, R = wide ? 2.9 : 1.98, span = wide ? 60 : 35.8, hy = wide ? 5.4 : 3.95, b = new Modern(), m = low ? 12 : 28, WHITE = '#eef0f0', DARK = '#20262b';
  // The fuselage: blunt at the nose, drawn up to the tail.
  const F = [[0, 0.02, -0.28], [0.006, 0.24, -0.26], [0.018, 0.42, -0.22], [0.04, 0.63, -0.15], [0.07, 0.81, -0.08], [0.105, 0.94, -0.03], [0.145, 1, 0], [0.3, 1, 0], [0.45, 1, 0], [0.62, 1, 0], [0.7, 0.96, 0.03], [0.78, 0.84, 0.13], [0.86, 0.63, 0.29], [0.93, 0.39, 0.46], [0.98, 0.2, 0.58], [1, 0.08, 0.63]];
  skin(b, F.map(([t, r, dy]) => Array.from({ length: m }, (_, k) => { const a = -k / m * PI * 2; return V((0.5 - t) * L, hy + dy * R + Math.cos(a) * r * R, Math.sin(a) * r * R); })), (i, k) => (Math.cos(k / m * PI * 2) < -0.35 ? belly : WHITE));
  // Cabin windows, doors and the flight deck's panes, laid just proud of the skin.
  const pane = (x0, x1, a0, a1, r, c, r1 = r, dy0 = 0, dy1 = dy0) => { b.c(c); for (const s of [-1, 1]) { const q = (x, a, rr, dy) => V(x, hy + dy * R + Math.sin(a) * (rr * R + 0.015), s * Math.cos(a) * (rr * R + 0.015)), p = [q(x0, a0, r, dy0), q(x1, a0, r1, dy1), q(x1, a1, r1, dy1), q(x0, a1, r, dy0)]; s > 0 ? b.quad(...p, null, 0, 1) : b.quad(p[1], p[0], p[3], p[2], null, 0, 1); } };
  const n = low ? 14 : wide ? 46 : 32; for (let i = 0; i < n; i++) { const x = lerp(L * 0.36, -L * 0.24, (i + 0.5) / n), w = low ? L * 0.6 / n * 0.8 : 0.26; if (Math.abs(x - L * 0.07) < 0.5) continue; pane(x - w / 2, x + w / 2, 0.16, 0.16 + 0.36 / R, 1, DARK); }
  for (const x of [L * 0.375, -L * 0.255]) for (const [u, v] of [[-0.46, -0.42], [0.42, 0.46]]) pane(x + u, x + v, -0.12, 0.75, 1, '#8c9296');
  pane(L * 0.41, L * 0.432, 0.42, 0.78, 0.86, DARK, 0.76, -0.06, -0.09); pane(L * 0.434, L * 0.455, 0.36, 0.72, 0.75, DARK, 0.64, -0.095, -0.145);
  // Wings, tailplanes, fin: sections of a thin aerofoil. [x of the leading edge, y, z, chord, thickness]
  const foil = (S, colour, up = false) => { const T = [[0, 0], [0.03, 0.55], [0.12, 0.95], [0.32, 1], [0.65, 0.6], [1, 0.04], [0.65, -0.32], [0.32, -0.55], [0.12, -0.55], [0.03, -0.35]]; for (const s of up ? [1] : [-1, 1]) { const rings = S.map(([x, y, z, c, t]) => T.map(([u, v]) => (up ? V(x - u * c, y, v * t * 0.5 + z) : V(x - u * c, y + v * t * 0.5, s * z)))); if (up || s > 0) rings.forEach((r) => r.reverse()); skin(b, rings, () => colour); const e = rings[rings.length - 1]; b.c(colour); for (let k = 1; k + 1 < e.length; k++) b.quad(e[0], e[k], e[k + 1], e[0].clone().lerp(e[k + 1], 0.5), null, 0, 1); } };
  const wy = hy - R * 0.62, h = span / 2; foil([[L * 0.13, wy, R * 0.5, L * 0.2, L * 0.022], [L * 0.02, wy + h * 0.045, h * 0.36, L * 0.115, L * 0.012], [-L * 0.135, wy + h * 0.13, h * 0.95, L * 0.045, L * 0.005], [-L * 0.165, wy + h * 0.17, h * 0.99, L * 0.03, L * 0.004], [-L * 0.185, wy + h * 0.24, h, L * 0.016, L * 0.003]], '#c4c9cc');
  foil([[-L * 0.385, hy + R * 0.5, R * 0.3, L * 0.105, L * 0.01], [-L * 0.455, hy + R * 0.75, span * 0.18, L * 0.04, L * 0.004]], '#cdd1d3'); foil([[-L * 0.32, hy + R * 0.85, 0, L * 0.16, L * 0.014], [-L * 0.37, hy + R * 1.5, 0, L * 0.125, L * 0.012], [-L * 0.455, hy + R * (wide ? 4.4 : 4.7), 0, L * 0.055, L * 0.006]], tail, true);
  // Engines on their pylons, and the wheels.
  const er = wide ? 1.75 : 1.12, el = wide ? 5.8 : 4, ex = L * 0.115, ey = wy - er * 0.72, ez = h * 0.33, q = low ? 10 : 22;
  for (const s of [-1, 1]) { const E = [[0.36, 0.02, DARK], [0.36, 0.86, DARK], [0.5, 0.9, '#aeb4b8'], [0.53, 0.96, '#aeb4b8'], [0.5, 1.02, engine], [0.25, 1.08, engine], [-0.1, 1.04, engine], [-0.38, 0.82, engine], [-0.4, 0.62, '#5b6064'], [-0.62, 0.36, '#5b6064'], [-0.74, 0.04, '#5b6064']]; skin(b, E.map(([t, r]) => Array.from({ length: q }, (_, k) => { const a = -k / q * PI * 2; return V(ex + t * el, ey + Math.cos(a) * r * er, s * ez + Math.sin(a) * r * er); })), (i) => E[i][2]); b.c('#d5d9db').at().block(el * 0.62, er * 0.75, 0.3, ex - el * 0.3, ey + er * 0.72, s * ez);
    b.c('#8d9397').block(0.3, hy - R - 0.1, 0.3, -L * 0.025, 0.4, s * R * 1.35); const wh = (x, z, r, w) => { b.c('#1b1c1e'); skin(b, [[-w / 2, 0.05], [-w / 2, r], [w / 2, r], [w / 2, 0.05]].map(([d, rr]) => Array.from({ length: low ? 8 : 14 }, (_, k) => { const a = k / (low ? 8 : 14) * PI * 2; return V(x + Math.cos(a) * rr, r + Math.sin(a) * rr, z + d); })), () => '#1b1c1e'); }; for (const dx of wide ? [-0.75, 0.75] : [0]) for (const dz of [-0.4, 0.4]) wh(-L * 0.025 + dx, s * R * 1.35 + dz, 0.6, 0.4); wh(L * 0.375, s * 0.25, 0.42, 0.28); }
  b.c('#8d9397').block(0.24, hy - R - 0.1, 0.24, L * 0.375, 0.3, 0); return { geo: b.geometry(), L, R, hy, door: L * 0.375 };
}
// A small saloon car, 4.1 m long; roof: a taxi's roof is yellow over black.
export function carGeometry(body, roof = body, low = false) {
  const b = new Modern(), W = 0.84, S = [[-2.05, 0.35, 0.72], [-1.95, 0.28, 0.98], [-1.2, 0.25, 1.02], [0.9, 0.25, 0.98], [1.8, 0.27, 0.86], [2.05, 0.36, 0.7]], T = [[-1.75, 0.98, 0.02], [-1.05, 1.0, 0.46], [0.1, 1.0, 0.47], [0.95, 0.97, 0.02]];
  skin(b, S.map(([x, y0, y1]) => [V(x, y0, W * 0.92), V(x, (y0 + y1) / 2, W), V(x, y1 - 0.06, W * 0.96), V(x, y1, W * 0.86), V(x, y1, -W * 0.86), V(x, y1 - 0.06, -W * 0.96), V(x, (y0 + y1) / 2, -W), V(x, y0, -W * 0.92)].reverse()), () => body);
  skin(b, T.map(([x, y, h]) => [V(x, y, W * 0.86), V(x, y + h * 0.86, W * 0.7), V(x, y + h * 0.86, -W * 0.7), V(x, y, -W * 0.86)].reverse()), () => '#1d2327', false); b.c(roof).at().block(1.35, 0.06, W * 1.42, -0.48, 1.4, 0);
  for (const e of [-1, 1]) { b.c(body); const x = e * 2.06; b.quad(...(e > 0 ? [V(x, 0.38, W * 0.9), V(x, 0.38, -W * 0.9), V(x, 0.7, -W * 0.86), V(x, 0.7, W * 0.86)] : [V(x, 0.35, -W * 0.9), V(x, 0.35, W * 0.9), V(x, 0.72, W * 0.86), V(x, 0.72, -W * 0.86)]), null, 0, 1); }
  b.c('#17181a'); for (const x of [-1.25, 1.25]) for (const s of [-1, 1]) skin(b, [[0.86, 0.02], [0.86, 0.31], [0.66, 0.31]].map(([z, r]) => Array.from({ length: low ? 6 : 12 }, (_, k) => { const a = s * k / (low ? 6 : 12) * PI * 2; return V(x + Math.cos(a) * r, 0.31 + Math.sin(a) * r, s * z); })), () => '#17181a'); return b.geometry();
}
