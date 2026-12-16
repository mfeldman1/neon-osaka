import * as THREE from 'three';
import { buildCar } from './car.js';
import { buildCountach } from './models/countach.js';
import { buildP911 } from './models/p911.js';
import { buildMclaren } from './models/mclaren.js';
import { buildPlaid } from './models/plaid.js';
import { buildRoadster } from './models/roadster.js';
import { buildDucati } from './models/ducati.js';
import { buildBmwBike } from './models/bmwbike.js';
import { buildSemi } from './models/semi.js';
import { attachGltfVehicle } from './models/gltf-vehicles.js';

// vmax is stored in m/s; accel is the game's calibrated drive input.
const specs = [
  ['countach', 'Lamborghini Countach', 'car', 'v12', 'V12 legend', 1490, 335, 295, 4.7, 8.9, 2.45, 5, 12, 4.14, 2.0, 0.34, 0xb92836],
  ['p911', 'Porsche 911 Turbo S', 'car', 'flat6', 'Precision boost', 1640, 478, 330, 2.7, 16.8, 2.45, 8, 13, 4.54, 1.9, 0.35, 0x547e9c],
  ['mclaren', 'McLaren 720S', 'car', 'v8', 'Carbon missile', 1419, 530, 341, 2.9, 16.4, 2.67, 7, 13.5, 4.54, 1.93, 0.35, 0xe58728],
  ['plaid', 'Tesla Model S Plaid', 'car', 'ev', 'Launch king', 2162, 760, 322, 2.1, 16.6, 2.96, 1, 12.5, 5.02, 1.99, 0.36, 0xd5dce1],
  ['ducati', 'Ducati Panigale V4', 'bike', 'v4bike', 'Desmo thunder', 198, 158, 299, 2.6, 15.4, 1.47, 6, 12.5, 2.1, 0.8, 0.30, 0xd42d32],
  ['bmwbike', 'BMW S 1000 RR', 'bike', 'i4bike', 'Apex hunter', 207, 142, 299, 2.9, 15.0, 1.46, 6, 12.5, 2.07, 0.85, 0.30, 0xe4e8ed],
  ['semi', 'Tesla Semi', 'truck', 'evsemi', 'Heavy torque', 20000, 800, 105, 7.0, 3.2, 4.2, 1, 7, 6.5, 2.5, 0.52, 0xc4cbd2],
  ['roadster', 'Tesla Roadster', 'car', 'evroadster', 'Rocket stunts', 2000, 930, 400, 1.9, 15.9, 2.8, 1, 13, 4.7, 2.0, 0.35, 0x952b48],
];
const gripById = { countach: 4.9, p911: 5.8, mclaren: 5.6, plaid: 5.6, ducati: 5.5, bmwbike: 5.4, semi: 6.0, roadster: 6.4 };
const tops = { 5: [0.28, 0.45, 0.64, 0.82, 1], 6: [0.24, 0.39, 0.54, 0.69, 0.84, 1], 7: [0.23, 0.36, 0.49, 0.62, 0.75, 0.88, 1], 8: [0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.89, 1], 1: [1] };
const builders = { countach: buildCountach, p911: buildP911, mclaren: buildMclaren, plaid: buildPlaid, roadster: buildRoadster, ducati: buildDucati, bmwbike: buildBmwBike, semi: buildSemi };
export const ROSTER = specs.map(([id, name, kind, engine, trait, mass, powerKw, vmaxKmh, accel0to100, accel, wheelbase, gears, brake, len, width, wheelR, color], i) => {
  const build = builders[id] ?? ((def, plateKind) => buildCar(def.color, def.accent, def.style, plateKind));
  return {
    id, name, kind, engine, trait, mass, powerKw, vmax: vmaxKmh / 3.6, accel0to100, accel, wheelbase, brake, len, width, wheelR, color,
    accent: new THREE.Color(color), style: i % 3, grip: gripById[id], turn: 2.35,
    gearTop: tops[gears], gearPull: tops[gears].map((_, g) => gears === 1 ? 1 : 0.66 + g * 0.11),
    cam: kind === 'truck' ? { dist: 12, height: 5.2 } : kind === 'bike' ? { dist: 5.0, height: 2.2 } : { dist: 8.6, height: 3 },
    eyeY: {countach:.80,p911:1.02,mclaren:.87,plaid:1.10,ducati:1.22,bmwbike:1.22,semi:2.5,roadster:.86}[id], eyeZ: kind === 'truck' ? 1.55 : kind === 'bike' ? .25 : -.35, thrusters: id === 'roadster',
    build: (def, plateKind, variant = 'race') => attachGltfVehicle(build(def, plateKind), def, variant),
  };
});
export function makeRivals() {
  return ['countach', 'p911', 'mclaren', 'plaid', 'roadster'].map((id, i) => ({
    ...ROSTER.find(d => d.id === id), name: ['RYU', 'SAKURA', 'TETSUO', 'KAZE', 'BLADE'][i],
    color: [0x3d2b48, 0xbe8291, 0xc8c8c5, 0x254837, 0x41464b][i], thrusters: false,
  }));
}
export function rivalPace(def) { return Math.min(1.15, Math.min(def.vmax / 88, Math.sqrt(def.accel / 16))); }
