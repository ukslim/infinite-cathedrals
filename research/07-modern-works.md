# Modern works, 1960 to now

## What is out there

| Work | Where | Material and form |
| --- | --- | --- |
| [Baptistery window](https://englishcathedrals.co.uk/divine-light-the-stained-glass-of-englands-cathedrals-the-modern-age-1920-to-the-present/), Piper and Reyntiens, 1962 | Coventry | 198 abstract lights in a curved stone grid, white-gold centre, blue above, green below |
| Christ in Glory, Sutherland, 1962 | Coventry | Huge green tapestry |
| Screen of saints and angels, Hutton | Coventry | Engraved clear glass wall |
| [Tapestries](https://en.wikipedia.org/wiki/Hereford_Cathedral), Piper, 1976 | Hereford | Three panels in Norman arches |
| [Window](https://englishcathedrals.co.uk/divine-light-the-stained-glass-of-englands-cathedrals-the-modern-age-1920-to-the-present/), Chagall, 1978 | Chichester | Almost all red |
| Prisoners of Conscience, Loire, 1980 (same source) | Salisbury | Five blue lancets |
| [Sound II](https://en.wikipedia.org/wiki/Winchester_Cathedral), Gormley, 1980s | Winchester | Life-size figure in a crypt that floods |
| Rose window, Younger, 1989 (glass survey above) | St Albans | 64 openings, 18,000 pieces, 9.1 m across |
| [St Thomas Chapel windows](https://en.wikipedia.org/wiki/Gloucester_Cathedral), Denny, 1992 | Gloucester | Flowing blue, figures half dissolved |
| Angel Window, Reyntiens, 1996 (glass survey) | Southwell | Large grisaille, 17 × 10 m |
| [Modern Martyrs](https://en.wikipedia.org/wiki/Westminster_Abbey), 1998 | Westminster | Ten new statues in old niches |
| Copper font | Norwich | [Bowls from a chocolate factory](https://en.wikipedia.org/wiki/Norwich_Cathedral) |

### 21st century

| Work | Where | Material and form |
| --- | --- | --- |
| Virgin Mary, Wynne, 2000 | [Ely](https://en.wikipedia.org/wiki/Ely_Cathedral) | Bright blue and gold figure, arms raised |
| Processional Way windows, Whittaker, 2000 (glass survey) | Ely | Geometric grisaille circles |
| Traherne windows, Denny, 2007 | [Hereford](https://en.wikipedia.org/wiki/Hereford_Cathedral) | Four small jewel-like lights |
| [Font](https://www.williampye.com/news/font-salisbury-cathedral), Pye, 2008 | Salisbury | Cross-shaped bronze vessel, brim-full; still black mirror, a thread of water at each corner |
| [For You](https://artandchristianity.org/ecclesiart-listings/tracey-emin-for-you), Emin, 2008 | Liverpool | Handwritten line in pink neon over the west doors |
| [Transport](https://en.wikipedia.org/wiki/Transport_(sculpture)), Gormley, about 2011 | Canterbury | Body outline made of old roof nails, hanging in the crypt |
| Outraged Christ, Lutyens, shown 2011 | [Liverpool](https://en.wikipedia.org/wiki/Liverpool_Cathedral) | Rough timber crucifix |
| [Winchester Tapestries](https://artandchristianity.org/ecclesiart-listings/tag/contemporary), Hambling, 2013 | Winchester | Woven, for the high altar |
| [Tomb of Richard III](https://churchmonumentssociety.org/monument-of-the-month/one-king-three-churches-the-tombs-of-richard-iii), 2015 | Leicester | Pale fossil limestone block, deep-cut cross, dark lettered plinth, 350-piece inlaid arms |
| Redemption Windows, Denny, 2016 (glass survey) | Leicester | Stained and etched, mostly red |
| [Queen's Window](https://en.wikipedia.org/wiki/Westminster_Abbey), Hockney, 2018 | Westminster | Designed on an iPad |
| Illumination Window, Howse, 2019 (glass survey) | Durham | 64 etched and enamelled plates, no black, white structure |

About half of these are pictured in the gallery, mostly under Modern. Temporary shows are also a regular feature, such as Norwich's [helter-skelter in 2019](https://en.wikipedia.org/wiki/Norwich_Cathedral). A changing exhibition slot in the nave would be true to life.

## Why they work

1. **One idea, one or two materials.** Water. Nails. A line of light.
2. **Contrast.** Plain against ornate, saturated against bleached, level against vertical.
3. **They use the building.** Pye's water reflects the vault. Gormley's crypt floods. Denny's small windows need the dark stone round them.
4. **Placed where something was lost**: an emptied chapel, a vanished shrine, a bombed window.
5. **The figure is reduced**: outline, silhouette or fragment.

## Make our own, do not copy

Most of these artists are living or recently dead, so the works are in copyright. The UK exception for works on public display ([section 62](https://www.legislation.gov.uk/ukpga/1988/48/section/62)) covers photographs, films, broadcasts and graphic works of sculptures and works of artistic craftsmanship. **It does not mention 3D models**, so do not assume a digital replica is allowed. I am not a lawyer. Original works avoid the question, and are more interesting.

## Commissions for our cathedral

All original, and all suited to code:

| Piece | Place | Technique | Difficulty |
| --- | --- | --- | --- |
| **Level**: a long, thin stone table with water to the brim, reflecting the vault | Nave, west end | Planar reflection, small ripples, overflow at one edge | Low |
| **Absence**: thousands of thin brass rods hung where the shrine stood; from one spot their gaps make its outline | Retroquire | Instanced rods, lengths cut by a shape | Low |
| **Weather window**: abstract glass whose colour field comes from a fluid simulation | South transept | Reuse eigengrau's fluid field, frozen, then cut into leaded pieces | Medium |
| **Ledger**: a pale floor slab, blank except for a slot of light that crosses it once a day | Nave floor | Sun geometry | Low |
| **Choir**: a ring of plain bronze figures reduced to leaning strokes | Chapter house | Swept curves, patina | Low |
| **Hours**: sheets of clear glass engraved with branching growth, visible only when lit from the edge | Cloister | 2D growth pattern, scattering at the lines | Medium |
| **Murmuration**: folded metal birds turning slowly under the tower | Crossing | Instancing with flocking | Low |
| **Unfinished**: a niche holding a block with the figure only roughed out, tool marks showing | Pulpitum | Stop a statue generator halfway | Low once statues exist |

"Unfinished" is a small joke on the project, and an honest use of the generator.

### What was built

One to a building, in `src/nave/modern.ts`: **Level** and **Murmuration** as above, and six more.

| Piece | Place | What it is |
| --- | --- | --- |
| **Vessel** | Nave | The ribs and some of the planks of a boat, hung up. Nave means ship |
| **Where he lay** | Behind the altar, or the north transept | "Absence" turned round: the rods are whole, and gilded only where the shrine stood. Gaps could not be seen from more than one spot |
| **One place left** | Nave | A file of figures hewn from oak, with room for one more |
| **Chord** | Under the tower | Straight threads between two rings, which make a curve |
| **Hours** | Piers of the nave | Nine woven cloths, from midnight to evening |
| **Jesse** | North transept | A tree made of one bundle of wires, with gold leaves |
