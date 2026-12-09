import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import {buildCarriage, placard} from '../pulaski/demo/carriage.js';
import {aisle, fitDoors, servicePose} from '../pulaski/demo/service.js';
import {brakeSpray} from '../pulaski/demo/sparks.js';

const stationURL = new URL('../pulaski/demo/station-v4.glb', import.meta.url);
const modelURL = new URL('../pulaski/demo/bear-run.glb', import.meta.url);

export async function start(state) {
  const stage = document.querySelector('#stage');
  const idle = document.querySelector('#idle');
  const walk = document.querySelector('#walk');
  const run = document.querySelector('#run');
  const pause = document.querySelector('#pause');
  const reset = document.querySelector('#reset');
  const buttons = [idle, walk, run, pause, reset];

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch (error) {
    throw new Error('webgl', { cause: error });
  }

  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Orbit around Crowned Bear');
  canvas.setAttribute('aria-describedby', 'orbit-help');
  canvas.setAttribute('aria-keyshortcuts', 'I W R');
  canvas.hidden = true;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  let gltf;
  try {
    const response = await fetch(modelURL, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Model request returned ${response.status}`);
    const bytes = await response.arrayBuffer();
    if (state.dataset.state !== 'error') state.textContent = 'Preparing textures and clips…';
    gltf = await new GLTFLoader().parseAsync(bytes, new URL('.', modelURL).href);
    const textures = await gltf.parser.getDependencies('texture');
    if (!textures.length || textures.length !== gltf.parser.json.textures.length || textures.some((texture) => !texture?.image)) {
      throw new Error('textures');
    }
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  const idleClip = THREE.AnimationClip.findByName(gltf.animations, 'Idle');
  const walkClip = THREE.AnimationClip.findByName(gltf.animations, 'Walk');
  const runClip = THREE.AnimationClip.findByName(gltf.animations, 'Run');
  if (!idleClip || !walkClip || !runClip) {
    renderer.dispose();
    throw new Error('The GLB is missing an animation clip.');
  }

  const scene = new THREE.Scene();
  const station = await new GLTFLoader().loadAsync(stationURL.href);
  const car = station.scene.getObjectByName('PulaskiCar');
  const cabin = buildCarriage();
  cabin.position.z = aisle;
  scene.add(station.scene, cabin, gltf.scene);
  const moveDoors = fitDoors(car, cabin);
  const spray = brakeSpray(scene);
  let serviceTime = 5;
  function updateTrain(dt) {
    serviceTime = (serviceTime + dt) % 37;
    const pose = servicePose(serviceTime);
    car.position.x = cabin.position.x = pose.x;
    moveDoors(pose.open);
    spray(pose, serviceTime);
  }
  updateTrain(0);
  const sign = placard('LAST TRAIN', 'WALK THROUGH', 1.15, .32);
  sign.position.set(2.7, .04, 1.88);
  sign.rotation.x = -Math.PI / 2;
  scene.add(sign);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.add(new THREE.HemisphereLight(0xe5ddff, 0xc9abba, 1.65));
  for (const [color, intensity, position] of [
    [0xffe5ce, 1.8, [3, 6, 5]], [0x99baff, 1.55, [-4, 3, -3]]
  ]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(...position);
    scene.add(light);
  }
  for (const x of [-9.5, -2.65, 2.65, 9.5]) {
    const lamp = new THREE.PointLight(0xffb45d, 29, 6, 2);
    lamp.position.set(x, 3.23, -1.62);
    scene.add(lamp);
  }
  const mixer = new THREE.AnimationMixer(gltf.scene);
  mixer.clipAction(idleClip).play();
  mixer.update(0);
  const bear = new THREE.Box3().setFromObject(gltf.scene, true);
  const scale = 1.38 / (bear.max.y - bear.min.y);
  gltf.scene.scale.setScalar(scale);
  gltf.scene.position.set(5.4, -bear.min.y * scale, .8);
  mixer.stopAllAction();
  const bounds = new THREE.Box3().setFromObject(station.scene, true);
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const camera = new THREE.PerspectiveCamera(36, 1, .015, sphere.radius * 60);
  const profile = new THREE.Vector3(.5, .55, 1).normalize();
  stage.prepend(canvas);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.minDistance = 0.65;
  orbit.maxDistance = sphere.radius * 16;

  function fitView() {
    const halfHeight = THREE.MathUtils.degToRad(camera.fov / 2);
    const halfWidth = Math.atan(Math.tan(halfHeight) * camera.aspect);
    orbit.target.set(5.4, .7, .8);
    camera.position.copy(orbit.target).add(profile);
    camera.lookAt(orbit.target);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    let distance = 0;
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          const delta = new THREE.Vector3(x, y, z).sub(orbit.target);
          distance = Math.max(distance, delta.dot(profile) + 1.06 * Math.max(
            Math.abs(delta.dot(right)) / Math.tan(halfWidth),
            Math.abs(delta.dot(up)) / Math.tan(halfHeight)));
        }
      }
    }
    camera.position.copy(orbit.target).addScaledVector(profile, distance);
    orbit.update();
  }

  let previousAspect = 0;
  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (width === 0 || height === 0) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (Math.abs(previousAspect - camera.aspect) > 0.1) {
      fitView();
      previousAspect = camera.aspect;
    }
  }

  canvas.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const clipButton = { i: idle, w: walk, r: run }[event.key.toLowerCase()];
    if (clipButton) {
      event.preventDefault();
      clipButton.click();
      return;
    }
    const movement = {
      ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0],
      ArrowUp: [0, -0.12], ArrowDown: [0, 0.12],
    }[event.key];
    if (!Array.isArray(movement)) return;
    event.preventDefault();
    const offset = camera.position.clone().sub(orbit.target);
    const angle = new THREE.Spherical().setFromVector3(offset);
    angle.theta += movement[0];
    angle.phi += movement[1];
    angle.makeSafe();
    camera.position.copy(orbit.target).add(offset.setFromSpherical(angle));
    orbit.update();
  });

  const idleAction = mixer.clipAction(idleClip);
  const walkAction = mixer.clipAction(walkClip);
  const runAction = mixer.clipAction(runClip);
  let currentAction;
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function select(action) {
    if (action === currentAction) return;
    currentAction?.stop();
    currentAction = action;
    action.reset().play();
    mixer.update(0);
    idle.setAttribute('aria-pressed', String(action === idleAction));
    run.setAttribute('aria-pressed', String(action === runAction));
    walk.setAttribute('aria-pressed', String(action === walkAction));
  }

  function updatePauseLabel() {
    pause.textContent = paused ? 'Play' : 'Pause';
  }

  idle.addEventListener('click', () => select(idleAction));
  run.addEventListener('click', () => select(runAction));
  walk.addEventListener('click', () => select(walkAction));
  pause.addEventListener('click', () => {
    paused = !paused;
    updatePauseLabel();
  });
  reset.addEventListener('click', fitView);

  const observer = new ResizeObserver(resize);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    observer.disconnect();
    buttons.forEach((button) => { button.disabled = true; });
    state.textContent = 'The 3D view stopped. Reload to restart it.';
    state.dataset.state = 'error';
    state.hidden = false;
  });

  const initialClip = new URLSearchParams(location.search).get('clip');
  const initialActions = new Map([['walk', walkAction], ['run', runAction]]);
  select(initialActions.get(initialClip) ?? idleAction);
  updatePauseLabel();
  canvas.hidden = false;
  resize();
  renderer.render(scene, camera);
  observer.observe(stage);
  delete state.dataset.state;
  state.hidden = true;
  buttons.forEach((button) => { button.disabled = false; });

  let previousTime;
  renderer.setAnimationLoop((time) => {
    const elapsed = previousTime === undefined ? 0 : (time - previousTime) / 1000;
    previousTime = time;
    if (!paused) {
      const dt = Math.min(elapsed, 0.1);
      mixer.update(dt);
      updateTrain(dt);
    }
    renderer.render(scene, camera);
  });
}
