# Progress

Online since 26 December 2026: https://mightyljay.github.io/system-architecture-lab/. GitHub Pages serves the branch `main`, so every push updates the site within about a minute.
Read this file first after a break: it says what is done, why, and what comes next.

**Next step:** the owner tries the app on their own iPhone. The simpler code parts are online since 30 December 2026. The version for phones has been online since 30 December 2026, after tests in Safari on simulated iPhones. Still untested: a real phone, and Firefox. The owner also decides about more objects in Blender.

## Checklist

### Start
- [x] New branch, code reread
- [x] Baseline: all 3 test files pass on the old page (22 December 2026)
- [x] Page split into `src/`, with a build and a linter; the joined page behaves the same (commit 2acca99)

### Phase 1: Write the missing line (commit 2acca99)
- [x] Sandbox: a Web Worker with a time limit and its own clock
- [x] One exercise in each of the nine lessons, judged by behaviour, with 3 hints
- [x] The model breaks and recovers from what the code really did
- [x] Tests: right answers, other right answers, wrong answers, endless loops
- [x] Tried in a browser as a beginner, screenshots checked
- [x] Review by a fresh pair of eyes, problems fixed
- [x] The 5 weakest things fixed, checks repeated, committed

### Phase 2: New lessons (commit 7ed5388)
- [x] Login and sessions
- [x] Database indexes
- [x] Rate limiting
- [x] Code in all ten languages, facts verified
- [x] Tests, browser check, review, 5 weakest things, committed

### Phase 3: Build your own system (commit 9abce50)
- [x] Place, connect, move, delete; undo, reset, save
- [x] The simulation says what fails and why
- [x] 5 challenges from easy to hard
- [x] Tests, browser check, review, 5 weakest things, committed

### Phase 4: Slowest visitors (commit 8eee1b8)
- [x] p50, p95 and p99 from simulated requests, beside the average
- [x] An example where the average looks fine and p99 is terrible
- [x] Tests, browser check, review, 5 weakest things, committed

### Phase 5: Polish (commit 60169e8)
- [x] Every screen at 360, 390, 768 and 1440 px, tap targets of 44 px
- [x] Keyboard, contrast, reduced motion, loading speed, frame rate
- [x] Mismatched objects remade in Blender
- [x] Tests, browser check, review, 5 weakest things, committed

### Final pass
- [x] From the first lesson to the last until a full pass finds nothing significant (13 rounds; evidence below)

### Picture first
- [x] The model gets about 80% of the screen, with one sentence and one button under it
- [x] All twelve lessons start with a story
- [x] One menu with pictures instead of three lists; a simple view for Build and Explore
- [x] Tests for all of it, every older test adapted
- [x] Shown to the owner, and online (commit 9bcf613)

### Picture first, the code parts
- [x] Code: one line of code at a time over the picture, like a subtitle, and one sentence
- [x] Change: one small experiment at a time, with one thing to press
- [x] Write: only the gap and the lines around it
- [x] Recap: the new words are buttons that show their part in the model
- [x] A new test for all of it, every older test passes
- [x] Shown to the owner, and online (commit 8e6c2bb)

## Decisions

| When | Decision | Why |
|---|---|---|
| Start | The source lives in `src/`; `npm run build` joins it into the same single `index.html` | The page still opens with a double-click, and each part is small enough to work on |
| Start | The build joins files in order, without a bundler | Nothing to install, and the result stays readable |
| Start | ESLint 9.39.5, checked against the joined script | It was already on this computer, so nothing was downloaded |
| Start | New lessons become 10, 11 and 12, after “Grow your own shop” | Lesson numbers, links and saved progress stay valid |
| 1 | Tests draw with the graphics card on Windows, and up to 3 files run at once on a copy of the page | A full run takes about 5 minutes instead of 12, and the page can be rebuilt meanwhile |
| 1 | The exercise is always JavaScript, also when another language is picked | It’s the only one a browser runs by itself |
| 1 | The clock and the random numbers in the sandbox are fixed | The same line always gets the same verdict, and “4 seconds” pass at once |
| 1 | What you type is kept while typing (`sal-write`) | A reload or a look at another lesson loses nothing |
| 1 | After a right answer that differs, the lesson’s own line is shown | You see that there’s more than one way |
| 1 | On phones the traffic slider hides while you write | The box you type in is visible without scrolling |
| 2 | The lesson picker has two groups, “Grow a shop” and “Go further” | Twelve lessons in one list are a lot |
| 2 | A part can refuse a share of one sender’s requests (`e.no`) | The rate limiter turns away the script and not the visitors |
| 2 | The limit in lesson 12 must be 100, as asked: 200 gets “it works, but…” | Anything else would make the task text untrue |
| 3 | “Build” is a third mode, with a free build and 5 challenges | It’s a place of its own, and lessons stay as they are |
| 3 | You start from lesson 9: its shop can be carried over with one button | The user asked for it, and the parts are the same |
| 3 | Of 10 requests, 5 ask for a photo, 4 read, 1 is an order | The finished shop of lesson 9 then carries 5,000 a second here too |
| 3 | Visitors and the CDN know one address; a second server or balancer next to it is a spare | That’s how it is without DNS tricks, and it makes the load balancer worth having |
| 3 | A test starts each round with full caches and empty queues | The verdict depends on the design, not on what you did before |
| 3 | Every change starts from what is in storage, and other tabs follow | Two open tabs can’t erase each other’s work |
| 3 | The second click of a double click is ignored when another button moved under the mouse | Connect turned into Disconnect in the same spot |
| 3 | What breaks during a failed test stays broken until the next change | You can look at the failure while you read why |
| 3 | On phones the builder’s flow runs from top to bottom | Labels need the sides |
| 3 | A free build that was never saved is set aside before something replaces it | Nothing a learner made is lost |
| 4 | 300 single requests walk through the model in every step, next to the flow that was already there | The flow only knows averages; a percentile needs single visitors |
| 4 | The average beside the percentiles comes from the same requests, and so does the number in the lessons’ goals | Two calculations could put the average above p99 as soon as something failed |
| 4 | The last 3 seconds count, failed requests included | Otherwise the numbers are minutes old when almost nobody gets an answer |
| 4 | The numbers change at most every 0.7 seconds | Fast enough to react, slow enough to read |
| 4 | “When the average lies” is a system of its own under Explore, reachable from the waiting times everywhere | Lessons stay short, and you come back to the same spot with your changes and tasks |
| 5 | Six objects are remade in Blender: vending machine, toll booths, bookshelf, conveyor belt, forklift and mailbox | With the four that were there, everything in Build and most of the lessons now matches |
| 5 | The others stay as they are | Each one adds 30 to 90 KB to a page that is already 1 MB |
| 5 | A tap picks what you see under your finger; only next to it, the closest name within 22 px counts | Invisible 44 px edges around the names stole taps from their neighbours |
| 5 | The bar with Back and Next stays at the bottom of the panel, and so does “Run it” | They were often below the fold |
| 5 | The model keeps one direction for a whole lesson | It turned around when a part hid the traffic bar |
| 5 | On a phone on its side the sheet comes in from the right | From below it covered the model completely |
| 5 | There too, a name without a free spot is hidden until you tap its part or it gets in trouble | Names on top of each other can’t be read |
| 5 | “Do it for me” takes the place of a button that only starts the problem | Nobody can get stuck in a task |
| 5 | Without a connection there is a message and a button to try again, and the controls are hidden | Buttons that do nothing are confusing |
| Final | An undo button (“Repair it”, “End the sale”…) leaves once it’s used | It stayed, did nothing, and looked broken |
| Final | Lesson 9 keeps your goals and visitors while you look at Write or Recap | Going back started the goals again, next to the shop you had already built |
| Final | Traffic is “8k/s” everywhere, and sentences write numbers out: 1,800 a second | Explore said “rps”, which nobody explains to a beginner |
| Final | Learn brings you back to the same part, step, tasks and model, also after a reload (`sal-part`, a new key) | You lost your place by looking at anything else |
| Final | Parts of a lesson and inside views have their own address (`#lesson-3-change`, `#web/cache`) | Back on a phone skipped a whole lesson. Old addresses still work |
| Final | An experiment starts from the normal traffic; Reset and a new system also reset Speed, Daily cycle and Autoscaling | The texts describe the normal traffic, and Reset didn’t reset |
| Final | “Answered” is calculated along the way a request goes | Adding up what each part lost counted a request twice when two parts failed |
| Final | “Keep this for an hour” in lesson 4 needs an hour. A minute or a day gets “it works, but…” | The praise was untrue, and lesson 12 already did it this way |
| Final | Explore has a fold “Words used here”: about 120 words, and each screen lists only its own | The big systems use the words of the job, which a beginner doesn’t know yet |
| Final | On a small stage a name may sit above, right, left or below, wherever it covers the least | On short phones names sat on the wrong object |
| Final | The note for the CDN is read as strictly as a browser reads it: `max-age = 3600` is refused | A real browser ignores that spelling, so “It works” would be untrue. Measured with 13 spellings |
| Final | Write asks for exactly what the task says: a job called `thanks`, 100 requests and not 99 | “It works” next to something else than the task is confusing. The message says it’s almost right |
| Final | The tiny database in lesson 11 knows more ways to write an index, and says so when it doesn’t know something | It refused valid SQL, or gave a wrong reason |
| Final | The second click of a double click does nothing in Learn either, if another button has come up under it | It skipped the first step of the code |
| Final | An undo button stays until it’s used or nothing is broken any more, also after the next task | In lesson 9 a broken server stayed broken for good |
| Final | A retry is only made when a part turns a call away, and it asks for the same thing again | With a retry at every step, nearly every failed checkout came back as a working page of the catalog |
| Final | Autoscaling looks again every 2 seconds, also while new servers are starting | It decided once, in the first moment of a spike, and stayed far too small. The texts promised otherwise |
| Final | “Run again” keeps the switch the text told you to flip, and tells what happens then. Everything else starts fresh | “Run it again with Auto-failover off” turned it on again |
| Final | On a phone, “Guide” becomes “What’s happening?” while an experiment runs | The explanation was behind it, and nothing said so |
| Final | A finger that starts on a name also turns or zooms the view | Names cover much of a small screen |
| Final | A task’s button first repairs everything and brings back the usual traffic | From an odd start it could do nothing at all: 91 of 396 tries |
| Final | A circuit breaker also opens when most calls fail, and tries again 3 seconds after that ends | It only looked at slow calls, so it did nothing for a broken provider |
| Final | What waits in a part, or is broken, is kept when a switch takes that part away | “The jobs wait” was untrue after turning the switch off and on |
| Final | A part that moves in Build stops the test when you let go of it, not when it starts to move | A pinch stopped the test although nothing had changed |
| Final | Deleting or replacing a saved system needs a second press at least 0.6 seconds after the first | A double click deleted it for good before anyone could read “Really delete?” |
| Final | A worker behind a queue stops while a part that every job needs is down, in every mode | Lesson 6 says the job can be tried again later, but the emails got lost |
| Final | A line that answers a request twice isn’t right, although the visitor gets a page | In real Express the second answer is an error |
| Final | Write looks at the typed text only after the line has failed, to say that too much was pasted | “The cache stays empty” was no help to someone who pasted the whole function |
| Final | If the part that could help is on the floor already, the advice names the missing connection | “Give visitors a second load balancer” is a dead end for someone who has two |
| Final | Money advice counts: “You have 8 servers, and 7 can do the work”, “One database can do all of this work” | “Tap a part to see how busy it is” was a dead end for 14 of 60 half-finished designs in challenge 3 |
| Final | With reduced motion, any change you make in Explore starts the paused model. If you pressed Pause yourself, it stays paused | “Down: requests sent to it fail” stood next to “100% answered” |
| Final | A failover needs a replica that works, and a balancer only knows what its health checker told it | A broken replica was promoted, and breaking the health checker changed nothing |
| Final | On a small stage, a name takes the best of twelve spots around its object. In a system of ten or more parts, a name without a free spot nearby stays away until you tap that part, or until it’s in trouble | In lesson 7 on a phone, “Reviews service” lay across the server, and in a big system “Visitors” was 200 px from the visitors |
| Final | High-contrast themes get their own rules (`contrast.css`): the theme’s highlight for what is on or chosen, an edge around every button | Those themes remove backgrounds, so every switch looked off |
| Final | Visitors can’t be broken, and say how many requests they send | “Visitors: Healthy. Break it” made no sense |
| Final | Parts of which there is only one (a database, a shard, a consumer of a partition) have no + button | The + cured a hot key, right under the text that says more of them won’t help |
| Final | Express handlers in TypeScript leave the types of `req` and `res` to Express | With the types written out, lessons 1 and 4 didn’t pass a type check |
| Final | A short phone gives half the screen to the model, and Write leaves out the percentiles there | The objects were 30% smaller |
| Final | In a lesson, the model does what the code on the screen does, also when a part is broken: `catch` saves lesson 7’s shop, and without a queue lesson 6’s customer gets an error, because the code waits for `add` | Breaking the reviews service took the whole shop down, right under a listing that catches the error |
| Final | If the calls of one part add up to at most one per request, a request goes to one of them; otherwise it asks them one after the other | With everything broken that could answer, video streaming still “answered” 9% |
| Final | A line in Write is wrong if the program stops with an error after the answer went out. The cache keeps a copy, as a real one does | `res.json(await db.find(id));` passed, and then the next line crashed for every visitor |
| Final | While the picture moves, every name keeps its spot beside its object; they are arranged again when it stops, or about once a second. The name of an object you can’t see stays away | Names blinked, some for 16 ms, and stood beside the wrong object after a tap |
| Final | No lookbehind in regular expressions, and the lint refuses it | Safari before 16.4 can’t read it, and then runs nothing of the page at all |
| Final | A copy can only be made while the original is there. A replica only has what it copied while the database worked, and an empty cache stays empty until something can fill it. The same in lesson 9 | A replica that was added after the database had died took over with all the data |
| Final | In lessons 3, 4 and 9 and in Build, copies run out as fast as the lesson says while nobody can make new ones. Under Explore they stay, because nothing there says how long they live | With the database broken, a cache with 60-second copies still answered 92% after three minutes |
| Final | After a failed test, the advice doesn’t say “Repair it first”: the next change repairs what the test broke | Then a new replica does get its copy |
| Final | Leaving Build and coming back keeps the running system: traffic, broken parts, and a test’s result. As in a lesson | “See an example” repaired everything and lost the result |
| Final | Write follows Express 5: a status is a number, not text, and `writeHead` sends the headers at once | Checked in the source of Express 5.3.0; the list of right answers had this wrong |
| Final | The model asks parts in the order of the code (`serial`), so what comes after a failure never happens | With the counters of lesson 12 broken, 4,300 requests a second ran into the shop, although the code stops at the counter. In lessons 6 and 9 emails went out for orders that were never saved |
| Final | With two databases, a replica only answers for the customers of the databases it copies | It answered for everyone, although the app says that each database keeps half of the customers |
| Final | Starting over and opening a saved system repair everything. Undo and other changes keep what is broken | A part of the new system was broken because it had the same number as one you broke before |
| Final | A replica that lost its connection keeps an old copy that nobody reads. Connected again, it can take over | Undo has to bring back what you had. Before, the app called it empty |
| Final | An answer with an error status is wrong, also when the rest of the line is right | The visitor’s browser reads the status first |
| Final | A floor name that finds no free spot on a small screen goes away | It was unreadable under a part’s name anyway |
| Final | A cache keeps the copies of each database apart. When one of two breaks, only the copies of its customers run out | The hit rate stayed at 90%, because the other database still worked |
| Final | A CDN gets its copies from the one address it asks, not from a spare beside it | With every server broken, a second load balancer without work counted as a source |
| Final | Messages such as “Server B failed” go away when you open another part of a lesson, and when a task repairs everything first | They told you about something that was over |
| Final | A reason in Write says what to type if a word is missing its quotes, if a list is called like a function, if a line ends with a comma, or if `=` stands where `===` belongs | “Check the spelling” was no help, because the spelling was right |
| Online | The tab icon is the letter that travels through the model, drawn inside the page | The page stays one file, and the letter is what you follow in every lesson |
| Online | The preview picture (`docs/preview.png`, 1200 x 630) is a real picture of the app with a server that is failing | It shows in one look what the app is about |
| Online | `.nojekyll` is in the project | GitHub Pages then serves the files as they are |
| Online | The hook that saved your place on the first host is gone | Your browser’s own storage does the same everywhere |
| Livelier | Everyone starts in the bright version; a moon button gives the dark one and remembers it | The owner’s computer is in dark mode, so the lab opened almost black and looked gloomy |
| Livelier | Sky-blue floor, a strong colour of its own for each kind of part, yellow tasks, mint when they’re done | More life without anything extra to read. Amber and red stay free for trouble |
| Livelier | A part hops when a letter reaches it | Movement with a meaning: you see where the work arrives. Off with reduced motion |
| Livelier | The dark version is night blue instead of near-black | It’s still there for people who like it, but the objects stand out better |
| Picture first | The model gets about 80% of the screen, and one card with one sentence and one button the rest | The owner found the screen too much and confusing, and wants somebody without any idea to get it by looking |
| Picture first | The first part of a lesson is a story of 4 to 6 pictures, in place of the Problem part. What it did is still possible: you press the button that breaks the shop | Reading a text, finding a task and working a slider were three things to learn before the first idea |
| Picture first | In a story, one big letter shows the way and says what it carries | You see a question go in and an answer come back, without a word like “request” |
| Picture first | Ten faces show how many visitors get an answer; a clock where the wait is the point | A sad face needs no explanation, and “74% answered” does |
| Picture first | A crowd gets bigger when the traffic does, and a bar on each name fills up | More traffic was only a number on a slider |
| Picture first | One menu with a picture for every place, instead of a switch and three lists | Three lists were the first thing you saw, and all of it was words |
| Picture first | Code, Change, Write and Recap look as before, and the end of a story leads there (until 30 December 2026, see below) | They need the room for text, and nobody has to go there to get the idea |
| Picture first | Build and Explore open in the simple view. “Details” gives everything there was before, and stays on | People who know their way lose nothing |
| Picture first | In lesson 9, the clock shows how long buying a mug takes, not the average of all visitors | One in seven visitors buys, so the average hid the wait for the email that the step is about |
| Code parts | Code, Change, Write and Recap get the same simple view as the stories. Their old view is behind “Details” | The owner asked for it. After the story, the screen went from 80% picture to about 40%, just when it gets harder |
| Code parts | Only the line a step is about shows, over the lower edge of the picture | A whole listing is what overwhelmed them. The line and the letter in the model belong together, so they are in one view |
| Code parts | Every experiment starts from the lesson’s own settings, with nothing broken | Then its sentence is true whatever you did before, and undo buttons aren’t needed. The shop you build in lesson 9 stays as it is |
| Code parts | The camera leaves room for the longest code of the part | Otherwise the model would move with every step |
| Code parts | The sentences are written once, without words that belong to one language | One short text can be true in ten languages if it says what happens and not how it’s written |

## Known issues

- Not remade in Blender: the delivery truck, warehouse, filing cabinet, robot and clipboard in the lessons, and most objects under Explore. They are still simple shapes.

- The folder `build/` and one section of `README.md` belong to other unfinished work. They stay out of these commits.
- ESLint 9 no longer gets updates. Version 10 would need a download.
- Tested in Chromium, and in Safari on simulated iPhones (iOS 18.6, 26.2 and 26.5), not on a real phone and not in Firefox. Firefox words its error messages differently, and trying it needs a download. Going by the features the code uses, it should work from about Safari 15.4, but nobody has seen it in a version before 18.6.
- Once, on GitHub’s slowest Mac, Safari stopped answering while a tour of all screens opened “Write” in lesson 3. No error, and no reload. The same step 90 times after that, on two kinds of Macs, went without a long pause, so the cause isn’t known.
- Also once, on a simulated iPhone 16, the first tap on “Next” in lesson 1 arrived without a click. 24 first taps on fresh pages after that all worked. If somebody reports either on a real phone, start there.
- The listings in Java, Kotlin, C#, Go, PHP, Ruby and Rust are checked for syntax, not compiled.
- The tiny database in lesson 11 understands `CREATE INDEX` and the one question of the lesson, nothing else.
- In the builder on a phone, the objects are small (about 30 px), because the whole floor has to fit in half a screen. Pinching zooms in, also with a finger on a part or a name.

## Evidence

- Baseline: `lessons`, `languages` and `smoke` tests all pass on commit cd16ef7.
- Phase 1: 7 test files pass. Review found real problems (a learner’s error text ran as HTML, verdicts could belong to an older line…), all fixed or decided.
- Phase 2: build, lint and all 7 test files pass on commit 7ed5388. `write` tries 61 right and 130 wrong lines. Review found 23 problems, all fixed.
- Phase 3: build, lint and all 9 test files pass. `build` checks 45 designs against what their parts should do, and 14 right and 22 wrong solutions of the challenges. Review tried about 100,000 random designs without a crash and found 25 problems: two ways to lose work, wrong shares behind a load balancer, silent failures, reasons that weren’t true. All fixed, each with a test.
- Phase 3, the 5 weakest things, all fixed: the next challenge was below the fold; new parts landed on top of others; nothing said how to use a spare server; the verdict could depend on what you broke before; the test wiped a name you were typing.
- Phase 4: build, lint and all 11 test files pass. `waits` compares single requests with the flow in 45 models (average within 6%, answered within 4 points), with queueing theory at four loads, and every percentile with plain counting. In the example the average is about 100 ms while p99 is about 2.1 s.
- Phase 4, the 5 weakest things, all fixed: the average came from another calculation than the percentiles; the window wasn’t 3 seconds when requests failed; the box needed two taps after Close on a phone; “See an example” lost your place in the lesson; the numbers and the chart’s scale jumped around. The review’s smaller points are fixed too (a tap on a bar, arrow keys, text that wasn’t exact, an empty chart with reduced motion). Twice as many requests now cost about 0.2 ms per step.
- Phase 5: build, lint and all 13 test files pass. `polish` goes through all lesson parts, Build and a system on six screens (360, 390, 768 and 1440 px wide, a phone on its side, and 200% zoom) and checks 44 px, contrast, text size and that nothing is covered or cut off. `reach` does 292 taps, 296 stops with Tab and 93 presses of Enter. Both fail on the page as it was before the fixes.
- Phase 5, speed: 60 frames a second on desktop and phone sizes, also with the processor slowed down four times (95% of the frames within 16.8 ms). On a slow phone line (1.6 Mbit/s) the first text is there after 0.3 s and the model after 3.6 s; it was 2.8 s before the six new objects. The page is 1,004 KB, 447 KB when compressed.
- Phase 5, review by a fresh pair of eyes: 11 problems, all fixed. The worst were taps that picked the wrong part, keyboard focus that got lost after every click, tasks that couldn’t be finished with their own button, and holes in the conveyor belt and the vending machine.
- Phase 5, the 5 weakest things, all fixed: taps where names are crowded; everything under 450 px high; the focus after a click; titles, the key sentence and the parts of Build were too small or missing on phones; the main button floated somewhere else in the Code part.
- Final pass, round 1: read every word in the 12 lessons, the 5 challenges, the 8 systems and the 7 inside views, and used every button on the way. Found and fixed: undo buttons that stayed, goals of lesson 9 that got lost, two units for traffic, and a wrong number (a failed call is tried up to 3 times in total). `reach` now also undoes 11 tasks, and checks that lesson 9 remembers your shop.
- Final pass, round 2: a tester who hadn’t seen any of this went through all 12 lessons, 5 challenges, 8 systems and 7 inside views, and found 15 problems, 8 of them significant. All 15 are fixed: Learn forgot your place; a part said “Overloaded” or “Healthy” when it wasn’t; names on the wrong object on short phones; a wrong percentage and an untrue text in the chat system; experiments at leftover traffic and a Reset that didn’t; two verdicts in Write that were too kind or explained the wrong mistake; praise for things you didn’t do; and smaller ones (letters, broken index and replicas, the crash texts, an outdated hint, a hidden “Solved” box, unexplained words, damaged storage).
- New tests for it: `places` (coming back, Back and Forward, Reset, 14 kinds of damaged storage) and `truth` (99 states of the lessons and 38 of the systems: every part’s line matches its numbers; “Answered” agrees with single requests within 3 points in 81 situations). On the page from before these fixes they find the tester’s cases again. `fit` got a fifth screen and checks that every name sits by its own object.
- While testing the tests: `fit` passed on a page where the app didn’t start. Opening a page now fails if the app isn’t running.
- Final pass, round 3: another fresh tester, mostly in TypeScript, Kotlin, C# and Rust, in dark theme, on a phone, with the keyboard only, and with about 330 lines typed into Write. No crash and no wrong code step. 12 findings, 2 of them significant: lesson 4 accepted a note that browsers ignore, and lesson 6 gave an untrue reason for `order.id`. All 12 are fixed. The answers list has 33 new lines, and 29 of them fail on the version before these fixes.
- Final pass, round 4: another fresh tester, on what was still unchecked: every lesson on a phone, five more languages, the big systems’ texts against the model, 114 odd answers in Write, and Build with fingers. 15 findings, 6 of them significant, all fixed: an undo button crashed when a switch had taken its part away; “Run again” undid the switch it told you to flip; retries made “Answered” drop to 46% while 80% was answered; the dashed line in Build never left; pinching moved parts; and two texts promised what autoscaling didn’t do.
- New tests for it: `fingers` in `reach` (9 of its checks fail on the version before), what the texts of the experiments claim in `truth`, the undo buttons after a switch, double clicks in Explore, and whether every value beside a code step has the name it has in that language. All 15 test files pass.
- Found by the tests in the same round: on a phone, the keyboard focus was nowhere for half a second while the camera flew into a part. Fixed.
- Final pass, round 5: another fresh tester: fingers in every mode, experiments with switches flipped by hand, every task from odd starts, the server models, lesson 9 and the challenges solved in unusual ways, 6,500 random designs. 8 findings, 2 of them significant, all fixed: a task’s button could do nothing after you had tried other things first, and the circuit breaker ignored a broken provider.
- New tests for it: `odd` in `reach` starts every task from 396 odd situations (the version before fails 91 of them, 19 of those in lesson 9, which the tester hadn’t seen), the breaker, jobs that wait, and advice after a failed test in `truth`. All 15 test files pass.
- Final pass, round 6: another fresh tester: about 340 lines in Write, saved systems, two tabs, blocked storage, every part of every system broken once, code steps in five languages, all twelve lessons on a phone and on a desktop. 7 findings, 2 of them significant, all fixed: a double click on Delete removed a saved system for good, and in lessons 6 and 9 a broken email service lost the jobs that the queue should keep.
- New tests for it: two presses in 90, 200, 300 and 450 ms, clicking on and on, and holding Enter never delete or replace a system; jobs wait and go out after the repair in lessons 6 and 9, Build, the video system and Kubernetes; 17 new answers in Write, and the whole function pasted in every lesson. The version before fails 13 of these checks. All 15 test files pass.
- Final pass, round 7: another fresh tester: about 270 lines in Write, all five challenges by tapping, the keyboard alone, every experiment, a page zoomed to 200%, reduced motion. 9 findings, 3 of them significant, all fixed: advice in challenge 5 that led nowhere, a + button that disproved two experiments, and a page that slid sideways with reduced motion on a phone on its side.
- New tests for it: 37 working designs with one connection left out, where the advice has to name that connection; 64 moments where the page has to stay in place; + pressed on every part during three experiments; two broken parts behind one queue; a page zoomed to 200%. The version before fails 21 of these checks. One of them was new: + also cured the “Celebrity hot key”. All 18 TypeScript listings pass a type check with the real Express types. All 15 test files pass.
- Final pass, round 8: another fresh tester: the challenges with only the app’s own advice, every experiment and inside view, reduced motion on four screens, about 240 lines in Write. 6 findings, 3 of them significant, all fixed: money advice that led in a circle in challenge 3, advice that overlooked a cache or queue that only one of two servers uses, and with reduced motion, breaking a part by hand that changed nothing.
- New test `advice`: a learner who knows nothing and does only what “What could help?” says solves every challenge, from the start and from 200 half-finished designs (750 in a longer run). The version before gets stuck in 10 of those. And 300 random systems, whole and with each part broken (1,500 in a longer run), where everything the app says about them has to be true. It found three more untrue lines, about spares and parts that aren’t there.
- A test of challenge 4 never broke the email service, because it had another name there. It does now, and passes. Two test files also pass in the installed Chrome and Edge. All 16 test files pass.
- Final pass, round 9: another fresh tester: every part and task of all lessons by hand and by tapping, about 425 lines in Write, all five challenges with only the app’s advice, every system, zoom, dark and high-contrast themes, speed. 6 findings, 1 of them significant (high-contrast themes), all fixed. I found two more myself: a button that did nothing (next line), and a grey floor after a phone’s browser had dropped the memory of the 3D picture.
- Names on small stages, measured for 47 screens at 8 sizes: more than 14 px from their object 101 times before and 38 times now, most of those on a 320 px screen; by the wrong object 107 and 38 times. `fit` now also checks that no name hides another object. `polish` has a high-contrast part and a part for the 3D memory. All of these fail on the version before.
- New test `random`: presses random things on 17 screens, like an impatient learner. It found what nobody had: “See an example” under the waiting times did nothing in Explore. Fixed, with its own test. About 4,000 more presses in 13 runs: no errors. A second script pressed every button on 17 screens once: each one does something.
- All listings in all ten languages read again, line by line: nothing to fix.
- The “page crashed” that showed up in a few test runs is explained: it’s what the test browser reports when a time limit stops it. Stopping two tests on purpose gives the same message.
- Final pass, round 10: another fresh tester: all twelve lessons by tapping on a phone, about 560 lines in Write, 41 designs in Build, every part under Explore broken once, nine languages, 29 addresses. 13 findings, 3 of them significant (lesson 7 against its own code, a load balancer without backends that “answered” 100%, three wrong lines that Write accepted), all fixed. Every new check fails on the version before.
- After that, every part of every lesson was broken in every step and compared with the code on the screen (`truth` now does this for the parts where the code decides), and about 100 odd lines were run to read what Write says. That gave three more fixes: lesson 6’s queue, the reason for an empty `db.find()`, and `reviews = []`, a name that isn’t in the code.
- Names, measured: after a tap on a phone, a name stood by the wrong object 28 times in 82 taps before, and once now. While turning the view, names came and went within 17 ms before, and after 0.9 s at the least now. At rest nothing changed (47 screens, 8 sizes).
- Full suite after round 10: all 17 test files passed.
- Final pass, round 11: two fresh testers, one for Learn (every part of every lesson broken in every setting, about 550 new lines in Write, the course by tapping on two phones) and one for Build and Explore (all five challenges on five screens, 22 odd designs, 6,000 random designs in the model, every experiment followed for 30 to 60 s, about 1,960 random states). 5 significant findings: Write accepted an order that is saved twice, and a timeout given as text; copies that never ran out; a replica with data from a dead database; an empty cache that filled itself. About 19 smaller ones. All fixed, with checks in `write`, `truth`, `build`, `build-screen` and `reach`.
- The whole course with only the keyboard: every task and every part of all twelve lessons can be reached and finished, and the focus is never lost.
- Full suite after round 11: 16 of 17 files passed at once; `write-screen` failed because new entries in `answers.mjs` had moved the one it types. Put back in order, it passes. After the fix in lesson 9, `lessons`, `truth` and `write-screen` ran again and pass.
- Final pass, round 12: two fresh testers. Learn and Write: about 1,180 new lines, every task read after 3, 15 and 75 s, every part broken and repaired, 97 code steps in ten languages, 480 presses in random order. Build and Explore: all five challenges (number 5 with only the keyboard), 99 kinds of connections, 140 random states, 30 experiments for 60 s, 88 screens. 8 significant findings: two tabs erased each other’s lesson progress; a tap in the moment a test ends lost the result; a replica answered for customers it didn’t know; the broken counters of lesson 12; emails for orders that weren’t saved; Write accepted copies that weren’t the product, gave a wrong reason for a line with `return`, and left the model red after a right answer. 14 smaller ones. All fixed. The new checks in `write`, `build`, `build-screen`, `places`, `truth` and `reach` fail on the version before and pass now.
- Floor names under part names, in six systems on four screens: 12 before, 0 now.
- Full suite after round 12: all 17 files pass.
- Final pass, round 13: two fresh testers and I. Learn and Write: 652 new lines (194 right, 458 wrong) without one wrong verdict, more than 60 states of lessons 6, 9, 10 and 12 with a part broken at four amounts of traffic, all 36 tasks by hand on a dark desktop, phone and tablet. Build and Explore: 400 designs in 2,400 states against a list of rules, 1,500 running systems that follow the advice, all challenges by mouse and one by touch, every experiment, inside view and server language in numbers beside its text, 157 damaged saves, dark pictures on five screens. Both testers were cut off by a technical fault before they finished; I did the rest of their lists myself. 1 significant finding: with one of two databases broken, the cache kept all its copies, so “Answered” said 93% where 75% was true. Smaller ones: one untrue reason and five that didn’t help in Write, and a message that stayed too long. All fixed.
- New test `rules`: Build’s rules written a second time, in another way, compared with the app in random systems whose parts break and get repaired for minutes. The version before fails at least 5 of the first 40 systems (the test stops at five). It found one more: a CDN that filled itself from a load balancer without servers. After that, 3,450 states without a difference.
- Full suite after round 13: build, lint and all 18 test files pass.
- Last pass, after the last fix: every part of all twelve lessons on a desktop and on a phone, tasks done with their own buttons, no page errors, and all 116 pictures looked at. Nothing significant. This last pass was done with scripts and by eye, not by another fresh tester.
- Picture first: `story` compares all 74 sentences of the stories with the model, goes back and reloads in the middle of each, and looks at 361 pictures on six screens. The model gets 79 to 84% of the screen, and 74% on the smallest phone (360 × 640). It found names under the faces, an end card that was too tall, and a number of servers that was wrong after going back; all fixed.
- Picture first, saved work: progress saved by the version that was online opens in the right place in the new one (nine cases: lesson, code step, finished task, typed line, own system).
- Full suite for the picture-first screen: 16 of 19 files passed at once. `reach`, `story` and `waits-screen` failed on the tests themselves (two looked for controls that a story doesn’t have, one didn’t wait for the last pictures of the menu). After correcting those tests they pass on the same page.
- The live site by touch, at the sizes that are left between the bars of a phone’s browser (six sizes, all twelve stories, a processor four times slower): nothing stuck, no errors, about 60 frames a second, memory steady at 6 to 8 MB. But the model got only 67 to 78% of the screen, and on the smallest phone everything stood in a small row. Now it gets 78 to 83%, from top to bottom, and no part ends up behind the faces or the clock. `story` checks two of these sizes from now on.
- Full suite after that: 18 of 19 files passed at once. `build-screen` failed on two clicks that came too slowly while the computer was busy; on its own it passes.
- Safari on simulated iPhones (GitHub’s Macs, the branch `iphone-test`): all twelve stories, Explore, Build, code, writing a line, the menu, and coming back from another app. The model gets 79 to 83% of the screen, at 59 frames a second on a fast Mac. A robot finger (Apple’s own test tool) tapped through lessons 1 and 9, turned and pinched the model, typed a line and turned the phone on its side. Twelve fast double taps on each of two systems, iOS 18.6 and 26.5: none zooms the page.
- What only Safari showed, and is fixed: a fast double tap zoomed the page (`touch-action` belongs on every element, and the model takes its own touches), a long press selected text, and on its side the model was about half the size it could be, because the room beside the camera notch was kept free twice.
- `story` has a new screen for that, `low` (734 × 310: an iPhone on its side, between the bars of Safari). Names may now also sit below their object.
- Full suite on the version for phones: all 19 test files passed at once.
- The code parts, share of the screen for the model on a phone (393 × 659), before and after: Code 46 and 81%, Change 37 and 81%, Write 32 and 64%, Recap 46 and 74%. On a desktop (1440 × 900): 64 and 79%, 59 and 78%, 59 and 67%, 64 and 74%.
- New test `simple`: 70 sentences compared with the model, every task finished with what is on its card, about 560 pictures on nine screens, the line of code of every step in ten languages, Back, reload, Details, the keyboard and taps. Dark colours and a high-contrast theme looked at by eye.
- It also found an old mistake: in lesson 5, the line that Write shows as “In the lesson, the line was” missed its closing bracket. Fixed.
- Full suite for the code parts: 18 of 20 test files passed at once. The other two failed on a check of their own: `build-screen` didn’t expect the new name “Lesson 9: Recap” on the menu button, and `simple` asked for 66% where one recap leaves 65.6%. After correcting those checks, both pass on the same page. Then 579 random presses in the new parts: no errors.
- Looked at once more in a real browser, with the real font, which is wider than the one the tests use: the language button was cut off, and on a phone on its side the names covered the model. Fixed: the button takes the room between its neighbours, the code stands on one row there, names are smaller and stay inside the picture. `FONT=1` runs a test with the real font.
- One picture showed “Four can do it” over three servers. While the camera moves the model stands still, but the time until a task counts as done went on, so on a slow device a task could be done too early. Now only the time in which the model runs counts. The new check for it fails on the version before.
- After these fixes: 19 of 20 test files passed in one go. In `simple`, the last task of lesson 7 took longer than the 3.4 seconds the test allowed, on a busy computer (0.6 s when measured alone). The test now tries a second time with more patience, and passes on the same page: 822 cards, 70 sentences true in the model.
- Before going online: progress saved by the version that was online opens in the right place in the new one (code step, finished task, typed line, recap, own shop, story).
