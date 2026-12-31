// The 3D models. One WebGL renderer draws every model and copies the picture
// into that model's own 2D canvas, so the page never runs out of WebGL contexts.
{
const T = window.THREE, $ = id => document.getElementById(id);
const INK = 0x17141c, WHITE = 0xffffff, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { web: 0xff9fbe, html: 0xe44d26, css: 0x663399, js: 0xf7df1e, ts: 0x3178c6, server: 0x4a515e, sql: 0x00758f, ship: 0x61dafb };
let R = null;
try { if (T) { R = new T.WebGLRenderer({ antialias: true, alpha: true }); R.setClearColor(0, 0); } } catch { R = null; }

/* ---------- drawing kit: white solids with ink outlines ---------- */
const mat = (c, o = 1) => new T.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 });
const hullM = R && new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
const lineM = R && new T.LineBasicMaterial({ color: INK });
const solid = (g, c, { o = 1, size, line = true } = {}) => {
  const m = new T.Mesh(g, mat(c, o));
  if (line) m.add(new T.LineSegments(new T.EdgesGeometry(g, 30), lineM));
  if (o === 1 && size) { const h = new T.Mesh(g, hullM); h.scale.set(...size.map(v => 1 + .07 / v)); h.raycast = () => {}; m.add(h); }
  return m;
};
const box = (w, h, d, c, opt = {}) => solid(new T.BoxGeometry(w, h, d), c, { size: [w, h, d], ...opt });
const cyl = (r, h, c, opt = {}) => solid(new T.CylinderGeometry(r, r, h, 40), c, { size: [r * 2, h, r * 2], ...opt });
const round = (w, h, d, r, c) => {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -d / 2);
  return solid(g, c, { size: [w, h, d] });
};
const at = (m, x, y, z = 0) => { m.position.set(x, y, z); return m; };
const plane = (cv, w, h) => {
  const t = new T.CanvasTexture(cv); t.anisotropy = 8; t.minFilter = T.LinearFilter; t.generateMipmaps = false;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.raycast = () => {}; m.renderOrder = 2; return m;
};
// text(): a label h units tall. maxW shrinks it to fit.
const text = (str, h = .5, { color = '#17141c', font = 'mono', maxW } = {}) => {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), px = 72;
  const f = `700 ${px}px ${font === 'mono' ? '"JetBrains Mono",Consolas,monospace' : 'Gabarito,"Trebuchet MS",sans-serif'}`;
  x.font = f; cv.width = Math.ceil(x.measureText(str).width) + 16; cv.height = px * 1.4;
  x.font = f; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(str, 8, cv.height / 2 + 3);
  let w = h * cv.width / cv.height * 1.4, k = maxW && w > maxW ? maxW / w : 1;
  return plane(cv, w * k, h * 1.4 * k);
};
const wipe = g => { while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== hullM && o.material !== lineM) { o.material.map?.dispose(); o.material.dispose(); } }); } };

/* ---------- stage: canvas, camera, turning, tapping ---------- */
const stages = []; let lost = false, raf = 0, last = 0, bufW = 0, bufH = 0;
const kick = () => { raf ||= requestAnimationFrame(tick); };
// Phones drop the 3D memory of a page left in the background. Keep the last picture, and draw again once it is back.
R?.domElement.addEventListener('webglcontextlost', () => { lost = true; });
R?.domElement.addEventListener('webglcontextrestored', () => { lost = false; stages.forEach(s => s.redraw()); });
function tick(now) {
  raf = 0; const dt = last ? Math.min(.4, (now - last) / 1000) : .016; last = now; let more = false;
  for (const s of stages) {
    if (!s.vis) continue;
    const moving = s.step(dt);
    if (moving || s.dirty) { s.dirty = false; s.draw(); }
    more ||= moving;
  }
  if (more) kick(); else last = 0;
}
function stage(id, { fit, yaw = -.5, pitch = -.5, shift = 0, turn }) {
  const c = $(id);
  if (!R) { const d = document.createElement('p'); d.className = 'no3d'; d.textContent = (T ? 'This 3D model needs WebGL, which is off or blocked in this browser.' : 'This 3D model could not be downloaded. Check your connection and reload the page.') + ' The text and diagrams still cover the lesson.'; c.replaceWith(d); return null; }
  const x = c.getContext('2d'), scene = new T.Scene(), root = new T.Group(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200);
  cam.position.z = 90; scene.add(root, new T.AmbientLight(WHITE, .72));
  const sun = new T.DirectionalLight(WHITE, .34); sun.position.set(-3, 6, 8); scene.add(sun);
  const s = { c, root, scene, vis: false, dirty: true, movers: new Set(), yaw, pitch, tick: null, onpick: null };
  s.redraw = () => { s.dirty = true; kick(); };
  s.aim = () => { if (turn) turn(s.yaw, s.pitch); else root.rotation.set(s.pitch, s.yaw, 0); s.redraw(); };
  s.size = () => { const w = c.clientWidth, h = c.clientHeight, [fw, fh] = fit(w, h), u = Math.min(w / fw, h / fh); s.vw = w / u; s.vh = h / u; Object.assign(cam, { left: -s.vw / 2, right: s.vw / 2, top: s.vh / 2 + shift, bottom: -s.vh / 2 + shift }); cam.updateProjectionMatrix(); s.onsize?.(w, h); };
  // go(): glide an object to a new place. sc is its target size.
  s.go = (o, px, py, pz, sc) => { o.to = new T.Vector3(px, py, pz); if (sc !== undefined) o.sc = sc; s.movers.add(o); if (calm) { o.position.copy(o.to); if (o.sc !== undefined) { o.scale.setScalar(Math.max(o.sc, .0001)); o.visible = o.sc > .02; } s.movers.delete(o); } s.redraw(); };
  s.step = dt => {
    const k = 1 - Math.exp(-dt * 7);
    for (const o of s.movers) {
      o.position.lerp(o.to, k); let near = o.position.distanceTo(o.to) < .01;
      if (o.sc !== undefined) { const n = o.scale.x + (o.sc - o.scale.x) * k; o.scale.setScalar(Math.max(n, .0001)); near &&= Math.abs(n - o.sc) < .01; o.visible = n > .02; }
      if (near) { o.position.copy(o.to); s.movers.delete(o); }
    }
    return (s.tick?.(dt) || false) || s.movers.size > 0;
  };
  s.draw = () => {
    if (lost) return;
    const d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h) return;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    if (w > bufW || h > bufH) { bufW = Math.max(w, bufW); bufH = Math.max(h, bufH); R.setPixelRatio(1); R.setSize(bufW, bufH, false); }
    R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.clear(); R.render(scene, cam);
    x.clearRect(0, 0, w, h); x.drawImage(R.domElement, 0, bufH - h, w, h, 0, 0, w, h); s.over?.(x, d);
  };
  let p = null;
  c.addEventListener('pointerdown', e => { p = { x: e.clientX, y: e.clientY, d: 0 }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.d += Math.abs(dx) + Math.abs(dy); p.x = e.clientX; p.y = e.clientY; s.yaw += dx * .009; s.pitch = Math.max(-1.45, Math.min(1.45, s.pitch + dy * .009)); s.aim(); });
  c.addEventListener('pointerup', e => {
    if (p && p.d < 6 && s.onpick) {
      const b = c.getBoundingClientRect(), ray = new T.Raycaster();
      ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
      let o = ray.intersectObjects(scene.children, true).find(i => i.object.isMesh)?.object; while (o && !o.userData.k) o = o.parent; if (o) s.onpick(o.userData.k);
    }
    p = null;
  });
  c.addEventListener('pointercancel', () => p = null);
  c.addEventListener('keydown', e => { const a = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (!a) return; e.preventDefault(); s.yaw += a[0]; s.pitch = Math.max(-1.45, Math.min(1.45, s.pitch + a[1])); s.aim(); });
  const look = new IntersectionObserver(es => { s.vis = es.at(-1).isIntersecting; if (s.vis) s.redraw(); }, { root: document, rootMargin: '120px' }); look.observe(c);
  const grow = new ResizeObserver(() => { s.size(); s.redraw(); }); grow.observe(c);
  stages.push(s); return s;
}

/* ---------- a loaf of bread, painted for the CSS layer ---------- */
const loaf = () => {
  const cv = document.createElement('canvas'); cv.width = 520; cv.height = 560; const x = cv.getContext('2d');
  x.fillStyle = '#ffd9a0'; x.fillRect(0, 0, 520, 560); x.fillStyle = '#e9a24f'; x.fillRect(0, 400, 520, 160);
  x.fillStyle = '#7a3d12'; x.beginPath(); x.ellipse(260, 420, 215, 34, 0, 0, 7); x.fill();
  const g = x.createLinearGradient(0, 160, 0, 430); g.addColorStop(0, '#d9822b'); g.addColorStop(1, '#a3541a'); x.fillStyle = g;
  x.beginPath(); x.moveTo(50, 380); x.bezierCurveTo(30, 130, 490, 130, 470, 380); x.bezierCurveTo(465, 440, 55, 440, 50, 380); x.fill();
  x.strokeStyle = '#ffe3b5'; x.lineWidth = 20; x.lineCap = 'round';
  for (const i of [0, 1, 2]) { x.beginPath(); x.moveTo(140 + i * 100, 320); x.quadraticCurveTo(160 + i * 100, 240, 215 + i * 90, 215); x.stroke(); }
  return cv;
};

/* ================= hero: the page pulled apart ================= */
const PARTS = [['header', 0, 2, 6, .72], ['img', -1.7, -.12, 2.5, 2.9], ['h1', 1.45, .95, 3, .72], ['p', 1.45, .02, 3, .8], ['button', .95, -1.08, 2, .72], ['footer', 0, -2.1, 6, .46]];
function hero() {
  const inner = [], outer = [];
  const s = stage('m-hero', { fit: (w, h) => w > 560 ? [w / h > 2 ? 22.5 : 20.5, 6 * h / (h - 96)] : [11.6, 17.4], yaw: .42, pitch: -.62, shift: .25, turn: (y, p) => { inner.forEach(g => g.rotation.set(p, y, 0)); } });
  if (!s) return; s.shift = 0;
  for (let i = 0; i < 3; i++) { const o = new T.Group(), g = new T.Group(); o.add(g); s.root.add(o); outer.push(o); inner.push(g); }
  const [H, S, J] = inner;
  H.add(box(6.5, 5.1, .16, WHITE));
  for (const [n, x, y, w, h] of PARTS) { const b = at(box(w, h, .3, WHITE), x, y, .24); b.add(at(text(`<${n}>`, .4, { maxW: w - .2 }), 0, 0, .17)); if (n === 'button') b.userData.k = 'buy'; H.add(b); }
  S.add(box(6.5, 5.1, .08, 0xfff4dc));
  S.add(at(box(6, .72, .1, C.css), 0, 2, .1), at(text('Crumb bakery', .34, { color: '#fff', font: 'head' }), -1.75, 2, .17));
  const pic = plane(loaf(), 2.5, 2.9); S.add(at(box(2.5, 2.9, .1, 0xffd9a0), -1.7, -.12, .1), at(pic, -1.7, -.12, .16));
  S.add(at(text('Sourdough', .66, { font: 'head', maxW: 3 }), 1.45, .95, .08));
  S.add(at(box(2.9, .12, .04, 0x8a7f74, { line: false, size: 0 }), 1.45, .22, .07), at(box(2.1, .12, .04, 0x8a7f74, { line: false, size: 0 }), 1.05, -.12, .07));
  const pill = at(round(2, .72, .16, .35, C.html), .95, -1.08, .14); pill.add(at(text('Add to basket', .27, { color: '#fff', font: 'head' }), 0, 0, .1)); pill.userData.k = 'buy'; S.add(pill);
  S.add(at(box(6, .46, .08, 0xe5d3f5), 0, -2.1, .08));
  // JavaScript: an empty frame, a sensor on the button and a wire up to the counter
  for (const [x, y, w, h] of [[0, 2.5, 6.5, .1], [0, -2.5, 6.5, .1], [-3.2, 0, .1, 5.1], [3.2, 0, .1, 5.1]]) J.add(at(box(w, h, .12, INK, { line: false, size: 0 }), x, y, 0));
  const ring = at(round(2.2, .92, .2, .45, WHITE), .95, -1.08, .1); ring.add(at(text('click', .42), 0, 0, .12)); ring.userData.k = 'buy'; J.add(ring);
  const gear = new T.Group(); gear.add(cyl(.62, .3, C.html)); for (let i = 0; i < 8; i++) { const t = box(.26, .3, .26, C.html), a = i * Math.PI / 4; t.position.set(Math.cos(a) * .72, 0, Math.sin(a) * .72); gear.add(t); } gear.add(cyl(.2, .34, INK, { line: false }));
  gear.rotation.x = Math.PI / 2; const gearBox = at(new T.Group(), -1.5, .35, .15); gearBox.add(gear); J.add(gearBox); J.add(at(text('count + 1', .42), -1.75, -1.25, .1));
  const path = new T.CatmullRomCurve3([[-.15, -1.08], [-.62, -.75], [-.66, .1], [-.5, .35], [.3, .5], [1.7, .7], [2.35, 1.3], [2.4, 1.62]].map(([x, y]) => new T.Vector3(x, y, .12)));
  J.add(new T.Mesh(new T.TubeGeometry(path, 60, .055, 8), new T.MeshBasicMaterial({ color: INK })));
  const dot = new T.Mesh(new T.SphereGeometry(.19, 20, 14), new T.MeshBasicMaterial({ color: C.html })); dot.visible = false; J.add(dot);
  const badge = at(new T.Group(), 2.4, 2, .15); J.add(badge); const disc = cyl(.42, .26, WHITE); disc.rotation.x = Math.PI / 2; badge.add(disc);
  let n = 0, label; const num = () => { if (label) badge.remove(label); label = at(text(String(n), .5, { font: 'head' }), 0, 0, .15); badge.add(label); }; num();
  let run = -1, spin = 0, pull = 1, want = 1;
  const place = () => {
    const wide = s.c.clientWidth > 560;
    outer.forEach((o, i) => { const k = i - 1; o.position.set(wide ? k * s.vw / 3 * pull : 2.3, wide ? -40 * s.vh / s.c.clientHeight : -k * s.vh / 3 * pull, 0); });
    // when closed, the layers stack along the page's own depth
    inner.forEach((g, i) => { const v = new T.Vector3(0, 0, (i - 1) * .75 * (1 - pull)).applyEuler(g.rotation); g.position.copy(v); });
  };
  const aim = s.aim; s.aim = () => { aim(); place(); };
  s.onsize = place;
  s.tick = dt => {
    let busy = false;
    if (Math.abs(want - pull) > .002) { pull += (want - pull) * (calm ? 1 : 1 - Math.exp(-dt * 4)); place(); busy = true; } else if (pull !== want) { pull = want; place(); }
    if (run >= 0) { run += dt / (calm ? .01 : .9); spin += dt * 4; gear.rotation.y = spin; dot.visible = run < 1; dot.position.copy(path.getPoint(Math.min(run, 1))); ring.position.z = .1 - .08 * Math.max(0, 1 - run * 4); busy = true; if (run >= 1) { run = -1; n++; num(); } }
    return busy;
  };
  const buy = () => { if (run < 0) { run = 0; s.redraw(); } };
  s.onpick = k => k === 'buy' && buy(); $('hero-buy').onclick = buy;
  $('hero-pull').addEventListener('input', e => { want = e.target.value / 100; s.redraw(); });
  s.aim();
}

/* ================= HTML: depth is nesting ================= */
const DOM = [['html', -1, 0, 0, 7, 6], ['body', 0, 0, 0, 6.6, 5.6], ['header', 1, 0, 2.02, 6.2, 1.16], ['h1', 2, -1.85, 2.02, 2.1, .76], ['nav', 2, 1.45, 2.02, 2.9, .86], ['a', 4, .78, 2.02, 1.2, .54], ['a', 4, 2.14, 2.02, 1.2, .54],
  ['main', 1, 0, -.68, 6.2, 3.9], ['img', 7, -1.7, -.68, 2.4, 3.3], ['h2', 7, 1.4, .62, 3.1, .72], ['p', 7, 1.4, -.55, 3.1, 1.2], ['button', 7, .9, -1.86, 2.1, .74]];
const SAY = { html: 'the root that holds everything', body: 'everything people can see', header: 'the top strip', h1: 'the main heading', nav: 'a group of links', a: 'a link', main: 'the main content', img: 'a picture', h2: 'a second-level heading', p: 'a paragraph', button: 'something to press' };
function dom() {
  const depth = i => DOM[i][1] < 0 ? 0 : 1 + depth(DOM[i][1]);
  $('dom-tree').innerHTML = DOM.map((d, i) => `<button type="button" data-i="${i}" style="--d:${depth(i)}">${d[0]}</button>`).join('');
  const s = stage('m-dom', { fit: () => [8.8, 8.2], yaw: -.55, pitch: -.72 }), g = [];
  let sel = 11;
  if (s) DOM.forEach(([n, , x, y, w, h], i) => { const b = at(box(w, h, .16, WHITE), x, y, 0); b.userData.k = 'e' + i; b.add(at(text(n, i < 2 ? .3 : .36, { maxW: w - .15 }), i < 2 || n === 'main' || n === 'nav' || n === 'header' ? -w / 2 + .42 : 0, i < 2 ? -h / 2 + (i ? .2 : .14) : n === 'main' ? h / 2 - .22 : 0, .09)); if (n === 'header' || n === 'nav') b.children.at(-1).position.set(n === 'nav' ? -w / 2 + .3 : -w / 2 + .42, h / 2 - .14, .09), b.children.at(-1).scale.setScalar(.7); s.root.add(b); g.push(b); });
  const draw = () => {
    const chain = []; for (let i = sel; i >= 0; i = DOM[i][1]) chain.unshift(DOM[i][0]);
    $('dom-path').innerHTML = `<code>${chain.join(' &gt; ')}</code><br>${chain.at(-1)}: ${SAY[DOM[sel][0]]}, ${Course.some(depth(sel), 'level')} deep`;
    [...$('dom-tree').children].forEach((b, i) => b.setAttribute('aria-pressed', i === sel));
    if (!s) return; const up = $('dom-lift').value / 100;
    g.forEach((b, i) => { b.material.color.set(i === sel ? C.js : WHITE); s.go(b, b.position.x, b.position.y, (depth(i) - 1.4) * (.17 + up * 1.15)); });
  };
  const pick = i => { sel = i; draw(); };
  $('dom-tree').onclick = e => e.target.dataset.i && pick(+e.target.dataset.i);
  $('dom-lift').addEventListener('input', draw);
  if (s) { s.onpick = k => pick(+k.slice(1)); s.aim(); } draw();
}

/* ================= CSS: the box model ================= */
function boxModel() {
  const s = stage('m-box', { fit: () => [10.8, 9.2], yaw: -.45, pitch: -.75 });
  const draw = () => {
    const [p, b, m] = ['pad', 'bor', 'mar'].map(k => { const v = +$('bx-' + k).value; $(`bx-${k}-o`).textContent = v + 'px'; return v; });
    const bb = $('bx-bb').checked, W = 200, Hh = 130, extra = 2 * (p + b), cw = bb ? Math.max(0, W - extra) : W, ch = bb ? Math.max(0, Hh - extra) : Hh, w = cw + extra, h = ch + extra;
    $('bx-say').innerHTML = bb ? `You wrote width: 200px. It is ${w}px wide on screen, and the content shrinks to ${cw}px.` : `You wrote width: 200px. It is 200 + ${2 * p} + ${2 * b} = ${w}px wide on screen.`;
    if (!s) return; wipe(s.root); const u = 1 / 50;
    const ring = (n, v, ww, hh, z0, z1, c, o, ink) => {
      const g = at(box(ww * u, hh * u, z1 - z0, c, { o }), 0, 0, (z0 + z1) / 2 - .7); s.root.add(g);
      if (v >= 9) g.add(at(text(`${n} ${v}`, Math.min(.44, v * u * .72), { color: ink || '#17141c' }), 0, -hh * u / 2 + v * u / 2, (z1 - z0) / 2 + .01));
    };
    if (m) ring('margin', m, w + 2 * m, h + 2 * m, 0, .12, 0xd9c3f2, .55);
    if (b) ring('border', b, w, h, .12, .6, INK, 1, '#fff');
    if (p) ring('padding', p, w - 2 * b, h - 2 * b, .12, 1, C.js, 1);
    if (cw && ch) { const g = at(box(cw * u, ch * u, 1.3, WHITE), 0, 0, .07); g.add(at(text('content', .5, { maxW: cw * u - .1 }), 0, ch * u > 1 ? .26 : 0, .66)); if (ch * u > 1) g.add(at(text(`${cw} × ${ch}`, .4, { maxW: cw * u - .1 }), 0, -.38, .66)); s.root.add(g); }
    s.redraw();
  };
  ['bx-pad', 'bx-bor', 'bx-mar', 'bx-bb'].forEach(i => $(i).addEventListener('input', draw)); s?.aim(); draw();
}

/* ================= JavaScript: the event loop ================= */
function loop() {
  const s = stage('m-loop', { fit: () => [13.6, 9], yaw: -.28, pitch: .34, shift: .3 });
  const AT = { off: [-4.4, 6.5, 0], stack: [-4.4, -2.05, 0], timer: [0, 2.74, 0], queue: [4.4, -2.05, 0], gone: [-4.4, 6.5, 0] };
  // each step: line lit, what we say, printed lines, where blocks a, t, b, c are
  const STEPS = [
    [-1, 'Nothing is running. The stack is where JavaScript keeps the job it is doing now.', 0, 'off', 'off', 'off', 'off'],
    [0, 'Line 1 goes on the stack and runs.', 1, 'stack', 'off', 'off', 'off'],
    [1, 'Line 1 is finished and leaves. Line 2 goes on the stack.', 1, 'gone', 'stack', 'off', 'off'],
    [1, 'setTimeout hands bake to the browser\'s timer and leaves. JavaScript does not wait.', 1, 'gone', 'gone', 'off', 'timer'],
    [2, 'Line 3 runs. The timer has already ended, so bake joins the queue.', 2, 'gone', 'gone', 'stack', 'queue'],
    [-1, 'Line 3 leaves. The stack is empty, so the event loop looks at the queue.', 2, 'gone', 'gone', 'gone', 'queue'],
    [-1, 'The event loop moves bake to the stack, and only now does it run.', 3, 'gone', 'gone', 'gone', 'stack'],
  ], OUT = ['1 open', '2 greet', '3 bread ready'];
  let blocks = [], i = 0;
  if (s) {
    const tray = x => { s.root.add(at(box(3.7, .24, 1.9, WHITE), x, -2.75, 0), at(box(.2, 2.6, 1.9, WHITE), x - 1.85, -1.55, 0), at(box(.2, 2.6, 1.9, WHITE), x + 1.85, -1.55, 0)); };
    tray(-4.4); s.root.add(at(text('stack', .72, { font: 'head' }), -4.4, -3.55, .95));
    s.root.add(at(box(3.9, .24, 1.9, WHITE), 4.4, -2.75, 0)); for (const x of [-1.5, -.5, .5, 1.5]) { const r = cyl(.17, 1.94, C.html); r.rotation.x = Math.PI / 2; s.root.add(at(r, 4.4 + x, -3.05, 0)); }
    s.root.add(at(text('queue', .72, { font: 'head' }), 4.4, -3.85, .95));
    const face = cyl(1.75, .5, WHITE); face.rotation.x = Math.PI / 2; s.root.add(at(face, 0, .55, 0), at(box(.5, 1.9, .5, WHITE), 0, -1.8, -.1), at(box(2.4, .24, 1.7, WHITE), 0, -2.75, 0));
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; s.root.add(at(box(.12, .12, .06, INK, { line: false, size: 0 }), Math.sin(a) * 1.45, .55 + Math.cos(a) * 1.45, .28)); }
    s.hand = new T.Group(); s.hand.add(at(box(.13, 1.15, .08, C.html, { line: false, size: 0 }), 0, .55, 0)); s.root.add(at(s.hand, 0, .55, .34));
    s.root.add(at(text('timer', .72, { font: 'head' }), 0, -3.55, .95));
    blocks = [['log 1', WHITE], ['setTimeout', WHITE], ['log 2', WHITE], ['bake', C.html]].map(([n, c]) => { const b = box(3.1, .95, 1.2, c); b.add(at(text(n, .52, { maxW: 2.9 }), 0, 0, .61)); at(b, ...AT.off); b.scale.setScalar(.0001); b.visible = false; s.root.add(b); return b; });
    let spin = 0; s.tick = dt => { if (i === 3 && !calm && spin < 6.28) { spin += dt * 4; s.hand.rotation.z = -spin; return true; } if (i !== 3) spin = 0; return false; };
  }
  const show = () => {
    const [ln, say, n, ...pos] = STEPS[i];
    [...$('lp-code').children].forEach((l, k) => l.classList.toggle('now', k === ln));
    $('lp-say').textContent = say; $('lp-out').textContent = n ? OUT.slice(0, n).join(', ') : 'nothing yet'; $('lp-next').disabled = i === STEPS.length - 1; $('lp-next').style.opacity = i === STEPS.length - 1 ? .45 : 1;
    if (s) blocks.forEach((b, k) => { const w = pos[k]; b.visible = true; s.go(b, ...AT[w], w === 'off' || w === 'gone' ? 0 : w === 'timer' ? .8 : 1); });
  };
  $('lp-next').onclick = () => { if (i < STEPS.length - 1) i++; show(); if ($('lp-next').disabled) $('lp-reset').focus({ preventScroll: true }); };
  $('lp-reset').onclick = () => { i = 0; show(); };
  s?.aim(); i = 3; show();
}

/* ================= TypeScript: the shape sorter ================= */
function sorter() {
  const s = stage('m-types', { fit: () => [10.8, 10.8], yaw: -.5, pitch: .62, shift: 0 });
  const V = [['4.5', 'number', '5.5'], ['"4.5"', 'string', '"4.51"'], ['true', 'boolean', '2'], ['undefined', 'undefined', 'NaN']], X = [-4.1, -1.6, 1.4, 4.1];
  let pieces = [], lid, timer;
  $('ts-btns').innerHTML = V.map((v, i) => `<button type="button" id="ts-${i}" data-i="${i}">${v[0]}</button>`).join('');
  if (s) {
    const h = 2.6, w = 4.6, y = -2.4;
    s.root.add(at(box(w, .2, w, WHITE), 0, y - h / 2, 0), at(box(w, h, .2, WHITE), 0, y, -w / 2 + .1), at(box(.2, h, w, WHITE), -w / 2 + .1, y, 0), at(box(.2, h, w, WHITE), w / 2 - .1, y, 0));
    const glass = at(box(w, h, .1, 0xbfe0ff, { o: .28 }), 0, y, w / 2 - .05); s.root.add(glass); glass.add(at(text('price: number', .5, { maxW: 4.1 }), 0, -.9, .07));
    const sh = new T.Shape(); sh.moveTo(-w / 2, -w / 2); sh.lineTo(w / 2, -w / 2); sh.lineTo(w / 2, w / 2); sh.lineTo(-w / 2, w / 2); const q = .78, ho = new T.Path(); ho.moveTo(-q, -q); ho.lineTo(-q, q); ho.lineTo(q, q); ho.lineTo(q, -q); sh.holes.push(ho);
    const lg = new T.ExtrudeGeometry(sh, { depth: .22, bevelEnabled: false }); lg.rotateX(-Math.PI / 2); lid = at(solid(lg, C.js), 0, y + h / 2, 0); s.root.add(lid);
    const tri = new T.CylinderGeometry(1.15, 1.15, 1.2, 3);
    pieces = [box(1.4, 1.4, 1.4, C.html), cyl(.95, 1.4, 0x9fe3b4), solid(tri, 0xd9a6ff, { size: [2.3, 1.2, 2.3] }), new T.Group()];
    const ball = new T.Mesh(new T.SphereGeometry(.98, 32, 20), mat(WHITE)); const hb = new T.Mesh(ball.geometry, hullM); hb.scale.setScalar(1.045); ball.add(hb); pieces[3].add(ball);
    pieces.forEach((p, i) => { p.userData.k = 'v' + i; at(p, X[i], 2.6, 0); const t = at(text(V[i][0], .5, { color: '#ffffff' }), X[i], 4.75, 0); s.root.add(p, t); });
  }
  const home = () => { clearTimeout(timer); if (s) pieces.forEach((p, i) => s.go(p, X[i], 2.6, 0)); };
  const mode = () => {
    const on = $('ts-on').checked; home();
    $('ts-sig').textContent = on ? 'function addTip(price: number) { return price + 1 }' : 'function addTip(price) { return price + 1 }';
    $('ts-say').textContent = on ? 'The function only accepts a number. Try the others and read the message.' : 'Plain JavaScript: the lid is off, so anything falls in. Look at the answers you get.';
    if (s) s.go(lid, on ? 0 : -1, on ? -1.1 : -1.1, on ? 0 : -9, on ? 1 : 0);
  };
  const drop = i => {
    const on = $('ts-on').checked, fits = !on || i === 0; home();
    if (s) { s.go(pieces[i], 0, 1.4, 0); timer = setTimeout(() => s.go(pieces[i], 0, fits ? -2.85 : i === 3 ? .05 : -.18, 0), calm ? 0 : 420); }
    $('ts-say').textContent = !fits ? `Stopped before running: Argument of type '${V[i][1]}' is not assignable to parameter of type 'number'.`
      : i === 0 ? 'It fits. addTip(4.5) returns 5.5.' : `It ran, and quietly gave the wrong answer: addTip(${V[i][0]}) returns ${V[i][2]}.`;
  };
  $('ts-btns').onclick = e => e.target.dataset.i && drop(+e.target.dataset.i);
  $('ts-on').addEventListener('change', mode); if (s) { s.onpick = k => drop(+k.slice(1)); s.aim(); } mode();
}

/* ================= server: follow the parcel ================= */
function trip() {
  const s = stage('m-trip', { fit: () => [15.4, 9.4], yaw: -.42, pitch: .5, shift: -.2 });
  const P = { web: [-5, -.15, 1.9], srv: [.2, -.15, 1.9], db: [5.2, -.15, 1.9] };
  const TRIPS = [
    ['GET the breads', [['web', 'srv', 'GET', 'GET /api/breads HTTP/1.1\nHost: crumb.example'], ['srv', 'db', 'SQL', 'The server asks the database:\nSELECT * FROM breads;'], ['db', 'srv', '4 rows', 'The database returns 4 rows.'], ['srv', 'web', '200', 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n[{"id":1,"name":"Sourdough","price":5.5}, …]']]],
    ['POST an order', [['web', 'srv', 'POST', 'POST /api/orders HTTP/1.1\nContent-Type: application/json\n\n{"bread_id":1,"qty":2}'], ['srv', 'db', 'SQL', 'The server checks the data, then:\nINSERT INTO orders (bread_id, qty)\nVALUES (1, 2);'], ['db', 'srv', 'saved', 'The database saves it as order 5.'], ['srv', 'web', '201', 'HTTP/1.1 201 Created\nContent-Type: application/json\n\n{"id":5,"bread_id":1,"qty":2}']]],
    ['GET a missing page', [['web', 'srv', 'GET', 'GET /api/cakes HTTP/1.1\nHost: crumb.example'], ['srv', 'web', '404', 'HTTP/1.1 404 Not Found\n\nNo route matches /api/cakes, so the server\nanswers without asking the database.']]],
  ];
  $('tr-btns').innerHTML = TRIPS.map((t, i) => `<button type="button" id="tr-${i}" data-i="${i}">${t[0]}</button>`).join('');
  let par, tag, tok = 0;
  if (s) {
    const name = (t, x) => s.root.add(at(text(t, .74, { font: 'head', color: '#ffffff' }), x, -2.5, 3.1));
    s.root.add(at(box(9.8, .1, .9, 0x8d95a3), .1, -1.35, 1.9));
    for (const x of [-5, .2, 5.2]) s.root.add(at(box(4, .2, 4.6, WHITE), x, -1.5, .7));
    const base = at(box(3.2, .2, 1.8, WHITE), -5, -1.25, -.1), scr = at(box(3.2, 2.2, .16, WHITE), -5, .02, -1.05); scr.rotation.x = -.16; scr.add(at(box(2.8, 1.8, .04, C.html), 0, 0, .1), at(text('crumb', .52, { font: 'head' }), 0, 0, .14)); s.root.add(base, scr); name('browser', -5);
    s.root.add(at(box(2.6, 4.2, 2, WHITE), .2, .7, -.5)); for (let i = 0; i < 4; i++) { const u = at(box(2.2, .74, .1, C.server), .2, 2.2 - i * .98, .54); u.add(at(box(.16, .16, .06, C.js, { line: false, size: 0 }), .8, 0, .06), at(box(.16, .16, .06, 0x7fd6a4, { line: false, size: 0 }), .5, 0, .06)); s.root.add(u); } name('server', .2);
    for (let i = 0; i < 3; i++) s.root.add(at(cyl(1.4, .92, 0x35a7c0), 5.2, -.92 + i * 1.02, -.5)); name('database', 5.2);
    par = at(new T.Group(), ...P.web); par.add(box(1.7, 1.1, 1.1, C.js)); s.root.add(par);
  }
  const lab = t => { if (!s) return; if (tag) par.remove(tag); tag = at(text(t, .5, { maxW: 1.6 }), 0, 0, .57); par.add(tag); };
  const go = async i => {
    const my = ++tok; [...$('tr-btns').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    for (const [a, b, l, msg] of TRIPS[i][1]) {
      lab(l); $('tr-log').textContent = msg; if (s) { at(par, ...P[a]); s.movers.delete(par); s.redraw(); }
      await new Promise(r => setTimeout(r, 450)); if (my !== tok) return;
      s?.go(par, ...P[b]); await new Promise(r => setTimeout(r, 1700)); if (my !== tok) return;
    }
  };
  $('tr-btns').onclick = e => e.target.dataset.i && go(+e.target.dataset.i);
  lab('GET'); $('tr-log').textContent = TRIPS[0][1][0][3]; [...$('tr-btns').children].forEach(b => b.setAttribute('aria-pressed', false)); s?.aim();
}

/* ================= SQL: rows that move ================= */
function tables() {
  const s = stage('m-sql', { fit: () => [14.2, 8.6], yaw: -.32, pitch: -.42 });
  const Q = ['SELECT * FROM breads;', 'SELECT * FROM breads WHERE price < 5;', 'SELECT * FROM breads ORDER BY price;', 'SELECT name, customer, qty FROM orders JOIN breads ON breads.id = orders.bread_id;'];
  const SAY = ['The star means every column, and without WHERE you get every row: Sourdough, Bagel, Rye and Focaccia.', 'WHERE keeps the rows that pass the test. Bagel and Rye cost less than 5.', 'The same rows in a new order, cheapest first: Bagel, Rye, Sourdough, Focaccia.', 'Every order finds its bread by bread_id. Ana: 2 Sourdough. Ben: 6 Bagel. Chi: 1 Sourdough. Ana: 1 Focaccia.'];
  $('sq-btns').innerHTML = Q.map((q, i) => `<button type="button" id="sq-${i}" data-i="${i}">${q}</button>`).join('');
  const B = [[1, 'Sourdough', '5.50'], [2, 'Bagel', '2.00'], [3, 'Rye', '4.80'], [4, 'Focaccia', '6.20']], O = [[1, 1, 'Ana', 2], [2, 2, 'Ben', 6], [3, 1, 'Chi', 1], [4, 4, 'Ana', 1]];
  const y = i => 1.35 - i * 1.18, L = -3.45, Rr = 3.5; let br = [], or = [], copy, rods;
  if (s) {
    const row = (cells, xs, w, c = WHITE, col, fs = .46, h = .95, d = .5) => { const b = box(w, h, d, c); cells.forEach((t, i) => { const m = text(String(t), fs, { color: col }); m.position.set(xs[i] - w / 2 + m.geometry.parameters.width / 2, 0, d / 2 + .01); b.add(m); }); return b; };
    const bx = [.2, 1.1, 4.4], ox = [.2, .85, 3, 5.1];
    s.root.add(at(row(['id', 'name', 'price'], bx, 6.1, INK, '#fff', .38), L, 2.75, 0), at(row(['id', 'bread_id', 'customer', 'qty'], ox, 6.1, INK, '#fff', .38), Rr, 2.75, 0));
    br = B.map(r => row(r, bx, 6.1)); or = O.map(r => row(r, ox, 6.1)); copy = row(B[0], bx, 6.1); copy.position.set(L, y(0), 0); copy.scale.setScalar(.0001); copy.visible = false;
    br.forEach((b, i) => s.root.add(at(b, L, y(i), 0))); or.forEach((b, i) => s.root.add(at(b, Rr, y(i), 0))); s.root.add(copy);
    rods = O.map((_, i) => { const r = at(box(.95, .16, .16, C.js, { size: 0 }), .02, y(i), -.1); r.visible = false; s.root.add(r); return r; });
  }
  let t; const run = (q, user) => {
    [...$('sq-btns').children].forEach((b, k) => b.setAttribute('aria-pressed', k === q)); $('sq-say').textContent = SAY[q]; if (user) Course.sql(Q[q].replace(/ (FROM|WHERE|ORDER BY|JOIN|ON) /g, '\n$1 ')); if (!s) return;
    clearTimeout(t); rods.forEach(r => r.visible = false); copy.visible = q === 3;
    const put = (b, i, on, z = 0, sc) => { b.material.color.set(on ? C.js : WHITE); s.go(b, b.position.x, y(i), z, sc); };
    or.forEach((b, i) => put(b, i, q === 3, q === 3 ? .7 : 0));
    if (q === 0) br.forEach((b, i) => put(b, i, true, .7));
    if (q === 1) br.forEach((b, i) => { const ok = +B[i][2] < 5; put(b, i, ok, ok ? .9 : -.3); });
    if (q === 2) { const o = [...B.keys()].sort((a, b) => B[a][2] - B[b][2]); br.forEach((b, i) => put(b, o.indexOf(i), true, .7)); }
    if (q === 3) { put(br[0], 0, true, .7); put(br[1], 1, true, .7); put(copy, 2, true, .7, 1); put(br[3], 3, true, .7); put(br[2], 4.05, false, -1.6); t = setTimeout(() => { rods.forEach(r => { r.visible = true; r.position.z = .7; }); s.redraw(); }, calm ? 0 : 800); }
    if (q !== 3) s.go(copy, L, y(0), 0, 0);
  };
  $('sq-btns').onclick = e => e.target.dataset.i && run(+e.target.dataset.i, true); s?.aim(); run(1);
}

/* ================= level 0: how far a request travels ================= */
// One bit per dot: 1 is land. Rows go from 57° south to 81° north, 3° apart. Made from Natural Earth data (public domain).
const LAND = '00000000000000000000010000000000000000010000000000000000000c00000000000000000007000000000000020000000c000000000000208000000380000000000000020000000f800000000000030000000001f00000e000001c7c0000000007e00003c000001ffc0000000003f80000f8000007ff80000000003f80000fc400003ffc00000000007fc0001f8c00001ff800000000007fe0001fe6000003fc00000000003ffc0003ff2000001c800000000003ffe0001ff00000002400000000001fff80007fc00000020400000000007fff0000ff80000000bc00000000007ffc0001ff800006d26000000000007fe00001ffc00004f00000000000003fe00001ffe0000c600000000000007f0000e7ffe00008480000000000037c0003ffffe018201000000000000800001ffffc80c060000000000001c00001fffff80c0f100000000001f020003ffff781c7800000000000c880001ffff7e3f7c00000000001c000001fffdf8ffff8000000003e000000fffdefffff0000000007f400001fffffffff800000001ffc00003e03fffffc80000003ffe00005c07ffffe48000003ffe0000c17effff22000003fff0001cb5bffff8000001fff0000ee6fffff400001fff6003fffffffc00003fff800fffffffc0000fffe00cffffffc4043fce004bffffe2077f88007fffffd07ff02017fffff3fffffe200001fffff9c0000327809f401ce00e001f20002c00';
const CITY = [['London', 51.5, -.1, 0], ['New York', 40.7, -74, -5], ['San Francisco', 37.8, -122.4, -8], ['São Paulo', -23.6, -46.6, -3], ['Cairo', 30, 31.2, 2], ['Lagos', 6.5, 3.4, 1], ['Mumbai', 19.1, 72.9, 5.5], ['Singapore', 1.35, 103.8, 8], ['Tokyo', 35.7, 139.7, 9], ['Sydney', -33.9, 151.2, 10]], COPIES = [1, 0, 7, 3];
function globe() {
  const r = 3.4, rad = Math.PI / 180, xyz = (la, lo) => { const a = la * rad, o = lo * rad; return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)]; };
  const P = CITY.map(c => xyz(c[1], c[2])), angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, P[a].reduce((n, v, i) => n + v * P[b][i], 0))));
  const opts = CITY.map((c, i) => `<option value="${i}">${c[0]}</option>`).join(''), tz = -new Date().getTimezoneOffset() / 60, gap = c => { const d = Math.abs(c[3] - tz); return Math.min(d, 24 - d); };
  $('gl-you').innerHTML = $('gl-srv').innerHTML = opts;
  let you = CITY.reduce((b, c, i) => gap(c) < gap(CITY[b]) ? i : b, 0), srv = you === 1 ? 8 : 1, from = srv; $('gl-you').value = you; $('gl-srv').value = srv;
  const s = stage('m-globe', { fit: () => [8.8, 8.8], yaw: 0, pitch: .4 });
  let want = null, run = -1, curve, pack, roles = {}; const extra = s && new T.Group();
  if (s) {
    s.root.add(solid(new T.SphereGeometry(r, 64, 40), WHITE, { line: false, size: [2.4, 2.4, 2.4] }), extra);
    const spots = []; let i = 0;
    for (let la = -57; la <= 81; la += 3) { const n = Math.round(360 * Math.cos(la * rad) / 3); for (let k = 0; k < n; k++, i++) if (parseInt(LAND[i >> 2], 16) >> (3 - i % 4) & 1) spots.push(xyz(la, -180 + 360 * k / n)); }
    const dots = new T.InstancedMesh(new T.CircleGeometry(.068, 8), new T.MeshBasicMaterial({ color: INK }), spots.length), o = new T.Object3D(); dots.raycast = () => {};
    spots.forEach((p, k) => { o.position.set(...p).multiplyScalar(r * 1.004); o.lookAt(p[0] * 9, p[1] * 9, p[2] * 9); o.updateMatrix(); dots.setMatrixAt(k, o.matrix); }); s.root.add(dots);
    // City names are drawn flat on top, so they stay readable at any angle.
    s.over = (x, d) => {
      const w = s.c.width, h = s.c.height, used = []; x.font = `700 ${15 * d}px "Atkinson Hyperlegible Next",sans-serif`; x.textBaseline = 'middle'; x.lineWidth = 2 * d;
      for (const [k, who] of Object.entries(roles)) {
        const v = new T.Vector3(...P[k]).multiplyScalar(r + .75).applyEuler(s.root.rotation); if (v.z < 0 && Math.hypot(v.x, v.y) < r) continue;
        const t = `${who.join(' and ')}: ${CITY[k][0]}`, tw = x.measureText(t).width + 16 * d, th = 28 * d, px = (v.x / s.vw + .5) * w, py = (.5 - v.y / s.vh) * h;
        const bx = Math.max(2 * d, Math.min(w - tw - 2 * d, px - tw / 2)); let by = py - th - 15 * d; if (by < 2 * d) by = py + 18 * d; if (used.some(u => bx < u[0] + u[2] && bx + tw > u[0] && by < u[1] + th && by + th > u[1])) by = py + 18 * d; used.push([bx, by, tw]);
        x.fillStyle = '#fff'; x.strokeStyle = '#17141c'; x.fillRect(bx, by, tw, th); x.strokeRect(bx, by, tw, th); x.fillStyle = '#17141c'; x.fillText(t, bx + 8 * d, by + th / 2 + d);
      }
    };
    s.c.addEventListener('pointerdown', () => want = null);
    s.tick = dt => {
      let busy = false;
      if (want) { const k = calm ? 1 : 1 - Math.exp(-dt * 4); s.yaw += (want[0] - s.yaw) * k; s.pitch += (want[1] - s.pitch) * k; s.root.rotation.set(s.pitch, s.yaw, 0); busy = true; if (Math.hypot(want[0] - s.yaw, want[1] - s.pitch) < .004) want = null; }
      if (run >= 0) { run += dt / (.5 + angle(you, from) * .75); const back = run > 1, t = Math.min(1, back ? run - 1 : run); pack.visible = run < 2; pack.material.color.set(back ? C.html : C.js); if (curve) pack.position.copy(curve.getPoint(back ? 1 - t : t)); busy = true; if (run >= 2) { run = -1; tell(); } else if (back) say('The reply comes back, with the file inside.'); }
      return busy;
    };
  }
  const say = t => { if ($('gl-say').textContent !== t) $('gl-say').textContent = t; };
  const tell = () => {
    const km = angle(you, from) * 6371, ms = km / 100, copy = from !== srv, A = CITY[you][0], B = CITY[from][0];
    say((copy ? `The copy in ${B} answers instead of ${CITY[srv][0]}. ` : '') + (km < 1 ? 'That is your own city, so the trip costs almost nothing.' : `${A} to ${B} and back takes at least ${Math.round(ms)} ms, because light in a glass cable covers about 200 km per ms (a thousandth of a second). Thirty trips in a row take ${(ms * .03).toFixed(1)} s.`));
  };
  const draw = () => {
    you = +$('gl-you').value; srv = +$('gl-srv').value; run = -1; const cdn = $('gl-cdn').checked, all = cdn ? [srv, ...COPIES] : [srv];
    from = all.reduce((b, c) => angle(you, c) < angle(you, b) - 1e-6 ? c : b); roles = {}; const add = (k, n) => (roles[k] ??= []).push(n); add(you, 'You'); add(srv, you === srv ? 'server' : 'Server'); if (cdn) COPIES.forEach(k => k !== srv && add(k, k === you ? 'copy' : 'Copy')); tell(); if (!s) return;
    wipe(extra); curve = null;
    for (const k of Object.keys(roles)) { const p = new T.Vector3(...P[k]), g = new T.Group(), c = +k === you ? C.html : +k === srv ? C.ts : C.js; g.add(at(cyl(.05, .6, INK, { line: false }), 0, .3, 0), at(solid(new T.SphereGeometry(.2, 20, 14), c, { line: false, size: [.4, .4, .4] }), 0, .66, 0)); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p); g.position.copy(p).multiplyScalar(r); extra.add(g); }
    const a = new T.Vector3(...P[you]), b = new T.Vector3(...P[from]), th = angle(you, from);
    if (th > .001) {
      curve = new T.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => { const t = i / 32; return a.clone().multiplyScalar(Math.sin((1 - t) * th) / Math.sin(th)).add(b.clone().multiplyScalar(Math.sin(t * th) / Math.sin(th))).multiplyScalar(r * (1.03 + (.05 + th * .13) * Math.sin(Math.PI * t))); }));
      extra.add(new T.Mesh(new T.TubeGeometry(curve, 60, .05, 8), new T.MeshBasicMaterial({ color: INK })));
    }
    pack = box(.42, .32, .32, C.js); pack.visible = false; extra.add(pack);
    const m = a.add(b).normalize(); let yaw = -Math.atan2(m.x, m.z); yaw += Math.round((s.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI; want = [yaw, Math.max(-1.3, Math.min(1.3, Math.asin(m.y)))]; s.redraw();
  };
  ['gl-you', 'gl-srv', 'gl-cdn'].forEach(i => $(i).addEventListener('change', draw));
  $('gl-go').onclick = () => { say('The request is on its way.'); if (!s || calm) { setTimeout(tell, 600); return; } run = 0; s.redraw(); };
  if (s) { s.yaw = 1; s.aim(); } draw();
}

/* ================= level 3 game: the baker robot ================= */
function robot() {
  const U = 1.4; let W = 9, H = 6; const s = stage('m-bot', { fit: () => [W, H], yaw: -.5, pitch: .72 }); if (!s) return;
  const world = new T.Group(), floor = new T.Group(), bot = new T.Group(), body = new T.Group(); s.root.add(world); world.add(floor, bot); bot.add(body);
  body.add(at(box(.86, .6, .74, C.html), 0, .62, 0), at(box(.62, .46, .62, WHITE), 0, 1.17, 0), at(cyl(.25, .2, WHITE), 0, 1.52, 0), at(cyl(.36, .24, WHITE), 0, 1.74, 0), at(box(.1, .2, .4, C.js), .46, .62, 0));
  for (const z of [-.14, .14]) body.add(at(box(.05, .13, .09, INK, { line: false, size: 0 }), .32, 1.2, z));
  for (const x of [-.24, .24]) for (const z of [-.43, .43]) { const w = cyl(.23, .12, 0xb9b2c4); w.rotation.x = Math.PI / 2; body.add(at(w, x, .23, z)); }
  const loafs = new Map(), tiles = new Map(); let held = [], to = { x: 0, z: 0, r: 0 }, wob = 0, rate = 12, timer;
  const crust = () => { const g = new T.Group(), b = solid(new T.SphereGeometry(.36, 24, 16), 0xd9822b, { line: false, size: [.72, .72, .72] }); b.scale.set(1.2, .74, .84); g.add(b); for (const x of [-.2, 0, .2]) { const c = box(.07, .06, .28, 0xffe3b5, { line: false, size: 0 }); c.rotation.z = -x * 1.6; g.add(at(c, x, x ? .215 : .25, 0)); } return g; };
  const load = m => {
    clearTimeout(timer); wipe(floor); held.forEach(b => bot.remove(b)); held = []; loafs.clear(); tiles.clear(); s.movers.clear(); const w = Math.max(...m.map(r => r.length)), h = m.length;
    m.forEach((r, j) => [...r].forEach((c, i) => { if (c === ' ') return; const t = at(box(1.28, .22, 1.28, c === 'S' ? 0xffd9a0 : WHITE), i * U, -.11, j * U); floor.add(t); tiles.set(i + ',' + j, t); if (c === 'B') { const b = at(crust(), i * U, .28, j * U); floor.add(b); loafs.set(i + ',' + j, b); } }));
    world.position.set(-(w - 1) * U / 2, -.75, -(h - 1) * U / 2); const sx = m[0].indexOf('S') * U; to = { x: sx, z: 0, r: 0 }; bot.position.set(sx, 0, 0); bot.rotation.y = 0; wob = 0;
    W = (w * .88 + h * .48) * U + 1; H = (w * .48 + h * .88) * U * .66 + 2.9; s.size(); s.redraw();
  };
  s.tick = dt => {
    const k = calm ? 1 : 1 - Math.exp(-dt * rate), p = bot.position; p.x += (to.x - p.x) * k; p.z += (to.z - p.z) * k; bot.rotation.y += (to.r - bot.rotation.y) * k; wob = calm ? 0 : Math.max(0, wob - dt * 2.4); body.rotation.x = Math.sin(wob * 22) * .22 * wob;
    return wob > 0 || Math.abs(to.x - p.x) + Math.abs(to.z - p.z) + Math.abs(to.r - bot.rotation.y) > .004;
  };
  const play = (steps, line, done) => {
    clearTimeout(timer); const gap = calm ? 260 : Math.max(170, 460 - steps.length * 14); rate = 4600 / gap; let i = 0;
    const next = () => {
      if (i >= steps.length) { timer = setTimeout(done, calm ? 0 : 280); return; }
      const q = steps[i++], key = q.x + ',' + q.y, a = -q.d * Math.PI / 2; line(q.l);
      if (q.a === 'go') { to.x = q.x * U; to.z = q.y * U; const t = tiles.get(key); setTimeout(() => { t.material.color.set(0xffd9a0); s.redraw(); }, gap * .6); }
      if (q.a === 'left') to.r += Math.PI / 2; if (q.a === 'right') to.r -= Math.PI / 2;
      if (q.a === 'bump') { const x = to.x, z = to.z; to.x += Math.cos(a) * .5; to.z -= Math.sin(a) * .5; wob = 1; setTimeout(() => { to.x = x; to.z = z; s.redraw(); }, 190); }
      if (q.a === 'miss') wob = 1;
      if (q.a === 'pick') { const b = loafs.get(key); floor.remove(b); bot.add(b); b.position.set(0, .3, 0); held.push(b); s.go(b, 0, 1.78 + held.length * .4, 0); }
      s.redraw(); timer = setTimeout(next, gap);
    };
    next();
  };
  Course.bot = { load, play }; s.aim(); document.dispatchEvent(new Event('bot-ready'));
}

/* ================= roadmap: the tower ================= */
function tower() {
  const s = stage('m-tower', { fit: () => [9.4, 13.6], yaw: -.6, pitch: .32, shift: -.35 }); if (!s) return;
  const col = [C.web, C.html, C.css, WHITE, C.ts, C.server, C.sql, C.ship], y = i => -4.9 + i * 1.22, fl = [];
  s.root.add(at(box(7, .24, 7, WHITE), 0, -5.65, 0));
  LEVELS.forEach((l, i) => {
    const w = 5.2 - i * .28, ghost = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w, 1.1, w)), new T.LineDashedMaterial({ color: INK, dashSize: .22, gapSize: .16 })); ghost.computeLineDistances(); ghost.add(new T.Mesh(new T.BoxGeometry(w - .03, 1.07, w - .03), mat(0xfdf09a))); s.root.add(at(ghost, 0, y(i), 0));
    const b = box(w, 1.1, w, col[i]), dark = [2, 4, 5, 6].includes(i), lb = () => text(l.short, .6, { font: 'head', color: dark ? '#fff' : '#17141c', maxW: w - .4 });
    b.add(at(lb(), 0, 0, w / 2 + .01)); const side = at(lb(), w / 2 + .01, 0, 0); side.rotation.y = Math.PI / 2; b.add(side); at(b, 0, y(i) + 5, 0); b.scale.setScalar(.0001); b.visible = false; s.root.add(b);
    const g = at(text(l.short, .5, { font: 'head', maxW: w - .4 }), 0, y(i), w / 2 + .02); s.root.add(g); fl.push([b, g, ghost]);
  });
  const flag = at(new T.Group(), 0, y(7) + .6, 0); flag.add(at(box(.12, 1.7, .12, INK, { line: false, size: 0 }), 0, .8, 0), at(box(1.3, .7, .06, C.html), .7, 1.25, 0)); flag.scale.setScalar(.0001); flag.visible = false; s.root.add(flag);
  const draw = () => {
    LEVELS.forEach((l, i) => { const on = Course.done.includes(l.id), [b, g, gh] = fl[i]; g.visible = gh.visible = !on; if (on) b.visible = true; s.go(b, 0, on ? y(i) : y(i) + 5, 0, on ? 1 : 0); });
    const all = Course.done.length === 8; if (all) flag.visible = true; s.go(flag, 0, y(7) + .6, 0, all ? 1 : 0);
  };
  document.addEventListener('course-done', draw); s.aim(); draw();
}

/* ---------- start once the label fonts are ready ---------- */
const start = () => {
  if (!R) document.querySelectorAll('.ctl,.rng:has(#dom-lift)').forEach(e => e.style.display = 'none');   // these only move the 3D models
  for (const f of [hero, globe, dom, boxModel, loop, robot, sorter, trip, tables, tower]) { try { f(); } catch (e) { console.error(f.name, e); } } };
const fonts = Promise.all(['700 20px "JetBrains Mono"', '700 20px Gabarito'].map(f => document.fonts.load(f))).catch(() => {});
Promise.race([fonts, new Promise(r => setTimeout(r, 1500))]).then(start);
}
