# Web stack, zero to hero

One interactive page that teaches the languages and tools behind a web app, from the first HTML tag to a live site.

A 3D model shows the stack as layers. Pick a layer and the page explains it with an everyday scene (a restaurant kitchen, a hotel key card), step-by-step pictures, a code example you can read and a demo you can use. Turn the model by dragging it or with its buttons. It can be paused, and starts paused if your system asks for less motion.

## What is in it

- **15 stops:** HTML, CSS, JavaScript, Git, HTTP, TypeScript, React, Node.js, SQL, deployment, sign-in, security, testing, speed and a final checklist
- **45 pictures and 15 everyday scenes** you click through one step at a time
- **15 demos:** a live code playground, a request simulator, a query builder, a branch and merge graph, a speed lab and more
- **120 questions** that come back on a schedule (tomorrow, 3 days, a week, then longer), plus questions you write yourself
- **A journey** that follows one click through the whole stack

## Run it

Open `index.html` in a browser. There is nothing to install or build.

The 3D library (three.js) and the fonts come from public CDNs, so the model needs an internet connection. Without one, the lessons, demos and quizzes still work.

Progress is kept in this browser only (`localStorage`, key `webstack-v1`). Clearing the browser's data erases it, so the Backup part at the bottom of the page can save it to a file and load it again.

## Test it

You need Git, and Node.js 24.8 or newer (or 22.22 and later in version 22).

```sh
npm install
npx playwright install chromium   # once, downloads the test browser
npm run lint
npm test
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs every test in Chromium, without network access |
| `npx playwright test quiz` | Runs one file, here `tests/quiz.spec.js` |
| `npm run lint` | Checks the JavaScript (ESLint) and the HTML (html-validate) |

To test another copy of the page, set `PAGE` to its path.

## Find your way in the code

Everything is in `index.html`, in this order:

1. Styles, with light and dark colours together (`light-dark()`)
2. The page's HTML
3. Code examples and playground starters, in `<script type="text/plain">` blocks
4. The lessons (`STOPS`) and extra questions (`QX`)
5. The 3D model and the everyday scenes (`LIFE`)
6. The playground and the demos
7. The pictures (`VIS`)
8. The quiz, the reviews, navigation and the backup

Two things to know before you edit:

- Never write a literal `</script` inside the page's own script: the browser ends the script there. Avoid `<!--` too: when `<script` follows it, the browser misses the real end and nothing runs.
- The learner's code runs in a sandboxed `<iframe>` that cannot reach the page or its saved data. Keep `allow-same-origin` out of its `sandbox` attribute.

`AUDIT.md` lists the problems found in the last full check, what was fixed, and the open questions.
