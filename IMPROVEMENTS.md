# Improvements

One line per change: what changed, and how it was tested. Run everything with `npm install`, then `npm test`.

## Done

- Added browser tests: the page loads without errors at 1280, 390 and 360 px, progress survives a reload, and all eight games can be won. Tested by running the whole set on every change below.
- Fixed: an endless loop typed into a code editor froze the page, and because code is saved the course never opened again. Loops now stop after about half a second with an explanation, and printed output is capped at 300 lines. Tested with five kinds of endless loop, a revisit with one saved, and normal programs that must keep giving the same output.
- Fixed: the SQL editor answered wrongly. A SELECT with no matches said "4 rows changed", one change was "1 rows", and the finished challenge stayed after a reset. Tested with matching, empty, changing, creating, blank and misspelled queries.
- Fixed: DROP TABLE or DELETE in the detective game broke it until the page was reloaded. The evidence can now only be read, and the game says so. Tested with three destructive queries followed by a normal solve.
- Split the tests into files that run side by side: a full run went from about 40 to about 22 seconds with nothing left out.
- Fixed: in the code editors alert() did nothing, mistakes inside async code were silent, and an error could scroll out of sight. Errors now also show next to the Run button; alert, prompt, confirm and all console lines print. Tested with each of them, and with a fixed program clearing the error.
- Fixed: the Git game rejected -m"text", saved curly phone quotes into the message, accepted a message without quotes, and its hint repeated a useless command on the wrong branch. Tested with nine ways to type a commit and a run that starts on the wrong branch and finishes on hints alone.
- Fixed: on phones the level menu scrolled away, with no way back on a page 65 screens long. It now stays at the top, except on very low screens such as a phone held sideways. Tested by tapping three levels from the bottom of the page and checking that no title hides under the menu.
- Fixed: typing code on a phone. Curly quotes are turned straight, the first letter is no longer capitalised, and editor text is 16 px so iPhones do not zoom in when an editor is tapped. Tested by typing curly-quoted code on a phone-size touch screen and running it; not tried on a real iPhone.
- Fixed: code samples and editors drew => and </ as single joined symbols a beginner cannot type, and Copy buttons covered code. Code now looks as typed, Copy has its own strip, and wide code scrolls from the keyboard. Also fixed clipped words on the diagram arrows and week numbers cut off on phones. Tested at 1280 and 360 px by checking every code element, button, arrow label, week bar and tab stop.
- Fixed: when the 3D library or database cannot be downloaded, the page blamed the browser or the learner's query and left controls that did nothing. It now names the real reason and hides those controls; Home and End work on the language tabs. Tested with every download blocked, four kinds of damaged saved data, and impatient clicking with animations on.
- Accessibility: added an automatic check (contrast, names, roles) in light, dark and phone views, before and in the middle of the games, plus a check that everything reached with Tab is visible. Fixed what it found: two areas on phones could not be scrolled by keyboard and preview frames had no focus ring. Also tidied the page top when 3D cannot load.
- Fixed: in the server game, feedback about the last request sat under the next one, so it looked like the answer to the wrong card; it now names its request. The menu no longer marks a level when you are back at the top. Added tests for all 16 quiz questions, every slider, the globe's distances, the menu and the server feedback, and stopped the test run from hanging when a browser is slow to close.
- Fixed: "Reset code" threw away the learner's saved code in one tap; it now offers "Undo reset" until they type again. Bread cards no longer cut off their text on tablets and sideways phones, the menu returns to the first level at the top, and two cramped gaps have room. Tested reset and undo in both editors, and every element at 320, 768, 844 and 1920 px.
- Fixed: when a phone drops the 3D memory of a page left in the background, the models went blank and stayed blank. They now keep their last picture and redraw by themselves. Tested by taking the 3D away and giving it back, which failed before the fix. The tests also share one browser now, so they are lighter on the computer, and the run ends properly.
- Fixed: the Git lesson failed when copied onto a fresh computer (no branch called main, nowhere to push), and the Express server crashed if saved as server.js. The Git steps now work from an empty folder to an upload, each server language says how to start it, and the Git game answers the setup commands. Tested by running the page's own Git and Express code for real; the Python, PHP and Go samples were not run, because Flask, PHP and Go are not installed here.
- Accessibility: in five games and the event loop, pressing a button from the keyboard removed that button and sent the player back to the top of the page. Each move now leads to the next control. Tested by playing those games with the keyboard only, checking that the page never takes the focus by itself, and checking that every Copy button copies its whole sample.
- Fixed: an endless SQL query froze the page, and because queries are saved it froze again on every visit. Results now stop at 1,000 rows, and a query that hung the page is not started again by itself. Tested with a recursive query, typed and saved, which froze the page before the fix. 600 random clicks, keys and drags at three sizes found no other errors.
- Phone layout: the framework table lost its column headings on phones, so names such as Next.js stood there without a reason. Each one now says what it is. Tested by comparing every such cell with its heading at phone and desktop size, after looking through the whole page at both sizes.
- Fixed: with the course open in two tabs, saving in one tab erased breads, finished levels and code saved in the other. Each tab now takes over what the other one saves. Tested with two real tabs winning, finishing, undoing and typing in turn. Damaged saved data, links straight to a game and text at double size were checked too and were fine.

## Ideas to decide on

- Update the live page. The hosted copy is still the version from before this branch.
- Put the project on GitHub and a free host such as GitHub Pages, so it can go in a portfolio with a public link. It would also need a favicon, a page description and a README.
- Try it on a real phone, above all an iPhone. Everything here was tested in Chrome at phone sizes, never in Safari.
- Make the Tab key indent code in the editors. Today Tab moves to the next control, which keyboard users rely on, so it would need a way out such as Esc.
- Add a button that clears all saved progress, for shared computers.
- Keep progress across devices. This is a big feature: it needs accounts and a database.

## Stuck or skipped
