# System architecture lab

An interactive 3D lab for learning system architecture. Explore six systems: a web app, a sharded backend, Netflix-style streaming, WhatsApp-style chat, Uber-style ride hailing, and microservices on Kubernetes.

- Tap a component to learn what it does, why it's there and what it trades off.
- Double-tap a component marked › to zoom inside it.
- Push traffic, spike it, run a daily cycle, and turn on autoscaling.
- Crash instances or fail components, then watch latency, errors and queues react over time.

## Use it

Open `index.html` in a browser. It needs internet access for Three.js and the font.

## Develop

```bash
npm install
npx playwright install chromium
npm test          # headless check of every system, experiment and zoom level
npm run serve     # http://localhost:5173
```
