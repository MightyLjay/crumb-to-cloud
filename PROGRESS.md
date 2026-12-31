# Progress

## Doing
Nothing. All seven phases are built and online at https://mightyljay.github.io/crumb-to-cloud/. New work happens on the branch `front-door`; every push to `main` is published. What is left waits for the questions below. The three originals are never changed; `parts/` holds copies with their history.

## Done
- [x] New project with all three parts and their full history
- [x] Checklist of every special feature, checked by tests (24 found; real servers wait for the lab)
- [x] The test suites of all three parts pass on the copies: 105 for build, 393 for inside, 21 files for rush. Seven failed at first, because two runs shared a results folder or the computer was full; each passes on its own
- [x] The bakery world modelled in Blender, with baked light
- [x] Front door: three places, one sentence, one Continue button
- [x] Saved progress of all three shown in the model
- [x] Checked at 1920, 1280, 844, 768, 390 and 320 wide; 60 frames a second on a laptop's built-in graphics. Not tried on a real phone yet
- [x] Phase 3a: one deck of 160 questions from all three parts (24 of them new, for the town), on one schedule. Answers to kitchen questions stay in the kitchen's own data
- [x] Phase 3b: one backup file for all three parts, which can be loaded again and undone. It also reads the kitchen's own backup files
- [x] Phase 5a: the recipe book: a pop-up book in 3D on a table in the park, one paper scene for each of the thirteen chapters, with pages that turn
- [x] Phase 5b: Learn, Play and Review in every chapter, linked to the right lesson, game and questions
- [x] Phase 6a: the story: every one of the 35 lessons has a place in the book, from the first order to the busy town
- [x] Phase 6b: all three parts tell about the same bakery. The lamps, shelves, hooks and mugs became cakes, loaves and rolls
- [x] Phase 6c: a finished lesson shows a card with the next step of the story
- [x] Phase 4a: the same fonts, colours, corners and buttons in all three parts, and one switch for day and night
- [x] Phase 4b: the leftover hooks for a host page are gone; fonts and libraries come from this site itself; the three parts share one older version of three.js
- [x] Phase 7a: the test suites of all parts pass on the finished site: 104 for the shop, 201 for the kitchen's pages, 185 for its 3D, and 21 files for the town. Eight are skipped, because they are about things this site does differently on purpose. After the last small fixes only the suites those fixes touch ran again
- [x] Brought in the lab's newest saved work: a bigger model on very small phones (6e86982)
- [x] Phase 7b: looked at everything from 320 to 1920 wide. No accessibility problems found on 24 screens; the whole site works with the keyboard alone, and says what is missing when 3D is off. 60 frames a second on a laptop's built-in graphics, and with the processor slowed 4 times
- [x] Phase 7c: ready for a public link: README, icon, a picture for shared links, and a workflow that publishes. A fresh copy builds by itself and works in a subfolder, with no missing files and nothing loaded from other sites
- [x] Found and fixed on the way: black houses and signs in the book (shapes that were inside out), a sign that hid headings without 3D, crowded top bars in the town on tablets and narrow phones, a label that vanished in a kitchen review on small phones, and a fade between pages that was often skipped
- [x] Reviewed everything once more. A second look at all of our own code found eleven faults, mostly around saved progress. All are fixed: the backup now counts half-finished work and asks before it replaces it, "I had it right" changes one card only, a wrong clock no longer hides questions, the next-step card skips what you already did, and a swipe no longer ends a round of questions
- [x] Online since 31 December 2026. Every part was checked there on laptop and phone size: no missing files, no errors, nothing loaded from other sites

## To improve
- [ ] Try it on a real phone

## Where the parts came from
| Part | Copied at | Newer work to bring in |
|---|---|---|
| build | 4f487fe | none known |
| inside | c6c12f4 | none known |
| rush | 6e86982 | still being improved; also the `build/` folder with the two real servers, not committed there yet |

To bring in newer work: `git subtree pull --prefix=parts/rush <path to the lab> improvements`

## Questions for you
- [ ] Is the name Crumb to Cloud right? I have not checked if somebody else uses it
- [ ] The lab has two real servers in `build/` that are not saved there yet. They come in after that session saves them
- [ ] Prices in the kitchen are now in coins, like in the town (they were in euro and dollars). Real money instead?
- [ ] The shop starts bright for everybody, with a button for night. Before, it followed the setting of the computer
