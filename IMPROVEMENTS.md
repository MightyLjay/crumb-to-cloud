# Improvements

Small improvements on the branch `improvements`, one line each: what changed, and how it was tested. Nothing here is online yet.

## Done

1. **Free build: people can come in.** The simple view said “Build what you like, then send people in”, but had no button for it. Now “Send a crowd” brings four times as many visitors, and then sixteen times as many. The card says what goes wrong, “Hint” gives one step at a time, and “Fewer people” goes back. *Tested:* a new test builds a shop from the hints until it can take the crowd, on four screens and with both fonts (`ONLY=free` in `tests/story.test.mjs`).

## Seen, not fixed yet

- On a phone, the experiment you just started in “Look inside big systems” can end up outside the row of buttons, because “Repair everything” comes in front of it.

## Ideas for the owner to decide

Nothing here gets built without a yes.

- “What broke?”: something is wrong with a shop, and you find and repair it.
- Two new lessons: paying twice (idempotency) and old data (replication lag).
- More objects made in Blender: the filing cabinet, the clipboard and the robot are next in the lessons.
- A test in Firefox. That needs a download, so it waits for your OK.
