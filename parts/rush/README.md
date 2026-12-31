# System architecture lab

**[Try it in your browser](https://mightyljay.github.io/system-architecture-lab/)**, on a computer or a phone. No sign-in.

![Lesson 1: a crowd sends more letters than the server, drawn as a cook, can answer. At the top, four of ten faces are sad](docs/screenshots/story-desktop.png)

Learn system architecture by playing with a 3D model instead of watching videos. The model fills the screen, with one short sentence and one button under it. Every component is drawn as an everyday object that works the same way: the load balancer is a toll plaza, the cache is a fridge, the queue is a conveyor belt that fills up with parcels.

## Learn

Twelve lessons for beginners. The first nine grow one online shop from a single server into a system that survives a rush. Each lesson has five short parts:

1. **Story:** see the idea happen in the model, one sentence at a time. You press the button that breaks the shop, and the one that saves it.
2. **Code:** follow one request through a few lines of code, one line at a time.
3. **Change it:** edit the code and watch the model react.
4. **Write:** type the one line that is missing. It really runs, in a sandbox, and any line that does the job is right. The model shows what your line does to the shop.
5. **Recap:** the idea, what it costs, and the new words.

![Lesson 3: a letter waits at the cache, drawn as a fridge, while the matching line of Python is highlighted](docs/screenshots/lesson-code.png)

The lessons cover one server, load balancing, caching, CDNs, read replicas, queues, timeouts and sharding, and then you put the whole shop together. Three more go further: logins and sessions, database indexes, and rate limiting.

### Pick your language

Read the code in JavaScript, TypeScript, Python, Java, Kotlin, C#, Go, PHP, Ruby or Rust. The ideas stay the same, but how a server works inside does not, so every language has its own model. Run the same three tests in two languages and compare: a slow service, a heavy calculation and a crash.

![Inside a Python server: one front desk shares visitors out between four cooks, and one of them is stuck on a calculation](docs/screenshots/server-python.png)

## Build your own

![A system on the building floor, with a failed test that names the part that broke and says why](docs/screenshots/build-desktop.png)

An empty floor and a box of parts. Place them, connect them, send traffic, break something, and read what goes wrong and why. Five challenges go from a first shop to a system where any part may break. Every verdict comes from the simulation, so any design that works passes.

## Explore

![A web app drawn as clay toys on a plain table: a vending machine for the CDN, a toll plaza for the load balancer, a cook for the app servers and a vault for the database](docs/screenshots/web-desktop.png)

Bigger systems: a web app, a sharded backend, Netflix-style streaming, WhatsApp-style chat, Uber-style ride hailing, and microservices on Kubernetes.

- Tap a component to see what it works like and what it does. The rest of the model fades back while you read.
- Look inside a component: tap it and press “Look inside”, or double-click it.
- Run an experiment that breaks something. Ten faces show how many visitors still get an answer.
- Press “Details” for everything else: the numbers over time, how it works, the hard words in plain sentences, and controls for a traffic spike, a daily cycle and autoscaling.

### The slowest visitors

Next to the average, you see how long the slowest visitors wait: p95 and p99, measured from 3,000 single simulated requests a second. “When the average lies” is a system with a fine average and a terrible p99, and three things to try.

![A hundred visitors in a line: 98 are answered at once, and two wait about two seconds](docs/screenshots/waits.png)

## Use it

Open the [live page](https://mightyljay.github.io/system-architecture-lab/), or download this folder and open `index.html` in a browser. It needs internet access for Three.js and the font.

## Develop

The source is in `src/`, split into styles, content and app code. A small script joins it into one page that works with a double-click. The simulation, the charts and the interface are plain JavaScript; Three.js draws the 3D. Ten of the objects are modelled in Blender, by the scripts in `models/`.

```bash
npm install
npx playwright install chromium
npm run build     # joins src/ into the single index.html
npm run lint
npm test          # checks everything in a headless browser, in about 9 minutes
npm run serve     # http://localhost:5173
```
