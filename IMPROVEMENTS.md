# Improvements

Small improvements on the branch `improvements`, one line each: what changed, and how it was tested. Nothing here is online yet.

## Done

1. **Free build: people can come in.** The simple view said “Build what you like, then send people in”, but had no button for it. Now “Send a crowd” brings four times as many visitors, and then sixteen times as many. The card says what goes wrong, “Hint” gives one step at a time, and “Fewer people” goes back. *Tested:* a new test builds a shop from the hints until it can take the crowd, on four screens and with both fonts (`ONLY=free` in `tests/story.test.mjs`).
2. **Big systems on a phone: the experiment you started stays in view.** Its green button slid out of the row, because the row was drawn again after it had been scrolled. *Tested:* every experiment on four screens now checks that its button is inside the row (`explore` in `tests/story.test.mjs`); the version before fails that check.
3. **Tests that hold on a busy computer.** Four test files failed at random while a game was running, because they waited a fixed time and the model had hardly moved by then. Now a wait also counts the time the app itself got to draw. *Tested:* in a browser made 15 times slower (`SLOW=15`), `waits-screen` failed before and passes now.
4. **Details on a phone: the whole name fits at the top.** In 10 of 18 places the name on the menu button was cut off (“Inside one ser…”), and inside a part the top took a quarter of the screen. The button beside it now says “Simple”, and there are at most two rows. *Tested:* a new check of 24 places on three phones (`ONLY=heads` in `tests/polish.test.mjs`) finds 42 problems in the version before and none now; then all 20 test files.

## Seen, not fixed yet

- Nothing at the moment.

## Ideas for the owner to decide

Nothing here gets built without a yes.

- “What broke?”: something is wrong with a shop, and you find and repair it.
- Two new lessons: paying twice (idempotency) and old data (replication lag).
- More objects made in Blender: the filing cabinet, the clipboard and the robot are next in the lessons.
- A test in Firefox. That needs a download, so it waits for your OK.
