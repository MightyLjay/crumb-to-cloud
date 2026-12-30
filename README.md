# Web stack, zero to hero

One interactive page that teaches the languages and tools behind a web app, from the first HTML tag to a live site.

The page opens in a 3D world that fills the screen, with only a slim column of words. Click a part of the model and you dive into its room: a small machine you can run, such as a race between a picture and a script, or a front desk that checks a password. Click a part of the machine to go one step deeper. Its code floats in front of you in pieces, and each piece says what it means.

Every room also has four lessons: Zero, Rookie, Pro and Hero. A lesson goes one step at a time, at your own pace. Each step changes one thing in the 3D scene and says what happened in plain words, often with an example from daily life. The last step is a question. You can stop halfway: the page remembers where you were.

The **Notes** button opens the long version: an everyday scene, step-by-step pictures, a code example, a demo and a quiz for every stop. Printing the page gives a study sheet of the stop that is open.

The world is bright by day: a green island under a blue sky, and every stop has its own colour, from its part of the model to its room. The moon button switches to night colours, and the page remembers the choice.

Turn the model by dragging it or with its buttons. It can be paused. If your system asks for less motion, it starts paused and the camera jumps instead of flying.

## What is in it

- **15 stops:** HTML, CSS, JavaScript, Git, HTTP, TypeScript, React, Node.js, SQL, deployment, sign-in, security, testing, speed and a final checklist
- **15 rooms in 3D**, each with a working machine, five parts to open, and three questions you answer by clicking the right part
- **60 lessons in 3D, 348 steps in all:** four in every room, from the first idea to what professionals watch out for
- **45 pictures and 15 everyday scenes** you click through one step at a time
- **15 demos:** a live code playground, a request simulator, a query builder, a branch and merge graph, a speed lab and more
- **120 questions** that come back on a schedule (tomorrow, 3 days, a week, then longer), plus questions you write yourself
- **A journey** that follows one click through the whole stack

## Run it

Open `index.html` in a browser. There is nothing to install or build.

The 3D library (three.js) and the fonts come from public CDNs, so the model needs an internet connection. Without one, or without WebGL (the browser's way to draw 3D), the page opens on the Notes, where the lessons, demos and quizzes still work.

Progress is kept in this browser only (`localStorage`, key `webstack-v1`). Clearing the browser's data erases it, so the Backup part at the bottom of the Notes can save it to a file and load it again.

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

To test another copy of the page, set `PAGE` to its path. On a computer that is busy with other things, `SLOW=3` gives every step three times as long.

## Find your way in the code

Everything is in `index.html`, in this order:

1. Styles, with the day and night colours together (`light-dark()`). Night is on when the page's root has `data-sky="night"`
2. The page's HTML
3. Code examples and playground starters, in `<script type="text/plain">` blocks
4. The lessons in the Notes (`STOPS`) and extra questions (`QX`)
5. The rooms (`ROOMS`): the words, the parts and the machine of each one
6. The lessons in the rooms (`DEEP`): four per room, step by step
7. The 3D scene (`initScene`): the model, then the engine that builds the rooms, plays the lessons and moves the camera
8. The everyday scenes (`LIFE`), the playground and the demos
9. The pictures (`VIS`)
10. The quiz and the reviews
11. The world (`WD`): which room, part or lesson step is open, and the column of words
12. Navigation and the backup

To add a part to a room, add its words to `p` and mark its object with `part(number, object)` in the same room's `b`. The comment above `ROOMS` explains the rest.

To change a lesson or add a step, edit its room in `DEEP`. A step is a heading, a short text and what changes on the stage, for example:

```js
{t:'The server answers', x:'The answer has a number: 200 means it went well.', l:'The waiter brings your plate.',
 g:{s:['@server:the server',3,3,'g'], a:['200 OK',-3,3,'w'], r:['>s a','g']}}
```

This puts a server and a plate with words on the stage, and draws an arrow between them. The comment above `DEEP` lists everything a step can hold. The tests check that every lesson ends with a question, and that everything on the stage stays inside the picture on a laptop and on a phone.

The colours of the 3D are in three lists: `HUE` (one colour per stop), `WOOD` (the furniture of each room) and `PAL` (sky, grass and light, by day and by night).

Two things to know before you edit:

- Never write a literal `</script` inside the page's own script: the browser ends the script there. Avoid `<!--` too: when `<script` follows it, the browser misses the real end and nothing runs.
- The learner's code runs in a sandboxed `<iframe>` that cannot reach the page or its saved data. Keep `allow-same-origin` out of its `sandbox` attribute.

`AUDIT.md` lists the problems found in the last full check, what was fixed, and the open questions.
`IMPROVEMENTS.md` lists what was improved after it, round by round, and the ideas that wait for a decision.
