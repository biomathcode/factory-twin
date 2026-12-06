import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { equipment, secondary, stations } from './floor-plan.js';
import { box, makeFactoryShell } from './factory-shell.js';
import { makeEquipment } from './models.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const v3 = (point) => new THREE.Vector3(...point);
const routeDashGeometry = new THREE.BoxGeometry(.24, .038, .105);
const dashDummy = new THREE.Object3D();
const focusDirection = new THREE.Vector3();
const MAX_IN_FLIGHT_FRAMES = 2;
const MAX_IN_FLIGHT_AGE_MS = 50;

export async function createFactoryScene(viewport, onAsset) {
  const renderer = new THREE.WebGPURenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  await renderer.init();
  viewport.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dce4e7');
  const camera = new THREE.OrthographicCamera(-20, 20, 13, -13, .1, 140);
  const target = new THREE.Vector3(0, .45, 0);
  let mode = 'orbit';
  let quality = 'auto';
  let frame = 0;
  let last = 0;
  let timing = 0;
  let highlightedPin = '';
  let upgrading = false;
  let lastTriangles = '';
  let lastDrawCalls = '';
  let lastLod = '';
  const allEquipment = [...equipment, ...secondary];
  const projected = new THREE.Vector3();
  const inFlightSubmitTimes = [];

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  scene.environment = pmrem.fromScene(environment, .06).texture;
  scene.environmentIntensity = .72;
  environment.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#f1f9ff', '#7f746b', 1.65));
  const key = new THREE.DirectionalLight('#fff4dd', 2.65);
  key.position.set(-19, 28, 13);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -23, right: 23, top: 21, bottom: -21, near: .5, far: 72 });
  key.shadow.normalBias = .045;
  key.shadow.bias = -.0004;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  scene.add(key);
  makeFactoryShell(scene);
  const assetCount = equipment.length + secondary.length;
  let settled = 0;
  const compileObject = (object) => renderer.compileAsync(object, camera, scene);
  const models = allEquipment.map((item) => makeEquipment(scene, item, invalidate, (success) => {
    onAsset(success, ++settled, assetCount);
    if (settled === assetCount) {
      const promote = () => { upgrading = true; invalidate(); };
      if ('requestIdleCallback' in window) window.requestIdleCallback(promote, { timeout: 500 });
      else setTimeout(promote, 100);
    }
  }, compileObject));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minZoom = .65;
  controls.maxZoom = 3.2;
  controls.minPolarAngle = .16;
  controls.maxPolarAngle = Math.PI / 2.36;
  controls.enableDamping = false;
  controls.addEventListener('change', () => invalidate());

  const avatar = new THREE.Group();
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.39, 20), new THREE.MeshBasicMaterial({ color: '#33484f', opacity: .28, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .031;
  shadow.matrixAutoUpdate = false;
  shadow.updateMatrix();
  avatar.add(shadow);
  const uniform = new THREE.MeshStandardMaterial({ color: '#f5ae49', roughness: .7 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8), uniform);
  head.position.y = 1.55;
  head.matrixAutoUpdate = false;
  head.updateMatrix();
  avatar.add(head);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.19, .42, 3, 9), uniform);
  body.position.y = 1.04;
  body.matrixAutoUpdate = false;
  body.updateMatrix();
  avatar.add(body);
  for (const x of [-.1, .1]) box(avatar, '#314d68', x, .4, 0, .14, .7, .19, { shadow: false });
  avatar.position.copy(v3(stations.start.position));
  scene.add(avatar);
  avatar.visible = false;

  const marker = new THREE.Mesh(new THREE.RingGeometry(.54, .65, 28), new THREE.MeshBasicMaterial({ color: '#22a4b8', side: THREE.DoubleSide }));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  marker.position.y = .046;
  scene.add(marker);

  const hazard = new THREE.Group();
  hazard.position.set(7.2, .38, 3.19);
  const hot = new THREE.MeshBasicMaterial({ color: '#ff6d26' });
  const warm = new THREE.MeshBasicMaterial({ color: '#ffb741' });
  const flame = new THREE.ConeGeometry(.34, 1.1, 8);
  const flames = Array.from({ length: 5 }, (_, index) => {
    const part = new THREE.Mesh(flame, index % 2 ? hot : warm);
    part.position.set(Math.sin(index * 2.5) * .34, .6, Math.cos(index * 2.5) * .26);
    part.rotation.z = (index - 2) * .13;
    hazard.add(part);
    return part;
  });
  const smoke = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 1), new THREE.MeshBasicMaterial({
    color: '#5d6871', transparent: true, opacity: .38, depthWrite: false,
  }));
  smoke.position.y = 2.4;
  hazard.add(smoke);
  hazard.visible = false;
  scene.add(hazard);

  const pins = [...viewport.querySelectorAll('[data-pin]')].map((element) => {
    const item = equipment.find(({ id }) => id === element.dataset.pin);
    const station = stations[element.dataset.pin];
    const heights = { installation: 5.65, conveyor: 2.5, robot: 3.8, crates: 2.15 };
    const anchor = item ? new THREE.Vector3(item.x, heights[item.id], item.z) : v3(station.position).setY(1.05);
    return { element, anchor, station: Boolean(station), lastHidden: element.hidden, lastLeft: '', lastTop: '' };
  });
  let route;
  let travel;
  let routeVisible = true;
  const routeMaterial = new THREE.MeshBasicMaterial({ color: '#1497ba' });

  function invalidate(shadowUpdate = false) {
    if (shadowUpdate) key.shadow.needsUpdate = true;
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (inFlightSubmitTimes.length >= MAX_IN_FLIGHT_FRAMES && (now - inFlightSubmitTimes[0]) >= MAX_IN_FLIGHT_AGE_MS) {
      invalidate();
      return;
    }
    const dt = Math.min((now - last) / 1000 || 0, .05);
    last = now;
    timing += dt;
    if (travel) {
      const destination = travel.points[travel.index];
      const distance = avatar.position.distanceTo(destination);
      const speed = 9;
      if (distance <= speed * dt) {
        avatar.position.copy(destination);
        travel.index += 1;
        if (travel.index === travel.points.length) {
          const { resolve } = travel;
          travel = undefined;
          resolve(true);
        }
      } else {
        avatar.position.lerp(destination, speed * dt / distance);
      }
    }
    if (hazard.visible && !reducedMotion.matches) {
      flames.forEach((part, i) => part.scale.y = .78 + Math.sin(timing * 7 + i * .8) * .23);
      smoke.position.y = 2.25 + Math.sin(timing * 1.8) * .23;
    }
    if (upgrading) {
      allEquipment.forEach((item, index) => {
        const distance = Math.hypot(camera.position.x - item.x, camera.position.y * .68, camera.position.z - item.z) / camera.zoom;
        models[index].update(distance, quality);
      });
    }
    renderer.render(scene, camera);
    const queue = renderer.backend.device?.queue;
    if (queue) {
      inFlightSubmitTimes.push(now);
      queue.onSubmittedWorkDone().then(() => {
        inFlightSubmitTimes.shift();
      }).catch(() => {
        inFlightSubmitTimes.length = 0;
      });
    }
    const triangles = String(renderer.info.render.triangles);
    if (triangles !== lastTriangles) {
      viewport.dataset.triangles = triangles;
      lastTriangles = triangles;
    }
    const drawCalls = String(renderer.info.render.calls);
    if (drawCalls !== lastDrawCalls) {
      viewport.dataset.drawCalls = drawCalls;
      lastDrawCalls = drawCalls;
    }
    const lod = models.map(({ id, level }) => id + ':' + level).join(',');
    if (lod !== lastLod) {
      viewport.dataset.lod = lod;
      lastLod = lod;
    }
    for (const pin of pins) {
      const { element, anchor, station } = pin;
      projected.copy(anchor).project(camera);
      const inFrame = Math.abs(projected.x) < .98 && Math.abs(projected.y) < .92;
      const hidden = !inFrame || (station ? element.dataset.pin !== highlightedPin : Boolean(highlightedPin));
      if (hidden !== pin.lastHidden) {
        element.hidden = hidden;
        pin.lastHidden = hidden;
      }
      if (!hidden) {
        const left = `${(projected.x * .5 + .5) * 100}%`;
        const top = `${(-projected.y * .5 + .5) * 100}%`;
        if (left !== pin.lastLeft) {
          element.style.left = left;
          pin.lastLeft = left;
        }
        if (top !== pin.lastTop) {
          element.style.top = top;
          pin.lastTop = top;
        }
      }
    }
    if (travel || (hazard.visible && !reducedMotion.matches)) invalidate();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    const aspect = width / height;
    const heightView = Math.max(24.8, 37.4 / aspect);
    camera.left = -heightView * aspect / 2;
    camera.right = heightView * aspect / 2;
    camera.top = heightView / 2;
    camera.bottom = -heightView / 2;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, quality === 'economy' ? 1 : 1.5));
    renderer.setSize(width, height);
    invalidate(true);
  }
  new ResizeObserver(resize).observe(viewport);
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    invalidate();
  });
  reducedMotion.addEventListener('change', () => invalidate());

  function view(kind) {
    mode = kind;
    controls.target.copy(target);
    camera.position.set(...(mode === 'plan' ? [0, 47, .001] : [29, 27, 33]));
    camera.zoom = 1;
    controls.minPolarAngle = mode === 'plan' ? 0 : .16;
    controls.enableRotate = mode !== 'plan';
    camera.updateProjectionMatrix();
    controls.update();
    invalidate();
  }

  function clearRoute() {
    if (!route) return;
    route.dispose();
    scene.remove(route);
    route = undefined;
  }

  view('orbit');
  resize();
  avatar.visible = true;
  marker.visible = true;
  hazard.visible = true;
  await renderer.compileAsync(scene, camera);
  avatar.visible = false;
  marker.visible = false;
  hazard.visible = false;

  return {
    view,
    zoom(factor) {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
      camera.updateProjectionMatrix();
      invalidate();
    },
    focus(item) {
      focusDirection.subVectors(camera.position, controls.target);
      controls.target.set(item.x, 1.4, item.z);
      camera.position.copy(controls.target).add(focusDirection);
      camera.zoom = 2.05;
      camera.updateProjectionMatrix();
      controls.update();
      invalidate();
    },
    quality(value) {
      quality = value;
      renderer.shadowMap.enabled = value !== 'economy';
      if (renderer.shadowMap.enabled) key.shadow.needsUpdate = true;
      resize();
    },
    highlight(station) {
      highlightedPin = station;
      marker.visible = Boolean(station);
      if (station) marker.position.set(stations[station].position[0], .046, stations[station].position[2]);
      invalidate();
    },
    incident(value) {
      const visible = value === 'small' || value === 'spreading';
      hazard.visible = visible;
      smoke.visible = value === 'spreading';
      hazard.scale.setScalar(value === 'spreading' ? 1.55 : 1);
      invalidate();
    },
    start() {
      if (travel) travel.resolve(false);
      travel = undefined;
      clearRoute();
      avatar.position.copy(v3(stations.start.position));
      avatar.visible = true;
      invalidate();
    },
    stop() {
      if (travel) travel.resolve(false);
      travel = undefined;
      clearRoute();
      avatar.visible = false;
      invalidate();
    },
    routeVisible(value) {
      routeVisible = value;
      if (route) route.visible = value;
      invalidate();
    },
    travel(points) {
      clearRoute();
      const dashMatrices = [];
      for (let index = 1; index < points.length; index++) {
        const a = v3(points[index - 1]).setY(.06);
        const b = v3(points[index]).setY(.06);
        const distance = a.distanceTo(b);
        const dashCount = Math.ceil(distance / .52);
        const yaw = -Math.atan2(b.z - a.z, b.x - a.x);
        for (let dash = 0; dash < dashCount; dash++) {
          dashDummy.position.copy(a).lerp(b, (dash + .5) / dashCount);
          dashDummy.rotation.set(0, yaw, 0);
          dashDummy.updateMatrix();
          dashMatrices.push(dashDummy.matrix.clone());
        }
      }
      route = new THREE.InstancedMesh(routeDashGeometry, routeMaterial, dashMatrices.length);
      for (let index = 0; index < dashMatrices.length; index++) {
        route.setMatrixAt(index, dashMatrices[index]);
      }
      route.matrixAutoUpdate = false;
      route.updateMatrix();
      route.computeBoundingSphere();
      route.visible = routeVisible;
      scene.add(route);
      invalidate();
      if (reducedMotion.matches) {
        avatar.position.copy(v3(points.at(-1))).setY(.027);
        return Promise.resolve(true);
      }
      return new Promise((resolve) => {
        travel = { points: points.map((point) => v3(point).setY(.027)), index: 0, resolve };
      });
    },
  };
}
