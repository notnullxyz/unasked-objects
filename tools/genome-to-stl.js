// Turn a copied head genome into a binary STL.
// Usage: node tools/genome-to-stl.js '<UAO-HEAD-1 {...}>'|--random out.stl [--height=80] [--name=BOB] [--cell=0.5] [--weird=0.3]
const fs = require('fs');
const H = require('../src/sdf-heads.js');
const M = require('../src/mesh.js');

const args = process.argv.slice(2), flags = {}, pos = [];
for (const a of args) {
  const m = a.match(/^--(\w+)=(.*)$/);
  if (m) flags[m[1]] = m[2]; else pos.push(a);
}
const [src, out = 'head.stl'] = pos;
if (!src) {
  console.error("usage: node tools/genome-to-stl.js '<genome>'|--random out.stl [--height=mm] [--name=TEXT] [--cell=mm] [--weird=0..1]");
  process.exit(1);
}
const g = src === '--random' ? H.randomFace(flags.weird !== undefined ? +flags.weird : 1) : M.parseGenome(src);
const height = flags.height ? +flags.height : 0, name = flags.name || '';
const { d, scale } = H.headForPrint(g, name, height);
if (d.text && d.text.tooSmall) console.warn(`warning: name plate letters are only ${d.text.letterMm.toFixed(1)} mm tall at this size and may not read`);
const cell = flags.cell ? +flags.cell : M.cellFor(scale, !!d.text);

(async () => {
  const t0 = Date.now();
  const m = await M.meshFaceClean(d, cell);
  if (height) M.scaleToHeight(m, height); else M.dropToBed(m);
  fs.writeFileSync(out, Buffer.from(M.toBinarySTL(m, 'head')));
  const s = M.meshStats(m);
  console.log(`${out}: ${s.triangles} triangles, ${s.size.map(v => v.toFixed(1)).join(' x ')} mm, ` +
    `${(s.volume / 1000).toFixed(1)} cm³ solid, ${m.badEdges ? m.badEdges + ' pinch edges' : 'watertight'}, cell ${cell.toFixed(2)} mm, ${Date.now() - t0} ms`);
})();
