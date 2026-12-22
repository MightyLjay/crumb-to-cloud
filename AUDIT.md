# Audit

Branch: `audit/full-check`. Nothing here has been merged, pushed or deployed.

The project is one file, `index.html`: a page that teaches the web stack through a 3D model, 15 stops, 120 questions, 45 pictures and 15 demos. It has no server, no accounts and no database. Progress is saved in the browser (`localStorage`).

## Plan

- [x] Create a git branch. The folder had no git history, so the first commit holds the page as it was.
- [x] Add a test and lint setup, and record the baseline
- [ ] Check separate areas: learning content, pictures and demos, security and saved data, accessibility, speed and dead code
- [ ] Walk every main flow, with empty, invalid and error cases
- [ ] Rank the findings below
- [ ] Fix clear bugs one at a time, each with a failing test first
- [ ] Add tests for important flows that have none
- [ ] Have the full diff reviewed from scratch, and fix what that finds
- [ ] Final full run

## Baseline

| Check | Result before any fix |
| --- | --- |
| README, CLAUDE.md | None |
| Install | Nothing to install |
| Build | None needed: the browser runs `index.html` as it is |
| Type-check | None: the page is plain JavaScript |
| Existing tests | None |
| New smoke tests | 16 of 16 pass (every stop opens, the 3D model starts, no script errors) |
| ESLint (new) | 17 errors: unused names, empty `catch` blocks, escapes |
| html-validate (new) | 5 errors: 4 inputs without a `type`, 1 `aria-label` on a canvas with no role |

## Findings

To be filled in.

## Questions for you

To be filled in.
