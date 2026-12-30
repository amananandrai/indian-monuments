// The dancers, musicians and attendants of Konark, each sculpted as one skin from a signed distance
// field (js/sdf.js): about 2 units tall, on y = 0, facing +z, the body thrown into the three bends
// of the tribhanga, with the heavy earrings, girdle, bangles and coiled hair of Odishan carving.
import { ellipsoid as E, cone, chain, blend, carve, mirrorX, sculpt, torus, sphere } from '/js/sdf.js';

const loop = (c, rx, rz, r, tilt = 0, n = 22) => chain(Array.from({ length: n + 1 }, (_, k) => { const a = k / n * Math.PI * 2; return [c[0] + Math.cos(a) * rx, c[1] + Math.cos(a) * tilt - Math.max(0, Math.sin(a)) * 0.02, c[2] + Math.sin(a) * rz, r]; }), 0.01);
// Each pose: how far the hips swing, the elbows and hands (left is -x), what is held, the legs.
const POSES = {
  dancer: { sway: 0.11, L: [[-0.44, 1.72, 0.02], [-0.16, 2.0, 0.06]], R: [[0.4, 1.2, 0.08], [0.16, 1.08, 0.2]], leg: 'bent' },
  drummer: { sway: 0.05, L: [[-0.42, 1.22, 0.06], [-0.35, 1.08, 0.24]], R: [[0.42, 1.22, 0.06], [0.35, 1.08, 0.24]], drum: true },
  cymbals: { sway: -0.08, L: [[-0.4, 1.28, 0.1], [-0.08, 1.42, 0.27]], R: [[0.4, 1.28, 0.1], [0.08, 1.42, 0.27]], discs: true },
  flute: { sway: 0.1, L: [[-0.38, 1.36, 0.14], [-0.1, 1.68, 0.2]], R: [[0.36, 1.42, 0.16], [0.2, 1.68, 0.2]], flute: true, leg: 'cross' },
  mirror: { sway: -0.11, L: [[-0.4, 1.24, 0.04], [-0.22, 1.02, 0.12]], R: [[0.42, 1.36, 0.12], [0.3, 1.7, 0.22]], mirror: true, leg: 'cross' },
  branch: { sway: 0.12, L: [[-0.36, 1.85, 0], [-0.3, 2.12, 0.04]], R: [[0.4, 1.24, 0.02], [0.24, 1.0, 0.1]], leg: 'cross' },
  lover: { sway: 0.06, man: true, L: [[-0.4, 1.26, 0.06], [-0.3, 1.0, 0.16]], R: [[0.42, 1.32, 0.1], [0.52, 1.5, 0.16]] },
  guard: { sway: 0.0, man: true, L: [[-0.4, 1.24, 0.04], [-0.24, 1.02, 0.14]], R: [[0.42, 1.24, 0.1], [0.44, 1.42, 0.26]], staff: true },
};
function field(pose) {
  const P = POSES[pose], s = P.sway, m = P.man, hx = s, cx = -s * 0.45, hd = [s * 0.35, 1.8, 0.04], W = m ? 0.9 : 1;
  const hip = (k) => [hx + k * 0.1, 0.98 + k * s * 0.35, 0];
  const legs = [], leg = (k, knee, foot, turn) => {
    const h = hip(k);
    legs.push([cone(h, knee, 0.125 * (m ? 0.9 : 1), 0.082), 0.08], [cone(knee, [foot[0], foot[1] + 0.07, foot[2]], 0.08, 0.045), 0.035], [E([foot[0] + turn * 0.05, foot[1] + 0.035, foot[2] + 0.06], [0.052, 0.04, 0.11]), 0.035], [torus([foot[0], foot[1] + 0.13, foot[2]], 0.056, 0.014), 0.008]);
  };
  const main = s >= 0 ? 1 : -1;
  leg(main, [hx * 0.7 + main * 0.09, 0.52, 0.03], [hx * 0.3 + main * 0.07, 0, 0], main);
  if (P.leg === 'bent') leg(-main, [hx - main * 0.27, 0.6, 0.12], [-main * 0.13, 0.03, 0.02], -main * 1.6);
  else if (P.leg === 'cross') leg(-main, [hx - main * 0.02, 0.55, 0.13], [hx * 0.3 + main * 0.17, 0, 0.1], main * 0.5);
  else leg(-main, [hx * 0.6 - main * 0.12, 0.52, 0.07], [-main * 0.13, 0, 0.05], -main);
  const sh = (k) => [cx + k * 0.215 * (m ? 1.12 : 1), 1.53 - k * s * 0.25, 0];
  const arm = ([el, ha], k) => [
    [E(sh(k), [0.075, 0.075, 0.07]), 0.05], [cone(sh(k), el, 0.057, 0.044), 0.03], [cone(el, ha, 0.045, 0.03), 0.025], [E(ha, [0.036, 0.045, 0.034]), 0.02],
    [torus([ha[0] * 0.8 + el[0] * 0.2, ha[1] * 0.8 + el[1] * 0.2, ha[2] * 0.8 + el[2] * 0.2], 0.036, 0.012), 0.008],
    [E([sh(k)[0] * 0.55 + el[0] * 0.45, sh(k)[1] * 0.55 + el[1] * 0.45, el[2] * 0.45 + 0.03], [0.045, 0.03, 0.045]), 0.012]];
  const parts = [
    [E([hx, 0.98, 0], [0.205 * W, 0.15, 0.15]), 0], ...legs,
    [cone([hx * 0.8, 1.06, 0], [cx, 1.36, 0], 0.12 * (m ? 1.05 : 0.93), 0.125), 0.08],
    [E([cx, 1.45, 0.005], [0.165 * (m ? 1.12 : 1), 0.14, 0.11]), 0.07],
    ...(m ? [[E([cx, 1.48, 0.06], [0.15, 0.09, 0.07]), 0.05]] : [[sphere([cx - 0.082, 1.46, 0.105], 0.078), 0.02], [sphere([cx + 0.082, 1.46, 0.105], 0.078), 0.02]]),
    ...arm(P.L, -1), ...arm(P.R, 1),
    [cone([cx, 1.55, 0], [hd[0], 1.7, 0.02], 0.06, 0.052), 0.03],
    // The head: a full oval face, brow, nose, lips; the hair drawn back into a great coil.
    [E(hd, [0.098, 0.125, 0.105]), 0.03], [E([hd[0], hd[1] - 0.045, hd[2] + 0.045], [0.07, 0.06, 0.06]), 0.04],
    [cone([hd[0], hd[1] + 0.02, hd[2] + 0.1], [hd[0], hd[1] - 0.025, hd[2] + 0.118], 0.012, 0.018), 0.012],
    [E([hd[0], hd[1] - 0.062, hd[2] + 0.1], [0.032, 0.013, 0.014]), 0.008],
    ...[-1, 1].flatMap((k) => [[E([hd[0] + k * 0.04, hd[1] + 0.018, hd[2] + 0.088], [0.024, 0.014, 0.014]), 0.006], [E([hd[0] + k * 0.042, hd[1] + 0.045, hd[2] + 0.088], [0.036, 0.008, 0.014]), 0.008], [torus([hd[0] + k * 0.115, hd[1] - 0.03, hd[2] - 0.0], 0.042, 0.02), 0.01], [E([hd[0] + k * 0.115, hd[1] - 0.03, hd[2] + 0.01], [0.03, 0.045, 0.045]), 0.01]]),
    ...(m ? [[E([hd[0], hd[1] + 0.1, hd[2] - 0.01], [0.105, 0.07, 0.11]), 0.02], [cone([hd[0], hd[1] + 0.12, hd[2] - 0.01], [hd[0], hd[1] + 0.27, hd[2] - 0.02], 0.085, 0.03), 0.02]]
      : [[E([hd[0], hd[1] + 0.06, hd[2] - 0.03], [0.112, 0.1, 0.11]), 0.015], [E([hd[0] - 0.09 * main, hd[1] + 0.09, hd[2] - 0.07], [0.1, 0.09, 0.09]), 0.02], [E([hd[0], hd[1] + 0.15, hd[2] + 0.03], [0.035, 0.035, 0.03]), 0.01]]),
    [loop([hd[0], hd[1] + 0.062, hd[2] - 0.005], 0.104, 0.112, 0.011, 0), 0.008],
    // Necklaces, the breast band's end, the girdle in three strands with its swags, the sash.
    [loop([cx, 1.575, 0.01], 0.085, 0.09, 0.012, 0), 0.006], [chain([[cx - 0.1, 1.57, 0.06, 0.012], [cx - 0.05, 1.44, 0.175, 0.012], [cx, 1.38, 0.15, 0.022], [cx + 0.05, 1.44, 0.175, 0.012], [cx + 0.1, 1.57, 0.06, 0.012]], 0.01), 0.008],
    [loop([hx, 1.06, 0], 0.185 * W, 0.148, 0.017, s * 0.35), 0.006], [loop([hx, 1.02, 0], 0.205 * W, 0.16, 0.013, s * 0.35), 0.006],
    ...[-2, -1, 0, 1, 2].map((k) => [chain([[hx + k * 0.062, 1.0, 0.155 - Math.abs(k) * 0.02, 0.012], [hx + k * 0.066, 0.9, 0.165 - Math.abs(k) * 0.02, 0.018]], 0.01), 0.008]),
    [chain([[hx + 0.02, 1.0, 0.16, 0.03], [hx * 0.8 + 0.01, 0.75, 0.15, 0.036], [hx * 0.5, 0.5, 0.12, 0.02]], 0.03), 0.02],
  ];
  if (P.drum) parts.push([cone([-0.34, 1.06, 0.27], [0, 1.06, 0.29], 0.1, 0.145), 0.01], [cone([0, 1.06, 0.29], [0.34, 1.06, 0.27], 0.145, 0.1), 0.01], [chain([[-0.2, 1.1, 0.3, 0.015], [-0.14, 1.5, 0.12, 0.015], [0, 1.6, 0.02, 0.015]], 0.02), 0.01], ...[-0.26, -0.13, 0, 0.13, 0.26].map((x) => [(a, b, c) => Math.max(Math.abs(a - x) - 0.012, Math.hypot(b - 1.06, c - 0.28) - 0.16 + Math.abs(x) * 0.14), 0.006]));
  if (P.discs) parts.push([E([-0.04, 1.44, 0.3], [0.025, 0.1, 0.1]), 0.006], [E([0.04, 1.44, 0.3], [0.025, 0.1, 0.1]), 0.006]);
  if (P.flute) parts.push([cone([-0.14, 1.735, 0.2], [0.46, 1.66, 0.2], 0.018, 0.016), 0.006]);
  if (P.mirror) parts.push([cone([0.3, 1.7, 0.23], [0.27, 1.82, 0.23], 0.014, 0.014), 0.006], [E([0.25, 1.9, 0.23], [0.085, 0.095, 0.022]), 0.006]);
  if (P.staff) parts.push([cone([0.45, 0.02, 0.28], [0.45, 1.95, 0.24], 0.022, 0.022), 0.01], [E([0.45, 2.0, 0.24], [0.055, 0.09, 0.05]), 0.02]);
  if (P.leg === 'cross' && pose === 'branch') parts.push([chain([[-0.55, 1.95, -0.02, 0.03], [-0.3, 2.16, 0, 0.035], [0.05, 2.2, -0.02, 0.03]], 0.03), 0.02]);
  return { f: blend(parts), lo: [-0.68, -0.03, -0.3], hi: [0.68, 2.32, 0.5] };
}
export const FIGURES = Object.keys(POSES);
export const dancerGeo = (pose, h = 0.02) => sculpt(`konark-${pose}-${h}`, () => field(pose), { h, reach: 0.09, wear: 0.3 });
