# Improvements

Small improvements on the branch `improvements`, one line each: what changed, and how it was tested. Nothing here is online yet.

## Done

1. **Free build: people can come in.** The simple view said “Build what you like, then send people in”, but had no button for it. Now “Send a crowd” brings four times as many visitors, and then sixteen times as many. The card says what goes wrong, “Hint” gives one step at a time, and “Fewer people” goes back. *Tested:* a new test builds a shop from the hints until it can take the crowd, on four screens and with both fonts (`ONLY=free` in `tests/story.test.mjs`).
2. **Big systems on a phone: the experiment you started stays in view.** Its green button slid out of the row, because the row was drawn again after it had been scrolled. *Tested:* every experiment on four screens now checks that its button is inside the row (`explore` in `tests/story.test.mjs`); the version before fails that check.
3. **Tests that hold on a busy computer.** Four test files failed at random while a game was running, because they waited a fixed time and the model had hardly moved by then. Now a wait also counts the time the app itself got to draw. *Tested:* in a browser made 15 times slower (`SLOW=15`), `waits-screen` failed before and passes now.
4. **Details on a phone: the whole name fits at the top.** In 10 of 18 places the name on the menu button was cut off (“Inside one ser…”), and inside a part the top took a quarter of the screen. The button beside it now says “Simple”, and there are at most two rows. *Tested:* a new check of 24 places on three phones (`ONLY=heads` in `tests/polish.test.mjs`) finds 42 problems in the version before and none now; then all 20 test files.
5. **A phone on its side: each name sits by its own object, and Build has room.** In the big systems a name could lie on the wrong thing (“Read replicas” on the safe). Now it looks for the best of twelve places instead of the first that fits. In Build, the card of a part takes two rows instead of three, and “Connect” no longer covers the parts. *Tested:* a new test measures every name in 8 systems and 8 insides on two screens (`ONLY=beside` in `tests/story.test.mjs`): 39 names on the wrong object before, none now, and fewer names have to hide. The test also makes each of the 128 parts busy in turn, because a part in trouble shows its name first: that still pushed names onto other objects, and no longer does.
6. **A tablet: the model stays as it is when you press a button.** On an iPad held upright, pressing any experiment or opening Controls turned the whole model a quarter turn, because the picture got a little lower. *Tested:* `ONLY=steady` in `tests/reach.test.mjs` now does this on four tablets; the version before turns on all four. Every test run also has its own copy of the page now, so two runs can’t disturb each other.
7. **A mouse reaches every button.** In the simple view, long rows ran past the edge of the card. A finger swipes them, but a mouse couldn’t: in Build, “Worker” and “Email service” were out of reach on every computer. Now such a row takes more lines on a computer, and in a small window the wheel moves it. On a tablet you still swipe, so the picture keeps its 80%. *Tested:* a new test tries 22 rows with a mouse in two windows (`ONLY=mouse` in `tests/story.test.mjs`); the version before fails in 19 of those 44.
8. **With a keyboard, the button you’re on stays in sight.** On a small phone screen in Details, finishing a task scrolled the panel to its text, and half of the button you had just pressed slid out of view. Now the scroll stops before that. *Tested:* `ONLY=keys` in `tests/reach.test.mjs` now measures the whole button on the knobs of three lessons; the version before hides 23 px of it.
9. **The words on the letter cover no names.** The text of the travelling letter always hung right under it, also when a name was there: on a phone it covered a name in 21 of 97 steps, in lesson 6 the whole word “Queue”. Now it goes above or beside the letter where that’s better. On the two smallest screens it can still touch a quarter of a name. *Tested:* a new test, `tests/letter.test.mjs`, watches the letter in the code and in the stories on four screens; the version before covers a name in 49 places.
10. **A clock in the challenge “The slow email”.** Everybody who orders there waits almost a second, and the test fails, but ten happy faces said that all was well. Now a clock shows how long buying a mug takes: 0.97 s in red, and green once a worker sends the emails. *Tested:* `ONLY=slow` in `tests/story.test.mjs` solves the challenge on three screens and reads the clock before and after.
11. **Hints in Build say which part they mean, and start with the step.** In the simple view a hint is one sentence on its own. “Connect it to your database” didn’t say what “it” is, and a few began with an explanation, so the step itself never showed. Now it says “Connect server 2 to your database”. *Tested:* `tests/advice.test.mjs` checks the first sentence of every hint in 300 random systems, and the robot that does only what the hints say still solves all five challenges from 230 designs.

## Seen, not fixed yet

- Nothing at the moment.

## Ideas for the owner to decide

Nothing here gets built without a yes.

- “What broke?”: something is wrong with a shop, and you find and repair it.
- Two new lessons: paying twice (idempotency) and old data (replication lag).
- More objects made in Blender: the filing cabinet, the clipboard and the robot are next in the lessons.
- A test in Firefox. That needs a download, so it waits for your OK.
