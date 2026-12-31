# Research: what we would need to build

A survey of English medieval cathedrals as things to generate: structure, carving, glass, fittings, tombs, painting, and the modern art that now sits among them.

| File | What it answers |
| --- | --- |
| [gallery.html](gallery.html) | What does it look like? 132 credited photographs, plans and elevations. The pictures are not in git: run `npm run images` to download them, then open it in a browser. |
| [01-buildings-and-plans.md](01-buildings-and-plans.md) | Which buildings to learn from, how big, how laid out |
| [02-timeline.md](02-timeline.md) | What was built, moved and smashed, and when |
| [03-structure.md](03-structure.md) | Piers, arches, vaults, tracery, roofs, with the geometry medieval designers used |
| [04-carving.md](04-carving.md) | Capitals, bosses, corbels, niches, woodwork |
| [05-glass-and-light.md](05-glass-and-light.md) | Glass by period, and what each does to a room |
| [06-contents.md](06-contents.md) | Tombs, screens, floors, clocks, paintings, textiles, clutter |
| [07-modern-works.md](07-modern-works.md) | Works from 1960 to now, and how to make our own |
| [08-build-catalogue.md](08-build-catalogue.md) | Every object type with technique, difficulty and priority, and a first bay |
| [09-decisions.md](09-decisions.md) | What has been decided, and what that means for the design |
| [10-stations.md](10-stations.md) | Stations of the Cross: how they are made and hung, and what tells each from the others |
| [11-thrones.md](11-thrones.md) | Bishops' thrones and Lady Chapels: how much real ones differ |

## Findings that should change the plan

1. **Vaults have a documented recipe.** The University of Liverpool laser-scanned English vaults and worked back to the design method: a plan drawn from a few construction lines, then a separate arc for each rib. We can generate vaults the way masons did. See [03](03-structure.md#vaults).
2. **Bays are not copies.** Exeter kept one vault design for decades but adjusted its geometry to bays of different lengths. A generator should take a bay's real dimensions and re-solve it, not stamp out instances. This is the cheapest defence against looking computer-made.
3. **Glass sets the light level, and it varies by period.** Deep blue and red glass of about 1200 makes a dim purple-grey room. Later glass is largely white and lets in far more light. A walk through the building should therefore go from dark to bright and back. See [05](05-glass-and-light.md).
4. **The real light is mixed.** Nearly every interior photograph has warm electric lamps under cool daylight. Sun through coloured glass is the special event, not the base level.
5. **Damage follows rules.** Heads knocked off, niches emptied, brass prised out, paint left only in the hollows, windows reset at random. Each is a simple operation on a finished object, and together they do most of the work of making it look old.
6. **Faces are less of an obstacle than expected.** Many medieval effigies are worn nearly blank, and glass and wall-painting faces are a few lines. Post-1660 marble portraits and 20th-century figures are the hard cases.
7. **Contrast is the best argument for modern art.** The strongest recent pieces are simple forms in one or two materials: a water surface, a cut block, a pink neon line. They are easier to build than a stiff-leaf capital.

## Decided

Invented and randomised from a salt; tidied up, without modern clutter; visitor on the floor with a powerful zoom. See [09-decisions.md](09-decisions.md).

## How far to trust this

- Claims with a link were read in that source during this research (December 2026). Most are Wikipedia; the vault material is from the survey project itself.
- Three were seen only in search results, because the site refused the request or I did not open it: two-centred ribs at Exeter, the Wells figure carvings, and the details of Gormley's *Transport*.
- **†** marks general knowledge that was not checked here. Check it before relying on it.
- Comments on appearance come from looking at the images in the gallery.
- "Technique" and "difficulty" are engineering judgements. Only the "first bay" in `08-build-catalogue.md` has been built so far.

Not covered: exteriors, bells, acoustics and music, and the liturgy that explains why things stand where they do.
