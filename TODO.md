# To do

Numbers are permanent names: never reuse or renumber them. New items take the next free number, now **19**. Sizes compare items with each other.

## Order of work

Suggested by Claude, not yet agreed: 1, 2, 3, 4. Decide 9 first, because it sets the style of the screen and stalls.

## Waiting for John's opinion

Answer these at `/review` while `npm run dev` is running. Answers are kept in `review/answers.json`.

- **Shimmer in dusty light shafts** when zooming: fixed in `3d166c2`, not yet judged.
- **Furnishings**: tombs, ledgers, tablets, hatchments, candles.
- **The three modern works**: weather window, water table ("Level"), metal birds ("Murmuration").
- **9, simulated history**: yes or no.

## To choose from

### The quire (the eastern arm is still plain bays)

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 1 | **Niches and canopies**: a generator for pinnacles, crockets and small vaults | Medium | Needed by 2, 3, 4, 11 and 14 |
| 2 | **Rood screen** at the crossing, ornate | Large | Asked for by John. Closes off the long view and hides the quire until you walk through |
| 3 | **Choir stalls** with canopies and carved ends | Large | Asked for by John. Mostly repeats of 1; needs an oak material |
| 4 | **High altar and reredos** | Medium | Something to walk towards. Niches stay empty until 11 |
| 5 | **Organ** on the screen | Medium | Pipes and case. Needs 2 |
| 6 | **Patterned floor**: inlaid tiles or Cosmati | Small | Would suit the quire |

### The building

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 7 | **Richer vaults**: star, net and fan | Medium | Would make the quire look later than the nave |
| 8 | **Large traceried windows**: great east window, rose | Medium | The east end is a plain end wall |
| 9 | **Simulated history**: the salt picks dates, fires and donors, and styles follow | Large | Claude's proposal. The longer it waits, the more needs reworking |
| 10 | **Side spaces**: Lady chapel, chapter house, cloister | Large | Each needs its own lighting |

### Figures and art

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 11 | **Stone figures**: worn effigies and niche statues | Large | The riskiest item. No human faces modelled from code, so worn, headless or pre-made meshes |
| 12 | **Flat figures**: saints in glass, wall paintings, brasses | Large | Paintings were in the first brief; only painted vaults exist so far |
| 13 | **Carved bosses and misericords**: green men, beasts, jokes | Medium | Rewards the binoculars. Misericords need 3 |
| 14 | **Grander tombs**: canopied tombs, a chantry chapel | Medium | Needs 1 |
| 15 | **More modern works** | Small to medium | Wait for an opinion on the first three |

### Polish

| # | Item | Size | Notes |
| --- | --- | --- | --- |
| 16 | **The second of stutter** after loading, while about 500 carvings are cut | Small | |
| 17 | **Look over many salts** for dull or broken buildings | Small | Repeat after each big addition |
| 18 | **Sound**: echo, footsteps, organ, choir | Medium | Claude's idea, not discussed |

## Done

| Item | Commit |
| --- | --- |
| Research, capital page, nave, furnishings | `9ec1ebe` |
| Crossing, tower, transepts, plain eastern arm | `dd0e5b3` |
| Speed while moving | `3d166c2` |
