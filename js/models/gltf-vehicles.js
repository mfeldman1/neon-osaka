import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three/examples/jsm/libs/meshopt_decoder.module.js';

const raceModels = new Map();
const rivalModels = new Map();
const showroomModels = new Map();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

function loadModel(id, kind) {
  const cache = kind === 'race' ? raceModels : kind === 'rival' ? rivalModels : showroomModels;
  if (cache.has(id)) return cache.get(id);
  const promise = loader.loadAsync(`assets/vehicles/${id}/${kind}.glb`)
    .then(gltf => {
      const showroomPaint = gltf.userData?.showroomPaint;
      if (showroomPaint) gltf.scene.userData.showroomPaint = showroomPaint;
      cache.set(id, gltf.scene);
      return gltf.scene;
    })
    .catch(() => { cache.set(id, null); return null; });
  cache.set(id, promise);
  return promise;
}

export async function preloadRaceVehicles(defs, progress = () => {}) {
  await MeshoptDecoder.ready;
  let complete = 0;
  const requests = defs.flatMap(def => ['race', 'rival'].map(kind => ({ def, kind })));
  await Promise.all(requests.map(async ({ def, kind }) => {
    await loadModel(def.id, kind);
    progress(++complete, requests.length, `${def.id}/${kind}`);
  }));
}

export function getRaceModel(id) {
  const cached = raceModels.get(id);
  if (!cached || typeof cached.then !== 'undefined') return null;
  return cached.clone(true);
}

export function loadRaceModel(id) {
  return Promise.resolve(loadModel(id, 'race')).then(model => model?.clone(true) ?? null);
}

export function loadShowroomModel(id) {
  return Promise.resolve(loadModel(id, 'showroom')).then(model => model?.clone(true) ?? null);
}

function cloneMaterials(root, def) {
  const materials = new Map();
  const lights = { head: [], tail: [], brake: [], indicator: [] };
  root.traverse(object => {
    if (!object.isMesh || !object.material) return;
    const replace = material => {
      if (materials.has(material)) return materials.get(material);
      let copy;
      if (material.name === 'game_paint') {
        const paint = root.userData?.showroomPaint ?? {};
        copy = new THREE.MeshPhysicalMaterial({
          color: def.color, metalness: paint.metalness ?? 0.58, roughness: paint.roughness ?? 0.24,
          clearcoat: paint.clearcoat ?? 1, clearcoatRoughness: paint.clearcoatRoughness ?? 0.05,
          envMapIntensity: paint.envMapIntensity ?? 1.35,
        });
        copy.name = 'game_paint';
      } else {
        copy = material.clone();
        if (material.name.startsWith('game_')) {
          copy.transparent = material.name === 'game_glass';
          copy.opacity = material.name === 'game_glass' ? copy.opacity : 1;
          copy.depthWrite = true;
        }
        const role = /^game_light_(head|tail|brake|indicator|tail_brake)$/.exec(material.name)?.[1];
        if (role) {
          const roles = role === 'tail_brake' ? ['tail', 'brake'] : [role];
          roles.forEach(name => lights[name].push(copy));
          const primary = roles.includes('tail') ? 'tail' : roles[0];
          copy.emissive = new THREE.Color(primary === 'tail' || primary === 'brake' ? 0xff142c : primary === 'indicator' ? 0xff9e20 : 0xdff6ff);
          copy.emissiveIntensity = primary === 'brake' ? 0.65 : primary === 'tail' ? 1.2 : primary === 'indicator' ? 0.9 : 1.6;
          copy.color.set(primary === 'tail' || primary === 'brake' ? 0xff2838 : primary === 'indicator' ? 0xffb72e : 0xffffff);
        }
      }
      materials.set(material, copy);
      return copy;
    };
    object.material = Array.isArray(object.material) ? object.material.map(replace) : replace(object.material);
  });
  return lights;
}

function hideProceduralMeshes(model) {
  const preserved = new Set();
  for (const root of [model.rider, model.coldGasFx, model.plateHinge, ...(model.flames ?? [])]) root?.traverse(object => preserved.add(object));
  model.car.traverse(object => {
    if (object.isMesh && !preserved.has(object) && !object.userData.dynamic) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      const plate = materials.some(material => material?.map && object.geometry?.type === 'PlaneGeometry');
      if (!plate && object.layers.mask !== 2) object.visible = false;
    }
  });
  for (const wheel of model.wheels ?? []) wheel.visible = false;
  for (const part of model.steerParts ?? []) part.visible = false;
}

function attachWheels(root, parent, def) {
  const names = def.kind === 'bike'
    ? ['wheel_front', 'wheel_rear']
    : def.kind === 'truck'
      ? ['wheel_FL', 'wheel_FR', 'wheel_R1L', 'wheel_R1R', 'wheel_R2L', 'wheel_R2R']
      : ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'];
  const wheels = names.map(name => root.getObjectByName(name)).filter(Boolean);
  if (def.kind !== 'bike') {
    for (const wheel of wheels) parent.attach(wheel);
    return { wheels, steerParts: [] };
  }
  const front = root.getObjectByName('wheel_front');
  let steer = root.getObjectByName('steer');
  const rear = root.getObjectByName('wheel_rear');
  if (steer) {
    if (rear) parent.attach(rear);
    return { wheels, steerParts: [steer] };
  }
  for (const wheel of wheels) parent.attach(wheel);
  if (front) {
    steer = new THREE.Group();
    steer.name = 'gltf_steer_pivot';
    steer.position.set(front.position.x, front.position.y + def.wheelR * 2.05, front.position.z - def.wheelbase * 0.08);
    parent.add(steer);
    if (front.parent !== steer) steer.attach(front);
  }
  return { wheels, steerParts: front ? [steer] : [] };
}

function repositionHeadlights(root, model, def) {
  const headPositions = [];
  root.updateMatrixWorld(true);
  root.traverse(object => {
    if (!object.isMesh || !object.geometry) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (!materials.some(material => material?.name === 'game_light_head')) return;
    object.geometry.computeBoundingBox();
    const center = object.geometry.boundingBox.getCenter(new THREE.Vector3());
    headPositions.push(object.localToWorld(center));
  });
  if (!headPositions.length) return;
  const unique = [];
  for (const position of headPositions) {
    if (!unique.some(existing => existing.distanceTo(position) < 0.12)) unique.push(position.clone());
  }
  unique.sort((a, b) => a.x - b.x);
  const sprites = [];
  model.body.traverse(object => { if (object.isSprite) sprites.push(object); });
  sprites.sort((a, b) => a.position.x - b.position.x);
  sprites.forEach((sprite, index) => {
    const sourceIndex = sprites.length > 1 ? Math.round(index * (unique.length - 1) / (sprites.length - 1)) : Math.floor((unique.length - 1) / 2);
    const target = unique[sourceIndex].clone();
    if (unique.length === 1 && sprites.length > 1) target.x += (index - (sprites.length - 1) / 2) * def.width * 0.28;
    sprite.position.copy(model.body.worldToLocal(target));
  });
}

export function attachGltfVehicle(model, def, variant = 'race') {
  const cached = (variant === 'rival' ? rivalModels : raceModels).get(def.id);
  if (!cached || typeof cached.then !== 'undefined') return model;
  const wheelNames = def.kind === 'bike' ? ['wheel_front', 'wheel_rear']
    : def.kind === 'truck' ? ['wheel_FL', 'wheel_FR', 'wheel_R1L', 'wheel_R1R', 'wheel_R2L', 'wheel_R2R']
      : ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'];
  if (variant !== 'rival' && wheelNames.some(name => !cached.getObjectByName(name))) return model;
  const root = cached.clone(true);
  const lights = cloneMaterials(root, def);
  const bodyRoot = root.getObjectByName('vehicle_body') ?? root;
  const destination = def.kind === 'bike' ? model.leanRoot : model.body;
  hideProceduralMeshes(model);
  const bikeWheelParts = variant !== 'rival' && def.kind === 'bike' ? attachWheels(root, model.leanRoot, def) : null;
  destination.add(bodyRoot);
  const wheelParts = variant === 'rival' ? { wheels: [], steerParts: [] } : bikeWheelParts ?? attachWheels(root, model.car, def);
  model.wheels = wheelParts.wheels;
  if (def.kind === 'bike' && wheelParts.steerParts.length) model.steerParts = wheelParts.steerParts;
  model.gameLights = lights;
  model.gltfRoot = root;
  repositionHeadlights(bodyRoot, model, def);
  return model;
}

export function applyGltfVehiclePaint(root, def) {
  cloneMaterials(root, def);
  root.traverse(object => { if (object.isMesh) object.castShadow = object.receiveShadow = true; });
  return root;
}
