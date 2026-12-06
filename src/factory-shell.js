import * as THREE from 'three/webgpu';
import { equipment, stations } from './floor-plan.js';

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const materials = new Map();
const signGeometries = new Map();

export function box(parent, color, x, y, z, width, height, depth, options = {}) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .84 }));
  const mesh = new THREE.Mesh(unitBox, materials.get(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  mesh.castShadow = options.shadow ?? true;
  mesh.receiveShadow = options.shadow ?? true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  parent.add(mesh);
  return mesh;
}

function batchedBoxes(parent, color, entries, shadow = true) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: .87 });
  const batch = new THREE.InstancedMesh(unitBox, material, entries.length);
  const dummy = new THREE.Object3D();
  entries.forEach(([x, y, z, width, height, depth, angle = 0], index) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(width, height, depth);
    dummy.rotation.y = angle;
    dummy.updateMatrix();
    batch.setMatrixAt(index, dummy.matrix);
  });
  batch.castShadow = shadow;
  batch.receiveShadow = shadow;
  batch.matrixAutoUpdate = false;
  batch.updateMatrix();
  batch.computeBoundingSphere();
  parent.add(batch);
}

function sign(parent, text, color, background, width, x, y, z, rotation) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 104;
  const context = canvas.getContext('2d');
  context.fillStyle = background;
  context.fillRect(0, 0, 512, 104);
  context.font = '700 58px system-ui';
  context.textBaseline = 'middle';
  context.textAlign = 'center';
  context.fillStyle = color;
  context.fillText(text, 256, 55);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const height = width * 104 / 512;
  const key = `${width}:${height}`;
  if (!signGeometries.has(key)) signGeometries.set(key, new THREE.PlaneGeometry(width, height));
  const mesh = new THREE.Mesh(signGeometries.get(key), new THREE.MeshBasicMaterial({
    map: texture, transparent: background === 'transparent', polygonOffset: true, polygonOffsetFactor: -1,
  }));
  mesh.position.set(x, y, z);
  mesh.rotation.x = rotation;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  parent.add(mesh);
}

function paintBay(parent, item, bayEdges) {
  const { x, z, width, depth, zone } = item;
  for (const dz of [-depth / 2, depth / 2]) bayEdges.push([x, .025, z + dz, width, .012, .07]);
  for (const dx of [-width / 2, width / 2]) bayEdges.push([x + dx, .025, z, .07, .012, depth]);
  sign(parent, zone.toUpperCase(), '#e6e6d9', '#78878b', 3, x, .035, z + depth / 2 + .5, -Math.PI / 2);
}

export function makeFactoryShell(scene) {
  const shell = new THREE.Group();
  shell.matrixAutoUpdate = false;
  shell.updateMatrix();
  scene.add(shell);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(230, 230), new THREE.MeshStandardMaterial({ color: '#dce4e7', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.91;
  ground.receiveShadow = true;
  ground.matrixAutoUpdate = false;
  ground.updateMatrix();
  scene.add(ground);
  const grid = new THREE.GridHelper(180, 90, '#b9c7cd', '#cbd5d9');
  grid.position.y = -.895;
  grid.matrixAutoUpdate = false;
  grid.updateMatrix();
  scene.add(grid);

  box(shell, '#4e5d65', 0, -.49, 0, 30.5, .78, 22.5);
  box(shell, '#d0d1c7', 0, -.085, 0, 30, .17, 22);
  box(shell, '#78858b', 0, -.52, 11.28, 29.8, .22, .055);
  box(shell, '#78858b', 15.28, -.52, 0, .055, .22, 21.8);

  const seams = [];
  for (let x = -12; x < 15; x += 3) seams.push([x, .006, 0, .025, .01, 22]);
  for (let z = -9; z < 11; z += 3) seams.push([0, .007, z, 30, .01, .023]);
  batchedBoxes(shell, '#aeb2a9', seams, false);

  box(shell, '#66747b', 0, .49, -10.85, 30, .98, .34);
  box(shell, '#66747b', -14.85, .49, -.05, .34, .98, 21.4);
  box(shell, '#a6a8a0', 0, 2.57, -10.91, 30, 3.2, .17);
  box(shell, '#a6a8a0', -14.91, 2.3, -.15, .17, 2.7, 21.2);
  box(shell, '#425361', 0, 4.22, -10.8, 30.25, .28, .48);
  box(shell, '#425361', -14.8, 3.77, -.1, .48, .27, 21.6);
  const columns = [];
  const glass = [];
  const mullions = [];
  const panels = [];
  for (let x = -14.6; x <= 15; x += 4.9) {
    columns.push([x, 2.12, -10.62, .28, 4.24, .36]);
    if (x > 10.5) continue;
    glass.push([x + 2.45, 2.7, -10.79, 4.24, 1.23, .1]);
    panels.push([x + 2.45, 1.29, -10.69, 4.1, .06, .09]);
    for (let i = 0; i < 5; i++) mullions.push([x + .34 + i * 1.055, 2.7, -10.72, .071, 1.27, .06]);
    for (const y of [2.1, 2.7, 3.3]) mullions.push([x + 2.45, y, -10.72, 4.3, .055, .06]);
  }
  for (let z = -10.5; z < 11; z += 4.2) {
    columns.push([-14.65, 1.82, z, .36, 3.64, .28]);
    if (z > 7) continue;
    glass.push([-14.79, 2.49, z + 2.1, .10, 1.13, 3.65]);
    for (let i = 0; i < 5; i++) mullions.push([-14.72, 2.49, z + .26 + i * .92, .06, 1.17, .064]);
    for (const y of [1.92, 2.49, 3.05]) mullions.push([-14.72, y, z + 2.1, .06, .05, 3.69]);
  }
  batchedBoxes(shell, '#52636e', columns);
  batchedBoxes(shell, '#7497a6', glass, false);
  batchedBoxes(shell, '#3a4f5b', mullions, false);
  batchedBoxes(shell, '#858a86', panels, false);

  const beams = [];
  const lights = [];
  for (const x of [-12.1, -4.9, 3.2, 11.5]) {
    beams.push([x, 4.21, -8.73, .17, .21, 4.55]);
    for (const z of [-9.75, -7.2]) lights.push([x, 4.06, z, .47, .10, 1.55]);
  }
  beams.push([0, 4.2, -6.5, 29.7, .16, .19]);
  batchedBoxes(shell, '#5b6f7b', beams);
  batchedBoxes(shell, '#f2efe2', lights, false);

  const bayEdges = [];
  for (const item of equipment) paintBay(shell, item, bayEdges);
  batchedBoxes(shell, '#b8a568', bayEdges, false);
  const yellow = [];
  for (let z = -9.8; z < 10.6; z += .95) {
    yellow.push([-2.35, .022, z, .075, .012, .52], [1.35, .022, z, .075, .012, .52]);
  }
  for (let x = -12; x < 13; x += .95) {
    yellow.push([x, .023, 8.12, .52, .012, .075], [x, .023, 9.72, .52, .012, .075]);
  }
  batchedBoxes(shell, '#d2a944', yellow, false);
  sign(shell, 'KEEP CLEAR', '#f7eee0', '#65777d', 3.15, -.5, .028, 6.65, -Math.PI / 2);
  sign(shell, '01  /  PRODUCTION HALL', '#e2e8eb', '#48616d', 6.55, 0, 3.79, -10.68, 0);

  const { position: [exitX, , exitZ] } = stations.exit;
  box(shell, '#496e5e', exitX, .02, exitZ, 2.75, .024, 2.65);
  sign(shell, 'EXIT A  →', '#f4faf4', '#34664f', 2.1, exitX, .043, exitZ, -Math.PI / 2);
  box(shell, '#435560', 14.6, 1.05, 8.85, .14, 2.1, 2.6);
  box(shell, '#758782', 14.51, 1.02, 8.85, .08, 1.97, 2.19);

  const { position: [alarmX, , alarmZ] } = stations.alarm;
  box(shell, '#4e6067', alarmX, .67, alarmZ - .65, .15, 1.34, .15);
  box(shell, '#ae3e2d', alarmX, 1.46, alarmZ - .65, .41, .4, .25);
  box(shell, '#eee8db', alarmX, 1.46, alarmZ - .51, .17, .15, .028);

  const { position: [extX, , extZ] } = stations.extinguisher;
  box(shell, '#374a50', extX - .65, .05, extZ, .72, .10, .7);
  const extinguisher = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .85, 14), new THREE.MeshStandardMaterial({ color: '#ce4631', roughness: .44 }));
  extinguisher.position.set(extX - .65, .57, extZ);
  extinguisher.castShadow = true;
  extinguisher.matrixAutoUpdate = false;
  extinguisher.updateMatrix();
  shell.add(extinguisher);
  box(shell, '#2f383a', extX - .65, 1.044, extZ, .31, .11, .14);
  box(shell, '#eee7d5', extX - .65, .64, extZ + .185, .20, .26, .025);

  const bumpers = [];
  for (const [x, z] of [[2.4, -7.3], [10.34, -7.3], [5.5, -.1], [10.55, -.1], [5.5, 4.39], [10.55, 4.39]]) {
    bumpers.push([x, .37, z, .12, .74, .12]);
  }
  batchedBoxes(shell, '#c28c34', bumpers);
  return shell;
}
