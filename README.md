# System architecture lab

![Lesson 3: a letter waits at the cache, drawn as a fridge, while the matching line of Python is highlighted](docs/screenshots/lesson-code.png)

Learn system architecture by playing with a 3D model instead of watching videos. Every component is drawn as an everyday object that works the same way: the load balancer is a toll plaza, the cache is a fridge, the queue is a conveyor belt that fills up with parcels.

## Learn

Nine lessons for beginners grow one online shop from a single server into a system that survives a rush. Each lesson has four short parts:

1. **Problem:** push the model until something breaks.
2. **Code:** follow one request through a few lines of code, one line at a time.
3. **Change it:** edit the code and watch the model react.
4. **Recap:** the idea, what it costs, and the new words.

The lessons cover one server, load balancing, caching, CDNs, read replicas, queues, timeouts and sharding. In the last one you build the whole shop yourself.

### Pick your language

Read the code in JavaScript, TypeScript, Python, Java, Kotlin, C#, Go, PHP, Ruby or Rust. The ideas stay the same, but how a server works inside does not, so every language has its own model. Run the same three tests in two languages and compare: a slow service, a heavy calculation and a crash.

![Inside a Python server: one front desk shares visitors out between four cooks, and one of them is stuck on a calculation](docs/screenshots/server-python.png)

## Explore

![A web app drawn as clay toys on a plain table: a vending machine for the CDN, a toll plaza for the load balancer, a cook for the app servers and a vault for the database](docs/screenshots/web-desktop.png)

Bigger systems: a web app, a sharded backend, Netflix-style streaming, WhatsApp-style chat, Uber-style ride hailing, and microservices on Kubernetes.

- Tap a component to see what it works like and what it does. The rest of the model fades back while you read.
- Double-tap a component to look inside it.
- Run an experiment that breaks something, and watch latency, errors and queues react over time.
- Open Controls to spike the traffic, run a daily cycle or turn on autoscaling.

The screen stays quiet until something happens: a number appears next to a component only when it gets busy or breaks.

## Use it

Open `index.html` in a browser. It needs internet access for Three.js and the font.

## Develop

```bash
npm install
npx playwright install chromium
npm test          # headless check of every lesson, language, system, experiment and zoom level
npm run serve     # http://localhost:5173
```
