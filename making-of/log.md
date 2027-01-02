# Making-of log

Raw material for the making-of video: what was tried, what went wrong, why, and what fixed it, with pictures in `images/`. Newest entries go at the end. Times are UK time.

The pictures up to 13:22 on 29 December 2026 were gathered afterwards, many of them recovered from the session transcript. Those are JPEGs about 1000 pixels wide, and the code that made them no longer exists, so they cannot be taken again at a higher resolution. Pictures of the current state can be, from the salt.

## 29 December 2026

### 11:19 Research
Read up on English cathedrals and collected 118 reference pictures (`research/gallery.html`). Those pictures belong to other people. Check the licence and credit in the gallery before showing any in the video.

### 11:45 Borrow the green man?
The user pointed to an earlier project that carves leafy heads, and doubted it would suit. It takes about 8 seconds a head, and its leaves have straight sides with nothing hollow behind them. Stiff-leaf carving springs clear of the stone, so it needed a different method.
- `01-green-man-head`

### 11:54 The first capital hangs the graphics card
The page froze. WGSL's `select()` works out both of its answers, so using it to skip work skipped nothing, and one loop ran about four billion times. An ordinary `if` fixed it. No picture: there was nothing to see.

### 11:56 Growing a capital, seven tries in four minutes
1. `02-capital-1-tentacles`: the stems came out as thin tentacles.
2. `02-capital-2-proportions`: better proportions, still bony.
3. `02-capital-3-smooth-balls`: a solid core gave the heads weight, but swallowed the leaves and left smooth balls.
4. `02-capital-4-draped-lobes` and `02-capital-5-whole`: lobes draped over the core, and now it is foliage. (Two tries that changed little are left out.)
5. `02-capital-6-approved` and `02-capital-7-nine-salts`: the version the user saw. "Good enough for me!"

### 11:59 Zooming in on nothing
Zoom went to the middle of the picture, so it ended on a blurred patch of stone. It now goes to whatever is under the pointer.
- `03-zoom-1-lost`, `03-zoom-2-follows-pointer`

### 12:19 The nave, from one spot
The same view as the building grew. The six pictures would make a time-lapse, though the last is framed slightly differently (1200 × 750, not 1280 × 800).
1. `04-nave-1-first-picture`: no end wall, no carving, and everything the colour of toffee.
2. `04-nave-2-end-wall`
3. `04-nave-3-colour`: whiter light.
4. `04-nave-4-blue-glass`
5. `04-nave-5-approved`: "Feels like the right building, carry on adding to it."
6. `04-nave-6-furnished`: tombs, tablets, candles and a water table.

### 12:22 Holes in the vault
Dark slits ran along the top of the vault, where the curved surfaces did not quite meet.
- `05-vault-1-gaps`, `05-vault-2-closed`

### 12:25 Stained glass in the dark
The scenes in the end windows were nearly all black, with one small figure each. A stray minus sign had turned the coloured background of every scene into black. The windows also looked purple from a distance, because a red lattice blurred into the blue behind it, so the lattice was made thinner.
- `06-end-window-1-black-scenes`, `06-end-window-2-fixed`

### 12:26 Why is it so slow?
Frames took 350 to 700 ms, and the on-screen counter hid it because it stopped counting at 100 ms. Part of the cause was another film rendering on the same machine. Then a fix seemed to bring frames down to 1 ms, which was too good to be true: the graphics card was rejecting the work and drawing nothing.

### 12:31 Bosses for the vault
1. `08-boss-1-ribbons`: a few loose ribbons, not a carving.
2. `08-boss-2-wrong-side`: the test page looked at them from behind, with a column in the way.
3. `08-boss-3-clipped`: the right side, but with the tops sliced off, because the space they were carved in was too shallow.
4. `08-boss-4-whole`, and in the vault, `08-boss-5-in-place`.

### 12:32 Dashes along the arches
Black dashes ran up the arches. The moulding stopped a few centimetres short of the wall, inside one of its own hollows, and left a gap.
- `07-arch-1-dashes`, `07-arch-2-flush`

### 12:35 Light through the tomb
A bright broken line under the lid: two pieces that only touched, so light showed between them. Pieces now overlap.
- `09-tomb-1-cracks`, `09-tomb-2-closed`

### 12:38 An inscription
The generator wrote "What Light she had she left us by." for Judith Aldersey, 1715.
- `11-ledger`

### 12:40 Every cathedral the same, some with green blobs
Photographing many salts at once showed two faults that single pictures had not. At the edges of very small triangles some values ran wildly out of range, and the glow effect spread those few pixels into green and purple blobs. Also, the buildings all looked alike. The numbers are now kept within bounds, and salts vary the stone, floor and piers.
- `10-salts-1-green-blobs-and-all-alike`, `10-salts-2-fixed-and-varied`

### 13:04 The user finds a shimmer
"The shimmer is distracting if I zoom through a dusty light shaft. But let's park that as something to fix later." Parked until 15:27, below.

### 13:11 Furnishing the nave
- **Flock:** looked like scraps of grey paper, so the birds became gold on one side and dark on the other. `12-flock-1-grey-paper` (top and bottom), `12-flock-2-gold-and-dark`
- **Hatchment:** showed two whole shields squeezed side by side. A married couple's arms should be two halves of one shield. `13-hatchment-1-two-shields`, `13-hatchment-2-halved`
- **Tablet:** the lettering was too small for its panel. `14-tablet-1-small-lettering`, `14-tablet-2-fills-panel`
- **Right first time, or nearly:** `15-candles`, `15-weather-window`, `15-level-water-table`

### 13:15 One tomb, broken twice
1. `16-chest-1-arches-through-lid` (top row, middle): nine salts side by side showed arch tips poking up through a tomb lid.
2. `16-chest-2-shields-buried`: lowering the arches fixed that and passed its test, but the shields hung from the arches and sank into the base. The test only looked at the lid. The retaken picture gave it away.
3. `16-chest-3-fixed`: more, narrower panels on a low chest, shields in the middle of each, and a test for the shields as well.

### 14:06 The crossing
Four great arches, a tower you can look up into, two transepts and an eastern arm. Unlike the nave, the crossing cannot be one bay repeated, so it needed its own way of storing light. After one clashing name in a shader was put right, the first picture was close to the final one.
- `17-crossing-1-first-picture`
- `17-crossing-2-flock-in-tower`: the hanging birds moved from the nave to the tower, into the sun shafts.
- `17-crossing-3-eight-salts`

### 14:08 The ghost pier
A black pillar of shadow stood against the east wall with nothing casting it. The stored light assumes a pier at both ends of every bay, but each bay only builds the one at its far end. The nave's west wall had the same fault from the first day, and nobody had looked there.
- `18-ghost-pier-1-shadow-only`, `18-ghost-pier-2-fixed`

### 14:12 Hiding what cannot be seen
Rooms are now drawn only where they show through the crossing's arches. A test that looks along thousands of random lines of sight found a mistake at once: a sliver of the crossing can also be seen under the last arch of each arcade. Then the count of what had been saved was a surprise, because from most places it was very little. Things off the screen were being skipped already, and the time goes on lighting pixels, not on drawing shapes.

### 14:19 The crossing makes the nave slower
A frame of the nave had gone from 55 to 84 ms. The user doubted the measurement, because other work was using the graphics card. So old and new were timed in turns, each only once the card was quiet, and the slowdown was real. The cause was not the new stone but the new lighting: every pixel, even far down the nave, first asked whether it was near the crossing. Now anything the crossing and its sunlight cannot reach is drawn by a version of the shader that never asks. That brought it to 62 ms, with the crossing in view.

### 14:26 A candle with no reflection
Comparing pictures with and without the hiding showed one difference: the candles under the tower had lost their reflection in the floor. Hiding had allowed for light that bounces off the floor and then passes through an arch, but not for light that passes through the arch first.
- `19-lost-reflection-1` (top row: hidden, everything drawn, hidden again)

### 15:27 Fast enough to move
"It looks beautiful at rest. While moving we get about 22ms per frame and image quality is compromised." The user wanted room for a choir and an ornate screen, without giving up ray tracing. Walking down the nave at 1920×1080, with every pixel shaded, went from 68 ms a frame to 9.

1. **Smoothing edges was the dear part, not ray tracing.** Each pixel was lit up to four times to soften its edges. Now each is lit once, in a slightly different place each frame, and the picture is built from the last dozen or so frames. The building does not move, so a spot seen a moment ago is still right.
2. **The first try sparkled** along every outline, because the test for "is this the same spot?" kept changing its mind. `20-moving-1-old-and-first-try` (old on the left), then `20-moving-2-old-and-final`.
3. **Five hundred tiny carvings cost 7 ms.** Only the graphics card knew how many triangles each had, and the browser checks every such drawing in a job of its own. Reading each number back once removed that. It was found late, because an earlier test that left the carvings out had not really left them out, and so "proved" that they cost nothing.
4. **A graphics card with little to do slows down**, so light frames looked slower than they were, and the page never dared to do more. Frames are now timed three at a time, and the page raises its quality step by step until a frame is late.

### 15:27 The shimmer, at last
The dusty light shafts shimmered while zooming because each frame guessed afresh where along the shaft to look. The dust now also remembers earlier frames. The user has not judged it yet.
- `21-shimmer-1-old.mp4`, `21-shimmer-2-fixed.mp4`

### 15:27 Two mistakes made on the way
- **The morning's sun:** bounced light was no longer worked out once it had settled, but it stopped too soon, so nine o'clock sunlight stayed in the window reveals at three. `23-stale-sun-1-moved-and-fresh` (wrong on the left)
- **Too plain:** the simplest version of a boss was a dark lump. Triangles turned out to be cheap, so it went back to a finer one. `22-plain-boss-1-too-dark` (right-hand side), `22-plain-boss-2-fixed`

### 17:15 A building with a past
The user asked for a simulated history before the rood screen, noting that it "might mean more arch forms, columns etc." It did. The salt now invents a founder, fires, falling towers, pilgrims' money, soldiers and architects, and each part of the church is built in the style of the year it was last rebuilt: Norman, Early English, Decorated or Perpendicular. At least two styles always stand side by side. The History button tells the story.
- `24-history-1-first-picture`, then `24-history-11-final`. The panel: `24-history-6-panel`

What went wrong on the way:
1. **Loose sticks.** The first Norman zigzags were rods standing clear of the wall. Now each is one carved band that meets its neighbour in a clean line. `24-history-2-loose-chevrons`, `24-history-4-canopies-and-chevrons`
2. **Cones with blobs for heads.** So said the great east window, seen up close. The saints were repainted with mantles, books and staffs, under canopies that line up with the stone bars. `24-history-3-cone-saints`, `24-history-4-canopies-and-chevrons`
3. **Holes in a capital.** Where the scallops met the square block above, a crease was so sharp that some triangles turned their backs. There is now a test for torn surfaces.
4. **Arches wider than their piers.** Under the tower one could look up into the hollow ends of the mouldings. The new piers had been drawn too thin for the arches they carry. `24-history-7-open-arch-ends`
5. **A pink cathedral.** More red glass meant pink light everywhere. An eye gets used to that, so the page now corrects part of the tint, as it already did for brightness. The first try corrected too much and turned the candles green. `24-history-8-pink-cast`, `24-history-11-final`

### 17:15 Making things old
"This one looks very new. The clean lines shout CG. The shields are misshapen." Tombs now have chipped edges, stains, lost paint and one corner lower than the rest. Ledgers are rubbed away where feet have passed, and some have cracked. Three tries went wrong: dents like squiggles, a lid that seemed to flake because it kept patches of polish, and a slab that looked made of pixels.
- `24-history-5-squiggle-dents`, `24-history-9-flaking-lid`, `24-history-10-blocky-ledger`

### Flames that froze
"They seem to move well when the camera moves, then freeze." While the camera rests, each frame is added to all those before it, to take out the grain. A few hundred flames in slightly different places add up to one blurred flame that stands still. Now nothing is remembered of a flame, and the light it casts stays steady, as the user suggested. The first try remembered a little, and the flames left speckled trails.
- `25-flames-1-speckled-trails`

### The rood screen
An ornate stone screen, with a passage through it. There are two kinds, about a century apart, and the history decides which. Medieval masons made such things out of themselves: a niche has a canopy, the canopy has gables, the gables have leaves up their edges, and on top stands a smaller canopy. The code works the same way. The history also explains why the niches are empty.
- `26-screen-4-final-late`, `26-screen-5-final-early`, `26-screen-6-canopies`, `26-screen-7-down-the-nave`

What went wrong on the way:
1. **No leaves.** Hundreds had been made and none could be seen: one sum took a fractional power of a number just under zero, and every leaf vanished. `26-screen-1-no-leaves`
2. **Niches with no backs.** One could look through them into the hollow screen and out into the quire. `26-screen-2-niches-open-behind`
3. **Claws.** From below, the leaves looked like horns, and the cusps hung in mid-air like dropped horseshoes. The paint came off in square flakes. `26-screen-3-claws-and-loose-cusps`
4. **A million points.** The canopies are modelled a metre wide and then shrunk, so every tiny leaf was as finely made as a great one.

### Rose windows
The user chose these next. The history gives some transepts a round window, of the kind in fashion at the time: a wheel, a ring of circles, petals, or two leaves back to back like the one at Lincoln. The new trick is a map. The stonework is only lines, and the page works out every opening they leave, so that each piece of glass is painted to fit the hole it fills. The windows worked at the first try.
- `27-rose-2-wheel`, `27-rose-3-circles`, `27-rose-4-petals`, `27-rose-5-leaves`, `27-rose-6-put-back-anyhow`

What went wrong on the way:
1. **A lattice, not a leaf.** The first leaf was a bent garden fence. Now veins grow from a midrib. `27-rose-1-lattice-not-leaf`

### The saints, or what is left of them
Asked about the empty niches, the user said "Try broken remains". No face is modelled, and none is needed: a mason was paid to take the heads off. Some figures are cut at the waist, some are only a hem and two feet, and some have left just the iron pin.
- `28-saints-4-york`, `28-saints-5-close`

1. **Teeth.** The valleys between folds were too sharp for the mesh, and came out like the edge of a saw. `28-saints-1-teeth-in-the-folds`
2. **A bottle with two sausages.** Sloping shoulders, and arms stuck on the front. `28-saints-2-bottle-and-sausages`
3. **Ghosts.** Dark shapes stood in empty niches. The light at the crossing is worked out for the south half and mirrored, so each saint in the south cast a shadow in the north. `28-saints-3-ghosts-in-empty-niches`

### No two crosses alike
"We should have procedural variation." The first attempt looked like brown plastic held up with rope. The metal now has a ridge, a beaten surface and paint. `29-cross-1-brown-plastic`, `29-cross-2-varied.jpg`

### Too much colour on the saints
"The paint remnants aren't anything I've seen in a real cathedral." The user was right: the flecks of red and blue were a guess. The figures are bare now, and the wall behind them is bare or, where the Victorians had money, painted again from top to bottom.
- `30-saints-1-bare`, `30-saints-2-repainted`

### Choir stalls
The user's next choice, in two kinds: gables on thin shafts, or a forest of spires. The spires are those of the stone screen, built again in oak.
- `31-stalls-3-gables`, `31-stalls-4-spires`

1. **Chocolate.** The first oak was smooth, brown and shiny. It needed rings, pores, separate boards and less polish. `31-stalls-1-chocolate`
2. **A leopard.** Where wood is cut across the grain, the pattern broke into spots. The same picture has a notch in the elbow rail that no joiner would leave. `31-stalls-2-leopard-and-notch`
3. **Blind windows.** So much dark wood made the page's eye open wide, and the glass burned out to white. The eye now has a limit.

### The high altar
A wall of niches, a gold panel, a cloth, candles and three steps. It is what the walk from the west door leads to.
- `32-altar-2-restored`, `32-altar-3-left-broken`

1. **Flat and crowded.** The spires of the lower row hid the saints of the upper, the gold was the yellow of a lemon, and the middle was bare. `32-altar-1-flat-and-crowded`

### The organ
It stands on the screen, unless a cross has that place: then it hangs over the north stalls, as at Ely. The kind built after 1660 has round towers and a crown; the Victorian kind has gables and painted pipes.
- `33-organ-3-on-the-screen`, `33-organ-4-painted`, `33-organ-2-close`

1. **Custard.** Pale pipes without shadows, melted into one another, on brackets like mushrooms. The stored light is too smooth to be a reflection, so gold now makes up the dark bars and bright windows it would show, and pipes darken where they meet. `33-organ-1-custard`
2. **A rainbow.** The first painted pipes had four colours on every one.

A test found what the eye had missed: a gravestone under the altar steps, and a bay with three things to shade it where the page has room for two.

### Published, unfinished
The user loved the stalls, the altar and the organs, and asked to publish the project as it stands, under the name Infinite Cathedrals.

### On a phone
On a small screen the panel covered half the building, and the only way to walk was with keys a phone does not have. Now there is a stick for each thumb, the panel waits behind a button, and an upright phone gets a wider view.
- `34-phone-1-panel-in-the-way`, `34-phone-2-thumb-sticks`

On the user's own phone it did not start at all: "[Invalid CommandBuffer] is invalid due to a previous error". One buffer, for cutting the finest carvings, was 137 MB. WebGPU promises 134, and this Mac allows far more, so nobody had noticed. The page also hid the cause, because it showed the last error and not the first. No picture: there was nothing to see.

### Stations of the Cross
The user put everything else aside for this: "A cathedral needs these." Fourteen pictures in every building, by at least six invented artists, and anyone must be able to tell which is which. There are eleven artists. They all start from the same fourteen poses, so the poses came first, in flat colour. `35-stations-1-flat-poses`
- `35-stations-7-one-scene-eleven-artists`, `35-stations-8-in-the-aisle`

1. **Heads astray.** The abstract painter turns each person into a slab and a disc. It took the bare chest for the face, and put the discs there. Hands counted as body, so the man on the cross became a kite. Now each part of a figure says what it is. `35-stations-2-eleven-artists-first-go`, `35-stations-3-abstract-heads-astray`
2. **Slate.** Fine on the page, unreadable on the wall: the light in an aisle is too even for thin lines on dark stone. That artist was let go, and the carvers now put pale figures on a darker ground. `35-stations-4-first-hung`, `35-stations-5-slate-unreadable`
3. **Golden oak.** Gold leaf is recognised by its colour, and so was new oak. `35-stations-6-oak-taken-for-gold`
4. **Gold bathroom tiles.** The gold behind the steel figures broke into small squares, because a pattern meant to be faint is not faint on something that shines. No picture kept.

### Ageing the stations
The user loved the newest stations. Of the older ones: "Great pictures, could do with some ageing." The oak looked like milk chocolate, straight from the shop. Now each material fails in its own way, by its date in the building's history: plaster cracks and flakes to white, oak splits and darkens, enamel chips to the copper, paper browns and spots, mosaic loses pieces. Faces are spared, so that every scene can still be told.
- `36-ageing-1-new-oak`, `36-ageing-5-old-oak`, `36-ageing-2-new-plaster`, `36-ageing-6-old-plaster`

1. **Camouflage.** The gold frame wore away in patches as big as a hand, and the bare wood still shone like metal, so it went blue. Real gilding goes in specks, and what is under it is dull. `36-ageing-3-camouflage-frame`
2. **Weather in the mosaic.** White salts from the damp wall looked like clouds in the sky. Now they creep out of the joints. `36-ageing-4-salt-like-clouds`
3. **Number 4 disappeared.** The gilding of the oak's numerals wore off with the rest. No picture kept.

### The chapter house
The user said "Keep going", and the next thing on the list was a place beyond the church itself: an eight-sided room where the clergy met, with seats round the wall, a floor of patterned tiles, and in most buildings one great pier spreading into the vault. It is reached by a passage from the south transept.
- `37-chapter-1-first`, `37-chapter-8-wells`, `37-chapter-9-six-buildings`

1. **Circles in a circle.** The windows' great circle filled up with smaller ones, because the code went on looking for the next gap inside it. The same fault had been in the big windows of the church all along. `37-chapter-2-circles-in-a-circle`
2. **Soot on the vault.** Dark smudges where ribs crowd together: the points that gather light stood in the clefts between them, and saw only stone. They now climb out before they look round. No picture kept.
3. **The black doorway.** The light of the church and the light of the chapter house are worked out separately, and meet in the doorway. The arch belonged to the church, where the doorway is walled up so that its mirror image does not appear on the north side, so half of it was in the dark. Now each side lights the half that faces it. `37-chapter-3-black-doorway`, `37-chapter-7-doorway-lit`
4. **A draught in the roof.** That wall had no floor under it. Air got below it, up behind the gable and into the roof, and darkened walls far away. Nothing looked wrong by itself: a test found it.
5. **Square-headed seats.** The gables over the seats were cut straight across at the bottom, and hid the points of the arches. `37-chapter-4-gables-hide-arches`, `37-chapter-5-gables-open`
6. **A crack.** A white sliver no wider than a finger, seen while filming a walk through the door: a moulding stopped short of the wall, and a window forty feet away showed through behind it. `37-chapter-6-crack-of-window`

### Black squares, and something to read
On the user's phone the Stations of the Cross were black squares, twice, and fine after a reload. The pictures are painted by several helpers in the background. When a phone is short of memory it may stop one without a word, and nobody noticed or tried again. Switching a helper off on purpose gave the same black squares. Now a station that fails is given to someone else, then to the page itself, and until it is dry there is a bare board in the frame. (The first repair had the same fault one step further on: with every helper gone, the queue stood still. Sabotaging the page again showed it.) No picture kept: a black square is a black square.

While a building went up, the page said only "Raising the walls". It now says what it is really doing, mixed with what it is not, such as reticulating splines, and gives the name of the cathedral at once. `38-waiting-1-names-and-messages`

### On an iPad
Neither Safari nor Chrome on the user's iPad would start: "Fragment library could not be created". Every browser on an iPad is Safari underneath, and everything here had been tested in Chrome on a Mac. The shaders have three switches, for the parts of the building they serve, and the page set all three on every shader. The glass has no use for one of them. The rules allow that, but older Safari refuses, and gives no reason. Reading its source showed why, and imitating the old rule in a small test browser gave the same words. The page now works out which switches each shader uses. No picture: there was nothing to see.

### The cloister, and the church from outside
The first place under an open sky: four vaulted walks round a garden, reached from the chapter house by a dark passage. From the garden the church itself shows over the roofs, so for the first time it needed an outside: tower, transept, flying buttresses, lead roofs, and in some buildings a spire. The history decides the period of the walks, the vault over them, and whether a well, a broken cross or a labyrinth stands in the grass. It worked at the first attempt, which nothing here had done before.
- `39-cloister-1-first-picture`, `39-cloister-8-wells`, `39-cloister-9-york-walk`, `39-cloister-10-spire`, `39-cloister-11-labyrinth`

1. **Camouflage again.** Streaks of soot on the outside walls were as large as the windows, and made them look like army tents. The dust in the air, right for a dim church, hung over the garden as a brown fog, and the eye, which gets used to the colour of candlelight, tried to do the same to the sky. `39-cloister-3-camouflage-and-brown-sky`
2. **Woodworm.** The slender bars of the openings had knocks as deep as those of the walls. `39-cloister-2-worm-eaten-tracery`
3. **Fans in mid-air.** Fan vaults hung half a metre over the shafts that should carry them. The same code is right for the tower, where the gap is lost in the size of it. `39-cloister-4-fans-in-mid-air`
4. **Sun through a wall.** The cloister's map of shadows did not know of the passage next door, so the sun shone in where there is a roof. `39-cloister-5-sun-leaks-at-the-door`, `39-cloister-12-from-the-passage`
5. **Smudged clouds**, then one sky for all: the same cloud stood over every cathedral in England. `39-cloister-6-smudged-clouds`, `39-cloister-13-six-buildings`
6. **Buttresses indoors.** The outside is made of the backs of walls that already stood, and where the two did not agree, great white posts hung in the crossing. They were hidden in ordinary use, but a glimpse through two doorways might have let them in. A test that draws everything showed it. Now the outside is never drawn from inside the church. `39-cloister-7-buttresses-indoors`
7. **A bench without an end.** Where the passage meets the walks, two stone benches stopped short of the corner and showed that they were hollow. The user found it; every picture taken here had looked the other way. The same picture showed slivers of daylight under the far doorway, and paving cut on the slant without a joint. `39-cloister-14-bench-without-an-end`, `39-cloister-15-bench-turns-the-corner`

The cloister nearly undid the repair for the iPad. It pushed a phone just over the memory allowed. Listing what was using it showed that the stones themselves took most, a third of it for detail finer than a phone can show. Without that, the page needs less than it did before there was a cloister. No picture: nothing looks different.

A step too short to see was found by a test that walks: sixteen centimetres of floor were missing in the new doorway, and nobody could have got to the cloister at all.

The user loved the chapter house, and asked that its tiles differ from building to building. They now differ in pattern, in the size of the panels, and in how they are laid. `37-chapter-10-floors-differ`

### Speed
The user asked: "Can we avoid considering things until they're reachable on foot within the time they'll take to generate?" Until then the page built the whole cathedral before it showed any of it, which took about ten seconds on a fast computer and half a minute or more on something as slow as a phone. Now it plans everything in a few thousandths of a second and builds nothing. Helpers in the background make each piece when it is nearly needed: what can be seen first, then the rest by how far away it is on foot. The first picture comes in about two seconds. On a phone, a room is begun when running there would take about as long as building it, and is taken down again once the visitor is far away.
- `40-speed-1-old-left-new-right`: nothing should look different, and nothing does. `40-speed-2-four-hundred-more-things`: a trial with 400 more tombs, tablets, candles and boards, no two alike, thrown in anywhere. They cost less than a thousandth of a second a frame.

1. **Slower to think of than to make.** Planning the furnishings without carving them still took a tenth of a second, because it worked out the pictures of the rose windows and traced the same mouldings over and over. Now it takes four thousandths.
2. **The first trick that did not work.** Drawing the depths alone first, so that nothing hidden is painted, is common advice. On Apple's chips, which sort that out by themselves, it only cost time.
3. **Blotches.** Fewer rays of bounced light made the wait shorter and the walls blotchy. The first rounds are now rough and the last ones careful. No picture kept.
4. **Waiting for ever.** On a phone, choosing the garden from the menu showed the waiting message and never anything else. One part of the page had looked at the new view, so the next part thought nothing was new. Nothing before had been able to be missing, so no test had looked. One does now. No picture: it was a page of text.
5. **Five hundred inscriptions.** Each took more memory than the tomb it was on, so hundreds of tombs would have filled any phone with writing nobody was near enough to read. Now only the nearest few dozen are written at a time.

### The Lady Chapel
A room of its own beyond the east wall, nearly all window above and all carving below. Seats run round it under canopies, with little figures between them that somebody took the heads off. Over the altar there may be a mother and child made in our own time.
- `41-lady-5-finished`, `41-lady-6-from-the-quire`: a door behind the high altar, which nobody sees who does not walk round it.

1. **A squat window.** The great east window came out as a half circle, as if the room had sunk. The vault had to go up before the window could. `41-lady-1-squat-window`
2. **Surfboards.** The first mother and child were two bent sheets that looked ready for the beach, and a cloak with a notch in it. `41-lady-2-mothers-first-try`
3. **A window through a wall.** A bright scrap of stained glass lay on the floor in front of a blank wall. The floor blurs what it reflects by looking a little to each side, and next to a wall that meant past the foot of it, at whatever window was on the far side. It had been so in the whole building since the first nave. It was found because a check failed, and moving the check to another spot did not make it pass. Now, in the reflection only, walls go on down below the floor. `41-lady-3-window-through-wall`, `41-lady-4-walls-go-below-the-floor`

### The bishop's throne
The user asked for "a cathedral chair, to go in the quire. This must be super procedural, since they're all different." So there is no throne to vary. There are four small sets of rules, for a platform, what goes round it, a chair and a canopy, and each part has its own date in the history: a Saxon block may sit under a Victorian spire. Of 300 buildings, 296 differ in the choices alone, before any measurement does.
- `42-throne-1-first-twelve`: twelve buildings, at the first try. `42-throne-2-with-candles`: the same twelve, finished. `42-throne-3-modern-and-tall`

1. **Sitting in the dark.** The windows are all behind the throne, so the carving was a dark shape against bright glass. Two tall candles in front mended it.
2. **Hidden by its own posts.** A canopy with eight sides had a post on every corner, two of them in front of the bishop. Those corners now hang free, as many real ones do.
3. **Pale oak that was not.** The modern chairs were meant to be of pale wood, and came out as dark as the stalls.
4. **Too many at once.** Three browsers building cathedrals side by side, to save time, brought the user's computer to its knees. No picture.

### Six more modern works
The user asked for more works of our own time, and, of the last ones, that they be rare. So each building still has one, but now it may be any of eight.
- `43-modern-4-threads-boats-tree`, `43-modern-5-finished`

1. **Grim reapers.** People in cloaks, walking up the nave, came out in pointed hoods. `43-modern-1-first-try`
2. **Ghosts.** With round heads and white stone they were ghosts, or skittles. `43-modern-2-ghosts-and-cloths`. Smooth shapes were the trouble both times. Hewn from a square baulk of oak with flat cuts, they are people at once. `43-modern-3-hewn-with-holes`, with slivers of daylight at the shoulders, where the surface turned to look up and the code thought it looked sideways.
3. **Flags seen from the edge.** Nine woven cloths hung in the arches, where a visitor in the nave saw nine lines. They now stand out from the piers.
4. **A shape nobody could read.** The lost shrine, drawn in gold on hanging rods, had arches and a crest. Without them it is a shrine.
5. **Gold that should have been red.** All the threads came out gold, because of a flower. Damask has one exactly where the threads asked for their colour.

### Beasts overhead and under the seats
Until now every boss in the vaults and every seat in the stalls had the same leaves. The carving machine knew one shape, a ribbon that curls. It has learnt two more: a rounded lump, and a hole the shape of one. With scales, fur or rings cut into them, those are enough for sixteen kinds of boss and fifteen scenes under seats.
- `44-beasts-2-bosses`, `44-beasts-3-in-place`: a wildcat in the vault at Exeter, an owl mobbed by small birds at York.

1. **Lions with people's faces.** The animals seen from the side were right at the first try. Seen from in front, lion, cat, ox and bear were all the same worried man. An animal has a low brow, eyes high up, and a muzzle for most of its face. `44-beasts-1-first-try`
2. **One hare with three eyes.** Three hares running in a ring should share three ears. They were so fat that they ran together into a tyre.
3. **A shield that sank.** Only its top edge showed above the stone.
4. **Wood that would not join.** The scenes looked like plaques screwed to the seats. The grain ran upright in one and level in the other. They are cut from one board, so now it runs through both.

### A font in every building
The user wanted every cathedral to have a font, ancient or modern. Everyone who belonged to a place was carried to the font first, so it was often kept when the building round it was not. Here it may be the oldest thing in the nave, with a Georgian dome or a Victorian spire over it. There are eleven kinds, four of them as old as the Normans' time or near it, and in some buildings the table of water serves. The beasts that were carved for the vaults came in useful again, in rings on a black font from Tournai.
- `45-font-5-twelve`: twelve buildings, finished.

1. **A clay pot.** The boulder was made of soft lumps, and looked thrown on a wheel by somebody in a bad mood. `45-font-1-boulder-like-a-clay-pot`. Rock breaks along flat planes. Cut by seventeen of them, and only then roughened, it is a rock. `45-font-3-boulder-split-along-planes`
2. **A dark stripe down a tub.** To shade a font, simple boxes stand in for it. The corners of a square box stick out of a round tub, so the tub stood in its own shadow. The first repair was to the wrong box: there were two sets of them. `45-font-2-own-shade-box-before`, `45-font-4-own-shade-box-after`
3. **Windows taller than the bowl.** The little windows carved on the sides of one font went up past its rim, like a paper crown.
4. **A lid with no underside.** Lids that hang from the vault are seen from below, which nobody had told the carpenter.

### Chapter houses of other shapes
The user had asked whether all chapter houses have eight sides. They do not: Lincoln's has ten, and most are plain oblong halls. So now about four in nine have eight, two have ten, and three are halls, half of them with the roof that Canterbury has: a barrel of oak, with ribs set out in stars and a gilded flower at every crossing. At the far end is one seat better than the rest.
- `46-chapter-6-six-houses`: four halls and a house with ten sides, finished (the last two are of roofs and seats).

1. **Black rags in the vault.** Ragged dark patches hung beside the ribs of the first hall. `46-chapter-1-dark-patches-before`. They had been in every ribbed vault of every building for weeks. At its foot a vault is nearly upright, and the code that asks which way its surface faces got a different answer at each point, so some of it was lit from behind. Now it is asked once, higher up, where there is no doubt. `46-chapter-2-dark-patches-after`
2. **Squat windows.** Under the oak roof the walls were too low for their windows. `46-chapter-4-oak-roof-too-low`. A metre more does it. `46-chapter-5-oak-roof-higher`
3. **A buttress in the window.** The hall seen from the garden is a second building, built round the first, and one of its buttresses came through into a window. It showed up as a black strip, only in a test that draws everything at once. `46-chapter-3-buttress-in-the-window`
4. **Daylight past the edge of the glass.** The same test found that from one side you could look between the glass and the stone. The panes now run on a little way into the wall.

### A floor for the quire
At Westminster Abbey the floor before the altar is made of some thirty thousand pieces of coloured stone, in circles tied together by bands. That one is the model. The history now decides what the clergy walk on: that, or tiles of red clay with patterns of white let into them, or a Victorian factory's tiles, or a Victorian's copy of the Roman floor, or plain flags. No piece is modelled. Every point of the picture works out for itself which piece it is on, so they are as sharp at ten times the size.
- `47-pavement-5-four-kinds`: Lincoln, Norwich, Wells and Ely.

The bands look woven: each passes over its neighbour and then under it. That is one rule. Where two meet, draw a line between the middles of the two circles; on one side of it the first band is on top, and on the other side the second.

1. **Too clean.** The first medieval floor could have been laid last week. `47-pavement-1-too-clean`. Smaller pieces, duller stone, cuts made by eye, cracks across the slabs, and mortar where pieces have been pocketed. `47-pavement-2-aged`
2. **Half a flower.** The border of Victorian tiles cut one in two at each corner, for which the tiler would have been sent home. `47-pavement-3-flower-cut-in-half`. Tiles are now counted from the corners, as a tiler does. `47-pavement-4-corner-tile`
3. **Porphyry in rows.** The pale specks in the purple stone stood in lines, because they came from a grid. Now they come from two, turned against each other.

### People on the tombs
For weeks the tombs had nobody on them. Stone figures were the riskiest item on the list, since faces modelled from code had always come out as masks. The user's suggestion settled it: take the faces from a public mesh. MakeHuman's makers gave theirs away for any use, and with it some hundreds of ways to change it: older, thinner, a broken nose, a sad brow, eyes shut. Thirty of those and one pair of hands fit in a file the size of a small photograph. Each face is a mixture, so there are as many as there are buildings. Then comes the part that makes it stone: every point is drawn towards its neighbours, a few times over, so that what sticks out goes first.
- `48-figures-0-faces-and-hands`: new, asleep, and worn. The hand prays, blesses or grips.
- `48-figures-7-in-place`: a knight, another seen from his lion, a bishop and a lady.

The rest is cloth, mail and plate, made here. A quick program that draws grey pictures in under a second helped more than anything: most of these mistakes were found before the building was ever opened.

1. **Faces full of holes.** Parts that nobody can see, such as the inside of the mouth, are left out. The test for that was too strict, and so they looked moth-eaten. `48-figures-1-faces-with-holes`
2. **Bald ladies, blunt shoulders, lions inside out.** `48-figures-2-first-three`, `48-figures-3-heads-first`, `48-figures-4-second-try`
3. **A robe with a hole at the elbow,** seen only from the side, where visitors stand. `48-figures-5-holes-in-the-robe`. The same view showed them floating over the slab. Each now has a plinth of its own, and the shade between them is worked out from how high the figure stands all round.
4. **Party hats.** The knight's pointed iron shoes. `48-figures-6-party-hats`

### Saints who were never broken
Until now every saint in the building had lost his head, which suited someone who could not carve a face. With faces to hand, two kinds of whole ones could come in: new Victorian ones in the niches within reach, and one or two old ones in the top row, above the ladder. Sixteen saints share three ways of dressing and are told apart as they were in the Middle Ages, by what they hold: keys, a sword, a tower, a broken wheel. Two in the same dress never have the same folds, and the cloth of a mantle runs to the hand that holds it up.
- `49-saints-0-first-six`: nearly there at the first try, but for a bald patch like a car bonnet and crowns like broken bottles.
- `49-saints-1-heads`: curls, locks and beards. The monk's shaved crown is an open lid.
- `49-saints-2-teeth`: in the building the mantles had an edge like a saw. Each point of the cloth decided by itself which side of it was outside, and where the edge turns under, every other one got it wrong. Now a sheet decides once. The quick drawing program had hidden this, because it drew both sides of everything; it no longer does.
- `49-saints-3-in-place`

### Glass with people in it
The user called the windows "good placeholders", and through the binoculars one could see why: saints like skittles, with three strokes for a face, and colours bleached by the sky behind them. `50-glass-0-before`

There were two sets of people in the building already who could be drawn: the saints behind the altar, and everybody in the Stations of the Cross. A medieval glazier worked from a full-size drawing, called a cartoon, that said where each piece of glass went and where the lead ran. So does this one. Each statue is looked at from in front and turned into a flat drawing: which part is skin, hair or cloth, where folds are deep, where a line should be painted, and how far every point is from the lead. `50-glass-1-first-cartoons`. It takes a fifth of a second for a saint and a fortieth for a scene, in the background. The same drawing then serves every century. Painted with bare lines on deep blue it is of 1200; bent into a curve, of 1320; in white glass with yellow stain, of 1420; shaded, and with a patterned hanging behind, Victorian.
- `50-glass-2-drawn-from-the-statues`: broken glass put back in any order, and close up; stories of about 1200; saints by the Victorians, of about 1420, and of about 1320.

1. **Pieces of what?** Windows broken in the Civil War were filled with coloured scraps that had never been part of anything. Now each scrap is cut from one of the cartoons, so there are sleeves, hands, and here and there an eye or half a face. It was a few lines of work, and may be the best thing in the building.
2. **The sky bleaches everything.** A camera set for a dark room sees a window as white. People standing in one do not, since they look at the window and their eyes adjust. Glass is now shown at two fifths of its brightness, and somewhat deeper in colour. The light it throws on the floor is as it was.
3. **Blurred through the binoculars.** One picture of a window has 1,500 points across, which is not enough at ten times. Rather than larger pictures, there is now a lens: the part that is being looked at is painted again, as sharp as the screen, whenever someone looks closely.
4. **Dark faces.** Lead as wide as lead really is covered the faces of people a hand high. Glaziers painted small heads on a single piece of glass, and now so do we.
5. **One saint in a barn door.** A Norman window is over two metres wide. It now holds two saints side by side, or its stories in two columns.

### Mary, before our own time
The user liked the modern mother and child but found it "very CG", and asked for classic ones. There are three kinds now, each from its own century: on a throne and staring straight ahead, as about 1150; crowned, with the child on her arm, as about 1340; and with her dead son across her knees, as about 1430. Some are Victorian. Others were hidden in 1547 and have been found again, and the history says where. The saints had already taught the program to carve faces, hands and folds, so this was mostly a matter of sitting down.
- `51-mary-0-first-try`: remarkably good. But the folds between her knees arched upwards, and the child seemed to wear striped trousers. He has one long shirt now.
- `51-mary-1-feet-in-the-air`: a test that she fits her niche failed by half a centimetre, and looking into that showed that the ledge ended well behind her feet. Real ones stand on a carved bracket.
- From the floor the child's head hid his mother's face, so he was made smaller. Medieval carvers did the same.
- `51-mary-2-in-place`. On the right is the modern one in oak. It had stripes like a zebra; it is now pale, with dark heads, and the better for it.

### Paint on the walls
Paintings were in the very first brief, and the history had been saying for weeks that the walls were limewashed "over paintings that nobody thinks to record". Now they have been found. St Albans was the model: the Crucifixion over a saint on each round pier, in red and yellow earth. The glaziers' cartoons already knew what is skin, cloth and line, so the same drawings are painted here in other colours. `52-murals-0-first-drawings`
- `52-murals-1-too-well-kept`: in the building at the first try, but looking as if painted last week, and with a stone moulding across St Christopher's waist. The first answer to "too new" was fading, which looked like smoke. Paint does not fade away in clouds: it comes off in flecks, and the plaster in lumps.
- The holes in the plaster are cut in the mesh. Behind them is the real wall, so its joints are where they should be, and nothing has to pretend.
- The picture is only 512 points wide on three metres of wall. What is stored is not the painted line but how far away it is, so the line can be drawn sharp however close one looks.
- Faces are spared, which is not how damage works, but a wall of headless people is no use to anybody.
- `52-murals-2-in-place`

### Brasses
The second half of "flat figures": people cut out of sheet brass, engraved, and let into a dark slab in the floor. The effigies on the tombs were already dressed as people were on brasses, so they are stood up, drawn from in front, and engraved. Mail becomes rows of small crescents, and each fold a single stroke that swells where the shade is deepest. Canopy, shields and grass are set out in the flat. `53-brasses-0-drawn`
- `53-brasses-1-smeared-and-blotched`, left: the words were drawn into a picture shaped for a tall gravestone, so they were eight times sharper upwards than across, and smeared. Now a plate takes only the top of it.
- On the right, dark blotches with hard edges. The stone was shiny wherever its roughness was under a half, and dull above that, and worn stone crossed that line. Brasses lie in the floor, so they now mirror the hall as the floor does. That mended the blotches, and made light from the west window break up over the metal.
- `53-brasses-2-sad-hands`: crumbs of lines on a knight's joined hands made a face: three dots and a small frown. Crumbs are now swept away, except in real faces.
- No font for the lettering can be relied on, so there is a small alphabet, each letter a few strokes of a broad slanted pen. That is how it was written, and most of its look comes from the pen. The words are a prayer, in Latin and later in English, and years are in numerals: m ccc lxxxiii.
- Most brasses were sold as scrap. What the thieves leave is the bed in the stone, with holes for the rivets. It needed no work at all, since it is the same drawing: `53-brasses-3-in-place`, on the right.
- `53-brasses-4-close`

### Canopies
The great tombs have a building of their own over them. Three kinds, from three centuries: pairs of gables on thin marble shafts, after Bishop Bridport's at Salisbury; one tall gable a side, with a cusped arch; and a cage of little canopies, with a fan vault that only the dead can see properly. Everything they are made of was there already, from the screen and the stalls. `54-canopies-0-drawn`
- `54-canopies-1-in-place`: scraps of blue paint again, which the user has turned down before, and a stand of candles on the step. The stone is bare now, and the candles stand on the floor.
- The late one weighed 440,000 points at first, more than all the other furniture of a nave. Fewer and larger canopies look better, and are also what was built.
- A test found the buttresses of the tall one standing over thin air, 9 cm beyond their step. Nobody had seen it in the pictures.
- The flat walls looked dirty beside their mouldings. Three guesses at a fault were wrong. They face the dark nave, and mouldings catch the light from the side.
- `54-canopies-2-in-place`

### A chapel to walk into
A chantry is a small stone room inside the church, where priests were paid to sing for one dead man every day for ever. Ever lasted until 1548. The plan was to put it between two piers of the nave, as at Winchester, but our piers are too close together for anybody to get in. The transepts were nearly empty, and have a window in their east wall. So the altar stands under real stained glass, as in the picture of Ely that is pinned over this job.
- `55-chantry-0-first-try`: nearly right at once, since the parts were all there from the screen, the altar and the tombs. But the linen on the altar shone like a lamp (it was made of candle wax, which glows), and the canopies hid the saints behind them.
- `55-chantry-1-faults`: cusps like curled ribbons, the backs of the canopies poking through the wall like fins, and ribs sinking into the vault.
- Founder, door and altar had to leave a visitor room to walk in. A test now does it: in at the door and up to the altar, and not through the wall.
- The tree, one of the modern works, needs a whole transept. The history now keeps the two apart, rather than the program finding out too late.
- `55-chantry-2-in-place`. Top left is the chapel in truro with its row of canopies. At the bottom, one whose saints were left as the reformers left them.

### Older stories for the windows
The windows knew only the fourteen Stations of the Cross. Now they also have Adam and Eve, Noah, Abraham, the burning bush, David and Goliath, Jonah, Daniel, and the childhood of Christ up to Palm Sunday. They are posed with the same jointed figures as the Stations, with an ark, asses, lions, a whale and a good many wings added. `56-tales-0-first-drawings`: all fourteen could be told at a glance, which was a surprise. Wings hung like wet washing, and asses stood like sawhorses.
- `56-tales-1-black-doves-and-a-red-square`: in the window itself, everything small went black, because its lead was as wide as it was. The thinner a piece of glass, the finer its lead is now, and the Stations gained from that too: spears and swords have come back.
- In the same picture a red square covers Daniel's face, in the panel at the top right. Every panel with four lobes had one in its middle, and had had it for weeks: the sum for the distance to the edge is wrong at the very centre, where the edge seems near. It took a face in that spot for anyone to notice.
- Windows begin with Adam, with the Annunciation or with the Passion, and read from the bottom up, as they did.
- `56-tales-2-in-place`

### What the stone remembers
The history told of fires and empty treasuries, but only the styles showed it. Now the stone does. Limestone with iron in it turns pink at about 300 degrees, and grey where it was hotter still, so an old fire can be seen for ever. Blocks replaced since are pale among the pink ones. Where money ran out in the middle of the nave, the stone changes colour along a line with teeth in it, as the last course of each side was left. A door is walled up with smaller stones than the wall's. And masons cut their marks on the blocks, to be paid for them: ten marks, of three or four strokes each. Almost all of it is a tint worked out at every pixel, and costs nothing that can be measured.
- `57-traces-0-first-try`: a brick wall, more than a burned one. The pink is now half as strong. A tablet hung just where the marks were, and the point of the door went through the sill.
- The marks must not be cut in half by a joint, so the shader has to know which block it is in and where the middle of that is.
- `57-traces-1-in-place`. Top: piers before the quire of ely, which the burning quire turned pink, with the later screen untouched; the join in lincoln; a late door. Bottom: a Norman door, with a mark beside it; masons' marks; where soldiers cooked a sheep.

### A Norman chapter house
After Bristol's, of about 1160, whose mason could not leave a wall alone. Round seats in a row, then round arches that cross one another on shafts by turns smooth and twisted, a rope under those, and above them the whole wall woven like a basket or cut in zigzags. Even the ribs of the vault have teeth. The weaving is real: two families of slanting bands, each rising and sinking by a cosine, so that they pass over and under. Any line can be cut off where it leaves a shape, so the pattern runs right up to the arch of the vault and round the window.
- It was right at the first try but for one thing. `58-norman-0-shafts-on-air`: a visitor looks up at it, and saw the shafts standing on nothing. The ledge under them slopes more than it seems to from above. Each now has a block of its own to stand on.
- Two lots drawn with `Rng.aside` one after the other were the same lot, so nothing could ever be both long and Norman, and 400 buildings had none.
- It has fewer points than the others, and takes a quarter of the time of the eight-sided ones.
- `58-norman-1-in-place`

### Glass cut to the stonework
Above its lights, a great window breaks up into circles, nets and small panels. Until now one pattern ran on behind all of them: `59-tracery-0-stories-behind-stone`, where the circles at york cut up the stories they stand before. In a real window every opening has glass of its own, and a glazier is given the shape of each.
- The rose windows already had a map that finds every opening and says how far each point of it is from stone. Made general, it takes about 40 ms for the head of any window.
- Drawing those maps (`59-tracery-1-openings-found`) showed what was wrong with the stone. In windows of two lights the circles sat inside the heads of the lights, not over them, because the search for room had begun too low. Lobes stood beside their openings in crossing tracery. Now each circle is the largest that fits, and the greatest hold seven more, like Lincoln's.
- In the openings: stories and family arms in large ones, heads and flowers in small ones, and in upright panels a saint apiece. The arms are those on the tombs.
- First the gaps beside the circles were bare red, and a head in a large circle was as wide as a table. Small saints stood behind the lobes of netted tracery, and were moved to the panels.
- `59-tracery-2-each-its-own`

### High altars that differ
Five buildings side by side, eight views of each, showed nothing broken, but the same altar five times: two rows of niches with the saints knocked out. In real cathedrals hardly two are alike, since most lost that wall in 1548 and each later century had its own idea of what should stand there. Now half keep it, and the history of the others says who carted it off and what came instead.
- Three forms: oak with columns, a pediment and a gilded sun, about 1700; a marble canopy on four columns, like the Victorian one at Peterborough; and curtains between four gilded posts with an angel on each, as they were liked about 1910. Columns and gables came from the bishops' thrones, vault and gables from the canopied tombs, and the angels are the saints' John with wings.
- `60-altar-0-first-oak`: dark, plain, and with daylight between the cornice and the gable. The cornice now runs straight across, and the panels have gilded edges.
- With a lower wall behind the altar, the tops of the arcade on the east wall stuck out over it. The old wall had always hidden them. The new one is as high as it has to be.
- `60-altar-1-red-scrolls`: scrolls with red mouths. Brass has a number that says which kind it is, and the scrolls had been given the one for organ pipes. Gilded scrolls on the thrones had the same fault, and nobody had noticed.
- `60-altar-2-prawns`: palm branches made of the leaves that grow on gables. They are now made of their own leaves, along a stalk.
- `60-altar-3-riddels`, `60-altar-4-ciborium`, `60-altar-5-classical`

### The saint of the place
Every cathedral here is named after a saint of its own, an abbess or a bishop hardly anybody has heard of, and nothing in the building told their story. At York and Canterbury there are windows that do. Now one window in the quire has twelve pictures: crossing the sea, the crook, bread, the building of the church, a blind man, the death; then the crutches left at the shrine, a ship, a falling mason, a prisoner, a child in a well, a dream.
- Real lives of such saints were written long afterwards, copied from each other. So one set of twelve serves for all of them, which is how it was done. Only Sidwell, killed with a scythe, has two of her own.
- `61-saint-0-first-cartoons`: almost right at the first drawing. Feet hung out below the clouds, and the saint in the sky just missed the foot of the mason he was supposed to have caught.
- The saint is in the same colours in every picture. Medieval glaziers did that too, and for the same reason: one finds them at once from the floor.
- A Norman window had room for two of the twelve. Its frames are now half as wide, in two columns: `61-saint-2-norman-window`.
- `61-saint-1-in-the-quire`

### A round chapter house
The oldest chapter house with a pier in the middle is at Worcester, of about 1120, and it is round inside. One building in ten now has one like it: a drum with a spiral round it, seats, crossed arches, woven walls and round-headed windows.
- It is the ten-sided room, bent. The sides are made flat, as before, and then every point is moved out to a circle, fading to nothing where the glass is and where the door meets its passage. Flat stones had to be split first, or they would have stayed flat.
- `62-round-0-too-many-ribs`: the ribs of the later vault, made as broad as Norman ones, left no wall of the vault between them. Every second one went: `62-round-1-in-place`, `62-round-2-fewer-ribs`.
- The ribs had been hiding the seams. `62-round-3-daylight-in-the-seams`: a few bright dashes high in the vault, found by the check that compares the picture with and without hidden parts. Two surfaces that meet along a curve part by a hair once each is made plainer for a distance. A narrow strip now lies behind every seam.
- `62-round-4-smudges-in-the-store`, above before and below after: black smudges beside the ribs. Light is worked out on a grid of 15 cm, and where a broad rib runs close to the vault, two or three cells of air were shut in between them and taken for solid stone. Such small pockets now count as air.
- `62-round-5-finished`

### A Norman cloister
Three more buildings looked over, and nothing was broken, but all three had the same cloister, with fans. That was chance, for there were four kinds of vault. Yet none was older than 1262, and real ones began as something else: a low wall with small round arches on pairs of shafts, and an oak roof leaning on the church. In England only pieces are left, at Canterbury, Norwich and Reading. Here one building in five still has it whole.
- `63-pentice-0-first`: right almost at once, apart from the crossed arches on the back wall, which broke off at every bay. They now run on from one bay into the next.
- `63-pentice-1-light-through-the-boards`: white slits and glowing walls under the roof. The cloister's stored light has one layer of points to every 60 cm of height, and here the open sky lay 15 cm above the dark side of the boards, so the two were blended. Now the air over the roof counts as closed, what stands up there takes its light straight from the sky, and the points above the boards borrow from those below.
- After that one white line was left, along the last two centimetres of wall. Each point looks up its light 22 cm out from the wall, and there that was already through the roof.
- The boards of two walks had speckles for grain: the shader turned the grain of everything that nearly lay flat to run along the church, whichever way the board went. Sloping boards now have it level.
- A roof without a vault has no reason to be cut off where the next passage begins, so there is now a wall with an arch in it. The first rib of the passage stuck through that wall like a tooth.
- `63-pentice-2-marble-pairs`, `63-pentice-3-garden`, `63-pentice-4-finished`

### Gold behind the altar
Two kinds of high altar were left on the list, both Victorian or later, and both are pictures on gold: a wall of mosaic, as at Westminster or St Paul's, and a painted panel with two wings, as Bodley and Comper liked them. The saints and scenes come from the glaziers' cartoons, which have now served for glass, wall paintings, brasses, panels and mosaic.
- `64-gold-0-coarse-cubes`: the first mosaic had cubes of 13.5 mm, and faces were a handful of squares. Cubes of 8.5 mm, each tilted a little by itself, glitter as one walks past and still leave a face a face.
- `64-gold-1-wires-on-gold`: the scenes brought their hills along, and the outlines of those ran across the gold like wires. A gold ground has no landscape, so the hills went.
- Small figures have as many folds in their clothes as large ones, and lines drawn round each of them made them nearly black. In small scenes folds are now shading only, and lines are kept for faces and hands.
- Six candlesticks stood in front of everybody's feet. Before the panel there are now two.
- `64-gold-2-winged`, `64-gold-3-mosaic`, `64-gold-4-mosaic-from-the-rails`

### A pulpit and a lectern
Every real cathedral has both, and ours had neither. There are four kinds of pulpit, each from its own century: a goblet of stone or oak, Jacobean oak with little arches, dark wood with inlaid suns, and a Victorian one with saints round it on marble shafts. Across from it stands an eagle, a pelican or a double desk, with a Bible open at a passage that can be read. The Victorian saints are the ones carved for the altar, made small.
- `65-pulpit-0-blank-slab`: the first stair stood on the ground, and was a blank wall to whoever came up the nave. Every stair now hangs on a string, with pillars under it.
- `65-pulpit-1-crumpled-brass`: the first eagle looked wrapped in foil. Old gilding is dull and dented, and the eagle had been given the same brass. Cast brass that is rubbed every week is smooth, so it has a finish of its own.
- `65-pulpit-2-black-underside`: a black wedge under the foot of the stair. The underside was lit as if it faced straight down, though it climbs more steeply than the steps do near the middle.
- Ribbons lay across the text of the Bible, and the lions were hidden under the foot they carry.
- `65-pulpit-3-four-kinds`, `65-pulpit-4-lecterns`

### A clock that goes by the sun
Two buildings in three have a clock in the north transept. Four kinds: blue boards with the sun and the moon going round the earth, after Exeter; a sky of stars inside a ring of hours, after Wells; a black Georgian face; and a Victorian one in an oak gable. The dial is drawn by the shader at every pixel, so the smallest figure is sharp under the binoculars, and only the numbers and the motto come from a picture.
- It tells the time of the light that falls through the windows, not the visitor's own: move the slider, and the hands go round. The moon is the real one of tonight, with its age and the part of it that is lit.
- `66-clock-0-dial-behind-boards`: the first clock of Exeter's kind was a fine frame round nothing. The dial lay half a centimetre behind its own boards.
- `66-clock-1-square-flakes`: paint came off in little squares, because the noise that decides it runs along the axes. It has to be turned first. That had been learnt before, with the painted stone, and was forgotten.
- The motto was hidden twice, first at its foot by the ledge under it, as a visitor looks up from below, and then at its head by the frame.
- `66-clock-2-four-kinds`

### Heads between the arches
Every real cathedral is full of small stone faces, and ours had none. Now one looks down from each pier of the nave and the eastern arm: in the corner where two arches meet, under the shafts of a Norman vault, or as a bust on the shafts of a Perpendicular one. There are sixteen kinds, from a king to somebody with the toothache, and no two faces are the same.
- `67-heads-0-first-twelve`: the faces came from the saints, and had the saints' calm. Seven metres up they were smooth and blank. Deeper shadow and pupils drilled into the eyes, as the masons did it, gave them a look.
- `67-heads-1-crash-helmets`: a mason's cap drawn over a full head of hair. Whoever wears a cap now has no hair under it.
- Veils ended in the air, and busts were cut off flat. Each now runs out into a stop of stone.
- The one who pulls a face had fingers that missed the mouth, and then, on a bust, elbows that stuck out from under it.
- `67-heads-2-finished`

### What was left of the shrine
Each of these churches was built over the grave of a saint, and the history has always said that the shrine was broken up in 1538. Nothing showed where it had been. Now the room behind the high altar holds what is left: a marble base found in pieces in a wall and put together again, as at St Albans; a slab on arches over a row of mourners, as at Hereford; a low one with holes to put a bad arm into, as at Salisbury; stone with a hurried wooden top, as at Westminster; or, as at Canterbury, a candle on the floor.
- `68-shrine-0-black-marble`: the first marble base had gables, leaves and flowers all over, and none of it could be seen. Polished Purbeck is nearly black. After three hundred years in a damp wall it is grey and brown, and the carving shows. The plain pale strip is a piece that was never found.
- `68-shrine-1-altar-from-behind`: looking back from the Lady Chapel showed a hole in the back of the high altar, under its pediment, that had been there since it was built. Nobody had had a reason to go round and look.
- `68-shrine-2-five-kinds`, `68-shrine-3-from-the-lady-chapel`

### Monuments on the walls
After the Reformation nobody asked for prayers any more, and the rich were remembered by what they had looked like. Every building now has one to three marble monuments in its aisles: a couple on their knees at one desk, as from about 1600; a bust in a Roman cloak before an obelisk; or a woman weeping at an urn, with an epitaph to read under each.
- `69-monuments-0-ruffs-like-mats`: the first ruffs were flat mats, and the hanging sleeve and the veil were planks. A ruff is a thick ring of pleats. The next ones covered their mouths, and went down by three centimetres.
- `69-monuments-1-stepped-cloth`: the cloth on the urn followed every groove of the urn, and came out in steps. Cloth lies on the lid and the rim, and then hangs clear. The string under the window also ran through the dark slab.
- The epitaphs were a blur. A wide, low panel had squeezed its picture eight times as much one way as the other, as the brasses had once done.
- `69-monuments-2-spaniel-wig`: a wig made of a few ringlets at each side looked like a spaniel's ears. One sheet of hair was no better. `69-monuments-3-wig-dressed`: it is now made as it was worn, from a parting, in 76 locks that curl as they hang.
- A test found that candle stands had moved: they look for a tomb to stand by, and had taken the monuments for tombs.
- `69-monuments-4-three-kinds`

### A family tree in glass
Jesse lies asleep at the foot of the window, a vine grows out of his side, and his descendants sit in its loops: David with a harp, kings, the prophets who had foretold it, Mary, and Christ at the top. English glaziers made these windows from the 12th century on, and the best that is left is at Wells. The people are carved like our statues and then drawn in lead and paint; the vine is grown by the shader to fit whatever stonework is there.
- `70-jesse-0-the-family`: the cartoons, as they came out at the first attempt. Jesse had his eyes wide open. The drawing of a face had never had to shut them before.
- `70-jesse-1-hidden-by-the-altar`: the first window was a fine row of kings, and the one man it is named after was behind the high altar. He is now only over altars that are low, on top of a row of shields, or else in the Lady Chapel.
- `70-jesse-2-beheaded-by-the-wall`: a Norman east end is six windows, and the stone between them went through people's necks. `70-jesse-3-one-loop-to-an-opening`: the loops now begin and end with each opening.
- `70-jesse-4-grown`

### Oak overhead
Carlisle has a barrel of boards over its choir, painted blue with gold stars; Manchester has beams with angels at their feet. Stone vaults were the dearest thing in a church, and not every arm got one. So two buildings in five now have oak over one of their styles. The barrel was right at the first attempt, which hardly ever happens.
- `71-ceiling-1-angel-too-dark`: an angel in the same dark oak as the beams was two gold wings with nobody between them.
- `71-ceiling-2-angel-like-plaster`: in the palest oak it looked like plaster, and the trumpeter's arms hid his face. The wreath on the bracket was a heap.
- `71-ceiling-3-angel-of-oak`: warm oak for the robe, pale for the face and hands, and gold on the hair, as the real ones had.
- `71-ceiling-4-beams`, `71-ceiling-5-stars`

### Flags nobody may mend
Nearly every English cathedral has the colours of the county's regiment in an aisle, given when they were worn out and then left to fall to pieces. Two buildings in three now have some, of an invented regiment with its own number, facings and battles.
- `72-colours-1-mirrored`: from behind, the battles were written backwards. Real colours read from both sides, so each face now has a picture of its own. The dashes on the dark flag were its two faces changing places in the folds, and a net over the silk looked like graph paper.
- `72-colours-2-light-through`: silk is thin. Once light was let through from behind, a window threw its colours on the flag and they showed on our side.
- `72-colours-3-salisbury`, `72-colours-4-painted-flat`

### Arches on their heads
In 1338 the tower at Wells was sinking, and the masons propped it with arches set tip to tip. About one building in five now has the same trouble and the same cure. By chance, the building called `wells` is one of them.
- `73-scissors-1-spikes`: each rib ran straight through the other where they cross, and its edges came out in the other's hollows. Masons cut a mitre there, and so does the code now.
- `73-scissors-2-hole`: the mitre left a diamond open in the middle. One flat stone fills it.
- `73-scissors-3-nave`, `73-scissors-4-from-the-crossing`
- A test found what no picture had shown: a sliver of wall that ran up behind the great arch to 15 m.
