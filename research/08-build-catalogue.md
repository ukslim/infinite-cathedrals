# Build catalogue

**Technique:** *Sweep*, a 2D profile moved along a path. *2D field*, a flat distance field given depth or colour. *Grammar*, recursive rules. *SDF*, a 3D distance field baked to mesh or voxels. *Instance*, copies with variation. *Sim*, a simulation.

**Difficulty** 1 (a day's idea) to 5 (may not work). **Priority** A: first bay. B: next. C: later.

## Shared generators

Build these first. Everything else is assembled from them.

| Generator | Feeds | Difficulty | Priority |
| --- | --- | --- | --- |
| Moulding profiles and sweeps | Piers, arches, ribs, frames, bases, cornices | 2 | A |
| Two-centred arch and arc toolkit | Arches, ribs, tracery, niches | 1 | A |
| Vault solver (plan → arcs → webs) | All ribbed vaults | 3 | A |
| Tracery (2D field) | Windows, screens, panels, stalls, tombs | 3 | A |
| Foliage growth (date control) | Capitals, bosses, crockets, friezes | 4 | A |
| Stone shader (blocks, tooling, wear, soot) | Every wall | 3 | A |
| Lettering and epitaphs | Ledgers, tablets, brasses, glass, tiles | 2 | B |
| Heraldry | Tombs, tiles, glass, bosses, flags, hatchments | 2 | B |
| Niche and canopy grammar | Screens, reredos, stalls, tombs, shrines | 3 | B |
| 2D figure (pose, attributes, drapery) | Glass, wall painting, panels, brasses, textiles | 4 | B |
| 3D figure and drapery | Statues, effigies, corbels, bosses | 5 | C |
| Damage and repair operations | Everything | 3 | B |
| Salt, and named random streams | Everything | 1 | A |
| Building history (dates, people, events) | Placement and variation | 3 | B |

## Structure

| Item | Technique | Difficulty | Priority |
| --- | --- | --- | --- |
| Early English pier with marble shafts | Sweep | 1 | A |
| Norman cylinder with incised pattern | Sweep + 2D field | 1 | B |
| Perpendicular pier | Sweep | 2 | B |
| Moulded arcade arch | Sweep | 2 | A |
| Triforium and clerestory | Grammar | 2 | A |
| Quadripartite vault | Vault solver | 2 | A |
| Tierceron, crazy, lierne and net vaults | Vault solver | 3 | B |
| Fan vault | Revolve + 2D field | 3 | B |
| Pendant vault | Revolve + 2D field | 4 | C |
| Chapter house on a central pier | Vault solver, radial | 3 | C |
| Octagon lantern | Grammar | 4 | C |
| Scissor arch (built: `scissors.ts`) | Sweep | 2 | C |
| Worn stair | SDF | 2 | C |
| Timber roof space | Grammar, instance | 2 | C |

## Carving

| Item | Technique | Difficulty | Priority |
| --- | --- | --- | --- |
| Stiff-leaf capital | Growth → SDF | 4 | A |
| Naturalistic leaf capital | Growth → SDF | 4 | C |
| Chevron, dogtooth, ballflower, billet | Instance along a sweep | 1 | B |
| Leaf boss | Growth → SDF | 3 | A |
| Green man boss | SDF face + growth | 4 | B |
| Corbel heads | SDF with controls | 3 | B |
| Beasts | SDF along a spine | 3 | C |
| Misericords | Relief SDF | 4 | C |
| Niche statues | 3D figure | 5 | C |

## Glass

| Item | Technique | Difficulty | Priority |
| --- | --- | --- | --- |
| Clear and grisaille quarries | 2D field | 1 | A |
| Medallion window with pattern borders | Grammar + 2D figure | 4 | B |
| Shattered mosaic window | Fragments of other windows | 2 | A |
| Canopied saints | Grammar + 2D figure | 4 | B |
| Jesse tree (built) | Growth + 2D figure | 4 | C |
| Rose window | Tracery + any fill | 3 | C |
| Abstract modern window | Field or sim → leaded pieces | 2 | B |

## Contents

| Item | Technique | Difficulty | Priority |
| --- | --- | --- | --- |
| Flagstone floor | 2D field | 1 | A |
| Ledger stone | Lettering, heraldry | 2 | A |
| Inlaid tile pavement | 2D field | 2 | B |
| Cosmati floor | 2D grammar | 2 | B |
| Wall tablet | Sweep, lettering | 2 | B |
| Brass, and brass indent | 2D figure | 3 | B |
| Tomb chest with tracery and shields | Sweep, tracery | 2 | A |
| Worn effigy | 3D figure, heavy erosion | 4 | B |
| Alabaster or bronze effigy | 3D figure | 5 | C |
| Marble monument with portrait | Probably a base mesh | 5 | C |
| Chantry chapel | Canopy grammar, fan vault | 4 | C |
| Pulpitum | Canopy grammar, statues | 4 | C |
| Stalls | Canopy grammar | 3 | C |
| Organ | Instance, grammar | 2 | C |
| Astronomical clock | Sweep, real time | 2 | C |
| Iron-frame clock | Gears, sim | 2 | C |
| Wall painting with losses | 2D figure, damage | 3 | B |
| Painted panel with gold | 2D figure, metal shading | 4 | C |
| Flags and hangings (regimental colours built: `colours.ts`) | Cloth, heraldry | 2 | C |
| Candles and candle stands | Instance | 1 | B |
| Modern commissions | See [07](07-modern-works.md) | 1 to 3 | B |

## The first bay

One bay of nave and aisle, 4.9 × 25 m, 20.4 m high, Early English, using Wells' proportions:

- pier with dark shafts and a **stiff-leaf capital**
- arcade, continuous triforium, clerestory, quadripartite vault, one **leaf boss**
- aisle window with **shattered mosaic glass**, clerestory with grisaille
- flagstones with one **ledger stone**
- **tomb chest**, no effigy yet
- moving sun, one hidden warm light, a few dust shafts
- floor-level camera with zoom to 10× or more
- a salt that changes the capital, boss, glass, ledger, bay length and stone
- mirrored repeats of the bay to either side, so the long view can be judged

I chose the mosaic window because it gives real coloured light without the figure generator, and has a true precedent at Winchester.

Built on 29 December 2026, as the page at `/`. It also has end walls with medallion windows, which were not planned. Still open: detail switches and shimmer have not been tested in motion, and the frame rate has not been measured on an idle GPU.

Added the same day, though still unseen by the user:

- chest tombs and coped stones, ledgers in most bays, wall tablets with epitaphs, hatchments, all using four invented families
- candle stands that light what is near them
- painted vaults in some buildings, and a choice of floors and stone colours
- a medallion window, a grisaille window and an abstract modern window in the aisles
- one of two modern works, "Level" or "Murmuration" (see `07-modern-works.md`). Murmuration hangs under the tower and does not move

Then, also unseen by the user when this was written:

- a **crossing** with four great arches and a lantern tower: a blind arcade, two groups of windows to a side, and its own vault
- **transepts** without aisles, one or two bays beyond the crossing. The south one ends in the great lancets, the north one in five tall narrow lights of grisaille, after York
- an **eastern arm** of three to five plain bays, to be replaced by a quire

### Questions it must answer

| Question | Passes if |
| --- | --- |
| Can a grown capital look carved? | Beside `capital-wells-1`, it does not look like a computer pattern from 30 cm |
| Does detail switch invisibly? | No visible jump walking from 25 m to 30 cm, or zooming from 1× to 10× on the boss |
| Does it hold up through binoculars? | The boss, 20 m up, looks carved at 10× |
| Is it repeatable? | The same salt gives the same bay, whatever order it is explored in |
| Is every salt good? | Twenty salts side by side: all different, none broken or dull |
| Is thin moulding stable? | No shimmer on ribs or shafts during a slow pan down the nave |
| Is the light right? | Pools are soft, hollows go black, glass is legible beside dark stone |
| Is it fast enough? | 60 frames per second on the target machine, which needs choosing |

### Risks

1. **Taste.** Thousands of objects that vary without intention. Counter: fewer variables, tied to date, carver and patron.
2. **Undercut foliage** close up. Counter: prove it first, by itself, before any architecture.
3. **Aliasing** of parallel mouldings in the long view. Counter: replace distant mouldings with filtered shading.
4. **Figures.** Counter: put them off, and use loss and wear. Distance no longer helps, because of the zoom.
5. **Browser reach.** WebGPU is [in Chrome, Edge, Safari and Firefox](https://web.dev/blog/webgpu-supported-major-browsers) as of November 2025, but Firefox on Linux, Android and Intel Macs was still unfinished then.
