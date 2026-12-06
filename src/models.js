import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { box } from './factory-shell.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const transfers = new Map();
const levels = ['high', 'medium', 'low'];
const scratchSize = new THREE.Vector3();
const scratchCenter = new THREE.Vector3();
const scratchDimensions = new THREE.Vector3();

function getModel(id, level) {
  const file = `${id}-${level}.glb`;
  if (!transfers.has(file)) {
    const pending = loader.loadAsync(`${import.meta.env.BASE_URL}assets/${file}`).then(({ scene }) => {
      scene.updateMatrixWorld(true);
      return { scene, bounds: new THREE.Box3().setFromObject(scene) };
    });
    transfers.set(file, pending);
  }
  return transfers.get(file);
}

function proxy(item) {
  const group = new THREE.Group();
  const { id, width, depth, color } = item;
  if (id === 'installation') {
    box(group, '#5e6d73', 0, .21, 0, width * .93, .42, depth * .93);
    for (const x of [-width * .28, 0, width * .28]) {
      box(group, color, x, 1.03, 0, width * .21, 1.66, depth * .65);
      box(group, '#8a9695', x, 1.95, 0, width * .22, .18, depth * .66);
    }
  } else if (id === 'conveyor') {
    box(group, color, 0, .9, 0, width * .9, .25, depth * .6);
    for (const x of [-width * .38, width * .38]) box(group, '#536168', x, .43, 0, .21, .86, depth * .52);
  } else {
    box(group, color, 0, .5, 0, width * .57, 1, depth * .62);
  }
  return group;
}

export function makeEquipment(scene, item, invalidate, onAsset, compile) {
  const root = new THREE.Group();
  root.position.set(item.x, 0, item.z);
  root.rotation.y = item.angle;
  root.matrixAutoUpdate = false;
  root.updateMatrix();
  scene.add(root);
  const placeholder = proxy(item);
  placeholder.matrixAutoUpdate = false;
  placeholder.updateMatrix();
  root.add(placeholder);

  const loaded = new Map();
  const pending = new Set();
  let target = 'low';
  let visible;

  function showBest() {
    let available;
    for (let index = levels.indexOf(target); index < levels.length; index++) {
      if (loaded.has(levels[index])) {
        available = levels[index];
        break;
      }
    }
    if (available === visible || !available) return;
    for (const [level, model] of loaded) model.visible = level === available;
    visible = available;
    root.userData.lod = visible;
    placeholder.visible = false;
    invalidate(true);
  }

  function request(level) {
    if (loaded.has(level) || pending.has(level)) return;
    pending.add(level);
    getModel(item.id, level).then(async ({ scene: template, bounds }) => {
      const model = template.clone(true);
      bounds.getSize(scratchSize);
      bounds.getCenter(scratchCenter);
      const alternate = item.id === 'conveyor' && scratchSize.z > scratchSize.x;
      const rotate = alternate ? Math.PI / 2 : 0;
      const wrapper = new THREE.Group();
      scratchDimensions.set(alternate ? scratchSize.z : scratchSize.x, scratchSize.y, alternate ? scratchSize.x : scratchSize.z);
      const localWidth = item.id === 'locker' ? item.depth : item.width;
      const localDepth = item.id === 'locker' ? item.width : item.depth;
      const maxHeight = { installation: 6.1, conveyor: 3.2, robot: 3.65, crates: 2.1, locker: 2.2, forklift: 2.5 }[item.id];
      const scale = Math.min(localWidth * .93 / scratchDimensions.x, localDepth * .93 / scratchDimensions.z, maxHeight / scratchDimensions.y);
      const centered = new THREE.Group();
      centered.position.set(-scratchCenter.x, -bounds.min.y, -scratchCenter.z);
      centered.add(model);
      centered.matrixAutoUpdate = false;
      centered.updateMatrix();
      wrapper.rotation.y = rotate;
      wrapper.scale.setScalar(scale);
      wrapper.add(centered);
      wrapper.matrixAutoUpdate = false;
      wrapper.updateMatrix();
      model.traverse((node) => {
        node.matrixAutoUpdate = false;
        node.updateMatrix();
        if (!node.isMesh) return;
        if (item.id === 'installation' && node.material.metalness > .6) {
          node.material = node.material.clone();
          node.material.metalness = .25;
        }
        node.castShadow = true;
        node.receiveShadow = true;
      });
      wrapper.visible = true;
      if (compile) await compile(wrapper);
      wrapper.visible = false;
      root.add(wrapper);
      loaded.set(level, wrapper);
      showBest();
      if (level === 'low') onAsset(true);
    }).catch((error) => {
      console.error(`Could not load ${item.id} ${level}`, error);
      if (level === 'low') onAsset(false);
    });
  }

  request('low');
  return {
    id: item.id,
    get level() { return visible ?? 'proxy'; },
    update(distance, quality) {
      const preferred = quality === 'economy' ? 'low' : distance < 26 ? 'high' : distance < 54 ? 'medium' : 'low';
      target = preferred;
      request(preferred);
      showBest();
    },
  };
}
