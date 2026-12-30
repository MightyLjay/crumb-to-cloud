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

## Ideas to decide on

## Stuck or skipped
