# Progress

## Doing
Phases 1 and 2 are done, on the branch `front-door`. Phase 3 is next. The three originals are never changed; `parts/` holds copies with their history.

- [x] New project with all three parts and their full history
- [x] Checklist of every special feature, checked by tests (24 found; real servers wait for the lab)
- [x] The test suites of all three parts pass on the copies: 105 for build, 393 for inside, 21 files for rush. Seven failed at first, because two runs shared a results folder or the computer was full; each passes on its own
- [x] The bakery world modelled in Blender, with baked light
- [x] Front door: three places, one sentence, one Continue button
- [x] Saved progress of all three shown in the model
- [x] Checked at 1920, 1280, 844, 768, 390 and 320 wide; 60 frames a second on a laptop's built-in graphics. Not tried on a real phone yet

## Later
- [ ] Phase 3: one backup and one review list for all three parts
- [ ] Phase 4: one look for all three. Also remove the leftover hooks for a host page (`hot`) from `parts/build/app.js` and `parts/inside/index.html`
- [ ] Phase 5: Learn, Play and Review for each shared topic
- [ ] Phase 6: one bakery story from the first lesson to the last
- [ ] Phase 7: final check of the whole list, speed, and a public link

## Where the parts came from
| Part | Copied at | Newer work to bring in |
|---|---|---|
| build | 4f487fe | none known |
| inside | c6c12f4 | none known |
| rush | 08b2c14 | still being improved; also the `build/` folder with the two real servers, not committed there yet |

To bring in newer work: `git subtree pull --prefix=parts/rush <path to the lab> improvements`

## Questions for you
- [ ] Is the name Crumb to Cloud right?
