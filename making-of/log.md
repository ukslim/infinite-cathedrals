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
"The shimmer is distracting if I zoom through a dusty light shaft. But let's park that as something to fix later." Still parked. There is no footage of it yet, so film it before fixing it.

### 13:11 Furnishing the nave
- **Flock:** looked like scraps of grey paper, so the birds became gold on one side and dark on the other. `12-flock-1-grey-paper` (top and bottom), `12-flock-2-gold-and-dark`
- **Hatchment:** showed two whole shields squeezed side by side. A married couple's arms should be two halves of one shield. `13-hatchment-1-two-shields`, `13-hatchment-2-halved`
- **Tablet:** the lettering was too small for its panel. `14-tablet-1-small-lettering`, `14-tablet-2-fills-panel`
- **Right first time, or nearly:** `15-candles`, `15-weather-window`, `15-level-water-table`

### 13:15 One tomb, broken twice
1. `16-chest-1-arches-through-lid` (top row, middle): nine salts side by side showed arch tips poking up through a tomb lid.
2. `16-chest-2-shields-buried`: lowering the arches fixed that and passed its test, but the shields hung from the arches and sank into the base. The test only looked at the lid. The retaken picture gave it away.
3. `16-chest-3-fixed`: more, narrower panels on a low chest, shields in the middle of each, and a test for the shields as well.
