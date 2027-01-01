# Infinite Cathedrals

English medieval cathedrals that never existed, made by code while you wait, for you to walk around in your browser. Each one is different.

**[Go inside](https://john.hartnup.uk/infinite-cathedrals/)** (needs WebGPU: a recent Chrome or Edge, best on a computer with a good graphics chip)

[![The words Infinite Cathedrals over the nave of a medieval cathedral, with stained glass reflected in its stone floor](public/share.jpg)](https://john.hartnup.uk/infinite-cathedrals/)

> **Work in progress.** You can walk through the nave, crossing, transepts, choir, chapter house, Lady Chapel and cloister, where the church shows from outside. There is no sound yet, and things change from week to week. [`TODO.md`](TODO.md) says what may come next.

## What you will find

| | |
| --- | --- |
| ![Oak choir stalls on both sides, leading to a gilded altar under a great window](docs/quire.jpg) | ![A round window of petals over five narrow ones](docs/rose.jpg) |
| ![An organ with painted pipes hanging high on the wall over the choir stalls](docs/organ.jpg) | ![Two headless stone figures and an empty niche in a carved screen](docs/saints.jpg) |

- **A building with a past.** Before anything is built, a history is made up: who began it, what fell down, what was rebuilt in a newer style, who smashed the saints and who restored them. The stone follows from that, so a Norman nave may lead to a Gothic choir. The History button tells the story, and takes you to what is left of it.
- **Light through glass.** Sunlight is traced back to the pane it came through, so the colours on the floor and in the dusty air are those of the windows. Move the slider to change the time of day.
- **Stations of the Cross.** Fourteen pictures round the aisles, made for each cathedral by one of eleven artists who work in anything from mosaic to rusty steel. [See a whole set on one page](https://john.hartnup.uk/infinite-cathedrals/stations.html), or ask another artist for one.
- **Things to look at closely.** Tombs, coats of arms, brass, broken statues, carved capitals and a few modern works. The binoculars magnify up to 18 times, and carving is cut more finely as you look closer.

There are no 3D models, textures or photographs in it. Every shape and picture is worked out by the code when the page opens, which is why it takes a few seconds.

## Getting around

| Do this | To |
| --- | --- |
| Drag | Look around |
| W A S D, or the arrow keys | Walk (hold Shift to hurry) |
| Scroll, or pinch | Raise the binoculars |
| H | Hide or show the panel |
| New salt | Build another cathedral |

On a phone or tablet, the left thumb stick walks and the right one looks round. Push a stick further to go faster, pinch to raise the binoculars, and find the rest under Menu.

The word after the `#` in the address is the *salt*, and it decides everything about the building. Any word will do: [`#wells`](https://john.hartnup.uk/infinite-cathedrals/#wells), [`#ely`](https://john.hartnup.uk/infinite-cathedrals/#ely) and [`#york`](https://john.hartnup.uk/infinite-cathedrals/#york) are good ones, though none looks like the real place. Send someone the address and they get the same cathedral, until the code changes.

There is also [a page of single leafy capitals](https://john.hartnup.uk/infinite-cathedrals/capital.html), where the project began.

## Who made it

Claude, working in Claude Code, did the research, wrote all the code and this README, and checked the results by looking at pictures of them. John Hartnup said what he wanted and what he thought of what came back. It began with this:

> I love the raytraced cathedral. Speculate for me on how you'd approach building a full English medieval cathedral at this render quality, filled with artifacts at a similar density to a real one.

The raytraced cathedral is a scene in [Eigengrau](https://github.com/ukslim/eigengrau). Later came notes such as:

> This one looks very new. The clean lines shout CG. The shields are misshapen.

> The paint remnants aren't anything I've seen in a real cathedral. Generally the statue would be bare, the backing either restored or bare.

[`making-of/log.md`](making-of/log.md) records what went wrong on the way, with pictures: capitals made of tentacles, chocolate choir stalls, and an organ made of custard. [`research/`](research/README.md) is the survey of real cathedrals that it all rests on.

## Run it

You need Node.js (the published site is built with version 24) and a browser with WebGPU. It has been tested mostly in Chrome on an Apple M4 Pro, with an imitation of a phone, so reports from other machines are welcome.

```sh
npm install
npm run dev       # then open the address it prints
npm test          # checks on the building: no holes, nothing in the way, and so on
npm run build     # type-check, then build to dist/
npm run images    # download the reference photographs for research/gallery.html
```

[`CLAUDE.md`](CLAUDE.md) explains how the code fits together, and lists the tools for screenshots, films and timing. While the dev server runs, `/review` asks for opinions on what has been built and saves the answers in `review/`.

Every push to `main` is tested, built and published to GitHub Pages. `dist/` is a static site with relative paths, so it works from any host or sub-folder. If you publish a copy, change or remove the GoatCounter plugin in `vite.config.ts`, or your visitors will be counted in John's statistics, and change the `john.hartnup.uk` addresses in `index.html`, `capital.html` and `public/404.html`.

The published site counts page views with [GoatCounter](https://www.goatcounter.com/), which uses no cookies.

## Licence

[The Unlicense](LICENSE): the code, the text and the pictures of the cathedrals are in the public domain. That does not cover the photographs that `research/gallery.html` points to. They belong to the people named there, and are not in this repository. The faces and hands of the stone figures (`src/people/shapes.ts`) are made from the base mesh of [MakeHuman](https://github.com/makehumancommunity/makehuman), which its makers have placed in the public domain too (CC0).
