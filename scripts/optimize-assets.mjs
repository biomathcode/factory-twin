import { stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

if (!process.argv[2]) throw new Error('Usage: npm run assets -- /path/to/original-glbs');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
const output = fileURLToPath(new URL('../public/assets/', import.meta.url));
const sources = [
  { source: 'factory_industrial_installation', id: 'installation', ratios: [.16, .055, .012] },
  { source: 'factory_conveyer', id: 'conveyor', ratios: [1, .54, .15] },
  { source: 'factory_robot', id: 'robot', ratios: [1, .5, .14] },
  { source: 'factory_props', id: 'crates', node: 'Crate_01', ratios: [1, .52, .15] },
  { source: 'factory_props', id: 'locker', node: 'Locker_01', ratios: [1, .52, .15] },
  { source: 'factory_props', id: 'forklift', node: 'Forklift_01', ratios: [1, .52, .15] },
];
const levels = ['high', 'medium', 'low'];
const triangleCount = (doc) => doc.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives())
  .reduce((count, primitive) => count + (primitive.getIndices() ?? primitive.getAttribute('POSITION')).getCount() / 3, 0);

function keepBranch(doc, name) {
  const node = doc.getRoot().listNodes().find((item) => item.getName() === name);
  if (!node) throw new Error(`Missing prop ${name}`);
  for (let child = node, parent = child.getParentNode(); parent; child = parent, parent = parent.getParentNode()) {
    for (const sibling of parent.listChildren()) if (sibling !== child) parent.removeChild(sibling);
  }
}

// The scan has disconnected patches and UV seams. Let mid/low tiers collapse
// across seams while retaining original vertex attributes on the remaining faces.
const scanSimplifier = {
  ...MeshoptSimplifier,
  simplify(indices, positions, stride, target, error) {
    return MeshoptSimplifier.simplifyWithAttributes(
      indices, positions, stride, new Float32Array(), 0, [], null, target, error, ['Permissive', 'Prune'],
    );
  },
};
const stats = {};
for (const { source, id, ratios, node } of sources) {
  const file = resolve(process.argv[2], source + '.glb');
  const original = await io.read(file);
  stats[source] ??= { bytes: (await stat(file)).size, triangles: triangleCount(original) };
  stats[id] = {};
  for (const [index, level] of levels.entries()) {
    const doc = index === 0 ? original : await io.read(file);
    if (node) keepBranch(doc, node);
    await doc.transform(prune(), dedup(), weld());
    if (ratios[index] < 1) await doc.transform(simplify({
      simplifier: id === 'installation' && index > 0 ? scanSimplifier : MeshoptSimplifier, ratio: ratios[index], error: index === 2 ? .075 : .025,
    }));
    const triangles = triangleCount(doc);
    const size = [id === 'crates' ? 768 : 1024, 512, 256][index];
    await doc.transform(
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 82, slots: /baseColorTexture|emissiveTexture/ }),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], lossless: true, slots: /normalTexture|metallicRoughnessTexture|occlusionTexture/ }),
      meshopt({ encoder: MeshoptEncoder, level: 'high' }),
    );
    const destination = resolve(output, `${id}-${level}.glb`);
    await io.write(destination, doc);
    const bytes = (await stat(destination)).size;
    stats[id][level] = { triangles, bytes };
    console.log(id, level, triangles, Math.round(bytes / 1024) + ' KiB');
  }
}
await writeFile(resolve(output, 'model-stats.json'), JSON.stringify(stats, null, 2) + '\n');
