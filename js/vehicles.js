import * as THREE from 'three';
import { HALF_W } from './track.js';
import { buildCar, Trail } from './car.js';
import { clamp, damp, lerp, wrapAngle } from './util.js';

import { ROSTER } from './roster.js'; // [vehicles]
import { updateBike } from './bike.js'; // [vehicles]
import { Stunt } from './stunts.js'; // [vehicles]
export const CAR_TYPES = ROSTER; // [vehicles]
export const RIVALS = [
  { name: 'RYU', color: 0x3d2b48, accent: new THREE.Color(0.28, 0.18, 0.34), style: 2 },
  { name: 'SAKURA', color: 0xbe8291, accent: new THREE.Color(0.58, 0.31, 0.38), style: 1 },
  { name: 'TETSUO', color: 0xc8c8c5, accent: new THREE.Color(0.35, 0.36, 0.39), style: 0 },
  { name: 'KAZE', color: 0x254837, accent: new THREE.Color(0.17, 0.31, 0.23), style: 2 },
  { name: 'BLADE', color: 0x41464b, accent: new THREE.Color(0.32, 0.34, 0.37), style: 1 },
];

class Vehicle {
  constructor(scene, track, def, plateKind, modelVariant = 'race') {
    this.track = track; this.def = def;
    const m = def.build ? def.build(def, plateKind, modelVariant) : buildCar(def.color, def.accent, def.style, plateKind); // [vehicles]
    Object.assign(this, m);
    scene.add(this.car);
    this.trailL = new Trail(scene, new THREE.Color(1, 0.1, 0.25));
    this.trailR = new Trail(scene, new THREE.Color(1, 0.1, 0.25));
    this.pos = new THREE.Vector3(); this.heading = 0; this.speed = 0;
    this.dist = 0; this.s = 0; this.d = 0; this.idx = -1;
    this.wheelSpin = 0; this.roll = 0; this.pitch = 0;
    this.lightClock = 0;
    this.finished = false; this.finishTime = 0; this.boosting = 0; this.lastLapAt = 0;
  }
  updateVisual(dt, steer = 0) {
    this.car.position.copy(this.pos);
    this.car.rotation.set(0, this.heading, 0);
    const slope = this.track.slopeAt(this.s);
    this.pitch = damp(this.pitch, -slope, 8, dt);
    this.body.rotation.set(this.pitch + this.bodyPitch, 0, this.roll);
    this.wheelSpin += this.speed * dt / (this.def.wheelR ?? 0.4); // [vehicles]
    this.wheels.forEach((w, i) => { w.rotation.x = this.wheelSpin; if (i < 2) w.rotation.y = steer * 0.4; });
    this.lightClock += dt;
    this.gameLights?.head.forEach(material => { material.emissiveIntensity = 1.6; });
    this.gameLights?.tail.forEach(material => { material.emissiveIntensity = this.braking ? 2.6 : 1.2; });
    this.gameLights?.brake.forEach(material => { material.emissiveIntensity = this.braking ? 2.6 : this.gameLights.tail.includes(material) ? 1.2 : 0.65; });
    this.gameLights?.indicator.forEach(material => {
      material.emissiveIntensity = Math.abs(steer) > 0.45 && Math.sin(this.lightClock * 5) > 0 ? 1.4 : 0.12;
    });
    updateBike(this, dt, steer); // [vehicles]
    this.flames.forEach(f => { f.visible = this.boosting > 0; f.scale.set(1, 1, 0.7 + Math.random() * 0.8 + this.boosting); });
    // tail trails
    const strength = clamp((this.speed - 30) / 50, 0, 1);
    const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    const right = new THREE.Vector3(-Math.cos(this.heading), 0, Math.sin(this.heading));
    for (const [tr, sx] of [[this.trailL, -(this.def.width ?? 2) * 0.4], [this.trailR, (this.def.width ?? 2) * 0.4]]) { // [vehicles]
      const c = this.pos.clone().addScaledVector(fwd, -(this.def.len ?? 4.9) / 2).addScaledVector(right, sx); c.y += 0.74; // [vehicles]
      tr.push(c.clone().addScaledVector(right, -0.05).add(new THREE.Vector3(0, 0.05, 0)), c.clone().addScaledVector(right, 0.05).add(new THREE.Vector3(0, -0.05, 0)), strength);
    }
  }
}

// torque curve over normalised rpm, peaks ~1.0 around 0.7
const torqueAt = r => clamp(0.68 + 0.95 * r - 0.68 * r * r, 0, 1.05);
// --- driving model constants ---
export const PHYS = {
  WHEELBASE: 2.6, MU: 1.5, G: 9.81, WET_GRIP: 0.75,
  // speed-sensitive steering lock (rad): LO at standstill -> HI at vmax
  LOCK_LO: 0.55, LOCK_HI: 0.06, LOCK_CURVE: 1.6,
  // keyboard steer ramp (1/s): IN_LO at standstill -> IN_HI at vmax, RETURN back to centre; analog damp rate
  STEER_IN_LO: 3.2, STEER_IN_HI: 1.6, STEER_RETURN: 5.0, STEER_ANALOG: 12,
  // tyre curve on demand/capacity: linear to LIN, peak 1.0 at PEAK_X, eases to TAIL by TAIL_X
  TYRE_LIN: 0.7, TYRE_PEAK_X: 1.25, TYRE_TAIL: 0.88, TYRE_TAIL_X: 3.0,
  // weight transfer: load = filtered -ax / LOAD_DIV (+1 = full forward); grip multipliers per axle
  LOAD_DIV: 16, LOAD_RATE: 6, FRONT_LOAD: 0.12, REAR_BASE: 1.08, REAR_LOAD: 0.22,
  REAR_SLIP: 0.16, LIFT_SLIP: 0.07, LIFT_TIME: 0.6, SLIP_RATE: 4.5, DRIFT_SLIP_RATE: 3.2,
  YAW_RATE_LO: 14, YAW_RATE_HI: 6,
  // brakes and drag (m/s^2)
  BRAKE_A: 12, BRAKE_B: 0.0025, DRAG_A: 0.6, DRAG_B: 0.00045,
  // gearbox: top of each gear as a fraction of def.vmax, per-gear pull multiplier
  GEAR_TOP: [0.24, 0.39, 0.54, 0.69, 0.84, 1.0], GEAR_PULL: [0.66, 0.84, 0.99, 1.1, 1.17, 1.21],
  SHIFT_UP: 0.92, SHIFT_DOWN: 0.45, SHIFT_CUT: 0.15, IDLE_RPM: 0.12,
  SKID_IN: 2.5, SKID_OUT: 3.0, SKID_V0: 15, SKID_V1: 35, SKID_OVERLOCK: 0.6,
  SKID_SLIP: 0.12, SKID_SLIP_EASY: 0.14, SKID_YAW: 0.1,
  // spec mapping: steering lock always reaches at least LOCK_SAT x tyre peak; heading response scales as (REF_MASS/mass)^MASS_EXP
  LOCK_SAT: 1.3, REF_MASS: 1500, MASS_EXP: 0.25, MASS_K_MIN: 0.5, MASS_K_MAX: 1.25,
  // Easy: lateral authority scales with def.grip / EASY_GRIP_REF
  EASY_GRIP_REF: 5.6, CAL_DT: 1 / 120,
};
const KMH100 = 100 / 3.6;
// peak lateral acceleration the tyres give on a dry road (m/s^2)
export const gripCap = def => PHYS.MU * PHYS.G * (def.grip / 5);
// how quickly the vehicle can change direction: heavier = slower, lighter = quicker
export const massResponse = def => clamp(Math.pow(PHYS.REF_MASS / (def.mass || PHYS.REF_MASS), PHYS.MASS_EXP), PHYS.MASS_K_MIN, PHYS.MASS_K_MAX);
const gearTopOf = def => def.gearTop ?? PHYS.GEAR_TOP;
const gearPullOf = def => def.gearPull ?? PHYS.GEAR_PULL;
// Advanced longitudinal model shared by the Player and the calibration below
function gearStep(st, def, dt) {
  const P = PHYS, tops = gearTopOf(def), as = Math.abs(st.speed);
  const rpmAt = g => clamp(as / (tops[g - 1] * def.vmax), P.IDLE_RPM, 1);
  st.shiftCut = Math.max(0, st.shiftCut - dt);
  if (st.gear < tops.length && rpmAt(st.gear) > P.SHIFT_UP) { st.gear++; st.shiftCut = P.SHIFT_CUT; }
  else if (st.gear > 1 && rpmAt(st.gear) < P.SHIFT_DOWN) st.gear--;
  st.rpm = rpmAt(st.gear);
}
const drivePull = (st, def, drive) => st.shiftCut > 0 ? 0 : drive * gearPullOf(def)[st.gear - 1] * torqueAt(st.rpm);
const driveCache = new Map();
// drive scale (m/s^2) for which the Advanced gearbox model runs 0-100 km/h in def.accel0to100 seconds
export function advancedDrive(def) {
  const key = def.id + ':' + def.vmax + ':' + def.accel0to100;
  if (driveCache.has(key)) return driveCache.get(key);
  let drive = def.accel;
  if (def.accel0to100 > 0 && def.vmax > KMH100) {
    const t100 = d => {
      const st = { speed: 0, gear: 1, rpm: PHYS.IDLE_RPM, shiftCut: 0 }, dt = PHYS.CAL_DT;
      for (let t = 0; t < 60; t += dt) {
        gearStep(st, def, dt);
        st.speed += drivePull(st, def, d) * (1 - Math.pow(st.speed / def.vmax, 2)) * dt;
        if (st.speed >= KMH100) return t + dt;
      }
      return Infinity;
    };
    let lo = 0.1, hi = 400;
    for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (t100(mid) > def.accel0to100) lo = mid; else hi = mid; }
    drive = hi;
  }
  driveCache.set(key, drive);
  return drive;
}
// Easy accelerates as a(1 - (v/vE)^2); solved in closed form for 0-100 km/h in def.accel0to100 seconds
export function bandDrive(t100, vTop) {
  return (vTop / (2 * t100)) * Math.log((vTop + KMH100) / (vTop - KMH100));
}
export function easyDrive(def) {
  const vE = def.vmax * 1.25;
  if (!(def.accel0to100 > 0) || vE <= KMH100) return def.accel;
  return bandDrive(def.accel0to100, vE);
}
function emitTurboSparks(vehicle, sparks) {
  const fwd = new THREE.Vector3(Math.sin(vehicle.heading), 0, Math.cos(vehicle.heading));
  const right = new THREE.Vector3(-Math.cos(vehicle.heading), 0, Math.sin(vehicle.heading));
  const rear = vehicle.pos.clone().addScaledVector(fwd, -1.55);
  const color = vehicle.track.boostColors.a;
  for (const side of [-1, 1]) {
    const wheel = rear.clone().addScaledVector(right, side * 0.82); wheel.y += 0.18;
    for (let i = 0; i < 7; i++) {
      const velocity = fwd.clone().multiplyScalar(-1.5)
        .addScaledVector(right, side * (1.2 + Math.random() * 1.6))
        .add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 2.4 + Math.random() * 2.2, (Math.random() - 0.5) * 1.2));
      sparks.emit(wheel, velocity, color, 0.42, 2.2);
    }
  }
}
const smooth01 = t => t * t * (3 - 2 * t);
export function tyreCurve(x) {
  const P = PHYS;
  if (x <= P.TYRE_LIN) return x;
  if (x <= P.TYRE_PEAK_X) {
    const h = P.TYRE_PEAK_X - P.TYRE_LIN, t = (x - P.TYRE_LIN) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * P.TYRE_LIN + (t3 - 2 * t2 + t) * h + (-2 * t3 + 3 * t2);
  }
  return 1 + (P.TYRE_TAIL - 1) * smooth01(Math.min(1, (x - P.TYRE_PEAK_X) / (P.TYRE_TAIL_X - P.TYRE_PEAK_X)));
}

export class Player extends Vehicle {
  constructor(scene, track, def, plateKind, mode = 'easy') {
    super(scene, track, def, plateKind);
    this.mode = mode;
    this.steerSm = 0; this.slip = 0; this.drifting = false; this.driftDir = 0; this.driftCharge = 0;
    this.miniTurbo = 0; this.padBoost = 0; this.turboCharges = 0; this.padPickupCooldown = 0;
    this.meter = 40; this.wallHit = 0; this.bodyPitch = 0; this.draft = 0;
    this.events = [];
    this.gear = 1; this.rpm = PHYS.IDLE_RPM; this.shiftCut = 0; this.wetness = 0;
    this.yawRate = 0; this.load = 0; this.ax = 0; this.latAcc = 0; this.liftOff = 0; this.prevThrottle = 0;
    this.lockHold = 0; this.skid = 0;
    if (def.thrusters) this.stunt = new Stunt(this, scene); // [vehicles]
  }
  place(s, d) {
    this.track.sample(s, d, this.pos); this.heading = this.track.headingAt(s); this.speed = 0;
    this.idx = -1; const p = this.track.project(this.pos); this.idx = p.i; this.s = p.s; this.dist = s; this.d = d;
    this.slip = 0; this.drifting = false; this.trailL.clear(); this.trailR.clear();
    this.yawRate = 0; this.steerSm = 0; this.gear = 1; this.shiftCut = 0; this.load = 0; this.ax = 0; this.liftOff = 0;
    this.lockHold = 0; this.skid = 0;
    this.stunt?.reset(); // [vehicles]
  }
  driftTier() { return this.driftCharge > 3 ? 3 : this.driftCharge > 1.8 ? 2 : this.driftCharge > 0.8 ? 1 : 0; }
  maxSteer(v) {
    const P = PHYS, u = clamp(Math.abs(v) / this.def.vmax, 0, 1);
    const geo = P.LOCK_HI + (P.LOCK_LO - P.LOCK_HI) * Math.pow(1 - u, P.LOCK_CURVE);
    const sat = Math.atan(P.LOCK_SAT * P.TYRE_PEAK_X * gripCap(this.def) * (this.def.wheelbase ?? P.WHEELBASE) / Math.max(v * v, 1));
    return clamp(Math.max(geo, sat), 0, P.LOCK_LO);
  }
  // rpm is speed over the speed this gear redlines at, so an upshift drops the needle by the ratio step
  rpmAt(g, as) { return clamp(as / ((this.def.gearTop ?? PHYS.GEAR_TOP)[g - 1] * this.def.vmax), PHYS.IDLE_RPM, 1); } // [vehicles]
  updateGearbox(dt) { gearStep(this, this.def, dt); }
  activatePad() {
    if (this.padPickupCooldown > 0) return;
    this.padPickupCooldown = 0.45;
    this.turboCharges++;
    if (this.stunt) this.stunt.fuel = Math.min(100, this.stunt.fuel + 35);
    this.events.push('pad');
  }
  fireTurbo(sparks) {
    if (this.turboCharges <= 0) return false;
    this.turboCharges--;
    this.speed = Math.max(this.speed, Math.min(this.speed + 18, 120));
    this.padBoost = 1.3;
    this.events.push('turbo');
    if (this.stunt) this.stunt.triggerTurbo();
    else if (sparks) emitTurboSparks(this, sparks);
    return true;
  }
  addTurboMeter(amount) {
    this.meter += amount;
    while (this.meter >= 100) {
      this.turboCharges++;
      this.meter -= 100;
    }
  }
  updateEasy(dt, input, sparks) {
    this.braking = input.brake > 0.05;
    const def = this.def, tr = this.track;
    let vmax = def.vmax * 1.25, accel = easyDrive(def);
    if (this.miniTurbo > 0) { vmax += 20; accel += 30; this.miniTurbo -= dt; }
    if (this.padBoost > 0) { vmax += 32; accel += 40; this.padBoost -= dt; }
    if (this.draft > 0.5) vmax += 7;
    this.boosting = (this.miniTurbo > 0 ? 0.5 : 0) + (this.padBoost > 0 ? 0.8 : 0);
    this.addTurboMeter(dt * (1.2 + this.draft * 9));

    const prevSpeed = this.speed;
    if (input.throttle > 0) {
      if (this.speed < vmax) this.speed += accel * input.throttle * (1 - Math.pow(Math.max(0, this.speed) / vmax, 2)) * dt + (this.speed < 0 ? 40 * dt : 0);
      else this.speed = damp(this.speed, vmax, 1.2, dt);
    } else if (this.speed > vmax) this.speed = damp(this.speed, vmax, 1.5, dt);
    if (input.brake > 0) {
      if (this.speed > 1) this.speed -= 52 * input.brake * dt;
      else this.speed = Math.max(-16, this.speed - 14 * input.brake * dt);
    }
    if (input.throttle === 0 && input.brake === 0) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), (3 + 0.0012 * this.speed * this.speed) * dt);

    this.steerSm = damp(this.steerSm, input.steer, 9 * massResponse(def), dt);
    const as = Math.abs(this.speed);
    const turnRate = def.turn * (def.grip / PHYS.EASY_GRIP_REF) / (1 + as / 48) * Math.min(1, as / 6) * Math.sign(this.speed || 1);
    if (input.drift && !this.drifting && as > 22 && Math.abs(input.steer) > 0.2) {
      this.drifting = true; this.driftDir = Math.sign(input.steer); this.driftCharge = 0; this.events.push('driftStart');
    }
    if (this.drifting && (!input.drift || as < 14)) {
      const tier = this.driftTier();
      if (tier > 0 && as >= 14) { this.miniTurbo = [0, 0.9, 1.5, 2.2][tier]; this.speed += [0, 6, 10, 15][tier]; this.events.push('mini' + tier); }
      this.addTurboMeter(this.driftCharge * 7);
      this.drifting = false; this.driftCharge = 0;
    }
    if (Math.abs(input.steer) >= 0.9 && !this.drifting && as > PHYS.SKID_V0) {
      this.lockHold = Math.min(1, this.lockHold + PHYS.SKID_IN * dt);
    } else {
      const counterSteering = input.steer * this.slip < 0;
      this.lockHold = Math.max(0, this.lockHold - PHYS.SKID_OUT * dt * (counterSteering ? 3 : 1));
    }
    const vk = smooth01(clamp((as - PHYS.SKID_V0) / (PHYS.SKID_V1 - PHYS.SKID_V0), 0, 1));
    const skidK = this.lockHold * vk;
    let yawRate, slipTarget = 0;
    if (this.drifting) {
      const k = 1 + 0.5 * input.steer * this.driftDir;
      yawRate = turnRate * this.driftDir * (1.05 + 0.5 * k);
      slipTarget = this.driftDir * 0.42;
      this.driftCharge += dt * (0.6 + as / 70) * (0.7 + 0.5 * Math.abs(input.steer));
      this.speed -= this.speed * 0.06 * dt;
    } else {
      yawRate = turnRate * this.steerSm;
      if (def.kind !== 'bike') {
        slipTarget = Math.sign(this.steerSm) * PHYS.SKID_SLIP_EASY * skidK;
        yawRate *= 1 + 0.08 * skidK;
      }
    }
    this.heading -= yawRate * dt;
    this.slip = damp(this.slip, slipTarget, this.drifting ? 3.2 : def.grip, dt);
    this.skid = this.drifting ? 0 : clamp(Math.max(skidK, (Math.abs(this.slip) - 0.04) / 0.1), 0, 1);
    const velDir = this.heading + this.slip;
    this.pos.x += Math.sin(velDir) * this.speed * dt;
    this.pos.z += Math.cos(velDir) * this.speed * dt;

    let p = tr.project(this.pos, this.idx);
    const lim = HALF_W - 1.15;
    this.wallHit = Math.max(0, this.wallHit - dt * 3);
    if (Math.abs(p.d) > lim) {
      const over = p.d - Math.sign(p.d) * lim;
      const r = tr.right[p.i];
      this.pos.x -= r.x * over; this.pos.z -= r.z * over;
      const th = tr.heading[p.i];
      const rel = wrapAngle(velDir - th);
      const impact = Math.abs(Math.sin(rel)) * as;
      if (impact > 4) { this.speed *= Math.max(0.55, 1 - impact * 0.012); this.wallHit = Math.min(1, impact / 30); this.events.push('wall'); }
      this.speed -= Math.sign(this.speed) * 6 * dt;
      const tgt = Math.abs(rel) < Math.PI / 2 ? th : th + Math.PI;
      this.heading = this.heading + wrapAngle(tgt - this.heading) * Math.min(1, 6 * dt);
      if (this.drifting) { this.drifting = false; this.driftCharge = 0; }
      if (sparks && as > 10) {
        const sp = this.pos.clone().addScaledVector(r, Math.sign(p.d) * 1.0); sp.y += 0.5;
        for (let k = 0; k < 4; k++) sparks.emit(sp, new THREE.Vector3(Math.sin(velDir) * this.speed * 0.5, 2, Math.cos(velDir) * this.speed * 0.5), new THREE.Color(1, 0.6, 0.2), 0.5, 6);
      }
      p = tr.project(this.pos, p.i);
    }
    let ds = p.s - this.s; if (ds > tr.length / 2) ds -= tr.length; if (ds < -tr.length / 2) ds += tr.length;
    this.dist += ds; this.s = p.s; this.d = p.d; this.idx = p.i;
    this.pos.y = p.y;
    for (const pad of tr.pads) {
      let dv = this.s - pad.s; if (dv > tr.length / 2) dv -= tr.length; if (dv < -tr.length / 2) dv += tr.length;
      if (Math.abs(dv) < 6 && Math.abs(this.d - pad.d) < 3.2) this.activatePad();
    }
    const latAcc = yawRate * this.speed;
    this.yawRate = yawRate; this.latAcc = latAcc;
    const skidLean = def.kind === 'bike' ? Math.sign(this.steerSm) * 0.015 * skidK : 0;
    this.roll = damp(this.roll, clamp(latAcc * 0.004, -0.09, 0.09) + this.slip * 0.15 + skidLean, 6, dt);
    this.bodyPitch = damp(this.bodyPitch, clamp(-(this.speed - prevSpeed) / Math.max(dt, 1e-3) * 0.0015, -0.04, 0.05), 6, dt);
    const gearTop = def.gearTop ?? PHYS.GEAR_TOP;
    const normSpeed = as / (def.vmax * 1.25);
    const band = gearTop.findIndex(top => normSpeed <= top);
    const gearIndex = band < 0 ? gearTop.length - 1 : band;
    this.gear = gearIndex + 1;
    this.rpm = clamp(normSpeed / gearTop[gearIndex], PHYS.IDLE_RPM, 1);
    this.updateVisual(dt, this.steerSm);
    if (this.drifting && sparks) {
      const tier = this.driftTier();
      const col = [new THREE.Color(0.9, 0.9, 1), new THREE.Color(0.2, 0.8, 1), new THREE.Color(1, 0.5, 0.1), new THREE.Color(1, 0.2, 0.9)][tier];
      const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
      const right = new THREE.Vector3(-Math.cos(this.heading), 0, Math.sin(this.heading));
      for (const sx of [-0.98, 0.98]) {
        const wp = this.pos.clone().addScaledVector(fwd, -1.5).addScaledVector(right, sx); wp.y += 0.1;
        for (let k = 0; k < 2 + tier; k++) sparks.emit(wp, fwd.clone().multiplyScalar(-6).addScaledVector(right, -sx * 3), col, 0.35, 4);
      }
    }
    if (sparks && this.boosting > 0 && !this.stunt) {
      const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
      const ep = this.pos.clone().addScaledVector(fwd, -3); ep.y += 0.4;
      sparks.emit(ep, fwd.clone().multiplyScalar(-10), new THREE.Color(0.3, 0.7, 1), 0.25, 2);
    }
  }
  update(dt, input, sparks) {
    this.padPickupCooldown = Math.max(0, this.padPickupCooldown - dt);
    if (input.turbo) this.fireTurbo(sparks);
    if (this.stunt?.step(dt, input, sparks)) return;
    if (this.mode === 'easy') return this.updateEasy(dt, input, sparks);
    const def = this.def, tr = this.track, P = PHYS;
    const drive = advancedDrive(def), massK = massResponse(def);
    let vmax = def.vmax, accel = drive;
    if (this.miniTurbo > 0) { vmax += 20; accel += 30; this.miniTurbo -= dt; }
    if (this.padBoost > 0) { vmax += 32; accel += 40; this.padBoost -= dt; }
    const boostPull = accel - drive;
    if (this.draft > 0.5) vmax += 7;
    this.boosting = (this.miniTurbo > 0 ? 0.5 : 0) + (this.padBoost > 0 ? 0.8 : 0);
    this.addTurboMeter(dt * (1.2 + this.draft * 9));

    // --- longitudinal: gearbox + torque curve, brakes, drag ---
    let as = Math.abs(this.speed);
    this.updateGearbox(dt);
    const prevSpeed = this.speed;
    const drag = P.DRAG_A + P.DRAG_B * as * as;
    let ax = 0;
    if (input.throttle > 0 && this.speed >= 0) {
      const pull = drivePull(this, def, drive); // [vehicles]
      if (this.speed < vmax) ax = (pull + boostPull) * input.throttle * (1 - Math.pow(this.speed / vmax, 2));
      else ax = (vmax - this.speed) * 1.2;
    } else if (input.throttle > 0) ax = 40;
    else ax = -Math.sign(this.speed) * drag;
    if (this.speed > vmax && input.throttle === 0) ax = Math.min(ax, (vmax - this.speed) * 1.5);
    if (input.brake > 0) {
      if (this.speed > 1) ax -= ((def.brake ?? P.BRAKE_A) + P.BRAKE_B * as * as) * input.brake; // [vehicles]
      else ax = -14 * input.brake;
    }
    let nv = this.speed + ax * dt;
    if (input.throttle === 0 && input.brake === 0 && Math.sign(nv) !== Math.sign(this.speed) && this.speed !== 0) nv = 0;
    if (input.brake > 0 && this.speed > 1 && nv < 0) nv = 0;
    this.speed = Math.max(-16, nv);
    this.ax = ax;
    as = Math.abs(this.speed);
    const u = clamp(as / def.vmax, 0, 1);

    // --- steering input ---
    if (input.analog) this.steerSm = damp(this.steerSm, input.steer, P.STEER_ANALOG * massK, dt);
    else {
      const tgt = input.steer;
      const back = tgt === 0 || Math.sign(tgt) !== Math.sign(this.steerSm) || Math.abs(tgt) < Math.abs(this.steerSm);
      const rate = (back ? P.STEER_RETURN : lerp(P.STEER_IN_LO, P.STEER_IN_HI, u)) * massK;
      const step = rate * dt, diff = tgt - this.steerSm;
      this.steerSm += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
    }

    // --- weight transfer (+ = load on the nose under braking) ---
    this.load = damp(this.load, clamp(-ax / P.LOAD_DIV, -1, 1), P.LOAD_RATE, dt);
    const grip = gripCap(def) * lerp(1, P.WET_GRIP, clamp(this.wetness || 0, 0, 1));
    const brakeUse = input.brake > 0 && this.speed > 1 ? clamp(((def.brake ?? P.BRAKE_A) + P.BRAKE_B * as * as) * input.brake / (grip * 1.6), 0, 0.8) : 0; // [vehicles]
    const circle = Math.sqrt(1 - brakeUse * brakeUse);
    const capF = grip * (1 + P.FRONT_LOAD * this.load) * circle;
    const capR = grip * (P.REAR_BASE - P.REAR_LOAD * this.load) * circle;

    // --- drift state (Space) ---
    if (input.drift && !this.drifting && as > 22 && Math.abs(input.steer) > 0.2) { this.drifting = true; this.driftDir = Math.sign(input.steer); this.driftCharge = 0; this.events.push('driftStart'); }
    if (this.drifting && (!input.drift || as < 14)) {
      const tier = this.driftTier();
      if (tier > 0 && as >= 14) { this.miniTurbo = [0, 0.9, 1.5, 2.2][tier]; this.speed += [0, 6, 10, 15][tier]; this.events.push('mini' + tier); }
      this.addTurboMeter(this.driftCharge * 7);
      this.drifting = false; this.driftCharge = 0;
    }
    if (Math.abs(input.steer) >= 0.9 && !this.drifting && as > P.SKID_V0) {
      this.lockHold = Math.min(1, this.lockHold + P.SKID_IN * dt);
    } else {
      const counterSteering = input.steer * this.slip < 0;
      this.lockHold = Math.max(0, this.lockHold - P.SKID_OUT * dt * (counterSteering ? 3 : 1));
    }
    const vk = smooth01(clamp((as - P.SKID_V0) / (P.SKID_V1 - P.SKID_V0), 0, 1));
    const skidK = this.lockHold * vk;

    // --- lateral: kinematic bicycle, grip-capped through the tyre curve ---
    const dir = Math.sign(this.speed || 1);
    const steerAngle = this.steerSm * this.maxSteer(as)
      * (1 + (def.kind === 'bike' ? 0 : P.SKID_OVERLOCK * skidK));
    const kinYaw = as * Math.tan(steerAngle) / (def.wheelbase ?? P.WHEELBASE); // [vehicles]
    const demand = Math.abs(kinYaw) * as;
    const xF = demand / capF;
    let yawTarget, slipTarget;
    if (this.drifting) {
      const into = clamp(input.steer * this.driftDir, -1, 1);
      yawTarget = this.driftDir * capR * 0.92 * (0.85 + 0.4 * Math.max(0, into)) / Math.max(as, 10);
      slipTarget = this.driftDir * (0.26 + 0.2 * into);
      this.driftCharge += dt * (0.6 + as / 70) * (0.7 + 0.5 * Math.abs(input.steer));
      this.speed -= this.speed * 0.06 * dt;
    } else {
      const lat = capF * tyreCurve(xF);
      // the rear only has to carry what the front actually delivers; it lets go when load moves forward
      const xRear = lat / capR;
      yawTarget = Math.sign(kinYaw) * (as > 0.5 ? lat / as : Math.abs(kinYaw));
      slipTarget = Math.sign(kinYaw) * P.REAR_SLIP * smooth01(clamp((xRear - 0.95) / 0.5, 0, 1));
      // lift-off oversteer: closing the throttle hard mid-corner rotates the car a little
      if (this.prevThrottle > 0.5 && input.throttle < 0.1 && Math.abs(this.latAcc) > 0.45 * capF && as > 15) this.liftOff = P.LIFT_TIME;
      if (this.liftOff > 0) { const k = this.liftOff / P.LIFT_TIME; slipTarget += Math.sign(kinYaw) * P.LIFT_SLIP * k; yawTarget *= 1 + 0.08 * k; this.liftOff -= dt; }
      if (def.kind !== 'bike') {
        slipTarget += Math.sign(kinYaw) * P.SKID_SLIP * skidK;
        yawTarget *= 1 + P.SKID_YAW * skidK;
      }
      // scrub when the fronts are pushed past their peak
      if (xF > P.TYRE_PEAK_X) this.speed -= Math.sign(this.speed) * Math.min(as, 1.6 * clamp(xF - P.TYRE_PEAK_X, 0, 1) * dt);
    }
    this.prevThrottle = input.throttle;
    this.yawRate = damp(this.yawRate, yawTarget * dir, lerp(P.YAW_RATE_LO, P.YAW_RATE_HI, u) * massK, dt);
    const yawRate = this.yawRate;
    this.heading -= yawRate * dt;
    this.slip = damp(this.slip, slipTarget, this.drifting ? P.DRIFT_SLIP_RATE : P.SLIP_RATE, dt);
    this.skid = this.drifting ? 0 : clamp(Math.max(skidK, (Math.abs(this.slip) - 0.04) / 0.1), 0, 1);
    if (Math.abs(this.slip) > 0.02) this.speed -= this.speed * 0.25 * Math.abs(this.slip) * dt;
    this.latAcc = yawRate * this.speed;
    const velDir = this.heading + this.slip;
    this.pos.x += Math.sin(velDir) * this.speed * dt;
    this.pos.z += Math.cos(velDir) * this.speed * dt;

    // track constraint
    let p = tr.project(this.pos, this.idx);
    const lim = HALF_W - 1.15;
    this.wallHit = Math.max(0, this.wallHit - dt * 3);
    if (Math.abs(p.d) > lim) {
      const over = p.d - Math.sign(p.d) * lim;
      const r = tr.right[p.i];
      this.pos.x -= r.x * over; this.pos.z -= r.z * over;
      const th = tr.heading[p.i];
      const rel = wrapAngle(velDir - th);
      const impact = Math.abs(Math.sin(rel)) * as;
      if (impact > 4) { this.speed *= Math.max(0.55, 1 - impact * 0.012); this.wallHit = Math.min(1, impact / 30); this.events.push('wall'); }
      this.speed -= Math.sign(this.speed) * 6 * dt;
      const tgt = Math.abs(rel) < Math.PI / 2 ? th : th + Math.PI;
      this.heading = this.heading + wrapAngle(tgt - this.heading) * Math.min(1, 6 * dt);
      this.yawRate *= Math.max(0, 1 - 6 * dt); this.slip *= Math.max(0, 1 - 6 * dt);
      if (this.drifting) { this.drifting = false; this.driftCharge = 0; }
      if (sparks && as > 10) {
        const sp = this.pos.clone().addScaledVector(r, Math.sign(p.d) * 1.0); sp.y += 0.5;
        for (let k = 0; k < 4; k++) sparks.emit(sp, new THREE.Vector3(Math.sin(velDir) * this.speed * 0.5, 2, Math.cos(velDir) * this.speed * 0.5), new THREE.Color(1, 0.6, 0.2), 0.5, 6);
      }
      p = tr.project(this.pos, p.i);
    }
    let ds = p.s - this.s; if (ds > tr.length / 2) ds -= tr.length; if (ds < -tr.length / 2) ds += tr.length;
    this.dist += ds; this.s = p.s; this.d = p.d; this.idx = p.i;
    this.pos.y = p.y;
    // boost pads
    for (const pad of tr.pads) {
      let dv = this.s - pad.s; if (dv > tr.length / 2) dv -= tr.length; if (dv < -tr.length / 2) dv += tr.length;
      if (Math.abs(dv) < 6 && Math.abs(this.d - pad.d) < 3.2) this.activatePad();
    }
    // visuals: body roll / pitch from the same accelerations that move the load
    const axVis = (this.speed - prevSpeed) / Math.max(dt, 1e-3);
    const skidLean = def.kind === 'bike' ? Math.sign(this.steerSm) * 0.015 * skidK : 0;
    this.roll = damp(this.roll, clamp(this.latAcc * 0.0045, -0.09, 0.09) + this.slip * 0.15 + skidLean, 6, dt);
    this.bodyPitch = damp(this.bodyPitch, clamp(-axVis * 0.0022, -0.04, 0.05), 6, dt);
    this.updateVisual(dt, this.steerSm);
    // drift sparks
    if (this.drifting && sparks) {
      const tier = this.driftTier();
      const col = [new THREE.Color(0.9, 0.9, 1), new THREE.Color(0.2, 0.8, 1), new THREE.Color(1, 0.5, 0.1), new THREE.Color(1, 0.2, 0.9)][tier];
      const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading)), right = new THREE.Vector3(-Math.cos(this.heading), 0, Math.sin(this.heading));
      for (const sx of [-0.98, 0.98]) {
        const wp = this.pos.clone().addScaledVector(fwd, -1.5).addScaledVector(right, sx); wp.y += 0.1;
        for (let k = 0; k < 2 + tier; k++) sparks.emit(wp, fwd.clone().multiplyScalar(-6).addScaledVector(right, -sx * 3), col, 0.35, 4);
      }
    }
    if (sparks && this.boosting > 0 && !this.stunt) {
      const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
      const ep = this.pos.clone().addScaledVector(fwd, -3); ep.y += 0.4;
      sparks.emit(ep, fwd.clone().multiplyScalar(-10), new THREE.Color(0.3, 0.7, 1), 0.25, 2);
    }
  }
}

const BOT_GRIP_USE = 0.98;
// Simple bot that drives a Player through the normal input path (used by ?autodrive).
export function botInput(player, track, aLat = BOT_GRIP_USE * gripCap(player.def)) {
  if (player.mode === 'easy') {
    const target = track.sample(player.s + 25 + Math.max(0, Math.abs(player.speed) - 40) * 0.5, 0, _botTgt);
    const desired = Math.atan2(target.x - player.pos.x, target.z - player.pos.z);
    // Easy has no grip limit, only a yaw-rate limit turn*k/(1+v/48): find the speed each bend ahead allows at 85% of it
    // and lift / brake early enough to get there
    const v = Math.abs(player.speed), def = player.def;
    const K = 0.85 * def.turn * (def.grip / PHYS.EASY_GRIP_REF);
    let need = -1e9;
    for (let a = 6; a < 300; a += 6) {
      const c = Math.max(Math.abs(track.curvAt(player.s + a)), 1e-5), q = c / 48;
      const vc = (-c + Math.sqrt(c * c + 4 * q * K)) / (2 * q);
      if (vc < v) need = Math.max(need, (v * v - vc * vc) / (2 * a));
    }
    return { throttle: need < 0.5 ? 1 : 0, brake: clamp((need - 1.5) / 30, 0, 1), steer: clamp(-wrapAngle(desired - player.heading - player.slip) * 2.5, -1, 1), drift: false };
  }
  const v = Math.abs(player.speed);
  aLat *= lerp(1, PHYS.WET_GRIP, clamp(player.wetness || 0, 0, 1));
  // corner speeds ahead -> how hard we need to be braking now
  let need = -1e9, maxC = 0;
  for (let a = 6; a < 260; a += 6) {
    const c = Math.abs(track.curvAt(player.s + a));
    if (a < 60) maxC = Math.max(maxC, c);
    const vc = Math.sqrt(aLat / Math.max(c, 1e-4));
    if (vc < v) need = Math.max(need, (v * v - vc * vc) / (2 * a));
  }
  // aim at a point on the racing line: outside on entry, tight at the apex
  const look = 11 + v * 0.42;
  const cAim = track.curvAt(player.s + look);
  const dAim = clamp(-Math.sign(cAim) * Math.min(1, Math.abs(cAim) * 110) * 7.5, -HALF_W + 3, HALF_W - 3);
  const tgt = track.sample(player.s + look, dAim, _botTgt);
  const err = wrapAngle(Math.atan2(tgt.x - player.pos.x, tgt.z - player.pos.z) - player.heading - player.slip);
  const kappa = 2 * Math.sin(err) / look;
  const steer = clamp(-Math.atan(kappa * (player.def.wheelbase ?? PHYS.WHEELBASE)) / player.maxSteer(v) - player.yawRate * 0.05, -1, 1); // [vehicles]
  const cruise = Math.min(player.def.vmax, Math.sqrt(aLat / Math.max(maxC, 1e-4)));
  return { throttle: need < 0.5 && v < cruise ? 1 : 0, brake: clamp((need - 1.5) / 6, 0, 1), steer, drift: false, analog: true };
}
const _botTgt = new THREE.Vector3();

export class AI extends Vehicle {
  constructor(scene, track, def, skill, plateKind, pace = 1, mode = 'advanced', refDef) {
    super(scene, track, def, plateKind, 'rival');
    this.mode = mode;
    this.skill = skill; this.ph = Math.random() * 10; this.dvel = 0; this.bodyPitch = 0; this.pad = 0; this.drift = 0;
    this.turboCharges = 0; this.meter = 40; this.padCooldown = 0; this.turboWait = 3 + Math.random() * 2;
    this.t100 = refDef?.accel0to100 > 0 ? refDef.accel0to100 / (0.86 + 0.12 * skill) : 0;
    this.pace = pace;
    this.vmax = (84 + skill * 8) * pace * (this.mode === 'easy' ? 1.25 : 1);
    this.latA = (10.5 + skill * 4.5) * pace;
  }
  place(s, d) { this.dist = s; this.d = d; this.speed = 0; this.s = ((s % this.track.length) + this.track.length) % this.track.length; this.trailL.clear(); this.trailR.clear(); this.syncPos(); }
  syncPos() { this.track.sample(this.s, this.d, this.pos); this.heading = this.track.headingAt(this.s) - Math.atan2(this.dvel, Math.max(this.speed, 5)) + this.drift; }
  update(dt, playerDist, others, racing, sparks) {
    const tr = this.track;
    const previousSpeed = this.speed;
    let maxC = 0, signC = 0;
    const look = 25 + this.speed * 1.7;
    for (let a = 8; a < look; a += 8) { const c = tr.curvAt(this.s + a); if (Math.abs(c) > maxC) { maxC = Math.abs(c); signC = Math.sign(c); } }
    this.turboWait = Math.max(0, this.turboWait - dt);
    this.padCooldown = Math.max(0, this.padCooldown - dt);
    if (racing) {
      this.meter += dt * 1.2;
      while (this.meter >= 100) { this.turboCharges++; this.meter -= 100; }
    }
    const gap = playerDist - this.dist;
    const rubber = clamp(gap / 350, -0.14, 0.16);
    let vmax = this.vmax * (1 + rubber);
    const carAhead = others.some(o => {
      if (o === this) return false;
      const ds = o.dist - this.dist;
      return ds >= 0 && ds <= 20 && Math.abs(o.d - this.d) < 3;
    });
    if (racing && this.turboCharges > 0 && this.pad <= 0 && this.turboWait <= 0
      && maxC < 0.004 && this.speed > 0.45 * vmax && !carAhead) {
      this.turboCharges--;
      this.speed = Math.max(this.speed, Math.min(this.speed + 18, 120));
      this.pad = 1.3;
      this.turboWait = 2.5 + (1 - this.skill) * 4 + Math.random() * 2;
      if (sparks) emitTurboSparks(this, sparks);
    }
    if (this.pad > 0) { vmax += 30; this.pad -= dt; }
    let target = this.mode === 'easy' ? vmax : Math.min(vmax, Math.sqrt(this.latA / Math.max(maxC, 1e-4)));
    if (!racing) target = 0;
    if (this.speed < target) {
      const speedFactor = 1 - Math.pow(this.speed / Math.max(vmax, 1), 2);
      if (this.t100 > 0) {
        let k = bandDrive(this.t100, Math.max(vmax, KMH100 * 1.05));
        if (this.pad > 0) k += 40;
        this.speed += k * speedFactor * dt;
      } else {
        let accel = ((30 + this.skill * 6) * (this.mode === 'easy' ? 1.2 : 1) * speedFactor + 2) * this.pace;
        if (this.pad > 0) accel += 40 * speedFactor;
        this.speed += accel * dt;
      }
    }
    else this.speed = Math.max(target, this.speed - (20 + this.skill * 8) * dt);
    this.braking = this.speed < previousSpeed - dt;
    // lateral racing line
    const cNear = tr.curvAt(this.s + 30 + this.speed * 0.6);
    let dTarget = -Math.sign(cNear) * Math.min(1, Math.abs(cNear) * 90) * 8 + Math.sin(this.dist * 0.004 + this.ph) * 3.5;
    for (const o of others) {
      if (o === this) continue;
      let ds = o.dist - this.dist;
      if (ds > 0 && ds < 16 && Math.abs(o.d - this.d) < 3.2) {
        dTarget = o.d + (this.d > o.d ? 4 : -4);
        if (o.speed < this.speed) this.speed = damp(this.speed, o.speed, 1.5, dt);
      }
    }
    dTarget = clamp(dTarget, -HALF_W + 2, HALF_W - 2);
    const prevD = this.d;
    this.d = damp(this.d, dTarget, 1.2, dt);
    this.d = clamp(this.d, -HALF_W + 1.3, HALF_W - 1.3);
    this.dvel = (this.d - prevD) / Math.max(dt, 1e-4);
    this.dist += this.speed * dt; this.s = ((this.dist % tr.length) + tr.length) % tr.length;
    for (const pad of tr.pads) {
      let dv = this.s - pad.s; if (dv > tr.length / 2) dv -= tr.length; if (dv < -tr.length / 2) dv += tr.length;
      if (racing && Math.abs(dv) < 6 && Math.abs(this.d - pad.d) < 3.2 && this.padCooldown <= 0) {
        this.turboCharges++;
        this.padCooldown = 0.45;
      }
    }
    this.boosting = this.pad > 0 ? 0.8 : 0;
    const c = tr.curvAt(this.s);
    this.drift = damp(this.drift, maxC > 0.012 && this.speed > 35 ? signC * 0.22 : 0, 3, dt);
    this.roll = damp(this.roll, clamp(-c * this.speed * this.speed * 0.0012, -0.08, 0.08), 5, dt);
    this.syncPos();
    this.updateVisual(dt, -Math.sign(c) * Math.min(1, Math.abs(c) * 60));
    if (sparks && Math.abs(this.drift) > 0.12 && Math.random() < 0.6) {
      const fwd = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
      const wp = this.pos.clone().addScaledVector(fwd, -1.6); wp.y += 0.1;
      sparks.emit(wp, fwd.clone().multiplyScalar(-5), this.def.accent, 0.3, 4);
    }
  }
}

// track-space collision between all cars
export function resolveCollisions(cars, track, onHit) {
  const L = track.length;
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j];
    if (a.stunt?.active || b.stunt?.active) continue; // [vehicles]
    let ds = b.s - a.s; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L;
    const dd = b.d - a.d;
    if (Math.abs(ds) < 4.6 && Math.abs(dd) < 2.15) {
      const ox = 2.15 - Math.abs(dd), oy = 4.6 - Math.abs(ds);
      if (ox < oy) {
        const push = ox / 2 * Math.sign(dd || 1);
        moveLat(a, -push, track); moveLat(b, push, track);
      } else {
        const front = ds > 0 ? b : a, back = ds > 0 ? a : b;
        const rel = back.speed - front.speed;
        if (rel > 0) { back.speed -= rel * 0.6; front.speed += rel * 0.35; }
        moveLong(back, -oy * 0.6, track); moveLong(front, oy * 0.4, track);
      }
      onHit && onHit(a, b);
    }
  }
}
function moveLat(car, amt, track) {
  if (car instanceof AI) { car.d += amt; return; }
  const r = track.right[car.idx]; car.pos.x += r.x * amt; car.pos.z += r.z * amt; car.d += amt;
}
function moveLong(car, amt, track) {
  if (car instanceof AI) { car.dist += amt; car.s = ((car.dist % track.length) + track.length) % track.length; return; }
  const h = track.heading[car.idx]; car.pos.x += Math.sin(h) * amt; car.pos.z += Math.cos(h) * amt;
}
