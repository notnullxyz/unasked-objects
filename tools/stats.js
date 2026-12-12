// Breed N random heads and report how many pass the overhang rule.
// Usage: node tools/stats.js [count] [limitDeg] [tolerance]
const H = require('../src/sdf-heads.js');
const count = +process.argv[2] || 300;
const lim = +process.argv[3] || 45;
const tol = +process.argv[4] || 0.015;

const t0 = Date.now();
const fr = [];
for (let i = 0; i < count; i++) {
  const d = H.buildFace(H.randomFace());
  fr.push(H.overFrac(H.sampleOverhang(d), lim));
}
fr.sort((a, b) => a - b);
const q = p => (fr[Math.floor(p * (fr.length - 1))] * 100).toFixed(2) + '%';
const kept = fr.filter(v => v <= tol).length;

console.log(`${count} heads in ${Date.now() - t0} ms, limit ${lim}°, tolerance ${(tol * 100).toFixed(1)}%`);
console.log(`overhang share  p10 ${q(0.1)}  p50 ${q(0.5)}  p90 ${q(0.9)}`);
console.log(`printable ${kept} (${(kept / count * 100).toFixed(0)}%)`);
