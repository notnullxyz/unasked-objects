# Unasked-for objects

Generators that invent single-nozzle FDM prints nobody asked for, and you shouldn't even be here.
These gennies make designs at random, bin anything the printer can't make without supports, and keep the strangest(or strongest) survivor of each kind.

A Bureau of Empirical Praxis exploration that I had no source input into. Feeling out the SLOP bucket a bit, since I am not very well versed in the gene world.

## About

| Breeder | Genome | Printability check |
|---|---|---|
| Odd heads | 31 numbers: head shape, 1–4 eyes, horns, snout, ears, mouth, brow, jaw, blend, asymmetry | Surface sampled; at most 1.5% may lean past the overhang limit |
| Twisted vases | 7 numbers: lobes, lobe depth, twist, bulge, radius, height | Worst layer-to-layer wall angle must stay within the limit |

Both use **MAP-Elites**, a quality-diversity search.
Survivors are sorted into a 4 × 4 grid by kind, and each cell keeps only its weirdest printable design. *Evolve* breeds mutants from the keepers. Not sure yet which way to go here...

## Layout

```
index.html          page and styles
src/sdf-heads.js    head genome, signed-distance build, overhang sampling (browser and node)
src/mesh.js         SDF to watertight mesh (surface nets) and binary STL (browser and node)
src/app.js          UI, WebGL raymarch renderer, vase breeder
tools/stats.js      node: breed a batch and report the pass rate
tools/genome-to-stl.js  node: copied genome (or --random) to binary STL
```

No build step and no dependencies. Open `index.html`, or serve the folder with `python3 -m http.server`.

```
node tools/stats.js 300 45 0.015   # count, overhang limit in degrees, tolerance
node tools/genome-to-stl.js --random head.stl --height=80 --name="ODD BOB" --weird=0.3
node tools/genome-to-stl.js 'UAO-HEAD-1 {...}' head.stl --height=60   # a genome copied from the page
```

## Deploy

Every push to `main` runs `tools/stats.js` as a smoke test, then deploys to GitHub Pages through `.github/workflows/pages.yml`.

## Roadmap

- **v1 (done):** genome to STL. Surface nets over the same SDF, re-gridded until watertight, clipped flat at z = 0
- **v1.1 / v1.2 (done):** weirdness dial, anatomy pass, engraved name plates, print height
- **v2:** whole creatures from stick skeletons, plus orientation search
- **v3:** strand route, with toolpaths written directly as G-code
- **v4:** print, grade on the bench, feed results back

## Licence

GPL-3.0. See `LICENSE`.

## Caveats

The overhang rules are geometric only. They don't model cooling, bridging or the effects of the nozzle, and the 1.5% allowance hasn't been tested against real prints yet.
Once I have proven a few tests, I can advise sloppy mcslopface to amend a few things I have in mind already.

