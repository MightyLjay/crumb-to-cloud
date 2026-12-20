# System architecture lab

![Lesson 2: a letter waits at the load balancer, drawn as a toll plaza, while the matching line of JavaScript is highlighted](docs/screenshots/lesson-code.png)

Learn system architecture by playing with a 3D model instead of watching videos. Every component is drawn as an everyday object that works the same way: the load balancer is a toll plaza, the cache is a fridge, the queue is a conveyor belt that fills up with parcels.

## Learn

Nine lessons for beginners grow one online shop from a single server into a system that survives a rush. Each lesson has four short parts:

1. **Problem:** push the model until something breaks.
2. **Code:** follow one request through a few lines of JavaScript, one line at a time.
3. **Change it:** edit the code and watch the model react.
4. **Recap:** the idea, what it costs, and the new words.

The lessons cover one server, load balancing, caching, CDNs, read replicas, queues, timeouts and sharding. In the last one you build the whole shop yourself.

## Explore

![A web app drawn as a small model town: a vending machine for the CDN, a toll plaza for the load balancer, cooks for the app servers and a vault for the database](docs/screenshots/web-desktop.png)

Six bigger systems: a web app, a sharded backend, Netflix-style streaming, WhatsApp-style chat, Uber-style ride hailing, and microservices on Kubernetes.

- Tap a component to see what it works like, what it does, why it's there and what it trades off.
- Double-tap a component marked › to zoom inside it.
- Push traffic, spike it, run a daily cycle, and turn on autoscaling.
- Crash instances or fail components, then watch latency, errors and queues react over time.

## Use it

Open `index.html` in a browser. It needs internet access for Three.js and the font.

## Develop

```bash
npm install
npx playwright install chromium
npm test          # headless check of every lesson, system, experiment and zoom level
npm run serve     # http://localhost:5173
```
