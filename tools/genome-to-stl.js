// Turn a copied head genome into a binary STL.
// Usage: node tools/genome-to-stl.js '<UAO-HEAD-1 {...}>' out.stl [cell mm]
//        node tools/genome-to-stl.js --random out.stl [cell mm]
const fs = require('fs');
const H = require('../src/sdf-heads.js');
const M = require('../src/mesh.js');

const [src, out = 'head.stl', cell = '0.5'] = process.argv.slice(2);
if (!src) {
  console.error("usage: node tools/genome-to-stl.js '<genome>'|--random out.stl [cell mm]");
  process.exit(1);
}
const g = src === '--random' ? H.randomFace() : M.parseGenome(src);
const d = H.buildFace(g);

(async () => {
  const t0 = Date.now();
  const m = M.dropToBed(await M.meshFaceClean(d, +cell));
  fs.writeFileSync(out, Buffer.from(M.toBinarySTL(m, 'head')));
  const s = M.meshStats(m);
  console.log(`${out}: ${s.triangles} triangles, ${s.size.map(v => v.toFixed(1)).join(' x ')} mm, ` +
    `${(s.volume / 1000).toFixed(1)} cm³, ${m.badEdges ? m.badEdges + ' pinch edges' : 'watertight'}, ${Date.now() - t0} ms`);
})();
