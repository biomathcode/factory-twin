import { DEFAULT_QUERY_FILTER, findPath } from 'navcat';
import { generateSoloNavMesh } from 'navcat/blocks';
import { floor, obstacles, stations } from './floor-plan.js';

export function buildNavigation() {
  const positions = [];
  const indices = [];
  const { width, depth } = floor;
  const halfWidth = width / 2 - .45;
  const halfDepth = depth / 2 - .45;
  const xCuts = [-halfWidth, halfWidth];
  const zCuts = [-halfDepth, halfDepth];
  for (const item of obstacles) {
    xCuts.push(item.x - item.width / 2, item.x + item.width / 2);
    zCuts.push(item.z - item.depth / 2, item.z + item.depth / 2);
  }
  xCuts.sort((a, b) => a - b);
  zCuts.sort((a, b) => a - b);
  for (let x = 0; x < xCuts.length - 1; x++) {
    for (let z = 0; z < zCuts.length - 1; z++) {
      const [left, right] = [xCuts[x], xCuts[x + 1]];
      const [back, front] = [zCuts[z], zCuts[z + 1]];
      if (left < -halfWidth || right > halfWidth || back < -halfDepth || front > halfDepth) continue;
      if (right - left < 1e-5 || front - back < 1e-5) continue;
      if (obstacles.some((item) => Math.abs((left + right) / 2 - item.x) < item.width / 2
        && Math.abs((front + back) / 2 - item.z) < item.depth / 2)) continue;
      const offset = positions.length / 3;
      positions.push(left, 0, back, left, 0, front, right, 0, front, right, 0, back);
      indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
    }
  }

  const navMesh = generateSoloNavMesh({ positions: Float32Array.from(positions), indices: Uint32Array.from(indices) }, {
    cellSize: .18, cellHeight: .15, walkableRadiusWorld: .36, walkableRadiusVoxels: 2,
    walkableClimbWorld: .15, walkableClimbVoxels: 1, walkableHeightWorld: 1.8, walkableHeightVoxels: 12,
    walkableSlopeAngleDegrees: 35, borderSize: 0, minRegionArea: 8, mergeRegionArea: 20,
    maxSimplificationError: 1.15, maxEdgeLength: 18, maxVerticesPerPoly: 6,
    detailSampleDistance: 1, detailSampleMaxError: .15,
  }).navMesh;

  return (start, destination) => {
    const end = stations[destination].position;
    const result = findPath(navMesh, start, end, [.8, 1.2, .8], DEFAULT_QUERY_FILTER);
    const points = result.path?.map(({ position }) => position);
    const last = points?.at(-1);
    return result.success && last && Math.hypot(last[0] - end[0], last[2] - end[2]) < .45 ? points : null;
  };
}
