# Buildings and plans

## Which building teaches what

| Building | Learn this from it | Useful sizes |
| --- | --- | --- |
| [Salisbury](https://en.wikipedia.org/wiki/Salisbury_Cathedral) | A cathedral built almost in one go (1220 to 1258). One bay repeated. Dark Purbeck shafts on pale Chilmark stone | 135 m long; spire 123 m |
| [Wells](https://en.wikipedia.org/wiki/Wells_Cathedral) | Stiff-leaf carving, strainer arches, net vault, chapter house | 126.5 m long; nave 20.4 m high |
| [Lincoln](https://en.wikipedia.org/wiki/Lincoln_Cathedral) | Many vault types in one building; two great rose windows | 147 m long |
| [Ely](https://en.wikipedia.org/wiki/Ely_Cathedral) | The Octagon; Norman nave; smashed Lady Chapel | 163.7 m long; Octagon 23 m wide, 43 m to the central boss |
| [Durham](https://en.wikipedia.org/wiki/Durham_Cathedral) | Norman mass, incised columns, the earliest surviving pointed rib vault | 143 m long inside |
| [Exeter](https://en.wikipedia.org/wiki/Exeter_Cathedral) | Dense tierceron vault with over 400 bosses | 117 m long; about 96 m of unbroken vault; 18 m oak throne |
| [Gloucester](https://en.wikipedia.org/wiki/Gloucester_Cathedral) | The first fan vaults; Perpendicular stone cage over Norman walls | 130 m long; east window 22 × 12 m |
| [Canterbury](https://en.wikipedia.org/wiki/Canterbury_Cathedral) | Early Gothic quire, early glass, Perpendicular nave | 160 m long |
| [Winchester](https://en.wikipedia.org/wiki/Winchester_Cathedral) | Chantry chapels, great screen, Norman nave recut as Gothic | 170 m long; vault 23.8 m high |
| [Norwich](https://en.wikipedia.org/wiki/Norwich_Cathedral) | Over 1,000 carved bosses | 140 m long; spire 96 m |
| [Southwell](https://en.wikipedia.org/wiki/Southwell_Minster) | Naturalistic leaf carving of about 1288; measured elevations | see `elevation-southwell-*` |
| [Coventry](https://en.wikipedia.org/wiki/Coventry_Cathedral) | A complete modern scheme of art, 1962 | |

Published lengths disagree by a few metres depending on what is measured. That does not matter for an invented building.

## Proportions

English cathedrals are [long and low](https://en.wikipedia.org/wiki/Architecture_of_the_medieval_cathedrals_of_England). Most vaults are little more than 20 m high; the tallest medieval stone vault in England is Westminster Abbey at 31 m, against over 42 m at Amiens or Beauvais. The long view is therefore horizontal, broken by screens, with a central tower at the crossing and usually a square east end.

A good working bay, from measurements at Wells:

| Dimension | Value | From |
| --- | --- | --- |
| Bay length along the nave | 4.9 m | 161 ft nave in [Bell's guide](https://www.gutenberg.org/files/32280/32280-h/32280-h.htm), divided by its 10 bays |
| Width of the central vessel | about 10.2 m | [Quire vault survey](https://www.tracingthepast.org.uk/2021/04/09/designing_design_process/): bays average 10.17 × 5.22 m |
| Full width with aisles | 25 m | 82 ft, Bell |
| Floor to vault | 20.4 m | 67 ft, Bell |

So a bay is about twice as wide as it is long, and the vessel is twice as high as it is wide. The existing `nave` shader in eigengrau uses a bay of 3.2 to a width of 5, which is squarer than Wells.

## Zones

From west to east, roughly as a visitor meets them:

| Zone | Character | Typical contents |
| --- | --- | --- |
| Nave | Tall, public, fairly empty | Font, chairs, wall monuments, ledger stones |
| Aisles | Low vault, close windows | Tombs, brasses, tablets, regimental colours |
| Crossing | Sudden height, light from above | Nave altar, pulpit, tower vault |
| Transepts | Side volumes, cross light | Clock, large windows, chapels |
| Pulpitum (stone screen) | A barrier with one dark door | Statues, organ above |
| Quire | Enclosed, dark oak | Stalls, misericords, bishop's throne |
| Presbytery | Raised, focused | High altar, reredos, sedilia, floor pavement |
| Retroquire and shrine | Where pilgrims went | Shrine base, chantry chapels |
| Lady Chapel | Late, bright, ornate | Niches, big windows, modern glass |
| Chapter house | Round or octagonal, seats all round | Carved canopies, central pier or none |
| Crypt | Low, thick, old | Groin vaults, plain capitals, contemporary sculpture |
| Cloister | Corridor round a garden | Fan or lierne vault, bosses at reading height |

For a free camera this plan is helpful. Screens, piers and doors block most long views, so a room-and-portal scheme can discard a great deal. The one view that cannot be cheated is straight down the nave.

## Maps and plans in the gallery

`plan-comparative-1` and `-2` are the best starting point: fifteen cathedrals, each page with a scale bar, shaded by building period (Banister Fletcher, public domain). `plan-lincoln-vaults` and `plan-canterbury-ribs` show rib patterns bay by bay. The two Southwell plates are orthographic elevations, the easiest thing to trace into code.

## Measured 3D data

The [Tracing the Past](https://www.tracingthepast.org.uk/2021/04/07/exeter_site_by_site/) project scanned the vaults of Exeter, Wells, Lincoln, Gloucester and others. Its pages say plans, orthophotos and 3D models can be downloaded from the Archaeology Data Service, and single bays viewed on Sketchfab.

A search result gave the licence of the project archive as CC BY-NC 4.0, but the archive refused my requests, so I have not confirmed it. Until someone does, use the scans to **check** our geometry and do not ship anything derived from them.
