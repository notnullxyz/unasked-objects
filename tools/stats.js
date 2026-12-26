// Breed N heads, mesh them, and fail if any is not watertight or needs supports.
// Usage: node tools/stats.js [count] [limitDeg] [wildness 0..1]
const { Core } = require('../src/plate.js');
const count = +process.argv[2] || 100, lim = +process.argv[3] || 45, wild = +process.argv[4] || 0.7;
const flat = Object.fromEntries(Core.KEYS.map(k => [k, 0])), plans = Object.keys(Core.PLANS);
const t0 = Date.now(), over = [];
let open = 0, reshaped = 0;

for (let i = 0; i < count; i++) {
  const m = Core.headMesh(Core.child(flat, plans[i % plans.length], wild, Core.rng(i + 1), true), i, lim, 1, 80);
  if (m.added > 0.01) reshaped++;
  const edges = new Set();
  let steep = 0, area = 0;
  for (let t = 0; t < m.I.length; t += 3) {
    const v = [m.I[t], m.I[t + 1], m.I[t + 2]];
    for (let j = 0; j < 3; j++) edges.add(v[j] * 1e7 + v[(j + 1) % 3]);
    const [a, b, c] = v.map(q => m.P.subarray(q * 3, q * 3 + 3));
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    area += l;
    if (a[2] > 0 && -n[2] > l * Math.sin((lim + 5) * Math.PI / 180)) steep += l;
  }
  for (const e of edges) if (!edges.has(e % 1e7 * 1e7 + Math.floor(e / 1e7))) open++;
  over.push(steep / area);
}
over.sort((a, b) => a - b);
const pc = v => (v * 100).toFixed(2) + '%';
console.log(`${count} heads in ${Date.now() - t0} ms, limit ${lim} degrees, wildness ${wild}`);
console.log(`reshaped to print ${reshaped}, open edges ${open}`);
console.log(`area more than 5 degrees past the limit: median ${pc(over[count >> 1])}, worst ${pc(over[count - 1])}`);
if (open || over[count - 1] > 0.03) process.exit(1);
