# Glass and light

## Windows by period

| Period | Layout | Colour | Light in the room | Example |
| --- | --- | --- | --- | --- |
| About 1170 to 1250 | Small scenes in circles and squares, wide leafy borders, iron frame follows the shapes | Deep blue and ruby | Dim, purple-grey, few clear pools | `glass-canterbury-poor-mans-bible`, `glass-canterbury-trinity-chapel` |
| 13th century grisaille | Pale glass with painted leaf pattern, thin coloured strips | Silver-green white | Soft, cool, even | `glass-hereford-grisaille`; York's [Five Sisters](https://en.wikipedia.org/wiki/York_Minster) (over 16 m high) |
| 14th century | One figure per light under a painted canopy, bands of grisaille | Green, gold, ruby; yellow stain | Mixed bands | `glass-york-west`, `glass-wells-jesse` |
| 15th century | Rows of saints under tall white canopies | Mostly white and yellow, with red and blue accents | Bright, silvery | `glass-gloucester-east` |
| Smashed and reset | Fragments, no picture | Random, much white | Sparkling | `glass-winchester-shattered`, `glass-lincoln-bishops-eye` |
| Clear quarries | Diamonds of clear glass | None | Plain sunlight with a lattice shadow | `lady-chapel-ely` |
| Victorian | Copies of all the above | Brighter, cleaner, more even | Strong coloured pools | `glass-victorian-ely-noah` |
| Arts and Crafts | Thick uneven slabs, bold lead | Much white, rich accents | Lively | `glass-whall-gloucester` |
| Modern | See [07](07-modern-works.md) | Often one dominant colour | A tinted room | `coventry-baptistery`, `chichester-chagall` |

[Silver stain](https://en.wikipedia.org/wiki/Medieval_stained_glass) gives yellow on clear glass without a separate lead. Its first securely dated use is 1313, in Normandy, so yellow hair and crowns on white glass mean 14th century or later.

## How a window is put together

From outside in, each layer needs its own data:

1. **Stone tracery**: from the tracery generator.
2. **Iron**: horizontal bars and uprights. Clearly visible and often forgotten.
3. **Panels**: glass is made in panels a person can lift, wired to the bars.
4. **Lead**: a dark line a few millimetres wide † round every piece, and proud of the surface.
5. **Pieces**: flat colour, varying thickness, bubbles, streaks. [Red is "flashed"](https://en.wikipedia.org/wiki/Medieval_stained_glass): a thin red skin on clear glass, because solid red is too dark.
6. **Paint**: dark brown line and wash, fired on. Faces, folds and patterned backgrounds are paint, not lead.
7. **Dirt and corrosion**: pitting outside, grime near the leads.

Leading follows the drawing: outlines of figures, folds, haloes. Random Voronoi cells, as in eigengrau's `nave` shader, read as abstract glass or as Winchester's west window. They will not pass as a medieval scene.

## Generating figures in glass

This is easier than sculpture because everything is flat and conventional.

- **Composition**: tree-structured templates. Medallion grid, canopy stack, or Tree of Jesse (a branching stem with a king in each loop).
- **Figure**: about a dozen standard poses, drawn as outlines split into head, hands, hair, robe, mantle, attribute.
- **Cut lines**: divide regions until each piece could really be cut, avoiding deep notches. Prefer edges that follow folds.
- **Colour**: a small palette per period. Never put the same colour on both sides of a figure's outline.
- **Paint**: strokes for eyes, nose, mouth, hair and folds. Medieval glass faces are about ten lines.
- **Text**: a scroll or base band in blackletter, for 14th century and later.

Store the result as a 2D distance field of leads plus a colour index per piece. It stays sharp up close and shrinks to an average colour far away.

## Light

### What the photographs show

- The base light is **soft and cool from the windows, plus warm electric lamps** aimed up at the vault or down at the floor.
- Coloured pools appear only in direct sun. They are soft-edged, because the sun is a disc and the floor may be 10 m or more from the glass.
- Polished floors carry as much of the picture as the walls (`lady-chapel-ely`, `quire-gloucester`).
- Deep hollows in mouldings go almost black.
- Windows overexpose. Next to dark stone (`hereford-denny-traherne-2007`), only the glass is legible.
- **Seen from the lit side, glass is nearly black** and the leads stand out (`glass-canterbury-leading`). So at night, or from outside by day, windows need a different look.

### Softness of a sun pool

The sun is about half a degree wide, so an edge blurs by roughly 1/107 of the distance from the glass. At 10 m that is 9 cm; at 20 m, 19 cm. Single pieces of glass, a few centimetres across, blend together, while the window outline and large colour areas survive. A floor pool should therefore be a **blurred** copy of the window, and the blur grows with height. That suits prefiltered textures: pick the mip level from the distance.

### Plan

| Effect | Method | Cost |
| --- | --- | --- |
| Direct sun through glass | From each point, step to the sun, intersect the window plane, read the glass at a blur set by distance | Low |
| Shadow of stone and piers | Shadow map, or a trace against simplified geometry | Medium |
| Shafts in dust | The same lookup at points along the view ray, at low resolution | Medium. Eigengrau's `nave` does this with 34 steps |
| Sky light from windows | Treat each window as an area light in its average colour | Medium |
| Bounced light | Probes, updated slowly as the sun moves | High to build, low to run |
| Lamps and candles | Fixed small lights, mostly baked in the probes | Low |
| Floor reflection | Trace or screen-space, with roughness from wear | Medium |
| Still camera | Keep accumulating samples | Free |

Exposure has to adapt. Window to dark aisle can span several thousand to one †, so the first bay should include tone mapping from the start.
