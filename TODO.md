# To do

Numbers are permanent names: never reuse or renumber them. New items take the next free number, now **24**. Sizes compare items with each other.

## Order of work

John chose 9, then 2. Both are built. Suggested next: 3, 4, 5, in the style of the quire they stand in.

## Waiting for John's opinion

Answer these at `/review` while `npm run dev` is running. Answers are kept in `review/answers.json`.

- **2, the rood screen**, in both its kinds; whether its niches stay empty; the gilded cross.
- **Flames**, which now keep moving while the visitor stands still.
- **What to build next.**

## What John has said

- **Water table**: loves it. "We will eventually want to guarantee that a cathedral has a font, be it modern or ancient." See 19.
- **Weather window**: loves it, "but it needn't be in every building [...] that will depend on the history". Done with 9.
- **Metal birds**: likes them.
- **Shimmer** in dusty light: "It's gone".
- **Tombs**: could be better. "This one looks very new. The clean lines shout CG. The shields are misshapen."
- **Ledgers and tablets**: mostly good, but need wear.
- **Hatchments**: mostly good, but the lettering was straight on a curved banner.
- **Candles**: likes the stands. "The candle flames could move a bit." Then: "They seem to move well when the camera moves, then freeze. Could we cheat and treat them as a static light source, but keep them moving?" Done.
- **The four styles**, and two in one building: loves them all.
- **Great windows**: "These are good placeholders until we improve windows later." See 23.
- **Worn tombs, ledgers, tablets**: likes or loves them. The motto on the hatchments is right now.
- **History panel**: "Yes but make it hidden - user doesn't find it unless they look for it." It opens by clicking the building's name, and nothing says so.
- **Simulated history**: "Yes, before the screen", and it "might mean more arch forms, columns etc."

## To choose from

### The quire (the eastern arm is still plain bays)

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 3 | **Choir stalls** with canopies and carved ends | Large | Asked for by John. Its canopies can come from `tabernacle.ts`; needs an oak material |
| 4 | **High altar and reredos** | Medium | Something to walk towards. Niches stay empty until 11 |
| 5 | **Organ** on the screen | Medium | Pipes and case. The loft is ready for it |
| 6 | **Patterned floor**: inlaid tiles or Cosmati | Small | Would suit the quire |

### The building

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 8 | **Rose window** | Medium | The great traceried windows came with 9; a rose did not |
| 10 | **Side spaces**: Lady chapel, chapter house, cloister | Large | Each needs its own lighting |
| 20 | **More traces of history**: scorched stone, blocked arches, a change of plan halfway down a wall, mason's marks | Medium | The events exist, but only styles, glass, wear, walls and floors show them |

### Figures and art

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 11 | **Stone figures**: worn effigies and niche statues | Large | The riskiest item. No human faces modelled from code, so worn, headless or pre-made meshes |
| 12 | **Flat figures**: saints in glass, wall paintings, brasses | Large | Paintings were in the first brief; only painted vaults exist so far |
| 13 | **Carved bosses and misericords**: green men, beasts, jokes | Medium | Rewards the binoculars. Misericords need 3 |
| 14 | **Grander tombs**: canopied tombs, a chantry chapel | Medium | `tabernacle.ts` has the parts |
| 15 | **More modern works** | Small to medium | John likes all three so far |
| 19 | **Font**, ancient or modern, in every building | Medium | Asked for by John. The history should decide its age. The water table could become one |

### Polish

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 16 | **The second of stutter** after loading, while about 500 carvings are cut | Small | |
| 17 | **Look over many salts** for dull or broken buildings | Small | Repeat after each big addition |
| 18 | **Sound**: echo, footsteps, organ, choir | Medium | Claude's idea, not discussed |
| 21 | **Faster loading**: 4 to 5 s for a new building | Medium | Half of it is making meshes, which could be done in workers |
| 23 | **Better windows** | Large | John sees the great windows as placeholders. Includes 22 |
| 22 | **Faces in the glass** | Small | A few strokes each, all alike. They hold up from the floor, less well through the binoculars |

## Done

| Item | Commit |
| --- | --- |
| Research, capital page, nave, furnishings | `9ec1ebe` |
| Crossing, tower, transepts, plain eastern arm | `dd0e5b3` |
| Speed while moving | `3d166c2` |
| 7 and 9: simulated history, four styles, star, net and fan vaults, traceried great windows, wear | `a05574f` |
| 1 and 2: niches and canopies, rood screen; flames that keep moving; hidden history | not committed yet |
