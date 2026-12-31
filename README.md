# Crumb to Cloud

Learn the whole web by growing one small bakery, in 3D.

One building, seen three ways:

| Place | What you learn | What is there |
|---|---|---|
| **The shop**, on the street | Building web pages | 8 levels, a game in each one, and a bread to win for the window |
| **The kitchen**, behind the wall | The machines behind a page | 15 rooms in 3D, 60 lessons, questions that come back on a schedule |
| **The town**, from above | Keeping it running for everyone | 12 lessons, big systems to break and repair, code in 10 languages |

What you finish shows up in the model: breads fill the shop window, lamps light the kitchen, and windows light the town.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5180. You need Node 22.18 or newer.

## Tests

```
npm test                 the front door, the joined progress, and every special feature
npm run test:parts       the full test suites of the three parts (about 35 minutes)
```

`npx playwright install chromium` gets the browser the tests use.

## The 3D world

`world/` holds the bakery as code: Blender builds every shape, works out all light and shadow, and `scripts/world.js` packs the result into `src/model/`. You only need Blender (5.3) to change the model.

```
npm run world -- quick   a rough version, about 2 minutes
npm run world            the final one
```

Because the light is worked out beforehand, a phone only has to show it.

## Where things are

- `src/`: the front door. `world.js` is the 3D scene, `progress.js` reads what each part saved.
- `parts/`: the three parts, each with its own history and tests. They are served as they are; only a small sign back to the front door is added.
- `features.json`: every special feature that must never get lost. `npm test` looks for each one in the real pages.

The font is [Gabarito](https://github.com/naipefoundry/gabarito), under the SIL Open Font License (`world/fonts/LICENSE.txt`).
