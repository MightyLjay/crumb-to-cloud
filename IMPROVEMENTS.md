# Improvements

One line per change: what changed, and how it was tested. Run everything with `npm install`, then `npm test`.

## Done

- Added browser tests: the page loads without errors at 1280, 390 and 360 px, progress survives a reload, and all eight games can be won. Tested by running them three times in a row.
- Fixed: an endless loop typed into a code editor froze the page, and because code is saved the course never opened again. Loops now stop after about half a second with an explanation, and printed output is capped at 300 lines. Tested with five kinds of endless loop, a revisit with one saved, and normal programs that must keep giving the same output.
- Fixed: the SQL editor answered wrongly. A SELECT with no matches said "4 rows changed", one change was "1 rows", and the finished challenge stayed after a reset. Tested with matching, empty, changing, creating, blank and misspelled queries.

## Ideas to decide on

## Stuck or skipped
