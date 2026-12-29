# Decisions, and what follows from them

Decided by the user on 29 December 2026:

1. **The cathedral is invented and randomised.** A salt can be supplied; otherwise one is picked at random, as in eigengrau.
2. **No modern clutter at first.** Show the building tidied up, at its best.
3. **The visitor stays on the floor, but can zoom a long way,** like someone exploring with binoculars.

Everything below is Claude's working out of what those mean, and is open to change.

## 1. A random building from a salt

Follow eigengrau: the salt lives in the URL after `#`, any text works, and changing it makes a new building. Sharing the URL shares the cathedral.

### The salt decides history, and history decides the building

Do not roll dice for each object. Roll for a small number of facts, and derive the rest:

| Fact | Consequences |
| --- | --- |
| Region | Stone colour, local styles, roof and floor materials |
| Monastic or secular | Cloister and chapter house shape, layout of the quire |
| Founding date and money over time | Which parts are Norman, Early English, Decorated or Perpendicular; where work stopped |
| Disasters: fire, collapse, siege, bomb | What was rebuilt, in which style |
| Patron saint and local saint | Shrine, window stories, statue attributes, dedication |
| Bishops, donors, masons and carvers | Tombs, heraldry, inscriptions, and the "hand" seen in each piece of carving |
| Severity of the Reformation and Civil War | Missing heads, brasses and glass |
| Modern commissions | Which three or four new works, and where |

The history in [02-timeline.md](02-timeline.md#a-history-for-our-cathedral) becomes one possible result, not the plan. It makes a good first test case.

### Random, but always worth seeing

Unconstrained dice will sometimes produce a dull building. Some things should be guaranteed whatever the salt: one spectacular vault, one great window with sun on it at some hour, one quiet dark space, one rich tomb, one modern surprise, and at least two clearly different periods in view of each other.

Check by eye across many salts: render the same few viewpoints for twenty or more and look at them side by side. A change that improves one building can spoil others.

### Randomness must be addressed by name

Eigengrau draws numbers from a sequence, and its README notes that adding a scene reshuffles what a seed means. That will not work here, because objects are made on demand in whatever order the visitor looks at them.

Give every object its own generator, seeded from the salt and its place: `salt / nave / north arcade / pier 3 / capital`. Then:

- the same capital appears whichever way you approach it, and after it has been dropped from memory and rebuilt
- adding new kinds of object leaves existing ones unchanged
- a single object can be built and tested by itself from its address

Make all layout decisions on the CPU. Leave the GPU only fine surface noise, where small differences between graphics cards do not matter.

Changing a generator will still change old salts. Decide before publishing whether to put a version in the URL.

## 2. At its best

**Out:** chairs, cables, loudspeakers, signs, barriers, donation boxes, radiators, scaffolding.

**In:** candles, altar cloths, flags, organ, clocks, modern artworks. Clean polished floors with nothing on them, which shows the paving and the reflections. `lady-chapel-ely` is the model.

**Assumed to stay:** the marks of history, such as worn steps, headless statues and faded paint. Tidied is not the same as restored.

**Light:** daylight leads. Candles and a few hidden warm lights lift the vaults and tombs, and no fitting is visible.

One cost: chairs and people give scale. Without them, use steps, doors, candles and tombs to show how big things are.

## 3. Binoculars

This is the decision that changes most. **Height no longer hides anything.**

Size of one pixel on a surface, for a screen 2560 pixels wide with a 60° view:

| Looking at | No zoom | 10× |
| --- | --- | --- |
| Tomb at 1.5 m | 0.7 mm | 0.07 mm |
| Vault boss at 20 m | 9 mm | 0.9 mm |
| East window at 80 m | 36 mm | 3.6 mm |

A boss at 20 m through 10× binoculars needs as much detail as one held 2 m away. So:

- **Choose detail by size on screen, not distance.** Use the size of a pixel on the surface, which covers walking and zooming with one rule.
- **Cap the zoom at a fixed finest detail,** say 0.5 mm per pixel. That allows 18× on a boss at 20 m, but only slight zoom on a tomb at arm's length. Generators then have one clear target.
- **Bosses, statues, corbels and window faces are now close-up objects.** Every boss should be individual, so the "thirty good ones" idea is withdrawn. The growth and figure generators matter more.
- **Zooming is faster than walking.** A visitor can go from 1× to 10× in a third of a second. Start building detail for whatever is near the centre of view before the zoom begins, and let the zoom ease in while it finishes.
- **Zooming also saves work.** A 10× view covers about a hundredth of the area, so few objects are visible at once. The budget per object can be large.
- **Shadows and light must hold up too.** A shadow map made for the whole nave will look blocky on a boss, so shadows need re-rendering for the zoomed view, or tracing.
- **Shimmer gets worse, then better.** Fine mouldings at 1× are the hard case. At 10× a slight sway needs smoothing out.

Staying on the floor still helps. The tops of ledges, the backs of statues and the roof space are never seen, and the visitor cannot approach a vault from the side.

**Exploring.** Things worth finding should be hidden high up: a joke boss, a carver's face, a mouse in the foliage. Finding them is the point of the binoculars.
