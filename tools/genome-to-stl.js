// Turn a copied head genome into a binary STL.
// Usage: node tools/genome-to-stl.js '<ODD-HEAD-2 {...}>'|--random out.stl [--height=80] [--name=BOB] [--cell=0.4] [--wild=0.7] [--limit=45]
const fs = require('fs');
const { Core, Plate, Names } = require('../src/plate.js');

const flags = {}, pos = [];
for (const a of process.argv.slice(2)) {
  const m = a.match(/^--(\w+)=(.*)$/);
  if (m) flags[m[1]] = m[2]; else pos.push(a);
}
const [src, out = 'head.stl'] = pos;
if (!src) {
  console.error("usage: node tools/genome-to-stl.js '<genome>'|--random out.stl [--height=mm] [--name=TEXT] [--cell=mm] [--wild=0..1] [--limit=deg]");
  process.exit(1);
}
const flat = Object.fromEntries(Core.KEYS.map(k => [k, 0]));
let h;
if (src === '--random') {
  const plans = Object.keys(Core.PLANS), plan = plans[Math.floor(Math.random() * plans.length)];
  h = { plan, seed: Math.floor(Math.random() * 1e9), t: Core.child(flat, plan, +(flags.wild || 0.7), Math.random, true) };
} else {
  if (!src.startsWith('ODD-HEAD-2')) throw new Error('not an ODD-HEAD-2 genome (UAO-HEAD-1 genomes need v1.2)');
  h = JSON.parse(src.slice(src.indexOf('{')));
  h.t = { ...flat, ...h.t };
}
const H = +(flags.height || 80), lim = +(flags.limit || 45), cell = +(flags.cell || 0.4);
const name = flags.name !== undefined ? flags.name : h.name || Names(h.t, h.plan);
const rough = Plate.make(name, H, Core.headMesh(h.t, h.seed, lim, 1.5, 52), lim);
const m = Core.headMesh(h.t, h.seed, lim, cell / rough.s, 240), p = Plate.make(name, H, m, lim);
fs.writeFileSync(out, Buffer.from(Plate.stl(p, m)));
console.log(`${out}: ${name}, ${p.T.length / 9 + m.I.length / 3} triangles, ${H} mm tall, letters ${p.h.toFixed(1)} mm with ${p.stroke.toFixed(1)} mm strokes`);
