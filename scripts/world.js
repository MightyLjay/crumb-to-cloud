// Builds the 3D world: Blender models it and bakes its light, then this packs the result small enough for a phone.
//   npm run world            the final bake (slow: many samples)
//   npm run world -- quick   a rough one, to judge changes
//   npm run world -- full van town_fine   only bake these pieces again
//   npm run world -- pack    only pack what Blender made last time
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, quantize, reorder, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const [how = 'full', ...only] = process.argv.slice(2);

function blender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const home = 'C:/Program Files/Blender Foundation';
  const found = existsSync(home) ? readdirSync(home).sort().reverse().map((v) => `${home}/${v}/blender.exe`).find(existsSync) : null;
  return found ?? 'blender';
}

if (how !== 'pack') {
  const { status } = spawnSync(blender(), ['-b', '--factory-startup', '--python-exit-code', '1', '--python', 'world/bake.py', '--', how, ...only], { cwd: root, stdio: 'inherit' });
  if (status !== 0) throw new Error(`Blender stopped with ${status}`);
}

const out = `${root}world/out/`, to = `${root}src/model/`;
mkdirSync(to, { recursive: true });
const { sizes } = JSON.parse(readFileSync(`${out}world.json`, 'utf8'));
for (const [name, size] of Object.entries(sizes)) {
  await sharp(readFileSync(`${out}${name}.rgb`), { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 76, effort: 6, smartSubsample: true }).toFile(`${to}${name}.webp`);
}

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const world = await io.read(`${out}world.glb`);
await world.transform(
  weld(),
  quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14, quantizeColor: 8 }),
  reorder({ encoder: MeshoptEncoder, target: 'size' }),
  prune({ keepAttributes: true }),
);
world.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(`${to}world.glb`, world);

const kb = (file) => `${Math.round(statSync(`${to}${file}`).size / 1024)} KB`;
for (const file of readdirSync(to)) console.log(file.padEnd(16), kb(file));
