# Website ideas

Nine versions of my intro page, [pranava.dev](https://pranava.dev). They all say the same things. Each one was made by Claude Opus 5.6.

| | |
|---|---|
| [![Hi, I'm Pranav, drawn in tiny source code](previews/quine.jpg)](quine) | **[quine](quine)**<br>The page is drawn with the 15,000 characters of its own program. Scroll, and the same characters become the next scene. Change one and the page reruns. |
| [![A cloud of grains that shows a film poster from one side](previews/angles.jpg)](angles) | **[angles](angles)**<br>One cloud of 420,000 grains. Turn it, and it lines up into seven different pictures. No grain ever moves. |
| [![A sound spectrogram that spells words](previews/heard.jpg)](heard) | **[heard](heard)**<br>A song whose spectrogram spells out the page. Play it near a phone running a spectrogram app and read it there. |
| [![A pop-up book open on Vidhana Soudha](previews/letter.jpg)](letter) | **[letter](letter)**<br>A letter that opens into a pop-up book. Hold a page half-turned and watch the paper fold. |
| [![A page set in an invented script](previews/unread.jpg)](unread) | **[unread](unread)**<br>The page teaches you a new alphabet as you read it. By the end you are reading the new one. |
| [![Machines carved in wet sand](previews/beach.jpg)](beach) | **[beach](beach)**<br>Bengaluru has no beach, so here is one. Draw in the sand, then pull the sea over it. |
| [![A golden record in space](previews/space.jpg)](space) | **[space](space)**<br>My intro as a golden record on a spacecraft leaving Earth. |
| [![An underwater scene](previews/ocean.jpg)](ocean) | **[ocean](ocean)**<br>A dive. The deeper you scroll, the closer you get to the bare metal. |
| [![The view from an auto in the rain](previews/bengaluru.jpg)](bengaluru) | **[bengaluru](bengaluru)**<br>Drive an auto home through the monsoon. Honk at the SlidesGPT street. |

## Run them

There is no build step, but they need a local server:

```sh
cd website-ideas
bunx serve .
```

Then open the address it prints and pick a folder.

## How three of them were made

- `angles/solver` works out where the 420,000 grains go. Run `./build.sh` (needs [uv](https://docs.astral.sh/uv/)).
- `heard/source/compose.py` composes the song.
- `unread/tools` draws the new alphabet and builds the font.

## Credits

- Earth and Milky Way pictures: NASA.
- Star positions: [HYG Database](https://github.com/astronexus/HYG-Database), CC BY-SA.
- Fonts: Literata, Noto and Archivo Black, under the SIL Open Font License, plus others loaded from Google Fonts.
- 3D: [three.js](https://threejs.org).
- The Mirzapur and Copverse artwork belongs to its owners. It appears here because I built those campaigns.
