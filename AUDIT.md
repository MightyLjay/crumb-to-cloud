# Audit

Branch: `audit/full-check`. Nothing here has been merged, pushed or deployed.

The project is one file, `index.html`: a page that teaches the web stack through a 3D model, 15 stops, 120 questions, 45 pictures and 15 demos. It has no server, no accounts and no database. Progress is saved in the browser (`localStorage`).

The page was redesigned afterwards, on branch `redesign/3d-world`: it now opens in a full-screen 3D world with a room for every stop, and the page described here is behind its Notes button. On 2026-12-30 every room got four step-by-step lessons (60 lessons, 348 steps). The checks below were run again on that version.

## Plan

- [x] Create a git branch. The folder had no git history, so the first commit holds the page as it was.
- [x] Add a test and lint setup, and record the baseline
- [x] Check separate areas: learning content, pictures and demos, security and saved data, accessibility, speed and dead code
- [x] Walk every main flow, with empty, invalid and error cases
- [x] Rank the findings below
- [x] Fix clear bugs one at a time, each with a failing test first
- [x] Add tests for important flows that have none
- [x] Have the full diff reviewed from scratch, and fix what that finds
- [x] Final full run

## Result

| Check | At the start | Now |
| --- | --- | --- |
| Lint (ESLint and html-validate) | 22 errors | 0 errors |
| Tests | None | 330, all passing |
| Findings fixed | | All 47 below, plus 13 from the second reading, 53 from the review of the 3D world and 30 from the review of the lessons |

No rule was switched off and no test was skipped to get there.

### Not verified

- Firefox and Safari. All tests run in Chromium, the engine of Chrome and Edge.
- Real phones and tablets. Phone sizes were emulated.
- A real screen reader. The checks were automatic, plus keyboard use.
- Whether every lesson sentence is up to date. The facts that looked doubtful were checked against MDN and the official documentation.

### Known limits

- The guard against endless loops covers `for` and `while` in the JavaScript tab and in `<script>`. It does not cover a loop written inside an HTML attribute such as `onclick`, or `for…of` over a source that never ends.
- A loop that needs more than about a second of honest work is stopped too.
- In the 3D world, a label that finds no free spot is left out. Its part can still be clicked, and the label comes back when the keyboard reaches it.
- On narrow screens the Notes show the model close to the chosen part, so labels of parts far from it can be cut off at the edge of the box.

## Baseline

| Check | Result before any fix |
| --- | --- |
| README | None |
| Install | Nothing to install |
| Build | None needed: the browser runs `index.html` as it is |
| Type-check | None: the page is plain JavaScript |
| Existing tests | None |
| New smoke tests | 16 of 16 pass (every stop opens, the 3D model starts, no script errors) |
| ESLint (new) | 17 errors: unused names, empty `catch` blocks, escapes |
| html-validate (new) | 5 errors: 4 inputs without a `type`, 1 `aria-label` on a canvas with no role |

## Findings

Ranked by severity. Line numbers point to `index.html` as it was in the first commit (`7ffba24`), before any fix. The last column says what happened to each one.

### High: work is lost, or the page stops working

| # | Lines | Problem | Status |
| --- | --- | --- | --- |
| H1 | 2132–2138, 2800 | An endless loop in the playground kills the preview at every stop until the tab is closed. Half-typed code such as `for(let i=0;i<10;)` is enough, because code runs 450 ms after a keystroke | Fixed |
| H2 | 1582–1584 | Two open tabs erase each other's progress: each one saves its own old copy | Fixed |
| H3 | 2132–2134, 2799–2803 | Switching stops within 450 ms of an edit runs the old code in the new stop, and can mark the wrong challenge as done | Fixed |
| H4 | 10, 1015–1016, 2892 | A font or library host that hangs leaves the page blank, or shows it with no working stops | Fixed |
| H5 | 1584 | When the browser refuses to save (storage full or blocked), the learner is not told | Fixed |

### Medium: wrong result, or a group of people is blocked

| # | Lines | Problem | Status |
| --- | --- | --- | --- |
| M1 | 1583, 2710–2712 | Damaged saved data breaks the page in 13 of 62 cases tried | Fixed |
| M2 | 2714 | A clock that was once set ahead leaves review dates far in the future, so those questions never come back | Fixed |
| M3 | 1015–1016 | The two library scripts have no integrity hash, so a changed file on the CDN would run | Fixed |
| M4 | 460, 1596, 2893 | A library that failed to download is reported as "WebGL is turned off" | Fixed |
| M5 | 1595 | Losing the graphics context leaves an empty box with labels floating over it | Fixed |
| M6 | 2770, 2916 | Deleting your own question during a review ends the review early | Fixed |
| M7 | 2133, 2800 | Each run of the playground adds 2 entries to the browser history, so Back stops working | Fixed |
| M8 | 2133, 2800 | `</script>` inside a string cuts the learner's code in half | Fixed |
| M9 | 2118 | The console prints `{}` for errors and Maps, nothing for `undefined`, `null` for `NaN`, and hides rejected promises | Fixed |
| M10 | 2791–2793, 2226 | Challenge checks pass some wrong answers and refuse some right ones. The test library has no `it`, `.not`, `toBeCloseTo` or `toBeGreaterThan` | Fixed |
| M11 | 2800–2801 | The checker keeps the last "All checks pass" when the new code stops it from answering | Fixed |
| M12 | 1781, 1788, 2097, 2221, 2316–2324, 2782, 2862–2869, 2901, 2908, 2916 | Keyboard focus falls back to the top of the page after many buttons | Fixed |
| M13 | 2769, 2897, 2903, 2907, 2912, 2925 | Links and buttons that scroll to a section leave keyboard focus behind | Fixed |
| M14 | 222, 302 | Two groups of buttons show no focus ring | Fixed |
| M15 | 2732 | After a wrong choice, the right answer is only marked by colour, not said in text | Fixed |
| M16 | 2127–2128 | The code tabs do not follow the tab pattern: no arrow keys, no panel, and Reset sits among them | Fixed |
| M17 | 172, 2383, 2542, focus ring, field borders | Low contrast in five places | Fixed |
| M18 | 1755–1763 | The model redraws every frame even when the visitor asks for less motion | Fixed |
| M19 | 450, 470, 1781, 2697, 2732, 2787, 2862, 2919 | Screen readers hear too much or too little: the whole panel is read again after each answer, answers appear in a line that was hidden, the meter is rewritten every minute, three scale buttons and all pictures have the wrong name, and long code samples cannot be scrolled by keyboard | Fixed |
| M20 | 2333, 2543 | Moving dots and a scan bar in five pictures never stop | Fixed |

### Content: a lesson says something wrong or misleading

| # | Lines | Problem | Status |
| --- | --- | --- | --- |
| C1 | 1542 | Says `SameSite=Lax` is the default. That is only true in Chrome and Edge | Fixed |
| C2 | 1559 | Two of the answers are right | Fixed |
| C3 | 1528 | The steps have a second valid order | Fixed |
| C4 | 739–750 | The Git example fails if you follow it: no `main` branch and no remote | Fixed |
| C5 | 1048, 1084, 1414 | CORS is described as deciding who may call an API. It decides which sites may read the reply | Fixed |
| C6 | 1077, 2575, 2837 | Hashes are described as useless to a thief. Weak passwords can still be guessed | Fixed |
| C7 | 1085, 1409 | OWASP Top 10 is described as the most common risks. It lists the most critical ones | Fixed |
| C8 | 1093, 2655 | `defer` is described as waiting until the page shows. It waits until the HTML has been read | Fixed |
| C9 | 1029, 1037, 1052, 1068, 1181 | Smaller mistakes about `<dialog>`, `const`, Vite, normalising and preview links | Fixed |
| C10 | 1498, 1532, 1534, 1558 | Typed questions refuse good answers such as `201 Created` and `Tab key` | Fixed |
| C11 | 674, 690, 852–854, 2011, 2303, 2426 | Mistakes in code samples and demos: repeated ids, a table that does not exist, the wrong package, a tip for a box already ticked | Fixed |
| C12 | 2383 | The CSS picture draws `color` as a background | Fixed |

### Low: small interface problems and tidying

| # | Lines | Problem | Status |
| --- | --- | --- | --- |
| L1 | 2895–2896 | Previous and Next look active at the ends but do nothing | Fixed |
| L2 | 2913 | Blank or repeated answers in your own question are dropped or accepted without a word | Fixed |
| L3 | 2786, 2915 | The "Added." message stays when you move to another stop | Fixed |
| L4 | 2752, 2779 | Skipping every question ends with "0 of 0" | Fixed |
| L5 | 2773 | The lesson quiz does not update after answering the same question in a review | Fixed |
| L6 | 1789 | Road map months overlap on a 320 px screen | Fixed |
| L7 | 1840, 1915, 1917, 1960, 2209, 2437, 2438, 2491, 2509, 2510, 2542, 2586, 2597, 2634, 2652 | Lines and labels cross text in 15 drawings, and the Git demo cuts off a label | Fixed |
| L8 | 194, 195, 253, 255, 428, 1832, 2240, 2722 | Repeated CSS rules, one unused name and two unused starting values | Fixed |
| L9 | 456, 535–538 | Missing `role` on the canvas and missing `type` on four inputs | Fixed |
| L10 | none | No README | Fixed |

### Second reading: found while reviewing the fixes

Line numbers point to `index.html` in commit `e6b020c`. The first six were side effects of the fixes above, or gaps in them.

| # | Lines | Problem | Status |
| --- | --- | --- | --- |
| R1 | 2182 | The loop guard stopped heavy loops that do finish, such as adding up 1 to 10 million | Fixed |
| R2 | 2183–2198 | The loop guard misread patterns and comments in a loop header: valid code failed, and an endless loop after it still froze the preview | Fixed |
| R3 | 3068 | Deleting your own question in one tab ended a review in another | Fixed |
| R4 | 3068 | Two tabs on the same playground overwrote each other's code | Fixed |
| R5 | 2204–2219 | The console printed nothing useful for addresses, patterns and element boxes | Fixed |
| R6 | 3068 | After storage was cleared in another tab, answers at the last stop moved to other stops | Fixed |
| R7 | 3004 | "Loading the 3D model…" could stay forever when the page started after a failed download | Fixed |
| R8 | 2872–2875 | The page promises that missed questions come back first, but the review was shuffled | Fixed |
| R9 | 1772 | On a phone, 6 of the 15 stops cut off the label of the part you chose | Fixed |
| R10 | 3042 | A question added after the last one was marked as the current one | Fixed |
| R11 | 1073, 1109, 1971, 2709, 2712 | Five sentences or picture labels were wrong or did not match | Fixed |
| R12 | `playwright.config.js` | `npm test` found no tests in a folder with "model" in its path | Fixed |
| R13 | `tests/` | Five tests could pass while the thing they protect was broken | Fixed |

### Third reading: the 3D world

Two fresh reviews of the redesign, one of the code and one of the facts. Each code problem has a test in `tests/interrupt.model.spec.js` (the one about backups is in `tests/backup.spec.js`) that failed before the fix.

| Severity | What was wrong | Status |
| --- | --- | --- |
| High | Two "Find it" questions could not be answered, because the right part was hidden (Sign-in, CSS) | Fixed |
| High | What one room said stayed on screen in the next room | Fixed |
| High | Parts found in the 3D did not count as progress: they could not be saved, and loading a file erased them without asking | Fixed |
| Medium | A machine that was interrupted left a wrong answer, a dot in the air, a wrong switch or a wrong count (HTTP, Git, Security, React, Deploy) | Fixed |
| Medium | Opening a part while it moved pointed the camera at empty space | Fixed |
| Medium | Less motion also cut the time to read each caption to a third of a second | Fixed |
| Medium | Coming back from the Notes could show an old question, or a review beside a room | Fixed |
| Medium | A 3D download that never ends left the page waiting. After 10 seconds it now opens the Notes, and the 3D starts if it arrives later | Fixed |
| Low | Nine smaller ones: the slider in the HTML room, the code line in the Speed room, captions during a question, a mystery that never ended, answers out of the keyboard's reach in small windows, covered words at 400% zoom, memory that grew, focus lost when another tab saved, answers a screen reader may have missed | Fixed |

The facts, in the rooms where a learner would have picked up something wrong:

| Room | What was wrong |
| --- | --- |
| Security | The forged form used GET, which `SameSite=Lax` does not stop. The script attack used a tag that would not have run. A safe connection was shown with `http://` |
| Sign-in | `if (!req.session)` lets everyone in. It now checks `req.session.user` |
| Speed | `width` alone does not keep the page from jumping. It needs `height` too |
| Testing | The bug "in the wiring" turned the wrong test red |
| Git | Making the same branch twice, and pushing a new branch without `-u`, both fail in real Git |
| JavaScript | The 0 ms timer started while nothing was running, so it should not have had to wait |
| TypeScript | It said that values are checked. Only the code is |
| Others | Smaller corrections in SQL, CSS, Node.js, Deploy, HTTP and Hero |

### Fourth reading: the step-by-step lessons

Two fresh reviews of the 60 lessons, again one of the code and one of the facts. Every code problem has a test in `tests/world.model.spec.js` that failed before the fix.

| Severity | What was wrong | Status |
| --- | --- | --- |
| High | The right answer did nothing after loading a backup that knew nothing about that room | Fixed |
| High | On a phone, what your answer means appeared below the visible part of the panel | Fixed |
| High | On a phone on its side, the path at the top covered parts of the lesson | Fixed |
| Medium | Opening another lesson forgot where you were in the first one. Every lesson now remembers its own place | Fixed |
| Medium | A new page in the panel could open scrolled down, with its heading out of sight | Fixed |
| Medium | A damaged place in a lesson could cost all other progress | Fixed |
| Medium | On a phone, a link to a room did not show that room in the row of rooms | Fixed |
| Low | The keyboard jumped to lesson 1 when the panel was drawn again | Fixed |
| Low | After a lesson the camera could stand too close to the room | Fixed |
| Low | Some arrows kept their day colour at night, and a few were too short to see | Fixed |

No question had the wrong answer marked. About twenty sentences were corrected or explained better, for example what Docker, Redis and a JWT are, and that a container query needs `container-type` on the box around it.

### Checked and found safe

- Markup typed into your own questions is shown as text and never runs.
- Learner code runs in a sandbox: it cannot read the page, its storage or its cookies.
- The page address is only compared with the list of stops.
- There are no secrets in the files or the Git history. `npm audit` reports 0 known problems.
- Memory does not grow while moving between stops.
- Every combination in the HTTP, TypeScript, security, SQL, speed and sign-in demos gives the right result. The 1,280 SQL results were compared with SQLite.
- No sideways scrolling or cut-off text at 320, 360, 375, 414, 768, 1024, 1280 and 1920 px, at all 15 stops.

## Open questions

These are product choices, so the page only changes where an answer is noted.

1. Should the 3D model have a pause button? It moves all the time, and accessibility rules ask for a way to stop that. **Answered:** it has one now, and the page remembers the choice. Visitors who ask their system for less motion start with the model paused, and can press Play.
2. Should there be Turn left and Turn right buttons? Turning the model needed a mouse or a finger. **Answered:** it has both buttons now, and they work with the keyboard. Twelve presses go all the way round.
3. Should "Reset code" and "Delete" ask first, or offer Undo? Both throw work away at once. **Answered:** both now offer Undo. A deleted question keeps its row until you move to another stop, and a reset can be undone until you type something new.
4. Should there be a way to download progress and load it again? It lives in one browser, so clearing browser data erases it. **Answered:** the Backup part at the bottom of the page saves it to a file and loads it again. Loading replaces what is there, and asks first when there is something to replace.
5. Should the page have a Content Security Policy (a list of what the page may load)? It adds a safety net, but would also stop `fetch()` in the learner's own code.
6. Should the Security stop cover broken access control? It is number 1 in the OWASP Top 10, and the Sign-in and SQL stops touch on it, but the Security stop does not name it. The 3D Security room now shows it (the attack "Peek" against the "Owner check"), and one of its step-by-step lessons explains it. The written lesson in the Notes still does not.
7. When should the shared copy of the page get these fixes? **Answered:** it got all of them on 2026-12-23. The changes from questions 1 to 4 have been added to it since. Saving a file there needs the page's `downloads` permission, which is on. The 3D world was added on 2026-12-26, and the bright day colours with the night button later the same day. The step-by-step lessons and the 18 changes in `IMPROVEMENTS.md` were added on 2026-12-31.
8. If this goes to GitHub, should it be private or public? The commits carry the author's email address.
9. Should the browser's Back button go up one level in the 3D world? Now it leaves the page, and Escape or the path at the top goes up. Back would feel natural on a phone, but it adds a step to the browser's history for every dive.
10. Should the page follow a computer's dark mode? **Answered:** no. It looked too dark, so it now always starts in bright day colours. Night colours are a button at the top, and the page remembers the choice.
