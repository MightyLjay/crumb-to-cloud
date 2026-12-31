# Crumb to Cloud

Learn the whole web by growing one small bakery, in 3D.

**[Open Crumb to Cloud](https://mightyljay.github.io/crumb-to-cloud/)**, no account needed.

![Crumb, a small 3D bakery on a sunny street corner](public/share.jpg)

One building, seen three ways, and one book that ties it together:

| Place | What you learn | What is there |
|---|---|---|
| **The shop**, on the street | Building web pages | 8 levels, a game in each one, and a bread to win for the window |
| **The kitchen**, behind the wall | The machines behind a page | 15 rooms in 3D, 60 lessons, a quiz in every room |
| **The town**, from above | Keeping it running for everyone | 12 lessons, big systems to break and repair, code in 10 languages |
| **The recipe book**, on a table in the park | All of it, in one story | 13 pop-up chapters, each with Learn, Play and Review |

What you finish shows up in the model: breads fill the shop window, lamps light the kitchen, and windows light the town.

| The kitchen | The town | The recipe book |
|---|---|---|
| ![The kitchen, with a robot baker, an oven and a mixer](docs/kitchen.jpg) | ![The town from above](docs/town.jpg) | ![A pop-up book with a small bakery on the page](docs/book.jpg) |

## Good to know

- **No account.** Your progress stays in your browser. The Backup button in the book saves everything in one file.
- **Questions come back on a schedule.** 160 questions from all three places share one list. What you know comes back later, what you miss comes back sooner.
- **It works** with the keyboard, with a screen reader, from 320 pixels wide, and with reduced motion. Without 3D the front door, the book, the shop and the kitchen's lessons still work. Only the town needs it, and says so.
- **Nothing is fetched from other sites.** Fonts and libraries come from this site itself.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5180. You need Node 22.18 or newer.

## Tests

```
npm test                          the front door, the book, the shared progress, and every special feature
npm run test:parts -- dressed     the full test suites of the three parts, on the site as you see it (about 35 minutes)
npm run test:parts                the same suites on the untouched copies
```

`npx playwright install chromium` gets the browser the tests use.

## How it is put together

- `src/`: the front door. `world.js` is the 3D scene, `book3d.js` the pop-up book, `story.js` the thirteen chapters, `progress.js` reads what each place saved, `review.js` decides which question comes next.
- `parts/`: three finished projects, each with its own history and tests. These files are never edited here, so newer work can still be brought in.
- `scripts/dress.js` and `src/look/` give the three parts one look while they are being built: the same fonts, colours, buttons, and one switch for day and night.
- `scripts/retell.js` gives them one story: every product becomes something from the bakery.
- `features.json`: every special feature that must never get lost. `npm test` looks for each one in the real pages.

If a part changes so much that the look or the story no longer fits, the build stops and says where.

## The 3D world

`world/` holds the bakery as code: Blender builds every shape, works out all light and shadow, and `scripts/world.js` packs the result into `src/model/`. You only need Blender (5.3) to change the model.

```
npm run world -- quick   a rough version, about 2 minutes
npm run world            the final one, about 15 minutes
npm run poster           the still picture, the sharing picture and the icon (after a build)
```

Because the light is worked out beforehand, a phone only has to show it.

## Publishing

`.github/workflows/pages.yml` publishes the site with GitHub Pages after every push to `main`. In a copy of this repository, turn that on once: Settings, Pages, Source: GitHub Actions.

## Thanks to

- Fonts: [Gabarito](https://github.com/naipefoundry/gabarito), [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), under the SIL Open Font License (`public/look/FONTS-LICENSE.txt`)
- [three.js](https://threejs.org) and [sql.js](https://sql.js.org), under the MIT License
