"use strict";
// SDF to watertight triangle mesh (naive surface nets) and binary STL.
// Works in the browser and in node. Depends on sdMap/sdNormal from sdf-heads.js.

// Sample the field slice by slice so the browser can yield between slices.
// onProgress(fraction) is called per slice; returns a promise of {pos, tris}.
function meshFace(d, h, onProgress, yieldFn, shift) {
  const mapFn = typeof sdMap !== 'undefined' ? sdMap : require('./sdf-heads.js').sdMap;
  const normFn = typeof sdNormal !== 'undefined' ? sdNormal : require('./sdf-heads.js').sdNormal;
  const pad = 3 * h + 2 + d.K / 3;
  const sh = shift || 0;
  const x0 = -d.xr - pad + sh * h, y0 = -d.yr - pad + sh * 0.7 * h, z0 = -pad + sh * 0.3 * h;
  const nx = Math.ceil((2 * d.xr + 2 * pad) / h) + 1;
  const ny = Math.ceil((2 * d.yr + 2 * pad) / h) + 1;
  const nz = Math.ceil((d.zTop + 2 * pad) / h) + 1;
  const sxy = nx * ny;
  const F = new Float32Array(sxy * nz);
  const tick = yieldFn || (() => Promise.resolve());

  return (async () => {
    // Narrow band: sample a coarse grid first, then evaluate the fine grid exactly only
    // where the coarse distance says the surface could be near. Far points inherit the
    // coarse value, which has the right sign, and never sit on a sign-changing edge.
    const S = 4, cnx = Math.ceil((nx - 1) / S) + 1, cny = Math.ceil((ny - 1) / S) + 1, cnz = Math.ceil((nz - 1) / S) + 1;
    const C = new Float32Array(cnx * cny * cnz);
    for (let c = 0; c < cnz; c++) {
      for (let b = 0; b < cny; b++)
        for (let a = 0; a < cnx; a++) C[(c * cny + b) * cnx + a] = mapFn(x0 + a * S * h, y0 + b * S * h, z0 + c * S * h, d);
      if (onProgress && c % 4 === 0) { onProgress(0.1 * c / cnz); await tick(); }
    }
    const band = (S * .5 * Math.sqrt(3)) * h * 1.6 + 3 * h + 1;
    for (let k = 0; k < nz; k++) {
      const z = z0 + k * h, ck = Math.min(cnz - 1, Math.round(k / S));
      for (let j = 0; j < ny; j++) {
        const y = y0 + j * h, row = k * sxy + j * nx, cj = Math.min(cny - 1, Math.round(j / S));
        for (let i = 0; i < nx; i++) {
          const cv0 = C[(ck * cny + cj) * cnx + Math.min(cnx - 1, Math.round(i / S))];
          F[row + i] = Math.abs(cv0) > band ? cv0 : mapFn(x0 + i * h, y, z, d);
        }
      }
      if (onProgress && k % 4 === 0) { onProgress(0.1 + 0.75 * k / nz); await tick(); }
    }

    // One vertex per cell that the surface passes through.
    const V = new Int32Array(sxy * nz).fill(-1);
    const pos = [];
    const corners = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
    const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    const cv = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) {
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          let neg = 0;
          for (let c = 0; c < 8; c++) {
            const o = corners[c];
            cv[c] = F[(k + o[2]) * sxy + (j + o[1]) * nx + i + o[0]];
            if (cv[c] < 0) neg++;
          }
          if (neg === 0 || neg === 8) continue;
          let ax = 0, ay = 0, az = 0, n = 0;
          for (const [a, b] of edges) {
            const fa = cv[a], fb = cv[b];
            if ((fa < 0) === (fb < 0)) continue;
            const t = fa / (fa - fb), A = corners[a], B = corners[b];
            ax += A[0] + (B[0] - A[0]) * t;
            ay += A[1] + (B[1] - A[1]) * t;
            az += A[2] + (B[2] - A[2]) * t;
            n++;
          }
          let px = x0 + (i + ax / n) * h, py = y0 + (j + ay / n) * h, pz = z0 + (k + az / n) * h;
          // Pull the vertex onto the true surface, but never out of its cell.
          for (let it = 0; it < 2; it++) {
            const v = mapFn(px, py, pz, d), nn = normFn(px, py, pz, d);
            px -= v * nn[0]; py -= v * nn[1]; pz -= v * nn[2];
          }
          const lo = [x0 + i * h, y0 + j * h, z0 + k * h];
          px = Math.min(Math.max(px, lo[0]), lo[0] + h);
          py = Math.min(Math.max(py, lo[1]), lo[1] + h);
          pz = Math.min(Math.max(pz, lo[2]), lo[2] + h);
          V[k * sxy + j * nx + i] = pos.length / 3;
          pos.push(px, py, pz);
        }
      }
      if (onProgress && k % 8 === 0) { onProgress(0.85 + 0.1 * k / nz); await tick(); }
    }

    // One quad per grid edge with a sign change, wound so normals point outwards.
    const tris = [];
    const cell = (i, j, k) => V[k * sxy + j * nx + i];
    const quad = (a, b, c, e, flip) => {
      if (a < 0 || b < 0 || c < 0 || e < 0) return;
      if (flip) tris.push(a, e, c, a, c, b); else tris.push(a, b, c, a, c, e);
    };
    for (let k = 1; k < nz - 1; k++) {
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const f0 = F[k * sxy + j * nx + i] < 0;
          if (i < nx - 1 && f0 !== (F[k * sxy + j * nx + i + 1] < 0))
            quad(cell(i, j - 1, k - 1), cell(i, j, k - 1), cell(i, j, k), cell(i, j - 1, k), !f0);
          if (j < ny - 1 && f0 !== (F[k * sxy + (j + 1) * nx + i] < 0))
            quad(cell(i - 1, j, k - 1), cell(i - 1, j, k), cell(i, j, k), cell(i, j, k - 1), !f0);
          if (k < nz - 1 && f0 !== (F[(k + 1) * sxy + j * nx + i] < 0))
            quad(cell(i - 1, j - 1, k), cell(i, j - 1, k), cell(i, j, k), cell(i - 1, j, k), !f0);
        }
      }
    }
    if (onProgress) onProgress(1);
    return { pos: Float32Array.from(pos), tris: Uint32Array.from(tris) };
  })();
}

// Count edges not shared by exactly two triangles (0 means watertight).
function badEdges(m) {
  const T = m.tris, E = new Map();
  for (let t = 0; t < T.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = T[t + e], b = T[t + (e + 1) % 3], k = a < b ? a * 4294967296 + b : b * 4294967296 + a;
      E.set(k, (E.get(k) || 0) + 1);
    }
  let bad = 0;
  for (const v of E.values()) if (v !== 2) bad++;
  return bad;
}

// Mesh, and if any pinch edges appear, nudge the grid and try again (up to 7 tries, finer each round).
async function meshFaceClean(d, h, onProgress, yieldFn) {
  let best = null, bestBad = Infinity;
  const tries = [[1, 0], [1, 0.37], [1, 0.61], [0.86, 0.19], [0.86, 0.53], [0.74, 0.29], [0.74, 0.71]];
  const big = (d.xr * d.yr * d.zTop * 4) / (h * h * h) > 6e6, maxTries = big ? 3 : tries.length;
  for (let s = 0; s < maxTries; s++) {
    const prog = onProgress ? f => onProgress(Math.min(0.99, (s + f) / Math.min(3, maxTries)), s) : null;
    const m = await meshFace(d, h * tries[s][0], prog, yieldFn, tries[s][1]);
    const bad = badEdges(m);
    if (bad < bestBad) { best = m; bestBad = bad; }
    if (bad === 0) break;
  }
  best.badEdges = bestBad;
  return best;
}

// Shift the mesh so its lowest point sits exactly on z = 0.
function dropToBed(m) {
  let minZ = Infinity;
  for (let i = 2; i < m.pos.length; i += 3) minZ = Math.min(minZ, m.pos[i]);
  for (let i = 2; i < m.pos.length; i += 3) m.pos[i] -= minZ;
  return m;
}

// Native mesh cell for a print scale: about 0.5 mm in the final print (0.4 with a name plate).
function cellFor(scale, named) {
  return Math.min(.6, Math.max(.22, (named ? .4 : .5) / (scale || 1)));
}

// Scale so the mesh is exactly `height` mm tall, sitting on z = 0. Returns the applied factor.
function scaleToHeight(m, height) {
  dropToBed(m);
  let top = 0;
  for (let i = 2; i < m.pos.length; i += 3) top = Math.max(top, m.pos[i]);
  const f = height && top > 0 ? height / top : 1;
  if (f !== 1) for (let i = 0; i < m.pos.length; i++) m.pos[i] *= f;
  return f;
}

function meshStats(m) {
  const P = m.pos, T = m.tris;
  let vol = 0;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3)
    for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i + a]); hi[a] = Math.max(hi[a], P[i + a]); }
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
    vol += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1])
          - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c])
          + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6;
  }
  return { triangles: T.length / 3, volume: vol, size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] };
}

function toBinarySTL(m, name) {
  const P = m.pos, T = m.tris, n = T.length / 3;
  const buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf);
  const head = ('Unasked-for objects ' + (name || '')).slice(0, 80);
  for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 127);
  dv.setUint32(80, n, true);
  let o = 84;
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true);
    o += 12;
    for (const v of [a, b, c]) {
      dv.setFloat32(o, P[v], true); dv.setFloat32(o + 4, P[v + 1], true); dv.setFloat32(o + 8, P[v + 2], true);
      o += 12;
    }
    dv.setUint16(o, 0, true); o += 2;
  }
  return buf;
}

// Parse "UAO-HEAD-1 {...}" (or bare JSON) into a genome, filling any missing genes.
function parseGenome(text) {
  const H = typeof GENES !== 'undefined' ? { GENES } : require('./sdf-heads.js');
  const s = String(text).trim().replace(/^UAO-HEAD-1\s*/, '');
  const raw = JSON.parse(s), g = {};
  for (const [n, a, b, isInt] of H.GENES) {
    let v = Number(raw[n]);
    if (!Number.isFinite(v)) throw new Error('Genome is missing gene "' + n + '"');
    v = Math.max(a, Math.min(b, v));
    g[n] = isInt ? Math.round(v) : v;
  }
  return g;
}

if (typeof module !== 'undefined') module.exports = { cellFor, scaleToHeight, meshFace, meshFaceClean, badEdges, dropToBed, meshStats, toBinarySTL, parseGenome };
