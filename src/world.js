// The bakery in 3D: loads the model, moves the camera between the places and the recipe book, and shows your progress in it.
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, TextureLoader, Vector3, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { paint } from './paint.js';

const file = (name) => new URL(`./model/${name}`, import.meta.url).href;
const FILES = { world: file('world.glb'), town: file('town.webp'), shop: file('shop.webp'), kitchen: file('kitchen.webp'), front: file('front.webp'), book: file('book.glb'), pages: file('pages.webp') };

// Where the camera looks, from which side, and how much must fit in view (in metres; `slim` is the width on a phone).
const VIEWS = {
  shop: { at: [0, 2.75, 0], from: [-0.25, 0.04, 1], wide: 10.4, slim: 7.6, tall: 7.2 },
  kitchen: { at: [0.05, 1.72, -1.6], from: [-0.04, 0.1, 1], wide: 7.3, slim: 5.6, tall: 3.9 },
  book: { at: [-3.95, 0.93, 5.5], from: [-0.1, 0.46, 1], wide: 2.5, slim: 1.62, tall: 1.62 },
  town: { at: [0, 0.9, -2.4], from: [-0.66, 0.74, 1], wide: 25, slim: 16.5, tall: 15 },
};
const FOV = 30, FLIGHT = 1.9, WALL_DOWN = 4.5;
const ON = { lamp: '#ffd98a', pane: '#ffc24a' }, OFF = { lamp: '#e6eef0', pane: '#8fb6c9' };

const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// The delivery van's way around the block: a rectangle with round corners. `d` is metres driven.
const BLOCK = { x: 4.55, near: 2.62, far: -7.4, r: 1 };
const LAP = 2 * (2 * BLOCK.x + BLOCK.near - BLOCK.far - 4 * BLOCK.r) + 2 * Math.PI * BLOCK.r;
function onTheRoad(d) {
  const { x, near, far, r } = BLOCK, wide = 2 * (x - r), deep = near - far - 2 * r, bend = (Math.PI / 2) * r;
  let s = ((d % LAP) + LAP) % LAP;
  const sides = [[wide, -x + r, near, 0], [deep, x, near - r, 1], [wide, x - r, far, 2], [deep, -x, far + r, 3]]; // right, back, left, forward
  for (const [length, x0, z0, k] of sides) {
    const a = (k * Math.PI) / 2, dx = Math.cos(a), dz = -Math.sin(a);
    if (s < length) return [x0 + dx * s, z0 + dz * s, a];
    s -= length;
    if (s < bend) {
      const t = s / r, cx = x0 + dx * length - Math.sin(a) * r, cz = z0 + dz * length - Math.cos(a) * r;
      return [cx + Math.sin(a + t) * r, cz + Math.cos(a + t) * r, a + t];
    }
    s -= bend;
  }
  return [0, near, 0];
}

function softShadow() {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = c.getContext('2d'), fade = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  fade.addColorStop(0, 'rgba(18,48,58,.5)');
  fade.addColorStop(1, 'rgba(18,48,58,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false });
}

export async function openWorld(canvas, { still = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const scene = new Scene(), camera = new PerspectiveCamera(FOV, 1, 0.3, 140);
  const pictures = new TextureLoader(), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), load = (n) => loader.loadAsync(FILES[n]), picture = (n) => pictures.loadAsync(FILES[n]);
  const [model, ...light] = await Promise.all([load('world'), ...['town', 'shop', 'kitchen', 'front'].map(picture)]);
  const lights = { town: light[0], shop: light[1], kitchen: light[2], front: light[3] };

  // Every piece gets its own small group, so it can be moved without caring how the file stores it
  const pieces = {}, points = paint();
  for (const mesh of [...model.scene.children]) {
    const name = mesh.name, single = /^(bread|lamp|pane)_/.test(name);
    mesh.material = lights[name] ? paint(lights[name]) : single ? paint() : points;
    const group = (pieces[name] = new Group());
    if (/^bread_/.test(name)) {
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld.compose(mesh.position, mesh.quaternion, mesh.scale));
      group.position.set((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
      mesh.position.sub(group.position);
    }
    group.add(mesh);
    scene.add(group);
  }
  const all = (start) => Object.keys(pieces).filter((n) => n.startsWith(start));
  const wall = new Group(), room = new Group(), look = (name) => pieces[name].children[0].material.uniforms;
  wall.add(pieces.front, pieces.front_fine, pieces.props, ...all('bread_').map((n) => pieces[n]));
  room.add(pieces.kitchen, pieces.kitchen_fine, ...all('lamp_').map((n) => pieces[n]), pieces.robot);
  scene.add(wall, room);

  const shade = softShadow(), under = (piece, wide, deep, [x, y, z] = [0, 0.012, 0]) => {
    const spot = new Mesh(new PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), shade);
    spot.position.set(x, y, z);
    piece.add(spot);
  };
  // The queue at the door. When the wall goes down they step aside, so you can see in.
  const queue = [['a', 2.3, 1.02, 0.2], ['c', 2.95, 1.2, -0.5], ['d', 3.6, 1.12, -0.25], ['e', -0.35, 1.5, 2.6]].map(([n, x, z, turn]) => ({ piece: pieces[`person_${n}`], x, z, turn }));
  const walker = { piece: pieces.person_b };
  for (const { piece } of [...queue, walker]) {
    piece.scale.setScalar(1.35);
    under(piece, 0.62, 0.62);
  }
  under(pieces.van, 2.7, 1.5);
  under(pieces.props, 1.5, 0.8, [-1.9, 0.135, 0.72]);
  for (const [x, z] of [[1.15, 0.62], [3.25, 0.62], [-3.25, 0.75]]) under(pieces.props, 0.85, 0.85, [x, 0.135, z]);
  under(pieces.robot, 0.95, 0.95);
  pieces.robot.scale.setScalar(1.2);
  const van2 = pieces.van.clone(), vans = [{ piece: pieces.van, d: -4.2 }, { piece: van2, d: 16 }];
  const cloud = pieces.cloud, clouds = [[-13, 9.5, -12, 1.5], [9, 11, -15, 1.9], [17, 8, -8, 1.2]].map(([x, y, z, s], i) => {
    const c = i ? cloud.clone() : cloud;
    c.position.set(x, y, z);
    c.scale.setScalar(s);
    return c;
  });
  scene.add(van2, ...clouds.slice(1));

  let place = 'shop', from = null, t = 1, open = 0, size = { w: 1, h: 1, free: [0, 0, 1, 1] }, turn = 0, lean = 0, clock = 0, dirty = true, popping = [], book = null, opening = null, page = 1, stamps = new Set();
  const pose = { at: new Vector3(), way: new Vector3(), far: 10 };

  function poseOf(name) {
    const v = VIEWS[name], [, , fw, fh] = size.free, focal = size.h / 2 / Math.tan((FOV * Math.PI) / 360);
    const need = v.slim + (v.wide - v.slim) * clamp((fw / fh - 0.7) / 0.6);
    return { at: new Vector3(...v.at), way: new Vector3(...v.from).normalize(), far: Math.max((need * focal) / fw, (v.tall * focal) / fh) };
  }
  function aim(delta) {
    const to = poseOf(place), k = smooth(clamp(t));
    if (from && t < 1) {
      pose.at.lerpVectors(from.at, to.at, k);
      pose.way.lerpVectors(from.way, to.way, k).normalize();
      pose.far = Math.exp(Math.log(from.far) * (1 - k) + Math.log(to.far) * k);
    } else Object.assign(pose, to);
    lean += (turn - lean) * (still ? 1 : 1 - Math.exp(-delta * 5));
    const way = pose.way.clone().applyAxisAngle(camera.up, lean);
    camera.position.copy(pose.at).addScaledVector(way, pose.far);
    camera.lookAt(pose.at);
    const [fx, fy, fw, fh] = size.free;
    camera.aspect = size.w / size.h;
    camera.setViewOffset(size.w, size.h, size.w / 2 - (fx + fw / 2), size.h / 2 - (fy + fh / 2), size.w, size.h);
  }
  function move() {
    const aside = smooth(open), s = clock;
    wall.position.y = -WALL_DOWN * aside;
    wall.visible = open < 1;
    room.visible = open > 0;
    for (const [i, { piece, x, z, turn: a }] of queue.entries()) {
      const left = x < 0;
      piece.position.set(x + aside * (left ? -4.3 : 2.3 + i * 0.1), 0.12 + Math.abs(Math.sin(s * 1.7 + i * 2)) * 0.02 + Math.abs(Math.sin(aside * 14)) * 0.05, z + aside * 0.3);
      piece.rotation.y = a + Math.sin(s * 0.5 + i * 1.8) * 0.22;
    }
    const stroll = (s * 0.42) % 40, back = stroll > 20, along = back ? 40 - stroll : stroll;
    walker.piece.position.set(2.1 + along * 0.52, 0.05 + Math.abs(Math.sin(s * 5)) * 0.045, 4.2);
    walker.piece.rotation.y = back ? -Math.PI / 2 : Math.PI / 2;
    for (const v of vans) {
      const [x, z, a] = onTheRoad(v.d);
      v.piece.position.set(x, 0.05, z);
      v.piece.rotation.y = a;
    }
    pieces.robot.position.set(-2.12 + Math.sin(s * 0.45) * 0.07, 0.165 + Math.sin(s * 2.1) * 0.012, -1.45);
    pieces.robot.rotation.y = 0.22 + Math.sin(s * 0.6) * 0.3;
    clouds.forEach((c, i) => { c.position.x += Math.sin(s * 0.05 + i * 2) * 0.0015; });
    popping = popping.filter((p) => {
      const age = clamp((s - p.start) / 0.7), up = 1 + Math.sin(age * Math.PI) * 0.22;
      p.piece.scale.setScalar(age < 1 ? up : 1);
      return age < 1;
    });
  }

  let last = performance.now(), frame = 0;
  function draw(now) {
    frame = requestAnimationFrame(draw);
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (still && !dirty) return;
    dirty = false;
    if (!still) {
      clock += delta;
      book?.step(delta);
      // While you look into the kitchen, no van passes in front of it: each one waits round the corner
      for (const v of vans) {
        const ahead = (((v.d % LAP) + LAP) % LAP), corner = LAP - 5.2;
        if (place !== 'kitchen' || ahead < corner - 0.2 || ahead > corner) v.d += delta * 1.35;
      }
      t = Math.min(1, t + delta / FLIGHT);
      const goal = place === 'kitchen' ? 1 : 0;
      open = goal > open ? Math.min(1, open + delta / 1.5) : Math.max(0, open - delta / 1.1);
    }
    aim(delta);
    move();
    renderer.render(scene, camera);
  }

  const world = {
    /** `free` is the part of the canvas that nothing covers: [left, top, width, height]. */
    resize(w, h, free) {
      size = { w, h, free };
      renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.75 : 2));
      renderer.setSize(w, h, false);
      dirty = true;
    },
    go(name) {
      if (name === place) return;
      from = { at: pose.at.clone(), way: pose.way.clone(), far: pose.far };
      place = name;
      t = still ? 1 : 0;
      if (still) open = name === 'kitchen' ? 1 : 0;
      turn = 0;
      dirty = true;
    },
    /** Skips the flight, for the first look. */
    settle() {
      t = 1;
      open = place === 'kitchen' ? 1 : 0;
      dirty = true;
    },
    turnBy(x) {
      turn = clamp(turn + x, -0.55, 0.55);
      dirty = true;
    },
    show(progress, lessons) {
      const { shop, kitchen, town } = progress.places;
      for (const [id] of lessons.shop) {
        const u = look(`bread_${id}`), has = shop.prizes.has(id) || shop.done.has(id);
        if (has && u.baked.value === 0) popping.push({ piece: pieces[`bread_${id}`], start: clock + 0.4 });
        u.baked.value = has ? 1 : 0;
      }
      lessons.kitchen.forEach(([id], i) => light1('lamp', i, kitchen.done.has(id)));
      lessons.town.forEach(([id], i) => light1('pane', i, town.done.has(id)));
      stamps = new Set(progress.chapters.flatMap((c, i) => (c.complete ? [i + 1] : [])));
      book?.stamp(stamps);
      dirty = true;
    },
    /** Opens the recipe book at a chapter, 1 to 13. The book is a file of its own, loaded the first time. */
    async read(chapter) {
      page = chapter;
      opening ??= import('./book3d.js').then(async ({ openBook }) => {
        const b = await openBook({ load, picture, still });
        scene.add(b.group);
        b.warm(true); // draw it once in advance, so the first page turns smoothly
        renderer.render(scene, camera);
        b.warm(false);
        b.stamp(stamps);
        book = b;
      }).catch((error) => { opening = null; throw error; });
      await opening;
      book.show(page);
      dirty = true;
    },
    get chapter() { return book?.chapter ?? 0; },
    /** The paper scene hops: you got one right. */
    cheer() { if (!still) book?.cheer(); },
    /** Set this to hear about a swipe over the book: 1 for the next chapter, -1 for the one before. */
    onturn: null,
    get place() { return place; },
    get triangles() { return renderer.info.render.triangles; },
    get calls() { return renderer.info.render.calls; },
  };
  function light1(kind, i, on) {
    const u = look(`${kind}_${i}`);
    u.tint.value.set(on ? ON[kind] : OFF[kind]);
    u.glow.value = on ? 1 : kind === 'pane' ? 0.75 : 0.5;
  }

  // Draw everything once, also what is hidden or out of view: then the kitchen opens later without a hitch
  const pieces3d = [];
  scene.traverse((o) => o.isMesh && pieces3d.push(o));
  for (const o of pieces3d) o.frustumCulled = false;
  aim(0);
  renderer.render(scene, camera);
  for (const o of pieces3d) o.frustumCulled = true;

  let grab = null, began = 0;
  canvas.addEventListener('pointerdown', (e) => { grab = began = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (grab === null) return;
    world.turnBy((grab - e.clientX) * 0.004);
    grab = e.clientX;
  });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => {
    const way = began - e.clientX;
    if (place === 'book' && grab !== null) {
      turn = 0; // the table swings back to where it was
      if (end === 'pointerup' && Math.abs(way) > 45) world.onturn?.(Math.sign(way));
    }
    grab = null;
  });
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; }); // a phone may drop the picture while you are in another app
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); }
  });
  frame = requestAnimationFrame(draw);
  return world;
}
