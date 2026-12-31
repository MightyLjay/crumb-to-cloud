# Progress

## Doing
Phases 3 to 7, on the branch `front-door`. The three originals are never changed; `parts/` holds copies with their history.

- [ ] Phase 7a: the test suites of all parts run on the finished site (with the shared look and story)
- [ ] Phase 7b: all sizes, speed, keyboard, screen reader names, and no 3D
- [ ] Phase 7c: ready for a public link: README, picture for sharing, icon, and the steps to publish
- [ ] Review everything once more, and improve it
- [ ] Bring in the lab's newer work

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

## To improve
- [ ] Try it on a real phone

## Where the parts came from
| Part | Copied at | Newer work to bring in |
|---|---|---|
| build | 4f487fe | none known |
| inside | c6c12f4 | none known |
| rush | 08b2c14 | still being improved; also the `build/` folder with the two real servers, not committed there yet |

To bring in newer work: `git subtree pull --prefix=parts/rush <path to the lab> improvements`

## Questions for you
- [ ] Is the name Crumb to Cloud right?
- [ ] Prices in the kitchen are now in coins, like in the town (they were in euro and dollars). Real money instead?
- [ ] The shop starts bright for everybody, with a button for night. Before, it followed the setting of the computer
