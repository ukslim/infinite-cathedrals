# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A walkable English medieval cathedral, generated procedurally and rendered in real time, with stained glass, tombs, paintings and carving at close to the density of a real one.

**Status:** research, a capital page the user approved ("good enough for me"), a first nave built round it, also approved ("feels like the right building, carry on adding to it"), then furnishings, and then a crossing with its tower, transepts and an eastern arm. On seeing the crossing the user said "It looks beautiful at rest", but not good enough while moving, which led to a round of work on speed. They then chose a simulated history, and love the four styles it brought. The ornate rood screen came next, and they like it. Then came rose windows and varied crosses, which they love, and broken saints, which they wanted without paint. The choir stalls, high altar and organ came next, and they love those. It is published, as a work in progress. Then came Stations of the Cross, which they love, the older ones aged at their request, a chapter house, which they love too, and a cloister with a garden, which they love. Then came a round of work on speed, mostly for phones: workers now make everything, each piece when it is nearly needed. Then came a Lady Chapel, which they like, and a bishop's throne, which they love. Then six more modern works, beasts on the bosses and under the seats, a font in every building, chapter houses of other shapes, patterned floors in the quire, effigies on the tombs, whole saints behind the altar, windows with real figures in the manner of each century, older figures of Mary, wall paintings, brasses in the floor, tombs under canopies, a chantry chapel, older stories for the windows, traces of its history in the stone, and Norman chapter houses, none of which they have judged yet.

## Commands

- `npm run dev`: the nave at `/`, a set of Stations of the Cross at `/stations.html`, the carving test page at `/capital.html`. `#salt` picks the building, set or carving. Query options are listed at the top of `src/main.ts`, `src/stations-page.ts` and `src/capital-page.ts`.
- `/review` on the dev server asks the user what they think of things, showing each one live. See "Asking the user".
- `npm test`: CPU checks only. One test: `npx vitest run -t "turned parts"`.
- `npm run build`: type-check, then build the three pages.
- `npm run shots -- <outDir> "name=view=boss&hour=14#wells@1000x700"`: screenshots in headless Chrome; add `page=capital` for the carving page. Shader errors show up here and nowhere else, so run it after any change to WGSL. "Still settling" only means the picture may be a little grainy.
- `npm run motion -- <outDir> walk=walk#wells@0.7`: films a set path (walk, turn, zoom, glass, crossing, pavement, door, cloister, garden) and scores how far moving frames are from finished ones, and how much they shimmer. `ROOT=<copy of the repo>` films another version. Run it after changing anything about how frames are combined: single stills cannot show flicker.
- `npm run perf`: times frames while walking, and the cutting of capitals. `SALT=york` picks the building, `ONLY=walk` leaves out the capitals, and `CROWD=400` adds things. `npm run passes`: which pass the time goes to. Both suffer when another program uses the GPU; `perf` prints how busy it was, and both stop after 50 s if it is swamped.
- `npm run load -- [salt …]`: how long a visitor waits. `LEAN=1 SLOW=4` is roughly a phone, `BUILT=1` uses what `npm run build` made, `CROWD=400` adds that many things. `ROOT` works as for `motion`.
- `npm run roam`: runs to the chapter house, far away and back on an imitation phone with slow workers. Fails if the visitor is held up at a door, if a view never comes, or if far rooms are not taken down. Run it after changing `works.ts`, `reach.ts`, `yard.ts` or `Nave.tend`.
- `npm run hidden`: checks that leaving out hidden parts never changes the picture. Run it after touching `sight.ts` or `layout.ts`. The view of `wells` from y = 43 has candles in it, and their flicker alone sometimes fails it. `salt 7` has a speck at the edge of a window that comes near the limit or just over it. `ONLY=garden` checks only the views with that in their address.
- `npm run share`: makes the sharing picture and the icons again (`public/`), from a view of the building and `public/favicon.svg`.
- Run one of the browser tools at a time: several at once swamp the user's computer.
- `npm run touch -- <outDir>`: an imitation phone with only the limits WebGPU promises: fails on any error, says how much memory the page takes, and tries the thumb sticks with real touches. Run it after changing the controls or layout, or adding a large buffer or texture.
- `npm run images`: downloads any reference pictures missing from `research/images`, which git ignores.

## Publishing

Every push to `main` is tested, built and published to https://john.hartnup.uk/infinite-cathedrals/ by `.github/workflows/pages.yml`. The site is served from a sub-path, so keep asset addresses relative. `vite.config.ts` adds the GoatCounter tag to production builds only. The repository (`ukslim/infinite-cathedrals`) is public, and so is everything in it, `TODO.md` and `review/` included. `README.md` is written for visitors.

## How the nave works

- `src/nave/history.ts` tells what happened to the building, and gives each *arm* (`nave`, `crossing` with the transepts, `quire`) a style: `norman`, `early`, `decorated` or `perp`. At least two styles always stand. How much glass is broken, how worn things are and whether there is a new window follow from it too. An event's `see` names the view that shows what is left of it. Visitors read it with the History button in the panel. It used to be hidden, until the user asked for it to be shown.
- `src/nave/plan.ts` turns that into measurements, `build.ts` turns those into the mesh of **one bay**, and `cross.ts` makes the crossing and the transepts' bays from the same parts. Each piece is built once, by a worker. `planOf` returns the nave's `Plan`, and `plan.arms` has one for each arm. Arms alike in style share the same object, so `arms.nave === arms.quire` means one bay serves both.
- `src/nave/screen.ts` makes the stone screen under the eastern arch, always later than what it stands between: `decorated` or `perp`. It is a piece of the building, not a furnishing, so the crossing's stores light and shade it. `tabernacle.ts` has the ornament it is made of (crockets, finials, pinnacles, canopies, cusped lines), drawn against a wall at x = 0 that faces -x. Reuse it for stalls, reredos and tombs. `canopy()` is built a metre wide and shrunk, so `real` tells its leaves how fine to be.
- `src/nave/rose.ts` makes the round windows that history may put in the gables of the transepts (`History.roses`; `gableOf` in `build.ts` in place of `endOf`). `linesOf` sets out the stonework in one of four designs. `cellsOf` finds every opening those lines leave and how far each point is from stone, and `opening` in `glass.wgsl` paints a picture to fit each. It would work for any tracery.
- `src/nave/saints.ts` makes the broken figures on the screen, a tube of cloth pushed in and out by folds, and `rood.ts` the cross over it. The crossing's stored light is mirrored from south to north, so anything that stands on one side only must have `alone` set on its points, or its ghost darkens the other side.
- `M.limned` is painted stone, its colour picked by `layer`: 0 to 3 are remains of paint, 4 to 7 the same colours whole, as the Victorians left them, and `BARE` (8) no paint at all. The user finds scraps of paint on statues wrong: figures are bare, and what is behind them is bare or wholly repainted.
- `src/nave/choir.ts` says where things stand in the eastern arm, and `stalls.ts`, `altar.ts` and `organ.ts` build them, as pieces of the building like the screen. The history decides their style, and whether the organ is on the screen or, where a cross has that place, over the north stalls (`organ.place`).
- `src/nave/chapter.ts` builds the chapter house beyond the south transept, dated by `History.chapter`, which also gives its `sides`: 8, 10 or 4. With eight or ten it is made of pairs of sides: `chapter` several times, `chapterDoor` once, and `chapterMiddle` (pier, floor, passage). The pairs of a ten-sided one stand at parts of a quarter turn, so get a part's cosine and sine from `turned` in `layout.ts`. With four it is a `Hall`, built by `hall.ts` in the Lady Chapel's manner (`chapter` is then a bay, and `chapterEnd` the far wall), with a vault or a wagon roof of oak. If it is `norman`, `norman.ts` covers its walls: crossed arches, and above them a pattern cut off by any outline (`stretches`). The shaders know a hall by `F.nook[0].x == 2`; it runs along x where the Lady Chapel runs along y, and `laid` in `light.wgsl` swaps the two. It is a room of its own (`chapter` in `layout.ts`), seen only through its doorway, and `Sight.inside` says the eye is in it.
- It has its own store of light, `aside`, bound in place of the crossing's, with pipelines ending in `Aside` (`ASIDE = true`). The two stores meet in the middle of the doorway's wall, so the gable has only half its mouldings and the passage has the rest (`halfDoorway`). `shutDoorway` walls it up in the crossing's store, where it would be mirrored to the north; that box must be closed on every side, floor included.
- `src/nave/cloister.ts` builds the four walks from one bay, one corner and one buttress, and the slype, which leads there from a second doorway in the chapter house's passage. `outside.ts` builds the church as it shows over the roofs: only what lies south and west, and nothing below about 5 m. What is outside may poke through the rooms it is the back of, so it has a room of its own (`outside` in `sight.ts`), never drawn from the church.
- `src/nave/lady.ts` builds the Lady Chapel beyond the east wall, on the middle line or beyond an aisle (`plan.lady.x`), from a bay and two ends. It is a room of its own (`lady`) with its own store of light, drawn by the same `Aside` pipelines as the chapter house with a second set of frame buffers (`ladyFrames`); the shaders tell them apart by `F.nook[0].x > 0`. Its candles are in cell 15. `History.lady.figure` says who is over the altar. `mother.ts` makes the modern ones. Of the older ones, `mary.ts` makes those that sit, on a `bracket` because the niche is shallow, and the crowned one who stands is a saint, `Virgin` in `saintly.ts`. She is always the third saint of the windows, where `glass.wgsl` gives her a blue mantle.
- `src/nave/modern.ts` makes the new work, one to a building, from a list of eight (`History.work`). `madeFor` gives its parts, what a visitor walks round and what throws shade. To add one, add its name to `Work`, its dates and its two lines to `commissioned`, and a function to `madeFor`. `planOf(salt, { ...historyOf(salt), work: … })` puts any of them in any building. Damask shows gold at `u = v = 0`: cloth too small for a pattern needs `u: 0.06, v: 0.036`.
- `Rng.aside` draws something extra without changing what is drawn after it: use it to alter one choice and leave every other building as it was. It always starts from the same point, so draw everything in one call: two calls in a row give the same lots.
- `src/nave/throne.ts` makes the bishop's throne, in place of the last piece of the south stalls. `throneOf` draws lots for platform, fence, chair, canopy and what is behind the chair, each from its own list, and `test/throne.test.ts` checks that they fit and hardly ever repeat. To add a form, add it to its list in `throneOf` and to the function that builds that part. What is built in `M.dressed` becomes wood, metal or stone at the end (`clad`).
- `src/nave/font.ts` makes the font, which every building has: in the westernmost bay, or under an arch of the next one. `History.font` has its kind, its lid and their dates, and `MAKERS` a function for each kind. Where the kind is `table`, the table of water serves and `fontOf` gives nothing. There is only one `pool`, so a font with water to the brim never shares a building with that table. Sides are drawn flat, as in `tabernacle.ts`, then turned into place (`faces`) or bent round (`bent`). Boxes that stand in for round things in shading must fit inside them (`inside`), or their corners leave dark stripes.
- `src/nave/pavement.ts` says where the quire's patterned floor lies and of which kind it is (`History.pavement`), and `pavement.wgsl` draws it, at every pixel, in place of the flags; nothing is modelled. The numbers reach it as `F.pave`. `cosmati` sets out the circles, `laced` weaves their bands, `fitted` has the seven patterns of small pieces and `disc` what fills a circle. `inlaid` in `nave.wgsl` has the eight figures that the old tiles, the Victorian ones and the chapter house's share. Patterns must fade to their mean colour when far away (`far`), or they flicker.
- `src/nave/murals.ts` lays paintings on the walls: a coat of plaster with real holes, so that the wall itself shows through (`plaster`). `History.murals` says which a building has, `muralOf` what is on each kind, and `furnish.ts` where it goes. `src/glass/fresco.ts` paints them from the glaziers' cartoons, in pieces of `PANEL` points, as orders of their own kind (`fresco`); each piece is one of the boards. Its fourth channel is the distance to the nearest painted line, and `fresco` in `nave.wgsl` draws the lines from that, sharp at any zoom, and wears the paint. `dear` lists the faces, which are spared.
- `src/glass/brass.ts` draws the brasses in the floor (`History.brasses`): `carveWhole` in `effigy.ts` carves somebody, `drawnFrom` in `cartoon.ts` draws them, and the rest is set out in the flat. Each is two boards, kept as distances like the murals, which `brassed` in `nave.wgsl` turns into metal, or, where it was stolen, into the bed it lay in. `furnish.ts` finds them a place where nothing else lies. They share the floor's mirror (`laid_` in `fs`). `blackletter.ts` writes their words with a broad pen; a letter it does not know is left out, so a test reads them all.
- `src/people/` has faces, hands and soft lumps, for stone now and for glass and paint later. Never model a face from code: `face.ts` blends one from MakeHuman's head (`shapes.ts`, CC0, packed by `tools/faces.mjs`), `somebody` picks a mixture, and `weather` wears it down. `handOf` poses a hand. `clay.ts` runs lumps together, for beasts. Nothing with another licence may go in there.
- `src/nave/effigy.ts` makes whoever lies on a tomb, set out as if they stood (x to their left, y up, z in front), and `lay` puts them down. `shade` works out how open each point is from how high the figure stands round it. Look from where a visitor stands, from the side and from the feet: the view from above hides gaps.
- `src/nave/grand.ts` builds canopies over tombs (`History.grand`), one function for each kind: `gables`, `gable`, `cage`. `shelter` in `furnish.ts` picks the bays. Each has the same foot (`SIZE`), so a new kind needs only its height there, its dates in `sheltered` and its function. A canopy and the chest under it are both of the two shade boxes that a bay may have, so no other tomb goes there, and the canopy's own box must lie well inside its walls.
- `src/nave/chantry.ts` builds a chapel that visitors can walk into (`History.chantry`), against the east wall of a transept, whose window then lights its altar. It is a furnishing, in nine things, not a room: the crossing's stores know nothing of it, so what stands for it in shading is two boxes, and the candles of its cell. It is made with the founder on the -x side, and mirrored in the north transept; anything with a left and a right of its own (saints, shields) must not be. `SHAPES` says what a visitor bumps into.
- `src/nave/traces.ts` says what shows in the stone itself (`History.traces`): where a fire turned it pink, where newer stone begins (`join`), a walled-up door, and where masons' marks are thickest. Only the door is a thing; the rest reaches the shader as `F.trace`, where `told` tints the stone and `signed` cuts the marks. Both skip whatever has `wear`, so that furniture younger than the fire stays clean: building stone must keep `wear` 0. `runs` says which way a wall's blocks are counted, and `within` how far off the middle of a block is. `M.ashlar` with `layer` 1 is a wall of small rough stones.
- `src/nave/statue.ts` carves whole saints, standing. `saintly.ts` lists them, with their dress, hair and what they hold; to add one, add it there. The history picks who stands in the altar's niches (`altar.saints`, `altar.spared`), `nichesOf` in `choir.ts` says where those are, and `furnish.ts` makes each a thing of its own. Hands and what they hold are added after the body has been bent (`sway`), so that staffs stay straight.
- `src/people/carver.ts` has the tools for both: `sheet` (a grid of cloth, which settles once which side is out), `limb`, `skin`, `trunk`, `shade`.
- A `Site` with `shows` has that carved on it (any of the bosses' or seats' subjects), facing along `yaw`, in limestone, oak or dark marble.
- In the floor's mirror, whatever stands at z = 0 is drawn 0.4 m further down (`rooted` in `nave.wgsl`). The floor blurs what it reflects, and next to a wall would otherwise show what is behind it.
- The cloister has a fourth store of light, `walk`, with pipelines ending in `Walk` (`WALK = true`, and `ASIDE` with it). Its box holds the walks and the air over the garden; higher up, `aloft` in `light.wgsl` works light out from the sky. Its shadow map (`walkMap`) must hold everything that keeps the sun out, the chapter house included. `shutGate` closes the second doorway in both stores it joins. Nothing there is mirrored, and the eye closes further (`outdoors` in `renderer.ts`).
- `M.oak` has its grain upright with `layer` 0 and level with 1; 2 and 3 are the same in dark polished wood, 4 and 5 in pale. A level beam left at 0 shows speckles. `M.brass` with `layer` 1 to 4 is an organ pipe. `M.starred` is blue boards with gold stars, `M.cloth` damask.
- What differs between styles is in `STYLES` in `plan.ts`, `parts.ts` (piers, capitals, tracery, ornament), `profiles.ts` (mouldings) and `vaults.ts`. A new shape must be checked in all four: `wells` and `lincoln` have Norman naves, `ely` Early English, `salt 3` Decorated, `york` and `exeter` Perpendicular.
- `loft` carries mouldings round a pier, and works only if a line from the middle crosses the outline once: shafts must overlap the body. Normals must roughly agree with their triangles, or those are turned round and leave holes (`test/parts.test.ts`).
- `src/nave/layout.ts` says where every copy stands (`Part`: quarter turns, then a move) and which *room* it belongs to: `nave`, `crossing` (with the transepts) or `quire` (the plain eastern arm). The shader gets the same list as `F.places`, indexed by instance.
- What is in each bay goes by *cell*: 0 to 10 along the nave, 11 to 15 the eastern arm, 16 to 22 across the transepts from north to south, with the crossing at 19. `cellOf` in `layout.ts` and `bayOf` in `light.wgsl` must agree.
- `src/nave/sight.ts` leaves out what cannot be seen. Each room gets the parts of the screen where it shows through the arches of the crossing; pieces, panes, furnishings and carvings outside them are skipped, in reflections too. `?nocull` turns this off, along with the `Far` and `East` shaders. Walls inside a room do not count as hiding anything.
- Axes: x across (south is +x), y along (east is +y), z up. y = 0 is the middle of a bay; piers stand at its ends.
- `src/geometry/profile.ts` traces mouldings from 2D solids and works out how shut-in each groove is. `mesh.ts` sweeps them. Every surface is a grid, so `Builder.coarse(error)` can make a plainer version from the same points. Let adjoining pieces overlap slightly: if they only touch, light shows through the crack.
- The crossing sits between the nave and the eastern arm and is `2 * cross.half` long, so bays beyond it are shifted by that much (`bayAt`; `along_` in the shader).
- Light is kept in two stores (besides the chapter house's and the cloister's), or three if nave and quire differ in style: the quire's is then stacked on the nave's in the same textures (`stack` in `light.wgsl`), because no more textures can be bound. The nave's is stored for one bay and wraps along y (`light.wgsl`): a shadow map sheared along the sun, a volume of distances (`voxels.ts`, `flood.wgsl`), and a grid of bounced light (`probes.wgsl`). The crossing has its own, which do not wrap: distances for its south half, mirrored for the north, bounced light for the whole, and a shadow map looking along the sun (`wideMap`). `bounceAt` blends the two where they meet. Anything that is not in every bay is missing from the nave's, so furnishings and end walls have their own shadow code there. The reverse also happens: the nave's store believes in a pier at both ends of every bay, so one must really stand there. Each bay's exceptions (two solid boxes and no more, a ledger, candles, which picture is in each window) are in `F.bays`, looked up with `bayOf(y)`. The bay and the crossing must be sealed, or light leaks in; tests check that.
- Sunlight looks back along the sun to the glass picture (`sunThrough`), so floor pools, dust shafts and bounce all take their colour from the same windows (`glass.wgsl`).
- `carvings.ts` cuts capitals and bosses when their size on screen calls for it.
- `walk.ts` keeps the visitor off piers, walls and furnishings.
- Where the main pointer is a finger, `body.touch` shows two thumb sticks (`src/sticks.ts`) and hides the panel behind a Menu button. A walking key puts them away, and `?sticks` forces them. An upright screen gets a wider view (`wide` in `main.ts`), so compare angles with `wide`, not `WIDE`.
- Walking at 1920×1080 on an M4 Pro takes 6 to 11 ms a frame with every pixel shaded, 1 of them CPU. Shading is most of it, so a question asked at every pixel costs a lot. Everything `farFromCrossing` is drawn by pipelines ending in `Far`, compiled with `CROSSING = false`, which drops the crossing's part of `light.wgsl`. The eastern arm has its own, ending in `East` (`EAST = true`): its sunlight comes from the crossing's `wideMap`, into which everything there is drawn, because the nave's store knows nothing of stalls or altar. Do the same for the next special room.
- Triangles are cheap (each piece of stone is sorted into blocks by `Builder.blocks`, each as plain as its distance allows). Indirect draws are not: Chrome checks each in a job of its own, and 500 cost 7 ms. Use `Made.count` once it is known.
- `depthFirst` draws depths alone first. It is off on Apple's chips and on phones, where it cost 3 to 10%.
- `Baker` makes its room to work in when there is something to cut, and lets it go a few seconds later; each carving's buffers are then cut down to its size.
- The GPU slows its clock when it has little to do, so times of single frames mislead. Keep three frames under way, as `tools/perf.mjs` does.
- To compare speeds, time old and new in turns, each only when the GPU is quiet. The user often runs other GPU work, and a single pair of runs has misled before.
- `renderer.ts` runs the passes. There is no multisampling. Each frame shades `share` of the pixels (across and down), shifted a little each time, and `resolve` in `post.wgsl` adds them to what earlier frames showed, found again by its distance. `settle` does the same for the dust. `fs` returns alpha 0 for floor and water, whose reflections change as you walk, so they are remembered for less long. Flames return 0.3, and hardly anything is remembered of them, even at rest; anything else that moves by itself needs the same, or it blurs to a stop.
- On a screen over about 4 megapixels the picture is built smaller while moving (`MOVING`), and at full size once still. `pace` in `main.ts` goes up and down a list of `STEPS`: first the share of pixels, and below that a smaller picture. It climbs until frames come late, and drawing stops once `finished`.
- Bounced light is gathered only for a few seconds after the sun moves (`rounds`).
- `Film` in `post.wgsl` must match what `draw` writes to `filmSettings`.
- The eye adapts to brightness and, in part, to tint (`meter` and `balance` in `renderer.ts`).
- Candle flames move with `nave.time`, so while one is in view the page goes on drawing about 20 frames a second (`flickers`). `?time=` holds them still.
- Every browser on an iPad or iPhone is WebKit, which no tool here tests. Before version 625 it refuses a pipeline, without a reason, if `constants` sets an `override` that its entry point never uses. `switches` in `Nave.pipes` leaves those out (`src/overrides.ts`), so always pass switches through it.
- `writeFrame` in `renderer.ts` and the `Frame` and `Things` structs in `light.wgsl` must match, field for field.

## How things get made

Nothing is built on the page, and nothing before it is needed. Keep it so: it is what lets a phone start in seconds and the building hold hundreds of things.

- `works.ts` (`Works`) knows the plan, every piece and every thing before any of it exists. It works out what shows from where the visitor stands (`survey`), and how far on foot the rest is (`reach.ts`). It needs no graphics, so it starts before the graphics chip is ready.
- `yard.ts` (`Yard`) keeps the workers. Whenever one is free, the job with the lowest rank at that moment goes next. A job lost with its worker is given to another, then done by the page.
- `mason.ts` is the worker, and `pieces.ts` does the work: `fulfil` takes an `Order` (`stone`, `thing`, `air` or `rose`) and needs only the salt. `BUILD` lists the pieces and `COST` how long each takes; a new piece needs an entry in both, and words in `Works.words`. Keep each under about half a second.
- `Nave.tend` runs at every frame. It asks for what is wanted, takes in what has come, one piece a frame, lights the stores (`cold`, `stone`, `air`, `kindling`, `settling`, `lit`), and writes inscriptions. `idle` means nothing is left to do; anything that changes what is wanted must clear it.
- On a computer the whole building is made in the end. On a phone (`lean`) a wing is begun when the run there takes about as long as making it, and is taken down (`close`) once it is far away. A room that is not lit cannot be walked into (`opened`).
- To add a kind of thing, call `thing` in `furnish.ts` with its name, place, reach, and the random stream it uses. Nothing else is needed for it to be planned, made at the detail its size on screen calls for, left out when hidden, and let go when memory is short. `?crowd=400` shows that this many more cost under 1 ms a frame.
- What a thing cannot yet do is throw shade by itself: `F.bays` has room for two boxes a bay.
- Inscriptions and boards are numbered for good, up to 512 of each, and the nearest few dozen are in memory (`pages.ts`, `pageOf` in `nave.wgsl`). The number travels in ten bits of the vertex, next to six for the material, so `M` can go up to 63.
- `Builder.index` is worked out when asked for, and only tests and shade casters ask. Mouldings that never vary should be wrapped in `once`.

## How the furnishings work

- `furnish.ts` decides what stands where. It only plans: each thing is run with a `Blank` builder that keeps nothing, and `Thing.carve` runs it again in earnest. So a thing must take the same random numbers either way: nothing random inside a `grid`, and no choice that depends on vertices. It returns `bays` (what the light needs to know), `solid` (what the visitor bumps into) and `spots` (where the view buttons and `?view=` stand). A new kind of object needs an entry in each that applies.
- `families.ts` invents four families with arms for each salt. Tombs, hatchments, tablets and ledgers all draw on them, so the same names and shields recur through the building.
- `inscriptions.ts` draws lettering and painted boards with a 2D canvas into two texture arrays. A vertex carries its picture's number in `kind`, next to its material (`M` in `mesh.ts`) and how open it is to the light.
- `memorials.ts` makes the tombs. Sizes vary with the salt, so check a new shape over many salts; `test/furnish.test.ts` does this for tombs and tablets.
- `windows.ts` decides which pictures the windows hold and places the panes; `glass.wgsl` paints them. `DRAW` lists the kinds, which must match the numbers in the shader, and `more.x` in `Design` says how each was painted: about 1200, 1320, 1420, or by the Victorians (`History.glass` says where those are).
- `src/glass/cartoon.ts` draws the figures, as a glazier's cartoons: for each point which glass, how light, how much paint, how far from the lead. Saints are drawn from the statues (`Carver.mark` says what each part is made of, and `strokesOf` in `face.ts` where the lines of a face run), and stories from the scenes of the Stations. To see one, no graphics are needed.
- `src/glass/tales.ts` has fourteen older stories, from Adam and Eve to Palm Sunday, posed with the Stations' `Stage`. `story(g, n)` numbers them after the Stations, 14 to 27. To add one, add it to `TALES` and `NAMES`, keep the number of all stories even, and change `% 28` in `scene` in `glass.wgsl` and `TELLS` in `windows.ts`, which says where a window begins. Every piece is one colour (`dye`); what goes on past the frame, such as sea or shore, must have `spread`, or the picture shrinks to fit it in. Make sticks at least 0.022 wide, or no glass shows between their leads.
- `src/nave/glazier.ts` paints the windows without people at once, and again when the cartoons have come. One layer more is the *lens*: the part of a window that someone looks at closely, painted as sharp as the screen (`F.lens`). So patterns must be right at any size, and nothing in `glass.wgsl` may depend on how large a point is.
- `fsGlass` shows glass darker than it is, or the sky would bleach it. What falls on the floor is not changed.
- `wear`, 0 to 1, travels with each vertex (`Builder.wear`). Edges are chipped in the mesh, by `batter` in `memorials.ts`; stains, lost paint and small dents are in `nave.wgsl` (`aged`, `scarred`). Ledgers take theirs from `F.bays`.

## How the Stations of the Cross work

The user's requirement: a viewer can tell which station each one is from the picture alone, and sets differ in whether they use roman numerals, arabic numerals or words. `research/10-stations.md` lists what settles each scene; `test/stations.test.ts` checks it.

- `src/stations/story.ts` poses the fourteen scenes with the figures of `figure.ts` and gives the sentence that explains each (`reads`). Every artist works from the same scenes, so a clearer pose helps all eleven. `Piece.is` marks faces, arms and legs for artists who simplify.
- `commission.ts` lists the `ARTISTS` and settles each set's colours, shape, frame, plate and numbering. `artists.ts` has one function for each in `PAINT`. To add one, add both, `RELIEF` in `finish.ts`, a `SHEEN` in `hang.ts` and a line for the history in `walked`. The history picks which one a building has.
- A picture is painted on the CPU, in workers (`studio.ts`), about a quarter of a second each. Its fourth channel is the height of the relief, not transparency. The building shows them as soon as they are dry, and bare boards until then: `nave.settled` waits for all fourteen. Phones stop workers without a word and hand out canvases that stay empty, so `studio` has a lost or blank picture painted again (`test/studio.test.ts`).
- `age.ts` ages the finished sheet, each material in its own way, by the year the history gives (`Commission.year`, `ageOf`). Artists from after the war are left alone: the user loves them as they are. It spares faces and lettering (`calm`), because every scene must still be recognised. Fallen mosaic pieces are left out by `mosaic` itself. Frames are worn in `nave.wgsl`: `M.brass` with `layer` 5 is gilded wood and `M.iron` with 5 is wood stained black.
- Gold leaf is known by its colour alone: `golden` in `raster.ts` and material 24 in `nave.wgsl` must use the same numbers, and no wood or skin may come near them (`wooden`).
- `src/nave/hang.ts` hangs seven in each aisle, in an order that keeps him walking towards the next one. `?view=station 5` stands before the fifth. `wall.ts` has the `Wall` that furnishings are fixed to.
- Low relief that looks fine on the page can vanish in the even light of an aisle. Judge it with `npm run shots`, and keep figures lighter than their ground.

## How the capital works

- `src/capital.ts` decides, on the CPU, the carver's habits and where each *blade* goes. A blade is a ribbon that rolls up along a spiral. Stalks and lobes are both blades, and a head is a fan of them over a solid core.
- `src/shaders/field.wgsl` turns blades into a distance field, and `bake.wgsl` wraps a mesh round it in compute passes. Each brick of 8³ points lists only the blades that can matter there, which is what makes it fast.
- `src/bake.ts` runs those passes: `cut` and `shade` wait for the GPU, `make` does both within a frame. It also bakes a coarse 3D texture of distances, which `draw.wgsl` traces for sun shadows and ambient light.
- `src/beasts.ts` has everything on bosses and under seats that is not leaves: `theme` for bosses (`growBoss` draws lots from `LOTS`), `scene` for misericords (`growMisericord`, never the same twice running). A *lump* is a rounded cone among the blades, with scales, fur or rings cut into it, and `cut` takes one away; order matters, as an eye goes in after its socket. Look at one with `capital.html?is=dragon` or `?is=under owl`, and from in front with `yaw=-90&pitch=80&up=0.1&zoom=1.9`. A head seen from in front turns human at once: keep the brow low, the eyes high and the muzzle large.
- `src/lathe.ts` makes the shaft, ring and slab as ordinary turned meshes. `turned()` in `field.wgsl` repeats them roughly, for shade only: change both together.
- `packBlades` and the `Blade` struct must match, and so must the parameters written in `Baker.group` and the `Params` struct.
- WGSL's `select()` evaluates both sides. Using it to skip work once ran a loop four billion times and hung the GPU.
- Keep to WebGPU's default limits (256 invocations per workgroup, 8 storage buffers per stage, 134 MB for a storage buffer): many phones have no more, and this Mac hides it. `Baker.top` is the finest grid that fits.
- Touch screens get `lean` (`?lean` elsewhere): half-size pictures of glass and lettering, grids up to 256, a smaller shadow map for the cloister, and no meshes finer than 1.5 mm (`LEAN` in `renderer.ts`). That halves the memory. An imitation phone peaks at about 614 MB, and 728 after a second building (`SEED` picks which).

## What to do next

`TODO.md` lists what could be built, the agreed order, and what is waiting for the user's opinion. Keep it current: move finished items to Done with their commit, add new ideas and parked problems with the next free number, and record what the user says about anything on it. Work on what the user has chosen, not on what is merely listed.

## Asking the user

- Questions are in `review/questions.json`; add one for each new thing that needs the user's eye. `view` is what follows the `?` in the nave's address, or in that of another page named by `page`, and `salts` are buildings that contain the thing. Without `options` the answers are "Love it" to "Take it out". Once an answer has been acted on, give the question `"settled": true`: the page drops it, and only its answer stays on record. `"kind": "order"` offers the items in `TODO.md`. That one, `next-4`, is never settled: the user wants the list kept from round to round, and built items drop out by themselves.
- Answers are in `review/answers.json`, written by the page through `tools/review.ts`. Never edit it by hand. Read it at the start of work. `seen` is where the user stood: put it after the page's address, or its query in `npm run shots`, to see what they saw.
- Once an answer has been acted on, record it in `TODO.md`. To ask again about something that has changed, give the question a new id.

## Requirements from the user

- The user controls the camera.
- Quality should match the raytraced cathedral in eigengrau (`eisengrau/src/shaders/scenes/nave.glsl`).
- Generate things procedurally. Foliate carving, for example, is grown, not modelled. Use pre-made meshes only when there is no reasonable alternative.
- Detail depends on how large something is on screen, for performance. The visitor can zoom, so distance alone is the wrong measure.
- The building is invented and randomised. A salt can be supplied; otherwise a random one is picked, as eigengrau does with its URL hash.
- The visitor stays on the floor but can zoom a long way, like a person with binoculars. Vault bosses and high windows must stand close inspection.
- No modern clutter for now (chairs, cables, signs). Show the building tidied up, at its best. Modern artworks stay.
- Contents run from medieval work to 21st-century semi-abstract pieces. Modern things are for occasional use: most of what a visitor sees should be old or Victorian, and each new kind of thing needs its classic forms first.
- The salt picks a simulated history, and the building follows from it.
- Old things must look old: worn, chipped and stained, without clean CG lines.
- Every building has a font, ancient or modern.

## Making-of video

We will be creating a making-of video, so keep records, images of failures and fixes. In balance with this, delete working files when they're of no further use.

- `making-of/log.md` is the record: what went wrong, why, and what fixed it. `making-of/images/` holds the pictures, named `NN-subject-step-what`. Add to both as you work.
- Copy a picture of a failure there before fixing it. `npm run shots` overwrites its files, and broken code that was never committed cannot be run again.
- Keep pictures that show a step in the story, not every retake. Take the "after" from the same view and salt, at the same size.
- Scratchpad files can vanish at any time, so move anything worth keeping and delete the rest once it is done with.

## Proposed, not decided

These came from Claude's suggestions. Confirm them with the user before building on them:

- Hybrid renderer on WebGPU: distance fields generate the carving, then get baked to meshes as it grows on screen. Both pages work this way.
- Each object gets its own random stream (`stream()` in `src/rng.ts`), seeded from the salt plus its address in the building, so results do not depend on the order things are generated.

## Research

Start at `research/README.md`, which has the conclusions and an index. `research/09-decisions.md` works through the consequences of the requirements above. `research/08-build-catalogue.md` lists every object type with technique, difficulty and priority.

- `†` marks a claim nobody has checked. Linked claims were read at the source, with the exceptions listed in `research/README.md`. Keep both conventions when adding to these files.
- Image names in backticks, such as `capital-wells-1`, are files in `research/images/<section>/`. Look at the relevant ones before building something; they show what the text cannot. If the folder is empty, run `npm run images`.
- `research/gallery.html` displays the images. Each has one entry in its `IMAGES` array with a note, author, licence, source page and `url`, the address of the file itself. Add an entry with every new image: that list is all git keeps of them, because they belong to other people. Never commit the pictures.
- The images are reference only. Most are CC BY or CC BY-SA, so do not ship them or derive textures from them.
- Do not replicate modern artworks, which are in copyright. `research/07-modern-works.md` proposes original pieces.
- The Archaeology Data Service vault scans may be licensed for non-commercial use only. Use them to check geometry, not as assets, until the licence is confirmed.

## The eisengrau link

`eisengrau` is a symlink to `../demoscene`, on the user's machine only: git ignores it, because it does not belong in this repository. It is a separate, finished project (its real name is Eigengrau, https://github.com/ukslim/eigengrau). It is there for reference: read it, copy ideas from it, but do not edit it from here.

Worth reading there:

- `src/shaders/scenes/nave.glsl`: the cathedral. Windows are treated as flat planes, so any point can be traced along the sun direction to the pane that lights it. The floor pools and the dust shafts both use that one lookup. The bay is a repeated distance field with no end wall, and its glass is Voronoi cells, which will not pass for medieval glass up close.
- `src/shaders/scenes/rose.glsl`: generated tracery for a rose window.
- `src/fields/`: simulations that could drive abstract modern windows.
- `src/renderer.ts` and `src/shaders/post/`: tone mapping, bloom, and resolution that drops when frames are missed.
- `tools/film/film.mjs`: renders exact frames in headless Chrome. The `--stills` option is a useful pattern for checking visual work.

## The green-man link

`green-man` is a symlink to `../green-man`, also ignored by git: another separate, finished project (https://github.com/ukslim/green-man-carving), a carved foliate head in three.js. Reference only, do not edit it from here. The user doubts that its speed and style suit the cathedral, and measurements agree: about 8 s per head on an M4 Pro (3.5 s layout, 4 to 5 s cutting) for a million triangles, and its leaves have straight sides down to a floor, with nothing hollow behind them.

- Do not reuse `carve.ts` for stiff-leaf or anything undercut.
- Worth borrowing for foliate heads, bosses and naturalistic leaves: the species outlines and ribs (`src/leaf.ts`, `src/species.ts`), packing leaves without overlap (`src/sketch.ts`), and paint and gilding (`src/material.ts`).
- Its `CLAUDE.md` records the user's taste, including: do not model a human face from code; earlier attempts were too crude.
