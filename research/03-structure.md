# Structure

## The bay

Everything repeats along a bay about 5 m long. Bottom to top:

1. **Arcade**: piers and the arches between nave and aisle.
2. **Triforium** or gallery: a middle storey, often a shallow passage.
3. **Clerestory**: upper windows.
4. **Vault**, with a timber roof hidden above it.

Two-storey bays exist too (`elevation-southwell-choir-bays`). Wells runs its triforium as [one continuous band](https://en.wikipedia.org/wiki/Wells_Cathedral) with no break at each bay, which gives it a strongly horizontal look. Whether vertical shafts run unbroken from floor to vault is the biggest single choice in the design.

## Piers

| Type | Section | Example | Method |
| --- | --- | --- | --- |
| Cylinder | Circle, with incised zigzag, spiral or lozenge | `piers-durham-incised` | Revolve; carve the pattern as depth |
| Compound Norman | Stepped square with half-round shafts | `nave-ely` | Extrude a 2D profile |
| Early English | Core with detached dark marble shafts and shaft-rings | `nave-salisbury-pye-font` | Core plus separate cylinders |
| Clustered | Many slim shafts and hollows, stepped diamond plan | `nave-wells`, `nave-exeter` | Extrude |
| Perpendicular | Tall, thin; mouldings run straight into the arch | `nave-canterbury` | Extrude and sweep one profile |

All are a 2D profile moved along a path, so the **moulding profile** is the basic data type of the whole project. Bases, string courses, arches, ribs and window frames use it too.

Profiles date a building. Norman ones are rolls and flat steps; Early English, deep hollows between fine rolls; Perpendicular, shallow wide curves. Deep hollows matter visually, because they hold black shadow at any distance.

## Arches

For a span *s*, a two-centred arch has radius *r* on each side, with centres on the springing line.

| Arch | Radius | Rise |
| --- | --- | --- |
| Round | s/2 | 0.5 s |
| Drop (blunt) | e.g. 0.75 s | 0.71 s |
| Equilateral | s | 0.87 s |
| Lancet | e.g. 1.5 s | 1.41 s |

Rise = √(r² − (r − s/2)²). Also needed: **ogee** (each side curves out then back, 14th century), **four-centred** (flattened, Perpendicular), and **strainer** arches.

## Vaults

### Families

| Vault | Ribs | Seen in | Difficulty |
| --- | --- | --- | --- |
| Barrel and groin | None | `crypt-worcester` | Low |
| Quadripartite | Two diagonals per bay | `vault-durham-rib`, `nave-salisbury-pye-font` | Low |
| Tierceron | Extra ribs from the springing to the ridge | `nave-exeter`, `vault-lincoln-nave-tierceron` | Medium |
| "Crazy" | Asymmetric tiercerons | `vault-lincoln-crazy` | Medium |
| Lierne | Short ribs linking other ribs into stars | `vault-winchester-lierne`, `vault-bristol-lierne` | Medium to high |
| Net | Crossing ribs draped on one tunnel | `quire-gloucester`, Wells quire | Medium |
| Fan | Solid cones covered in tracery panels | `vault-gloucester-fan-cloister` | Medium |
| Pendant | Fan with hanging bosses | `vault-henry-vii-pendant` | High |
| Radial | Ribs from a central pier | `chapterhouse-wells` | Medium |
| Timber | Boarded, painted or imitating stone | Built: painted boards, a barrel with stars, beams with angels. `vault-ely-octagon`, `ceiling-peterborough-painted`, `choir-carlisle` | Medium |

In a [fan vault](https://en.wikipedia.org/wiki/Fan_vault) all ribs share one curve at equal spacing. It is a surface of revolution with a 2D panel pattern wrapped on it, so it is easier to generate than a lierne vault although it looks harder.

### How they were designed

From the survey project's pages on [plans](https://www.tracingthepast.org.uk/2021/04/07/designing_plans/), [ribs](https://www.tracingthepast.org.uk/2021/04/09/designing_ribs/) and [process](https://www.tracingthepast.org.uk/2021/04/09/designing_design_process/).

**Step 1: draw the plan in 2D.** A common starting figure is the **starcut**: join the midpoint of each side of the bay to the opposite corners. I checked the result: its eight lines cross at thirds, quarters and fifths of the bay. Ribs run between those crossings. At Lincoln, tiercerons end at thirds of the ridge in some bays and fifths in another, a one-number change that rebalances the vault. Variants use a circle through the bay's corners to push the figure outward.

**Step 2: give each rib its own arc.** Each rib is a flat curve in its own vertical plane, standing on its plan line. Put the springing at (0, 0) and the end at (a, b), where *a* is the length in plan and *b* the height. The arc's centre is (h, k) and its radius r. All four were checked numerically:

| Method | Known | Result | Use |
| --- | --- | --- | --- |
| Chord | a, b, centre level with springing | h = r = (a² + b²) / 2a, k = 0 | Default |
| Segmental chord | a, b, centre directly under the end | h = a, k = (b² − a²) / 2b, r = b − k | Flat, when b < a |
| Three circles | a, b, r | centre = lower crossing of circles of radius r about both ends | Same curve for many ribs |
| Two circles | a, r | h = r, k = 0, b = √(r² − (a − r)²) | Lierne vaults: gives the height of each junction |

There is also a **two chord** method (a circle through three points) that keeps several ribs on one smooth tunnel, and some ribs use two arcs with different radii. Exeter is [reported to have some](https://livrepository.liverpool.ac.uk/3023834/) (abstract seen in search results only).

**Step 3: fill between the ribs.** The webs are courses of small stones laid from rib to rib. They [range from straight tunnels to bulging surfaces](https://www.tracingthepast.org.uk/2021/04/11/constructing_stonelaying/), and are often plastered. A blended surface through the ribs, slightly domed, with optional coursing, should do.

**Step 4: join it up.** The lowest stones of all the ribs at a corner are [cut as single blocks](https://www.tracingthepast.org.uk/2021/04/11/constructing_stonecutting/) (the tas-de-charge) where the mouldings run into each other. In code this is a union of swept profiles, which distance fields handle well and meshes do not. Put a boss over every other junction.

Real details to copy: at Wells quire the ribs start about 300 mm above the capital, going straight up first (**stilting**). The side windows are lower than the ridge, so the cross-tunnels slope.

### What this means for the code

- Input is a bay rectangle, a springing height, a ridge height, a window height and a plan pattern. Output is a list of arcs.
- Arcs are exact and tiny to store, so they can feed a mesh, a distance field and collision.
- Vary the bay length by a few per cent and re-solve. [Exeter's builders did](https://www.tracingthepast.org.uk/2021/04/07/exeter_site_by_site/).

## Window tracery

| Type | Rule | Example |
| --- | --- | --- |
| [Plate](https://en.wikipedia.org/wiki/Tracery) | Holes punched in a slab | `glass-lincoln-deans-eye`, `triforium-lincoln` |
| Geometrical | Circles on pointed lights, with cusps | |
| Intersecting | Mullions carry on as crossing arcs | |
| Reticulated | Net of ogee cells | |
| Flowing | Leaf and dagger shapes | `glass-carlisle-tracery`, `glass-york-west`, `glass-lincoln-bishops-eye` |
| Perpendicular | Mullions run straight up through the head; transoms | `glass-gloucester-east` |

The first four and Perpendicular are recursive: an arch holds two smaller arches and a shape between them. Flowing tracery needs a small library of curves, or an optimiser that fits tangent arcs. Each design is a 2D distance field with a moulding profile applied to its distance, so one representation gives stone, glass outline and shadow. The same patterns are reused on screens, tombs, stalls and walls (**blind tracery**), which makes this the highest-value generator after the vault.

## Oddities worth having

- **Scissor arches**: `scissor-arches-wells`
- **Octagon**: `vault-ely-octagon`
- **Perpendicular cage over Norman wall**: `section-gloucester-perp-casing`
- **Worn stairs**: `sea-of-steps-wells`
- **Roof space**: `roofspace-lincoln`

## Materials

| Material | Look | Where |
| --- | --- | --- |
| Pale limestone (Chilmark, Doulting, Lincoln, Caen †) | Cream to grey, soft, visible tooling | Most walls |
| Red sandstone † | Pink-brown, flaking | Lichfield, Worcester, Carlisle |
| [Purbeck marble](https://en.wikipedia.org/wiki/Purbeck_Marble) | Dark grey-green to brown limestone packed with snail shells; takes a polish, goes dull | Shafts, tombs, floors |
| Tournai stone | Blue-black, polished | Fonts |
| Clunch (hard chalk) † | White, takes minute detail | Ely Lady Chapel |
| Alabaster | Translucent cream with brown veins | Effigies, panels |
| Oak | Brown-black, sheen where touched | Stalls, throne, roofs |
| Limewash | Uneven white, colour showing through | Vault webs, crypts |

Salisbury alone used [70,000 tons of stone and 3,000 tons of timber](https://en.wikipedia.org/wiki/Salisbury_Cathedral).

Stone reads as stone because of block joints, slightly different tone per block, and shallow diagonal tooling. All three can be procedural in the shader. Repairs show as cleaner, sharper, paler blocks (`capital-stiffleaf-lincoln`).
