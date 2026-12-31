# Improvements

One line per round: what changed, and how it was tested. Every fix started with a test that failed. "All tests" means the whole suite, the code check and the HTML check.

## Rounds

1. **The title and the menu no longer cover each other on a phone.** The menu uses short words there (End, Review 12) and the title is a little smaller. Tested at five phone widths, with and without a review. All tests pass.
2. **A phone shows the whole model.** The cloud, the warehouse and the lock used to fall off the right side, and in the Notes labels were cut off or lay on top of each other. Tested in the 3D world and in the Notes at three phone widths. All tests pass.
3. **Captions are readable on a phone held sideways.** They were squeezed into a column one word wide. They now stand beside the buttons. Tested at five screen sizes, also with a long sentence. All tests pass.
4. **A lesson question shows all its answers at once on a phone.** One or two of the three were hidden behind the Back button. Tested on all 60 questions at three phone sizes. All tests pass.
5. **A wrong answer is as clear as a right one.** It is filled red with a cross, like the block in the 3D. Before, it only had a thin red line. Tested by day and by night. All tests pass.
6. **A review question fits on a phone.** The question and its choices come first, and the model stays in view above them. Tested on five questions of every room at three phone sizes. All tests pass.
7. **At 400% zoom the 3D can be used again.** People with low vision zoom in that far. The model was squashed to a strip of 77 pixels, and the "Find it" questions could not be answered. Now the page scrolls and the model keeps its size. Tested on a room, a question, a lesson and a review at that zoom. All 354 tests pass.
8. **A slow phone or laptop gets a smoother picture.** When the 3D stays below 25 frames a second, the page draws fewer dots per pixel. Before, it always drew at full sharpness. Tested with a slow and a fast clock. All tests pass.
9. **Signals stay visible in high-contrast mode.** Windows replaces all colours there, so the progress bars, the chosen label and the right answer looked like everything else. Tested in that mode. All tests pass.
10. **Labels grow with a large screen.** On full HD they stayed tiny next to the model. Tested at 1100 and 1920 pixels wide, in the whole model and in three rooms. All tests pass.
11. **Unused drawings removed.** Four small objects and three options were never used in a lesson. A new test finds the next one. All tests pass.
12. **The role in the TypeScript demo works.** Choosing a wrong role showed no error, because the "Turn right" button had the same internal name. A new test checks for double names at all 15 stops. Ten more tests cover the demos, the Copy and Play buttons and swiping, which had none. All 370 tests pass.
13. **Labels in the Notes no longer cover each other.** On tablets and laptops up to ten labels overlapped, and "On the server" lay on "Hero skills". Tested at eight widths, from 320 to 1920 pixels. All tests pass.
14. **The page has an icon, a description and a matching browser bar.** The tab showed a blank icon, a shared link had no text, and the bar of a phone browser did not match the sky. Tested by day, at night and after a reload. All tests pass.
15. **Printing gives a study sheet.** Pale code on a dark box came out nearly invisible on paper, between ten pages of buttons. Now the open stop prints as dark ink on white, on at most five pages. Tested from the Notes, at night and from a 3D room. All tests pass.
16. **Without JavaScript the page says so.** It said "Loading" for ever. Tested with JavaScript switched off. All 380 tests pass.
17. Nothing worth fixing. Clicked through a room, a lesson, a wrong and a right answer, a review and the night colours, on a laptop and a phone.
18. **Finishing all 15 rooms is noticed.** The first screen kept talking to a beginner. Now it says well done and offers a review. Tested with a finished save, on a laptop and a phone. All tests pass.
19. **The right answer in a review can be read.** It was white text on a nearly white box, by day and at night, since the first version. Right answers are now green with a check mark and wrong ones red with a cross, the same as in the lessons. A new test measures every answer, because the automatic checker skips buttons that are switched off. All 383 tests pass.
20. Nothing worth fixing. Measured the contrast of every text at all 15 stops and in all 15 rooms, by day and at night, before and after an answer.
21. Nothing worth fixing. Walked through all rooms four times: the memory in use stays the same after the first time.
22. **The cloud is no longer cut off.** On phones and in small wide windows its right edge fell off the picture, and on a laptop too after a visit to a room on the left. Small wide windows also show the TypeScript label again. Tested at seven window sizes, from 320 to 1920 pixels, and the labels at three. All 393 tests pass.

The shared copy of the page got rounds 1 to 21 on 2026-12-31. Round 22 is not in it yet.

## Ideas for you to decide

Nothing here has been started.

- **The Back button of the browser.** In a lesson it could go back to the room, and in a room back to the whole model. Now it leaves the page. (Question 9 in `AUDIT.md`)
- **Try the page in Firefox and Safari.** All tests run in Chromium, the engine of Chrome and Edge. The test versions of the other two are free, but they are a large download.
- **A "read it to me" button in the lessons.** Browsers have a free built-in voice, so it costs nothing. It is a new feature.
- **A lesson about broken access control in the Notes, a Content Security Policy, and GitHub private or public.** Questions 5, 6 and 8 in `AUDIT.md`.

## Seen, not fixed

- In the test browser the page crashed four times, only when the 3D download was held up on purpose, and only on leaving the page and coming back after hundreds of random clicks. Under normal conditions, and in 120 tries at exactly that step, it never happened.
