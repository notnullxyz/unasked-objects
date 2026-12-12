"use strict";
// Odd heads: genome, signed-distance build, overhang sampling. Shared by the page and node tools.

// [name, min, max, integer?]
const GENES = [
  ['hw', .75, 1.35], ['hh', .85, 1.5], ['hd', .75, 1.25],          // head width, height, depth (x 18 mm)
  ['nl', 4, 18], ['nr', 9, 18],                                      // neck length, radius
  ['en', 1, 4, 1], ['er', 2.5, 6.5], ['es', .25, .85], ['ez', -.05, .45], ['bu', 0, 1], // eyes: count, size, spread, height, bulge
  ['j0', -1, 1], ['j1', -1, 1], ['j2', -1, 1], ['j3', -1, 1],        // per-eye height jitter (only with asymmetry)
  ['nL', 0, 20], ['nR', 2, 5.5], ['nz', -.95, .35],                  // snout length, radius, droop
  ['mw', 3, 14], ['mo', 1, 6], ['mz', -.55, -.25],                   // mouth width, opening, height
  ['eS', 0, 14], ['eA', .2, 1.5], ['ej', -1, 1],                     // ears: size, angle, asymmetry
  ['hn', 0, 3, 1], ['hL', 0, 32], ['hR', 2, 5], ['hT', -.7, .7],     // horns: count, length, radius, tilt
  ['br', 0, 1], ['jw', 0, 1], ['k', 1, 7], ['as', 0, 1],             // brow, jaw, blend, asymmetry
  ['ch', 0, 1], ['lp', 0, 1],                                        // cheeks, lips
];

// A plausible, fairly ordinary face. The weirdness dial interpolates away from this.
const NORMAL = {
  hw: 1, hh: 1.12, hd: 1, nl: 9, nr: 14, en: 2, er: 4.2, es: .5, ez: .18, bu: .25,
  j0: 0, j1: 0, j2: 0, j3: 0, nL: 9, nR: 3.5, nz: -.55, mw: 7, mo: 1.8, mz: -.42,
  eS: 6, eA: 1.0, ej: 0, hn: 0, hL: 0, hR: 3, hT: 0, br: .65, jw: .55, k: 3.5, as: 0,
  ch: .6, lp: .7,
};
const GENE_WEIGHT = { en: 3, hn: 2.5, hL: 2, as: 2, nL: 1.5, eS: 1.2 };

const rndF = (a, b) => a + Math.random() * (b - a);
const clampF = (v, a, b) => Math.max(a, Math.min(b, v));

// t = 0 gives near-normal faces, t = 1 the full range.
function randomFace(t = 1) {
  const g = {}, spread = .15 + .85 * t;
  for (const [n, a, b, isInt] of GENES) {
    if (isInt) g[n] = Math.random() < t ? Math.floor(rndF(a, b + 1 - 1e-9)) : NORMAL[n];
    else g[n] = clampF(NORMAL[n] + (rndF(a, b) - NORMAL[n]) * spread, a, b);
  }
  return g;
}

function mutateFace(p) {
  const g = { ...p };
  for (const [n, a, b, isInt] of GENES) {
    if (isInt) { if (Math.random() < .15) g[n] = clampF(g[n] + (Math.random() < .5 ? -1 : 1), a, b); }
    else if (Math.random() < .5) g[n] = clampF(g[n] + rndF(-1, 1) * (b - a) * .12, a, b);
  }
  return g;
}

// How far a genome strays from NORMAL, roughly 0 (ordinary) to 6+ (unhinged).
function faceWeird(g) {
  let w = 0;
  for (const [n, a, b] of GENES) w += Math.abs(g[n] - NORMAL[n]) / (b - a) * (GENE_WEIGHT[n] || 1);
  return w;
}
function facePointy(g) {
  return (g.nL > 3 ? g.nL : 0) + (g.hn > 0 && g.hL > 3 ? g.hL : 0) + (g.eS > 2 ? g.eS * 1.2 : 0);
}

// Primitives are packed 8 floats each, two vec4s for the shader:
//   ellipsoid: [cx,cy,cz, -(1+op), rx,ry,rz, 0]
//   round cone (union only): [ax,ay,az, r1, bx,by,bz, r2]
//   cylinder (base, hard union): [cx,cy,cz, r, 0,0,0, -height]
// ops: 0 union, 1 subtract, 3 late union (crisp), 4 late subtract (fine detail).
// Evaluation is in order, so build pushes unions, subtracts, late unions, late subtracts, base.
const MAX_PRIMS = 40;
const MAX_SEGS = 64;

// Stroke font on a 4 x 6 grid: each group "x1y1x2y2" is one stroke.
const FONT = {
  A: '0004 0426 2644 4440 0343', B: '0006 0636 3645 4534 0334 3443 4341 4130 3000', C: '4606 0600 0040',
  D: '0006 0626 2644 4442 4220 2000', E: '4606 0600 0040 0333', F: '4606 0600 0333', G: '4606 0600 0040 4042 4222',
  H: '0006 4046 0343', I: '0646 0040 2026', J: '4640 4020 2001', K: '0006 0346 0340', L: '0600 0040',
  M: '0006 0623 2346 4640', N: '0006 0640 4046', O: '0006 0646 4640 4000', P: '0006 0646 4643 4303',
  Q: '0006 0646 4640 4000 2240', R: '0006 0646 4643 4303 2340', S: '4606 0603 0343 4340 4000', T: '0646 2620',
  U: '0600 0040 4046', V: '0620 2046', W: '0610 1023 2330 3046', X: '0046 0640', Y: '0623 2346 2320',
  Z: '0646 4600 0040', 0: '0006 0646 4640 4000', 1: '1426 2620 1030', 2: '0646 4643 4303 0300 0040',
  3: '0646 4640 4000 1343', 4: '0603 0343 4640', 5: '4606 0603 0343 4340 4000', 6: '4606 0600 0040 4043 4303',
  7: '0646 4620', 8: '0006 0646 4640 4000 0343', 9: '4303 0306 0646 4640 4000', '-': '1333', '.': '2021', "'": '2625', ' ': '',
};
const cleanName = t => String(t || '').toUpperCase().replace(/[^A-Z0-9 .'-]/g, '').slice(0, 10);

// Lay engraved text around the front of the base wall. Coordinates are (arc length, height) in mm.
// scale: the print scale this model will be exported at; depth and stroke stay constant in real mm.
function makeText(name, R, baseH, scale = 1) {
  const chars = [...cleanName(name)];
  const strokes = chars.reduce((n, c) => n + (FONT[c] ? FONT[c].split(' ').filter(Boolean).length : 0), 0);
  if (!strokes) return null;
  const adv = 6, units = chars.length * adv - 2;
  const unit = Math.min(5.5, R * 2.0 / units * 6) / 6;
  const u0 = -units * unit / 2, v0 = (baseH - 6 * unit) / 2;
  const segs = [];
  chars.forEach((c, i) => {
    for (const g of (FONT[c] || '').split(' ').filter(Boolean)) {
      if (segs.length >= MAX_SEGS * 4) break;
      const [a, b, e, f] = [...g].map(Number);
      segs.push(u0 + (i * adv + a) * unit, v0 + b * unit, u0 + (i * adv + e) * unit, v0 + f * unit);
    }
  });
  const want = Math.max(.45 / scale, unit * .55), sw = Math.min(want, unit * .8);
  return { segs: Float32Array.from(segs), n: segs.length / 4, R, depth: Math.min(.7 / scale, 2), sw, v0, v1: v0 + 6 * unit, unit, tooSmall: want > unit * .8, letterMm: 6 * unit * scale };
}

// Solid region of the engraving (negative inside), or a large value away from the base wall.
function textSolid(x, y, z, T) {
  if (z < T.v0 - 1.5 || z > T.v1 + 1.5) return 1e3;
  const rxy = Math.hypot(x, y);
  if (rxy < T.R - 2 || y < 0) return 1e3;
  const u = Math.atan2(-x, y) * T.R, v = z;
  let best = 1e9;
  const S = T.segs;
  for (let i = 0; i < T.n; i++) {
    const o = i * 4, ax = S[o], ay = S[o + 1], bx = S[o + 2] - ax, by = S[o + 3] - ay;
    const px = u - ax, py = v - ay, l2 = bx * bx + by * by;
    const h = l2 > 0 ? clampF((px * bx + py * by) / l2, 0, 1) : 0;
    const dx = px - bx * h, dy = py - by * h;
    best = Math.min(best, dx * dx + dy * dy);
  }
  return Math.max(Math.sqrt(best) - T.sw, T.R - T.depth - rxy);
}

function buildFace(g, opts = {}) {
  const P = new Float32Array(MAX_PRIMS * 8);
  let n = 0;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  const ext = (x, y, z, r) => {
    lo[0] = Math.min(lo[0], x - r); lo[1] = Math.min(lo[1], y - r); lo[2] = Math.min(lo[2], z - r);
    hi[0] = Math.max(hi[0], x + r); hi[1] = Math.max(hi[1], y + r); hi[2] = Math.max(hi[2], z + r);
  };
  const put = (v) => { if (n >= MAX_PRIMS) return false; P.set(v, n * 8); n++; return true; };
  const ell = (op, c, r) => { if (put([c[0], c[1], c[2], -(1 + op), r[0], r[1], r[2], 0]) && (op === 0 || op === 3)) ext(c[0], c[1], c[2], Math.max(...r)); };
  const cone = (a, b, r1, r2) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (L < Math.abs(r1 - r2) + .5) { ell(0, a, [r1, r1, r1]); return; }
    if (put([a[0], a[1], a[2], r1, b[0], b[1], b[2], r2])) { const r = Math.max(r1, r2); ext(...a, r); ext(...b, r); }
  };

  const name = cleanName(opts.name), baseH = name.trim() ? 9 : 5, W = g.hw * 18, Dp = g.hd * 18, Hz = g.hh * 18;
  const nr = Math.min(g.nr, W * .95), baseR = Math.max(nr + 4, 20);
  const zc = baseH + g.nl + Hz * .75, asym = g.as > .6 ? (g.as - .6) * 2.5 : 0;
  const fy = (x, z) => Dp * Math.sqrt(Math.max(.04, 1 - (x / W) ** 2 - ((z - zc) / Hz) ** 2));
  const ez = zc + g.ez * Hz, zm = zc + g.mz * Hz;
  const eyes = [], js = [g.j0, g.j1, g.j2, g.j3], s = g.es * W * .8;
  for (let i = 0; i < g.en; i++) {
    const x = g.en === 1 ? 0 : -s + 2 * s * i / (g.en - 1), z = ez + js[i] * asym * 6;
    eyes.push([x, z, fy(x, z)]);
  }
  const bulge = g.bu > .5, er = g.er;
  const late = [], lateSub = [];

  // Unions
  ell(0, [0, 0, zc], [W, Dp, Hz]);
  cone([0, 0, baseH - 1], [0, 0, zc - Hz * .3], nr, nr * .85);
  if (g.jw > .25) ell(0, [0, Dp * .45, zc - Hz * .6], [W * .6, Dp * .55 * g.jw + 3, Hz * .35]);
  if (g.br > .4) ell(0, [0, fy(0, ez + er + 2) - 1, ez + er + 2], [W * .75, 4, 2.5 * g.br + 1]);
  if (g.ch > .3) for (const sd of [-1, 1]) {
    const x = sd * W * .5, z = zc - .15 * Hz;
    ell(0, [x, fy(x, z) - 6 + g.ch * 2, z], [W * .28, 5 + g.ch * 3, Hz * .22]);
  }
  for (const [x, z, y] of eyes) {
    if (bulge) {
      const cy = y - er * .35;
      ell(0, [x, cy, z], [er, er, er]);
      lateSub.push([[x, cy + er * 1.12, z], [er * .4, er * .4, er * .4]]);
    } else {
      const cy = y - er * .45;
      late.push([[x, cy, z], [er * .8, er * .8, er * .8]]);
      lateSub.push([[x, cy + er * .92, z], [er * .32, er * .32, er * .32]]);
    }
  }
  if (g.nL > 3) {
    const zn = zc - .1 * Hz, st = [0, fy(0, zn) - 1, zn], l = Math.hypot(1, g.nz), d = [0, 1 / l, g.nz / l];
    const tip = [0, st[1] + d[1] * g.nL, st[2] + d[2] * g.nL];
    cone(st, tip, g.nR + 1.5, g.nR * .6);
    if (g.nz < -.15) for (const sd of [-1, 1])
      lateSub.push([[sd * g.nR * .5, tip[1] - g.nR * .1, tip[2] - g.nR * .55], [g.nR * .3, g.nR * .3, g.nR * .3]]);
  }
  if (g.eS > 2) for (const sd of [-1, 1]) {
    const a = g.eA + sd * g.ej * asym * .5, st = [sd * W * .85, 0, zc], L = g.eS * 1.4;
    cone(st, [st[0] + sd * Math.cos(a) * L, 0, zc + Math.sin(a) * L], g.eS * .35 + 1.5, g.eS * .15 + 1);
  }
  if (g.hn > 0 && g.hL > 3) {
    const xs = g.hn === 1 ? [0] : g.hn === 2 ? [-W * .45, W * .45] : [-W * .5, 0, W * .5];
    for (const x of xs) {
      const zs = zc + Hz * Math.sqrt(Math.max(.05, 1 - (x / W) ** 2)) * .9, dv = [x / W * .5, g.hT, 1], l = Math.hypot(...dv);
      cone([x, 0, zs], [x + dv[0] / l * g.hL, dv[1] / l * g.hL, zs + dv[2] / l * g.hL], g.hR + 1, Math.max(.8, g.hR * .25));
    }
  }
  if (g.lp > .3) {
    const gap = g.mo * .6 + .6, th = .8 + g.lp * 1.4;
    for (const sd of [1, -1]) {
      const z = zm + sd * (gap + th * .6);
      late.push([[0, fy(0, z) - .4, z], [g.mw * .95, 2.6, th]]);
    }
  }

  // Subtracts
  ell(1, [0, fy(0, zm) + 1.5, zm], [g.mw, 5, g.mo * .6 + .6]);
  if (!bulge) for (const [x, z, y] of eyes) ell(1, [x, y + er * .25, z], [er, er, er]);

  // Late unions, late subtracts, then the base
  for (const [c, r] of late) ell(3, c, r);
  for (const [c, r] of lateSub) ell(4, c, r);
  put([0, 0, 0, baseR, 0, 0, 0, -baseH]); ext(0, 0, 0, baseR);

  const xr = Math.max(-lo[0], hi[0]), yr = Math.max(-lo[1], hi[1]), zTop = hi[2];
  const text = name.trim() ? makeText(name, baseR, baseH, opts.scale || 1) : null;
  return { P, n, K: g.k, baseH, xr, yr, zTop, text, name };
}

function sdMap(x, y, z, d) {
  const P = d.P, K = d.K;
  let r = 1e5;
  for (let i = 0; i < d.n; i++) {
    const o = i * 8, aw = P[o + 3], bw = P[o + 7];
    let s, op;
    if (aw < 0) {
      op = -aw - 1;
      const px = x - P[o], py = y - P[o + 1], pz = z - P[o + 2], rx = P[o + 4], ry = P[o + 5], rz = P[o + 6];
      const a = px / rx, b = py / ry, c = pz / rz, k0 = Math.sqrt(a * a + b * b + c * c);
      const e = a / rx, f = b / ry, h = c / rz, k1 = Math.sqrt(e * e + f * f + h * h);
      s = k0 * (k0 - 1) / Math.max(k1, 1e-4);
    } else if (bw < 0) {
      op = 2;
      const dx = Math.hypot(x - P[o], y - P[o + 1]) - aw, h2 = -bw / 2, dz = Math.abs(z - P[o + 2] - h2) - h2;
      s = Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
    } else {
      op = 0;
      const ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 4] - ax, by = P[o + 5] - ay, bz = P[o + 6] - az, r1 = aw, r2 = bw;
      const l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
      const px = x - ax, py = y - ay, pz = z - az;
      const yy = px * bx + py * by + pz * bz, zz = yy - l2;
      const qx = px * l2 - bx * yy, qy = py * l2 - by * yy, qz = pz * l2 - bz * yy;
      const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zz) * a2 * z2 > k) s = Math.sqrt(x2 + z2) * il2 - r2;
      else if (Math.sign(yy) * a2 * y2 < k) s = Math.sqrt(x2 + y2) * il2 - r1;
      else s = (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
    }
    if (op === 0 || op === 3) {
      const kk = op === 0 ? K : K * .35, h = clampF(.5 + .5 * (s - r) / kk, 0, 1);
      r = s * (1 - h) + r * h - kk * h * (1 - h);
    } else if (op === 1 || op === 4) {
      const kk = op === 1 ? K * .6 : .6, h = clampF(.5 - .5 * (r + s) / kk, 0, 1);
      r = r * (1 - h) - s * h + kk * h * (1 - h);
    } else r = Math.min(r, s);
  }
  if (d.text) r = Math.max(r, -textSolid(x, y, z, d.text));
  return Math.max(r, -z);
}

function sdNormal(x, y, z, d) {
  const e = .05;
  const a = sdMap(x + e, y - e, z - e, d), b = sdMap(x - e, y - e, z + e, d), c = sdMap(x - e, y + e, z - e, d), f = sdMap(x + e, y + e, z + e, d);
  const nx = a - b - c + f, ny = -a - b + c + f, nz = -a + b - c + f, l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

// Project random points onto the surface; return how far down each faces (-normal.z).
function sampleOverhang(d) {
  const out = [], zb = d.baseH + .6;
  for (let i = 0; i < 420; i++) {
    let x = rndF(-d.xr, d.xr), y = rndF(-d.yr, d.yr), z = rndF(zb, d.zTop);
    for (let it = 0; it < 4; it++) {
      const v = sdMap(x, y, z, d), nn = sdNormal(x, y, z, d);
      x -= v * nn[0]; y -= v * nn[1]; z -= v * nn[2];
    }
    if (z <= zb || Math.abs(sdMap(x, y, z, d)) > .15) continue;
    out.push(-sdNormal(x, y, z, d)[2]);
  }
  return Float32Array.from(out);
}

function overFrac(samples, limDeg) {
  if (!samples.length) return 1;
  const sl = Math.sin(limDeg * Math.PI / 180);
  let b = 0;
  for (const v of samples) if (v > sl) b++;
  return b / samples.length;
}

// Build a head for printing at a target height (mm). Returns the model and the estimated scale.
function headForPrint(g, name, height) {
  const base = buildFace(g, { name });
  if (!height) return { d: base, scale: 1 };
  const scale = height / base.zTop;
  return { d: cleanName(name).trim() ? buildFace(g, { name, scale }) : base, scale };
}

if (typeof module !== "undefined") module.exports = { headForPrint, GENES, NORMAL, MAX_PRIMS, MAX_SEGS, FONT, cleanName, makeText, textSolid, randomFace, mutateFace, buildFace, sdMap, sdNormal, sampleOverhang, overFrac, faceWeird, facePointy };
