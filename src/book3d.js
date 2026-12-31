// The pop-up recipe book on the table in the park: thirteen paper scenes, and pages that turn.
import { CanvasTexture, Color, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import { paint } from './paint.js';
import { CHAPTERS } from './story.js';

const SPOT = [-3.95, 5.5], TOP = 0.62, FLOOR = 0.079, HALF = 0.67, DEEP = 0.9; // the same numbers as in world/book.py
const TONES = ['#0e7c86', '#d93f58', '#7b4bd1', '#d93f58', '#1f6fd0', '#0e7c86', '#7b4bd1', '#a85a21', '#2c8a4b', '#1f6fd0', '#d93f58', '#0e7c86', '#2c8a4b'];
const TIME = 1.7; // seconds for one page
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (t) => t * t * (3 - 2 * t);

/** Draws the words on two open pages. You look at them from low in front, so everything is drawn taller than it should look. */
function drawPages(number, done) {
  const W = 1024, H = 688, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, W, H);
  if (number) {
    const { title, topic } = CHAPTERS[number - 1], tone = TONES[number - 1], tall = 1.75;
    const line = (text, x, y, size, colour, weight, room) => {
      g.font = `${weight} ${size}px 'Gabarito', sans-serif`;
      const fit = Math.min(1, room / g.measureText(text).width);
      g.save();
      g.translate(x, y);
      g.scale(fit, tall * fit);
      g.fillStyle = colour;
      g.fillText(text, 0, 0);
      g.restore();
    };
    g.strokeStyle = tone;
    g.lineWidth = 5;
    for (const x of [26, W / 2 + 34]) g.strokeRect(x, 28, W / 2 - 60, H - 56);
    line(String(number), 52, 640, 108, tone, 800, 130);
    line(topic, number > 9 ? 190 : 138, 630, 54, '#12303a', 800, number > 9 ? 270 : 322);
    line(title, W / 2 + 122, 630, 50, '#12303a', 700, 338);
    if (done) { // the stamp of a finished chapter
      g.save();
      g.translate(W - 86, 462);
      g.scale(1, tall * 0.85);
      g.rotate(-0.22);
      g.strokeStyle = g.fillStyle = '#d93f58';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(0, 0, 44, 0, 7);
      g.stroke();
      g.lineWidth = 11;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-20, 2);
      g.lineTo(-5, 18);
      g.lineTo(22, -15);
      g.stroke();
      g.restore();
    }
  }
  return Object.assign(new CanvasTexture(c), { colorSpace: SRGBColorSpace, flipY: false, anisotropy: 8 });
}

const shine = /* glsl */ `
vec3 soft(vec3 c) { return mix(c, .62 + .38 * (1. - exp((.62 - c) / .38)), step(.62, c)); }`;
const sheetPaint = (light, blank) => new ShaderMaterial({
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */ `${shine}
varying vec2 vUv;
uniform sampler2D left, right, light;
uniform float scene, rise;
vec3 lit(float n) { return texture2D(light, (vec2(mod(n, 4.), floor(n / 4.)) + clamp(vUv, .004, .996)) / 4.).rgb; }
void main() {
  vec3 ink = vUv.x < .5 ? texture2D(left, vUv).rgb : texture2D(right, vUv).rgb;
  gl_FragColor = vec4(soft(ink * mix(lit(0.), lit(scene), rise) * 2.), 1.);
  #include <colorspace_fragment>
}`,
  uniforms: { left: { value: blank }, right: { value: blank }, light: { value: light }, scene: { value: 0 }, rise: { value: 0 } },
});
// The page that turns. It bends like paper: the edge you do not hold comes last.
const leafPaint = (blank) => new ShaderMaterial({
  side: DoubleSide,
  vertexShader: /* glsl */ `
uniform float turn, bend, wide;
varying vec2 vUv;
varying vec3 vN;
void main() {
  vUv = uv;
  float s = uv.x, a = turn * 3.14159, b = abs(bend) < .001 ? .001 : bend;
  vec3 p = vec3((sin(a + b * s) - sin(a)) / b * wide, (cos(a) - cos(a + b * s)) / b * wide, position.z);
  vN = mat3(modelMatrix) * vec3(-sin(a + b * s), cos(a + b * s), 0.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,
  fragmentShader: /* glsl */ `${shine}
uniform sampler2D front, back;
uniform vec3 sun, day;
varying vec2 vUv;
varying vec3 vN;
void main() {
  vec3 n = normalize(vN), ink = gl_FrontFacing ? texture2D(front, vec2(.5 + vUv.x * .5, vUv.y)).rgb : texture2D(back, vec2(.5 - vUv.x * .5, vUv.y)).rgb;
  if (!gl_FrontFacing) n = -n;
  gl_FragColor = vec4(soft(ink * (vec3(.42, .5, .58) + day * max(dot(n, sun), 0.) + .12 * max(-dot(n, sun), 0.))), 1.);
  #include <colorspace_fragment>
}`,
  uniforms: { front: { value: blank }, back: { value: blank }, turn: { value: 0 }, bend: { value: 0 }, wide: { value: HALF }, sun: { value: new Vector3(-0.52, 0.78, 0.62).normalize() }, day: { value: new Color(0.86, 0.8, 0.7) } },
});

/** `load(name)` gives a model, `picture(name)` a picture. */
export async function openBook({ load, picture, still }) {
  const [model, light] = await Promise.all([load('book'), picture('pages')]);
  Object.assign(light, { colorSpace: SRGBColorSpace, flipY: false, generateMipmaps: false });
  const group = new Group(), hinge = new Vector3(SPOT[0], TOP + FLOOR, SPOT[1]), scenes = [], pages = new Map(), blank = drawPages(0);
  group.position.set(SPOT[0], 0, SPOT[1]);
  let done = new Set();
  const sheet = sheetPaint(light, blank);
  for (const mesh of [...model.scene.children]) {
    const number = +/^pop_(\d+)$/.exec(mesh.name)?.[1];
    mesh.material = number ? paint(null, hinge) : sheet;
    mesh.frustumCulled = false; // its shape changes in the graphics chip
    if (number) { scenes[number] = mesh; mesh.visible = false; }
    group.add(mesh);
  }
  const leaf = new Mesh(new PlaneGeometry(1, DEEP - 0.008, 26, 1).rotateX(-Math.PI / 2), leafPaint(blank));
  leaf.position.y = TOP + 0.082;
  leaf.visible = leaf.frustumCulled = false;
  group.add(leaf);

  const pagesOf = (n) => {
    const key = `${n}${done.has(n) ? '+' : ''}`;
    if (!pages.has(key)) pages.set(key, n ? drawPages(n, done.has(n)) : blank);
    return pages.get(key);
  };
  let here = 0, run = null, wish = null, hop = 1;
  const u = sheet.uniforms, l = leaf.material.uniforms;
  function lay(n, rise) { // two flat pages with scene n on them
    u.left.value = u.right.value = pagesOf(n);
    raise(n, rise);
  }
  function raise(n, rise) {
    scenes.forEach((s, i) => { s.visible = i === n && rise > 0.002; });
    if (scenes[n]) scenes[n].material.uniforms.rise.value = rise;
    u.scene.value = n;
    u.rise.value = scenes[n] ? clamp(rise) : 0;
  }
  function start(n) {
    run = { from: here, to: n, t: 0, on: n > here };
    here = n;
    l.front.value = pagesOf(run.on ? run.from : n);
    l.back.value = pagesOf(run.on ? n : run.from);
    if (run.on) u.right.value = pagesOf(n); else u.left.value = pagesOf(n);
    if (!run.from) u.left.value = u.right.value = pagesOf(n); // the first time, only the scene stands up
  }

  return {
    group,
    /** Turns to a chapter, 1 to 13. */
    show(n) {
      if (still) { here = n; lay(n, 1); return; }
      if (run) wish = n; else if (n !== here) start(n);
    },
    /** Which chapters have a stamp. */
    stamp(finished) {
      const same = finished.size === done.size && [...finished].every((n) => done.has(n));
      done = finished;
      if (!same && here && !run) u.left.value = u.right.value = pagesOf(here);
    },
    cheer() { if (!run && here) hop = 0; },
    /** Moves on by `delta` seconds. */
    step(delta) {
      if (!run) {
        if (hop < 1) {
          hop = Math.min(1, hop + delta / 0.55);
          raise(here, 1 - Math.sin(hop * Math.PI) * 0.34);
        }
        return;
      }
      run.t = Math.min(1, run.t + delta / (run.from ? TIME : 0.8));
      const { from, to, on, t } = run;
      if (!from) raise(to, t);
      else if (t < 0.24) raise(from, 1 - ease(t / 0.24));
      else raise(to, clamp((t - 0.62) / 0.38));
      const way = ease(clamp((t - 0.14) / 0.6));
      leaf.visible = !!from && way > 0 && way < 1;
      l.turn.value = on ? way : 1 - way;
      l.bend.value = (on ? -1.25 : 1.25) * Math.sin(way * Math.PI);
      if (way === 1) u.left.value = u.right.value = pagesOf(to);
      if (t === 1) {
        run = null;
        if (wish !== null && wish !== here) start(wish);
        wish = null;
      }
    },
    get chapter() { return here; },
    /** For drawing everything once in advance. */
    warm(on) { scenes.forEach((s, i) => { s.visible = on || i === here; }); leaf.visible = on; },
  };
}
