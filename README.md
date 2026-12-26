# Unasked-for objects

Generators that invent single-nozzle FDM prints nobody asked for, and you shouldn't even be here.
These gennies make designs at random, bin anything the printer can't make without supports, and keep the strangest(or strongest) survivor of each kind.

A Bureau of Empirical Praxis exploration that I had no source input into. Feeling out the SLOP bucket a bit, since I am not very well versed in the gene world.

## About

**Odd heads** grows busts from 39 genes and 16 skull plans (hammerhead, toad, conehead and so on). Pick a plan, or a mix, and it invents 60 heads and shows the 8 least alike. Reshape one with the gene sliders, or press *More like* to breed relatives of it. Children take after the founder's name, show their lineage, and can wear a generation numeral on the plate. The sliders can run zero-sum: every gain is paid for by the other genes.

Heads are reshaped so they print, not binned for overhangs. Every solid point must rest on flesh below it and nearer the neck, at the overhang limit. The plinth and name are exact solids, separate from the head's grid, so letters stay sharp at any size.

## Layout

```
index.html          page and styles
src/heads.js        genes, skull plans, distance field, print reshaping, marching cubes, breeding (browser, worker and node)
src/plate.js        plinth, letters, name generator and binary STL (browser and node)
src/app.js          UI and WebGL renderer
tools/stats.js      node: mesh a batch, fail on holes or overhangs
tools/genome-to-stl.js  node: copied genome (or --random) to binary STL
```

No build step and no dependencies. Open `index.html`, or serve the folder with `python3 -m http.server`.

```
node tools/stats.js 100 45 0.7   # count, overhang limit in degrees, wildness
node tools/genome-to-stl.js --random head.stl --height=80 --name="ODD BOB" --wild=0.7
node tools/genome-to-stl.js 'ODD-HEAD-2 {...}' head.stl --height=60   # a genome copied from the page
```

## Deploy

Every push to `main` runs `tools/stats.js` as a smoke test, then deploys to GitHub Pages through `.github/workflows/pages.yml`.

## Roadmap

- **v1 (done):** genome to STL. Surface nets over the same SDF, re-gridded until watertight, clipped flat at z = 0
- **v1.1 / v1.2 (done):** weirdness dial, anatomy pass, engraved name plates, print height
- **v2 (done):** busts only, 39 genes, skull plans, reshaping for print, raised name plates, generated names. Older UAO-HEAD-1 genomes do not load
- **v2.1 (done):** starts empty, eight heads at a time, sliders in tabs, smoother meshes
- **v2.4 (done):** eyes, teeth, horns and spines are separate hard-edged solids that overlap the flesh, like the
  letters on the plinth. Adds image download and a light height slider
- **v2.x:** whole creatures from stick skeletons, plus orientation search
- **v3:** strand route, with toolpaths written directly as G-code
- **v4:** print, grade on the bench, feed results back

## Licence

GPL-3.0. See `LICENSE`.

## Caveats

The overhang rules are geometric only. They don't model cooling, bridging or the effects of the nozzle, and v2 hasn't been tested against real prints yet.
Once I have proven a few tests, I can advise sloppy mcslopface to amend a few things I have in mind already.

