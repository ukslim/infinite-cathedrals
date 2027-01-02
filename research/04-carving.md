# Carving

## Foliage changes with date

One generator with a date control would cover five centuries.

| Period | Leaf | Growth | Example |
| --- | --- | --- | --- |
| Norman | Flat scallops, interlace, vine scroll | Follows the block; shallow | `door-ely-prior` |
| Early English | [Stiff-leaf](https://en.wikipedia.org/wiki/Stiff-leaf): a thin stem rising to three, sometimes five, bulbous lobes | Stems climb the bell and curl over at the top; deeply undercut | `capital-stiffleaf-lincoln`, `capital-stiffleaf-ely` |
| Late 13th century | Real species: oak, maple, hawthorn, vine, hop | Applied sprays, with berries and visible stalks | `capital-southwell-hops`, `tympanum-southwell-greenman` |
| Later Decorated | Seaweed-like, bubbly | Covers the whole surface | `boss-norwich-foliate-man` |
| Perpendicular | Square, repeated, shallow | In rows as a cornice | Screens and tomb edges |

Stiff-leaf comes [bunched at the corners, spread across, wind-blown, or inhabited](https://en.wikipedia.org/wiki/Stiff-leaf) by people and animals. Those are four settings of one growth rule.

### Growing a stiff-leaf capital

1. Start with a bell: a surface of revolution between a ring at the bottom and a moulded slab at the top.
2. Place stems round it, one per shaft or in two staggered tiers (`capital-stiffleaf-ely`).
3. Each stem follows the bell, leans outward near the top and curls over.
4. End it in a lobed leaf with a raised midrib, its outer lobes turned under.
5. Join stems to the bell smoothly low down, and **leave a real gap behind the leaf** higher up. In the photographs that black gap is what says "stiff-leaf".
6. Add variation per carver: lobe size, lean, depth, symmetry. Two capitals in the Wells images are visibly by different hands.

Capitals follow the plan of their pier, so on a stepped Wells pier the foliage runs round every corner as one strip (`capital-wells-1`).

Height maps cannot make undercut leaves. When it is large on screen, by walking or zooming, it needs a real distance field or mesh. When small, a normal map with strong baked occlusion is enough.

## Repeating ornament

Small units along a moulding, ideal for instancing:

| Ornament | Form | Period |
| --- | --- | --- |
| Chevron | Zigzag roll | Norman |
| Billet | Short alternating blocks | Norman |
| Beakhead | Head biting a roll (`beakhead-lincoln`) | Norman |
| Dogtooth | Four-leaved pyramid † | Early English |
| Ballflower | [Ball inside a three-petalled cup, in a hollow](https://en.wikipedia.org/wiki/Ball_flower) | Decorated |
| Crocket | Leaf hooked off a gable or pinnacle edge | Early English onward |
| Finial | Bunch of leaves at the tip | Early English onward |
| Cresting | Row of small upright leaves (Tudor flower) | Perpendicular |

## Bosses

Exeter has [over 400](https://en.wikipedia.org/wiki/Exeter_Cathedral) and Norwich [over 1,000](https://en.wikipedia.org/wiki/Norwich_Cathedral), starting with leaves and flowers, then foliate heads, acrobats, beasts, hunts and stories.

To the naked eye they are coloured dots (`bosses-norwich-quire`, `vault-winchester-lierne`), needing only a silhouette, a colour and a sparkle of gold. Through [binoculars](09-decisions.md#3-binoculars) each becomes a close-up, so every boss must be individual and stand inspection.

A boss is a disc cut to match the angles of its ribs, holding one of: leaf whorl, face in leaves, beast curled in a circle, shield, or small figure scene. The first four are procedural.

## Heads, beasts and figures

| Object | Notes |
| --- | --- |
| Corbels and label stops (built) | One head each, exaggerated. A face with a few controls (jaw, brow, nose, grin) suits these |
| Green man | Face plus foliage growing from mouth or brows |
| Inhabited capital | Small figures wedged among leaves: thieves, a man with toothache, a man pulling a thorn, as at [Wells](https://historicengland.org.uk/images-books/photos/item/DP101580) |
| Niche statue | Robed standing figure with an attribute (keys, wheel, sword). Drapery hides anatomy |
| Creatures | `corbel-wells-lizard`: a spine curve with a varying radius, plus legs |

`reredos-winchester` is encouraging: dozens of figures, one basic pose, different heads, hands and attributes.

For figures I would build one posable body as a distance field, then a drapery pass that hangs folds between the high points (shoulder, elbow, hip, knee). Medieval folds are stylised: long V shapes at the front, tubes at the sides, a crumple on the floor.

## Canopies and niches

The densest detail in the building. A canopy is a small vault with gables, pinnacles, crockets and finials, and pinnacles are themselves tiny versions of a tower. A recursive grammar suits it: niche → canopy → gable + 2 pinnacles → finial. Instances serve screens, stalls, tombs, shrines and windows alike.

## Woodwork

Oak differs from stone in three ways: thinner members, visible grain, and a polish where people have touched it.

- **Stalls** (`quire-winchester-stalls`): tall gabled canopies above a panelled back.
- **Misericords** (`misericord-ripon`): a ledge under a tip-up seat with one central scene and a supporter on each side. The subjects are [mostly secular](https://en.wikipedia.org/wiki/Misericord): beasts, jokes, daily work. Each is a self-contained relief of roughly 30 × 60 cm †, a good test piece.
- **Bench ends** (`stalls-chester`): figures and leafy finials.
- **Bishop's throne** (`throne-exeter`): [18 m of oak, 1312 to 1316](https://en.wikipedia.org/wiki/Exeter_Cathedral).

## Wear and damage

Apply after carving, as operations with a date and a reason:

| Operation | Rule |
| --- | --- |
| Touch | Smooth and polish anything convex between 0.3 and 2 m from the floor |
| Iconoclasm | Remove heads and hands of saints within reach; leave foliage and donors |
| Weathering | Erode by exposure; round off, then flake |
| Repair | Swap part for a crisp, pale copy with a straight joint line |
| Lost colour | Keep pigment in the hollows, strip it from edges |
| Soot and dust | Darken upward-facing ledges and above candle positions |
