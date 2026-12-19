import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Track, HALF_W } from './track.js';
import { City } from './city.js';
import { Player, AI, CAR_TYPES, botInput, resolveCollisions } from './vehicles.js';
import { Sparks } from './car.js';
import { Audio } from './audio.js';
import { HUD, fmt, monoText } from './hud.js';
import { clamp, damp, lerp, wrapAngle } from './util.js';
import { PlanarReflection } from './reflect.js';
import { Rain, SkidMarks, Weather } from './fx.js';
import { Cockpit } from './cockpit.js';
import { CITY_IDS, currentCityId, getCityModule, getTheme } from './themes.js';
import { CITIES } from './cities/index.js';
import { makeRivals, rivalPace } from './roster.js'; // [vehicles]
import { buildPicker } from './picker.js'; // [vehicles]
import { bankBikeCamera } from './bike.js'; // [vehicles]
import { applyCockpitVariant } from './cockpit-variants.js'; // [vehicles]
import { updateStunts, stuntCamera, stuntTest } from './stunts.js'; // [vehicles]
import { createGamepad, rumble } from './gamepad.js';
import { preloadRaceVehicles } from './models/gltf-vehicles.js';
import { createTouchControls } from './touch.js';

const $ = id => document.getElementById(id);
const LAPS = 3;
const params = new URLSearchParams(location.search);
const requestedMode = params.get('mode');
let gameMode = requestedMode === 'easy' || requestedMode === 'advanced' ? requestedMode : 'easy';
if (requestedMode !== 'easy' && requestedMode !== 'advanced') {
  try {
    const storedMode = localStorage.getItem('neon-mode');
    if (storedMode === 'easy' || storedMode === 'advanced') gameMode = storedMode;
  } catch (e) { }
}
const requestedCam = Number(params.get('cam'));
const requestedCamMode = params.has('cam') && Number.isFinite(requestedCam) ? ((Math.trunc(requestedCam) % 3) + 3) % 3 : 1;
const DT_MAX = +params.get("dtmax") || 1 / 20;
const nativeApp = location.protocol === 'neonosaka:';
const iosPlatform = params.get('platform') === 'ios'
  || /iPhone|iPod|Android.*Mobile|Mobile/i.test(navigator.userAgent || '')
  || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 500);
const cityId = currentCityId();
const theme = getTheme(cityId);
const cityDisplayName = theme.label || theme.name || theme.title || cityId.toUpperCase();
const rainParam = params.get('rain');
const weather = new Weather(rainParam === '1' ? true : rainParam === '0' ? false : null);
document.documentElement.style.setProperty('--pink', theme.ui.accent);
document.documentElement.style.setProperty('--cyan', theme.ui.secondary);
document.documentElement.style.setProperty('--yellow', theme.ui.highlight);
document.documentElement.style.setProperty('--city-accent', theme.ui.accent);
$('title-kanji').textContent = theme.kanji;
$('city-wordmark').textContent = cityDisplayName;
$('city-subtitle').textContent = theme.subtitle;
$('hud-city-label').textContent = cityDisplayName;
$('hud-city-kanji').textContent = theme.kanji || '';
document.title = `NEON ${cityDisplayName}${theme.kanji ? ` — ${theme.kanji}` : ''}`;
const cityPicker = $('city-picker');
CITIES.forEach(({ theme: cityTheme }) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'city-card';
  card.dataset.city = cityTheme.id;
  card.style.setProperty('--city-accent', cityTheme.ui.accent);
  card.style.setProperty('--swatch', `linear-gradient(110deg,${cityTheme.ui.accent},${cityTheme.ui.deep})`);
  const swatch = document.createElement('span');
  swatch.className = 'city-swatch';
  const label = document.createElement('b');
  label.textContent = cityTheme.label;
  const kanji = document.createElement('small');
  kanji.textContent = cityTheme.kanji;
  card.append(swatch, label, kanji);
  cityPicker.append(card);
});

// ---------- renderer ----------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const QUALITY = iosPlatform ? 'phone' : params.has('lowres') ? 'low' : (params.has('q') ? (params.get('q') || 'high') : (nativeApp ? 'ultra' : 'high'));
const DPR = window.devicePixelRatio || 1;
// ultra supersamples above native resolution; the adaptive scaler drops toward MIN_PR only if frames get slow
const MAX_PR = QUALITY === 'low' ? 1 : QUALITY === 'phone' ? Math.max(1, Math.min(DPR, 1.5)) : QUALITY === 'ultra' ? Math.min(DPR * 1.5, 3) : Math.min(DPR, 2.5);
const MIN_PR = Math.min(MAX_PR, QUALITY === 'low' || QUALITY === 'phone' ? 1 : 1.25);
let curPR = MAX_PR;
const PR = curPR;
renderer.setPixelRatio(PR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = theme.light.exposure;

const scene = new THREE.Scene();
const fogUniforms = { uFogColor: { value: new THREE.Color(theme.fog.color) }, uFogDensity: { value: theme.fog.density } };
scene.fog = new THREE.FogExp2(theme.fog.color, theme.fog.density);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 9000);
camera.layers.enable(1); camera.layers.enable(Cockpit.LAYER);

// City-specific environment panels for car reflections.
{
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(...theme.sky.zen).multiplyScalar(1.4), side: THREE.BackSide })));
  theme.env.forEach(([c, p, s]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s * 3, s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); env.add(m); });
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.02).texture;
}
scene.add(new THREE.HemisphereLight(theme.light.hemiSky, theme.light.hemiGround, theme.light.hemiI));
const moon = new THREE.DirectionalLight(theme.light.moonColor, theme.light.moonI); moon.position.set(300, 400, -800); scene.add(moon);

// ---------- post-processing ----------
const rt = new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: QUALITY === 'phone' || QUALITY === 'low' ? 0 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(PR);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    bool invalidFloat(float x){ return isnan(x)||isinf(x)||!(x==x)||x>65000.0||x< -65000.0; }
    void main(){
      vec4 c=texture2D(tDiffuse,vUv);
      bool invalid=invalidFloat(c.r)||invalidFloat(c.g)||invalidFloat(c.b);
      vec3 rgb=invalid?vec3(0.0):min(c.rgb,vec3(64.0));
      float alpha=invalidFloat(c.a)?1.0:clamp(c.a,0.0,1.0);
      gl_FragColor=vec4(rgb,alpha);
    }`,
}));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), theme.bloom.strength, theme.bloom.radius, theme.bloom.threshold);
composer.addPass(bloom);
const baseBloomStrength = bloom.strength;
function sizeBloom() {
  const scale = QUALITY === 'phone' ? 0.75 : 1;
  bloom.setSize(Math.max(1, Math.round(innerWidth * curPR * scale)), Math.max(1, Math.round(innerHeight * curPR * scale)));
}
sizeBloom();
if (params.has("nobloom")) bloom.enabled = false;
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSpeed: { value: 0 }, uTime: { value: 0 }, uHit: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSpeed, uTime, uHit; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c=vUv-0.5; float r=length(c);
      float ca = (0.0015 + uSpeed*0.006 + uHit*0.01)*r;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + c*ca*2.0).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - c*ca*2.0).b;
      // radial zoom blur at high speed
      if(uSpeed>0.05){ vec3 acc=vec3(0.0); for(int i=1;i<6;i++){ acc += texture2D(tDiffuse, vUv - c*float(i)*0.012*uSpeed*smoothstep(0.15,0.6,r)).rgb; } col = mix(col, acc/5.0, 0.55*smoothstep(0.1,0.5,r)*min(uSpeed*1.4,1.0)); }
      float l=dot(col,vec3(0.299,0.587,0.114)); col = mix(vec3(l), col, 1.06);
      col *= 1.0 - smoothstep(0.45,0.95,r)*0.55;
      col += (h(vUv*1000.0+uTime)-0.5)*0.025;
      col = mix(col, col*vec3(1.4,0.6,0.7), uHit*0.3*smoothstep(0.3,0.9,r));
      gl_FragColor=vec4(col,1.0);
    }`,
});
composer.addPass(grade);
composer.addPass(new OutputPass());

// ---------- speed lines overlay ----------
const sl = $('speedlines'); const slc = sl.getContext('2d');
function sizeSL() { sl.width = innerWidth; sl.height = innerHeight; }
sizeSL();
function drawSpeedLines(speedKmh, boosting) {
  slc.clearRect(0, 0, sl.width, sl.height);
  if (speedKmh <= 250 && !boosting) return;
  const intensity = boosting ? 1 : clamp((speedKmh - 250) / 90, 0, 1);
  const bandTop = sl.height * 0.54, edge = sl.width * 0.14;
  const t = performance.now() * 0.00012;
  slc.save();
  slc.beginPath();
  slc.rect(0, bandTop, sl.width, sl.height - bandTop);
  slc.clip();
  slc.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    const phase = (i / 9 + t) % 1;
    const x = side < 0 ? edge * phase : sl.width - edge * phase;
    const y = bandTop + phase * (sl.height - bandTop);
    const len = sl.height * (0.035 + (i % 4) * 0.008);
    const dx = edge * (0.025 + (i % 3) * 0.012) * side;
    const alpha = 0.012 + intensity * 0.035;
    slc.strokeStyle = `rgba(235,239,242,${alpha})`;
    slc.lineWidth = 0.7 + intensity * 0.5;
    slc.beginPath();
    slc.moveTo(x, y);
    slc.lineTo(x + dx, y + len);
    slc.stroke();
  }
  slc.restore();
}

// ---------- world ----------
let track, city, sparks, hud, player, rivals = [], cars = [];
let rain = null, refl = null, frameNo = 0, cockpit = null, skidMarks = null;
const cubeRT = new THREE.WebGLCubeRenderTarget(QUALITY === 'ultra' ? 256 : 128, { type: THREE.HalfFloatType });
const cubeCam = new THREE.CubeCamera(1, 3500, cubeRT);
function updateEnv() {
  if (!player || QUALITY === 'low') return;
  const visibleCars = cars.map(c => c.car.visible); cars.forEach(c => c.car.visible = false); // [vehicles]
  cubeCam.position.copy(player.pos); cubeCam.position.y += 1.6;
  cubeCam.update(renderer, scene);
  cars.forEach((c, i) => c.car.visible = visibleCars[i]); // [vehicles]
  cubeRT.texture.needsPMREMUpdate = true;
  scene.environment = cubeRT.texture;
}
const audio = new Audio(theme.music);
let touchControls = null;
let state = 'loading', carChoice = 0, raceSetupDirty = false, pauseChoice = 0, cityChangePending = false;
let raceTime = 0, countdown = 0, lapTimes = [], lapStart = 0, best = Infinity, lastLap = 1, finishOrder = [], camMode = requestedCamMode, paused = false, turboQueued = false;
let firstRaceFrameResolve = null;
let shake = 0, hitFlash = 0, boostFlash = 0, padFovKick = 0;

async function build() {
  await loaderStage(0.1, 'Loading fonts');
  try { await Promise.race([Promise.all([document.fonts.load('80px "Dela Gothic One"', '大阪'), document.fonts.load('900 80px "Orbitron"', 'A')]), new Promise(r => setTimeout(r, 800))]); } catch (e) { }
  await loaderStage(0.12, 'Loading vehicle models');
  await preloadRaceVehicles(CAR_TYPES, (loaded, total) => loaderStage(0.12 + loaded / total * 0.08, 'Loading vehicle models'));
  await loaderStage(0.22, 'Laying the track');
  track = new Track(fogUniforms, theme);
  scene.add(track.group);
  skidMarks = new SkidMarks(scene, track);
  sparks = new Sparks(scene);
  await loaderStage(0.42, 'Weather & reflections');
  if (QUALITY !== 'low') {
    rain = new Rain(scene, QUALITY === 'ultra' ? 14000 : QUALITY === 'phone' ? 5000 : 9000);
    refl = new PlanarReflection(renderer, QUALITY === 'ultra' ? 0.6 : QUALITY === 'phone' ? 0.35 : 0.5);
    track.uniforms.tReflect.value = refl.rt.texture; track.uniforms.uReflOn.value = 1;
  }
  await loaderStage(0.70, 'Cockpit & HUD');
  cockpit = new Cockpit(renderer, scene);
  hud = new HUD(track);
  setupRace();
  await loaderStage(0.92, 'Warming up the GPU');
  try { renderer.compile(scene, camera); } catch (e) { }
  await loaderStage(1, 'Ready');
  $('start-btn').disabled = false;
  $('loading')?.classList.add('hidden');
  state = 'title';
  if (params.has('autostart')) {
    $('title').classList.add('hidden');
    startRace();
  } else {
    document.body.classList.add('title-screen');
    $('title').classList.remove('hidden');
    await window.__loader?.finish();
  }
}

function loaderStage(fraction, label) {
  window.__loader?.set(fraction, label);
  return new Promise(resolve => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(fallback);
      resolve();
    };
    const fallback = setTimeout(finish, 120);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(finish);
    else finish();
  });
}

function setupRace() {
  turboQueued = false;
  skidMarks?.clear();
  cars.forEach(c => { c.stunt?.dispose(); scene.remove(c.car); scene.remove(c.trailL.mesh); scene.remove(c.trailR.mesh); }); // [vehicles]
  player = new Player(scene, track, CAR_TYPES[carChoice], theme.plate, gameMode);
  track.setPadStyle(player.def.thrusters ? 'coldgas' : 'turbo');
  const chaseBounds = new THREE.Box3().setFromObject(player.car);
  const chaseSize = chaseBounds.getSize(new THREE.Vector3());
  const defaultCarLength = (CAR_TYPES.find(def => def.id === 'countach') ?? CAR_TYPES[0]).len * 1.12;
  const lengthScale = Math.max(1, chaseSize.z / defaultCarLength);
  const heightRatio = Math.max(1, chaseSize.y / 1.4);
  player.chaseCameraScale = lengthScale > 1.4 || heightRatio > 1.5
    ? { distance: lengthScale, height: Math.sqrt(heightRatio), lookAhead: lengthScale }
    : { distance: 1, height: 1, lookAhead: 1 };
  applyCockpitVariant(cockpit, player.def); // [vehicles]
  audio.setEngine?.(player.def.engine); // [vehicles]
  rivals = makeRivals().map((r, i) => new AI(
    scene, track, r, [0.95, 0.75, 0.55, 0.4, 0.25][i], theme.plate, rivalPace(player.def), gameMode, player.def,
  ));
  const grid = [];
  for (let k = 0; k < 6; k++) grid.push([-12 - Math.floor(k / 2) * 11 - (k % 2) * 4, (k % 2 ? 1 : -1) * 4.5]);
  const requestedStart = Number(params.get('starts'));
  const hasRequestedStart = params.has('starts') && Number.isFinite(requestedStart);
  const startS = hasRequestedStart ? ((requestedStart % track.length) + track.length) % track.length : null;
  const gridDist = offset => hasRequestedStart ? startS + offset - grid[3][0] : offset;
  rivals.forEach((r, i) => {
    const g = grid[i < 3 ? i : i + 1];
    r.place(gridDist(g[0]), g[1]); r.updateVisual(0.016);
  });
  player.place(hasRequestedStart ? startS : track.length + grid[3][0], grid[3][1]);
  player.dist = hasRequestedStart ? startS : grid[3][0];
  player.updateVisual(0.016);
  cars = [player, ...rivals];
  cars.forEach(car => {
    for (const trail of [car.trailL, car.trailR]) {
      trail.clear();
      trail.mesh.visible = false;
      scene.remove(trail.mesh);
    }
  });
  if (cockpit) cockpit.setAccent(CAR_TYPES[carChoice].accent);
  raceTime = 0; lapTimes = []; lapStart = 0; lastLap = 1; finishOrder = []; best = Infinity;
  raceSetupDirty = false;
}

function clearCountdown() {
  const el = $('countdown');
  el.classList.add('hidden');
  el.classList.remove('pop');
  el.textContent = '';
  $('msg').classList.remove('show');
  $('msg').textContent = '';
}

function beginCountdown() {
  if (params.has('cam')) camMode = requestedCamMode;
  document.body.classList.remove('title-screen');
  audio.init();
  resumeGameAudio();
  paused = false;
  $('paused').classList.add('hidden');
  $('title').classList.add('hidden'); $('results').classList.add('hidden');
  clearCountdown();
  hud.show(true);
  state = 'countdown'; countdown = 3.999; lastBeep = 4;
}

async function startRace() {
  if (state !== 'title' && state !== 'results') return;
  const transitionFromTitle = document.body.classList.contains('title-screen');
  let loaderShown = false;
  if (!city) {
    state = 'loading';
    await window.__loader?.show(cityId);
    loaderShown = true;
    $('title').classList.add('hidden');
    await loaderStage(0.16, 'Building ' + (theme.city || cityId.toUpperCase()) + ' route');
    city = new City(scene, track, fogUniforms, theme, getCityModule(cityId));
    await loaderStage(0.72, 'Preparing race scene');
    try { renderer.compile(scene, camera); } catch (e) { }
    await loaderStage(1, 'Ready');
  }
  if (state === 'results' || raceSetupDirty) setupRace();
  if (loaderShown || transitionFromTitle) {
    const firstFrame = new Promise(resolve => { firstRaceFrameResolve = resolve; });
    beginCountdown();
    await firstFrame;
    if (loaderShown) await window.__loader?.finish();
  } else beginCountdown();
}

function resumeGameAudio() {
  audio.ctx?.resume().catch(() => {});
}

function pauseGameAudio() {
  audio.ctx?.suspend().catch(() => {});
}

const pauseButtons = [...document.querySelectorAll('#pause-actions button')];
function focusPauseChoice(index) {
  pauseChoice = (index + pauseButtons.length) % pauseButtons.length;
  pauseButtons.forEach((button, i) => button.classList.toggle('selected', i === pauseChoice));
  pauseButtons[pauseChoice]?.focus({ preventScroll: true });
}

function resumeRace() {
  paused = false;
  $('paused').classList.add('hidden');
  pauseButtons.forEach(button => button.classList.remove('selected'));
  resumeGameAudio();
}

function togglePause() {
  if (paused) {
    resumeRace();
    return;
  }
  paused = true;
  $('paused').classList.remove('hidden');
  focusPauseChoice(0);
  pauseGameAudio();
}

function restartRace() {
  if (!paused) return;
  paused = false;
  setupRace();
  beginCountdown();
}

function returnToMainMenu() {
  paused = false;
  $('paused').classList.add('hidden');
  $('results').classList.add('hidden');
  clearCountdown();
  hud.show(false);
  setupRace();
  $('title').classList.remove('hidden');
  document.body.classList.add('title-screen');
  resumeGameAudio();
  state = 'title';
  pauseButtons.forEach(button => button.classList.remove('selected'));
}
let lastBeep = 4;

// ---------- input ----------
const keys = {};
function handleAction(name) {
  if (name === 'pause' || name === 'start' && (paused || state === 'race' || state === 'countdown')) {
    if (state === 'race' || state === 'countdown') togglePause();
    return;
  }
  if (name === 'back') {
    if (paused) resumeRace();
    else if (state === 'race') turboQueued = true;
    else if (state === 'results') returnToMainMenu();
    return;
  }
  if (paused) {
    if (name === 'mute') audio.toggleMute();
    if (name === 'up' || name === 'down') focusPauseChoice(pauseChoice + (name === 'down' ? 1 : -1));
    if (name === 'confirm') pauseButtons[pauseChoice]?.click();
    return;
  }
  if (name === 'turbo' || state === 'race' && name === 'nextCar') {
    if (state === 'race') turboQueued = true;
    return;
  }
  if (name === 'toggle') name = state === 'title' ? 'mode' : 'camera';
  if (name === 'confirm' || name === 'start') startRace();
  if (name === 'perf') $('perf').classList.toggle('hidden');
  if (name === 'camera' && !params.has('cam')) camMode = (camMode + 1) % 3;
  if (name === 'mute') audio.toggleMute();
  if (name === 'reset' && state === 'race') { player.place(player.s, 0); player.dist = Math.round((player.dist - player.s) / track.length) * track.length + player.s; }
  if (state === 'title') {
    if (name === 'mode') selectMode(gameMode === 'easy' ? 'advanced' : 'easy');
    if (name === 'left' || name === 'prevCar') selectCar((carChoice + CAR_TYPES.length - 1) % CAR_TYPES.length);
    if (name === 'right' || name === 'nextCar') selectCar((carChoice + 1) % CAR_TYPES.length);
    if (name === 'up') selectCity(CITY_IDS[(CITY_IDS.indexOf(cityId) + CITY_IDS.length - 1) % CITY_IDS.length]);
    if (name === 'down') selectCity(CITY_IDS[(CITY_IDS.indexOf(cityId) + 1) % CITY_IDS.length]);
  }
}
const pad = createGamepad({ onAction: handleAction });
touchControls = createTouchControls({
  onAction: handleAction,
  onInteract: () => {
    audio.init();
    resumeGameAudio();
  },
});
addEventListener('keydown', e => {
  if (!paused && state === 'title' && e.target.closest?.('#mode-picker') && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    e.target.closest('#mode-picker').querySelector('.mode-option:focus')?.click();
    return;
  }
  if (!paused && !['Escape', 'KeyP'].includes(e.code)) keys[e.code] = true;
  const name = { Escape: 'pause', KeyP: 'pause', Enter: 'confirm', KeyF: 'perf', KeyC: 'camera',
    KeyM: 'mute', KeyR: 'reset', KeyV: 'mode', KeyN: 'turbo', ShiftLeft: 'turbo', ShiftRight: 'turbo',
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.code];
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || name === 'pause' || paused && name === 'confirm') e.preventDefault();
  if (e.repeat && (name === 'pause' || name === 'mode' || name === 'turbo')) return;
  handleAction(name);
});
addEventListener('keyup', e => { keys[e.code] = false; });
buildPicker(CAR_TYPES, selectCar); // [vehicles]
document.querySelectorAll('.mode-option').forEach(el => el.addEventListener('click', () => selectMode(el.dataset.mode)));
document.querySelectorAll('.city-card').forEach(el => {
  el.classList.toggle('sel', el.dataset.city === cityId);
  el.addEventListener('click', () => selectCity(el.dataset.city));
});
async function selectCity(id) {
  if (id === cityId || cityChangePending) return;
  const selectedCity = CITIES.find(({ theme: cityTheme }) => cityTheme.id === id)?.theme;
  if (!selectedCity) return;
  cityChangePending = true;
  try { localStorage.setItem('nocity', id); } catch (e) { }
  document.querySelectorAll('.city-card').forEach(el => {
    el.classList.toggle('sel', el.dataset.city === id);
    el.disabled = true;
  });
  document.querySelectorAll('.car-pick').forEach(el => {
    el.classList.add('picker-disabled');
    el.setAttribute('aria-disabled', 'true');
  });
  $('start-btn').disabled = true;
  await window.__loader?.preview(id);
  $('title').classList.add('hidden');
  const nextUrl = new URL(location.href);
  nextUrl.searchParams.set('city', id);
  location.href = nextUrl.href;
}
function selectCar(i) {
  carChoice = ((i % CAR_TYPES.length) + CAR_TYPES.length) % CAR_TYPES.length;
  document.querySelectorAll('.car-pick').forEach(el => {
    const selected = +el.dataset.car === carChoice;
    el.classList.toggle('sel', selected);
    el.setAttribute('aria-pressed', String(selected));
  });
  try { localStorage.setItem('nocar', CAR_TYPES[carChoice].id); } catch (e) { }
  if (track && state === 'title') raceSetupDirty = true;
}
function selectMode(mode, persist = true) {
  if (mode !== 'easy' && mode !== 'advanced') return;
  gameMode = mode;
  document.querySelectorAll('.mode-option').forEach(el => {
    const selected = el.dataset.mode === mode;
    el.classList.toggle('selected', selected);
    el.setAttribute('aria-pressed', String(selected));
  });
  const description = $('mode-description');
  if (description) description.textContent = mode === 'easy'
    ? 'High grip · no corner braking · 25% higher top speed'
    : 'PHYS handling · realistic grip and braking';
  if (persist) {
    try { localStorage.setItem('neon-mode', mode); } catch (e) { }
  }
  if (track && state === 'title') raceSetupDirty = true;
}
const storedCar = params.get('car') ?? (() => { try { return localStorage.getItem('nocar'); } catch (e) { return null; } })();
selectCar(Math.max(0, CAR_TYPES.findIndex(def => def.id === storedCar)));
selectMode(gameMode, false);
$('start-btn').disabled = true;
$('start-btn').addEventListener('click', startRace);
const creditsDialog = $('credits-dialog');
const closeCredits = () => {
  if (creditsDialog.open && typeof creditsDialog.close === 'function') creditsDialog.close();
  else creditsDialog.removeAttribute('open');
};
$('credits-btn').addEventListener('click', () => {
  if (typeof creditsDialog.showModal === 'function') creditsDialog.showModal();
  else {
    creditsDialog.setAttribute('open', '');
    $('credits-close').focus();
  }
});
$('credits-close').addEventListener('click', closeCredits);
creditsDialog.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeCredits();
});
$('again-btn').addEventListener('click', startRace);
$('results-menu-btn').addEventListener('click', returnToMainMenu);
$('resume-btn').addEventListener('click', resumeRace);
$('restart-btn').addEventListener('click', restartRace);
$('pause-menu-btn').addEventListener('click', returnToMainMenu);

function readInput() {
  const t = touchControls?.read() ?? {};
  if (t.turbo) turboQueued = true;
  const inp = { throttle: 0, brake: 0, steer: 0, drift: false, thrust: false, turbo: turboQueued, pitch: 0, roll: 0, analog: false };
  turboQueued = false;
  if (keys.KeyW || keys.ArrowUp) inp.throttle = 1;
  if (keys.KeyS || keys.ArrowDown) inp.brake = 1;
  if (keys.KeyA || keys.ArrowLeft) inp.steer -= 1;
  if (keys.KeyD || keys.ArrowRight) inp.steer += 1;
  inp.drift = !!keys.Space;
  const g = pad.axes();
  if (g.active) {
    if (g.steer) { inp.steer = g.steer; inp.analog = true; }
    if (g.throttle > 0.05) inp.throttle = g.throttle;
    if (g.brake > 0.05) inp.brake = g.brake;
    if (g.drift) inp.drift = true;
    if (g.lb && player?.def.id !== 'roadster') inp.drift = true;
  }
  if (t.steering) { inp.steer = t.steer; inp.analog = t.analog !== false; }
  if (t.throttle) inp.throttle = t.throttle;
  if (t.brake) inp.brake = t.brake;
  if (t.drift && player?.def.id !== 'roadster') inp.drift = true;
  inp.thrust = !!keys.KeyE || player?.def.id === 'roadster' && (g.thrust || g.lb || t.drift);
  inp.pitch = g.pitch; inp.roll = g.roll;
  return inp;
}
function autoInput() {
  const tgt = track.sample(player.s + 25, 0);
  const desired = Math.atan2(tgt.x - player.pos.x, tgt.z - player.pos.z);
  return { throttle: 0.7, brake: 0, steer: clamp(-wrapAngle(desired - player.heading) * 2.5, -1, 1), drift: false };
}

// ---------- camera ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let camInit = false, fov = 62;
function cameraCeilingAt(s) {
  const length = track?.length;
  if (!length) return Infinity;
  const wrap = value => ((value % length) + length) % length;
  const current = wrap(s);
  let ceiling = Infinity;
  for (const zone of city?.cameraCeilings ?? []) {
    const start = wrap(zone.s0), end = wrap(zone.s1);
    const contains = start <= end
      ? current >= start && current <= end
      : current >= start || current <= end;
    if (contains) ceiling = Math.min(ceiling, zone.y);
  }
  return ceiling;
}
function cameraCeilingBlendAt(s, zone) {
  const length = track?.length;
  if (!length) return 0;
  const wrap = value => ((value % length) + length) % length;
  const start = wrap(zone.s0), end = wrap(zone.s1);
  const span = wrap(end - start), offset = wrap(wrap(s) - start);
  const transition = Math.min(36, (length - span) * 0.5);
  if (offset <= span) return 1;
  if (offset < span + transition) {
    const t = (offset - span) / transition;
    return 1 - t * t * (3 - 2 * t);
  }
  if (offset > length - transition) {
    const t = (offset - (length - transition)) / transition;
    return t * t * (3 - 2 * t);
  }
  return 0;
}
function updateCamera(dt, t) {
  bankBikeCamera(camera, player, camMode); // [vehicles]
  stuntCamera(camera, player, camMode); // [vehicles]
  if (state === 'title' || state === 'loading') {
    const s = (t * 22) % track.length;
    const p = track.sample(s, 0), ahead = track.sample(s + 60, 0);
    const side = Math.sin(t * 0.07) * 30;
    const h = track.headingAt(s);
    const target = new THREE.Vector3(p.x + Math.cos(h) * side, p.y + 14 + Math.sin(t * 0.13) * 8, p.z - Math.sin(h) * side);
    camPos.lerp(target, camInit ? 1 - Math.exp(-2 * dt) : 1); camLook.lerp(ahead, camInit ? 1 - Math.exp(-2 * dt) : 1); camInit = true;
    camera.position.copy(camPos); camera.lookAt(camLook);
    camera.fov = 60; camera.updateProjectionMatrix();
    return;
  }
  const fwd = new THREE.Vector3(Math.sin(player.heading + player.slip * 0.5), 0, Math.cos(player.heading + player.slip * 0.5));
  let dist = 8.6, height = 3.0, lookAhead = 6;
  if (camMode === 2) { dist = 14; height = 5.5; lookAhead = 10; }
  if (camMode === 1 && player.def.cam) { dist = player.def.cam.dist; height = player.def.cam.height; } // [vehicles]
  const sp = Math.abs(player.speed);
  const fpv = camMode === 0;
  if (!fpv) {
    dist *= player.chaseCameraScale.distance;
    height *= player.chaseCameraScale.height;
    lookAhead *= player.chaseCameraScale.lookAhead;
  }
  player.car.visible = !fpv; camera.near = fpv ? .06 : .3; // [vehicles]
  cockpit.group.visible = fpv;
  if (fpv) {
    cockpit.follow(player, dt, { rpm: player.rpm });
    cockpit.eyeWorld(camPos);
    camLook.set(-player.slip * 6, 1.02, 20); cockpit.group.localToWorld(camLook);
    camInit = false;
  } else {
    dist += sp * 0.012 - player.boosting * 0.6;
    const target = player.pos.clone().addScaledVector(fwd, -dist); target.y += height;
    const look = player.pos.clone().addScaledVector(fwd, lookAhead); look.y += 1.1;
    const cameraS = player.s - dist;
    const ceiling = cameraCeilingAt(cameraS);
    const groundY = track.sample(cameraS).y;
    const desiredHeight = target.y - groundY;
    for (const zone of city?.cameraCeilings ?? []) {
      const blend = cameraCeilingBlendAt(cameraS, zone);
      if (blend > 0) target.y = Math.min(target.y, groundY + desiredHeight + (zone.y - desiredHeight) * blend);
    }
    if (Number.isFinite(ceiling)) {
      target.y = Math.min(target.y, groundY + ceiling);
    }
    const lookS = player.s + lookAhead;
    const lookCeiling = cameraCeilingAt(lookS);
    if (Number.isFinite(lookCeiling)) {
      const lookGroundY = track.sample(lookS).y;
      look.y = Math.min(look.y, lookGroundY + lookCeiling - 0.25);
    }
    if (!camInit || state === 'countdown' && countdown > 3.8) { camPos.copy(target); camLook.copy(look); camInit = true; }
    camPos.x = damp(camPos.x, target.x, 10, dt); camPos.z = damp(camPos.z, target.z, 10, dt); camPos.y = damp(camPos.y, target.y, 6, dt);
    if (Number.isFinite(ceiling)) camPos.y = Math.min(camPos.y, track.sample(cameraS).y + ceiling);
    camLook.lerp(look, 1 - Math.exp(-14 * dt));
  }
  camera.position.copy(camPos);
  const shakeScale = fpv ? 0.15 : 1;
  if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake * shakeScale; camera.position.y += (Math.random() - 0.5) * shake * shakeScale; shake = Math.max(0, shake - dt * 2); }
  if (!fpv && player.boosting > 0) { camera.position.x += (Math.random() - 0.5) * 0.06; camera.position.y += (Math.random() - 0.5) * 0.06; }
  camera.lookAt(camLook);
  const padKick = (fpv ? 3 : 8) * clamp(padFovKick / 0.6, 0, 1);
  const targetFov = (fpv ? 70 : 62) + clamp((sp - 30) / 70, 0, 1) * 14 + player.boosting * (fpv ? 3 : 7) + padKick;
  fov = damp(fov, targetFov, 4, dt); camera.fov = fov; camera.updateProjectionMatrix();
}

// ---------- race logic ----------
function standings() {
  return [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.dist - a.dist;
  });
}
function handleEvents() {
  for (const e of player.events) {
    if (e.startsWith('stunt:')) { hud.message(e.slice(6)); if (e === 'stunt:SPIN OUT') shake = Math.max(shake, .35); } // [vehicles]
    if (e === 'wall') { rumble(0.8, 0.5, 200); audio.sfx('wall'); shake = Math.max(shake, player.wallHit * 0.8); hitFlash = Math.max(hitFlash, player.wallHit); }
    if (e === 'pad') {
      audio.pickup();
      hud.pulseTurbo();
      const coldGas = player.def.thrusters === true;
      hud.message(`${coldGas ? 'N₂' : 'TURBO'} ×${player.turboCharges}`, coldGas ? 'コールドガス' : 'チャージ', 0.8);
    }
    if (e === 'turbo') {
      rumble(0.4, 0.9, 250);
      shake = Math.max(shake, 0.25);
      audio.boostWhoosh();
      boostFlash = Math.max(boostFlash, 1);
      padFovKick = Math.max(padFovKick, 0.6);
      hitFlash = Math.max(hitFlash, camMode === 0 ? 0.3 : 0.8);
      hud.message('BOOST!', 'ブースト');
    }
    if (e.startsWith('mini')) { audio.sfx(e); hud.message(['', 'MINI TURBO', 'SUPER TURBO', 'ULTRA TURBO'][+e[4]] + '!', 'ターボ', 1.0); }
  }
  player.events.length = 0;
}
function finishRace() {
  state = 'results';
  const order = standings();
  const rows = order.map((c, i) => {
    let t = c.finished ? c.finishTime : raceTime + (LAPS * track.length - c.dist) / Math.max(c.speed, 40);
    return { c, t, i };
  }).sort((a, b) => a.t - b.t);
  const place = rows.findIndex(r => r.c === player) + 1;
  $('res-title').innerHTML = place === 1 ? 'VICTORY! <span class="jp">優勝</span>' : `${place}${['st', 'nd', 'rd', 'th', 'th', 'th'][place - 1]} PLACE`;
  $('res-body').innerHTML = `<table>${rows.map((r, i) => `<tr class="${r.c === player ? 'me' : ''}"><td>${i + 1}</td><td>${r.c === player ? 'YOU — ' + player.def.name : r.c.def.name}</td><td class="result-time"></td></tr>`).join('')}</table><div style="margin-top:12px;opacity:.8">BEST LAP <span id="result-best"></span></div>`;
  $('res-body').querySelectorAll('.result-time').forEach((el, i) => monoText(el, fmt(rows[i].t)));
  monoText($('result-best'), fmt(best));
  setTimeout(() => {
    if (state !== 'results') return;
    $('results').classList.remove('hidden');
    hud.show(false);
  }, 2500);
}

// ---------- loop ----------
const clock = new THREE.Clock();
let elapsed = 0, weatherElapsed = 0;
function frame() {
  requestAnimationFrame(frame);
  let dt = Math.min(clock.getDelta(), DT_MAX);
  pad.poll(dt);
  touchControls?.setVisible(!paused && (state === 'countdown' || state === 'race'));
  touchControls?.setHud?.({ turboCharges: player?.turboCharges ?? 0, roadster: player?.def.id === 'roadster' });
  weatherElapsed += dt;
  boostFlash = Math.max(0, boostFlash - dt * 3.8);
  padFovKick = Math.max(0, padFovKick - dt);
  renderer.toneMappingExposure = theme.light.exposure + boostFlash * 0.36;
  bloom.strength = baseBloomStrength + boostFlash * 0.4;
  const weatherState = weather.update(dt);
  if (track) {
    track.uniforms.uWet.value = weatherState.wet;
    track.uniforms.uRain.value = weatherState.rain;
    const fogDensity = theme.fog.density * (1 + weatherState.rain * 0.16);
    fogUniforms.uFogDensity.value = fogDensity;
    scene.fog.density = fogDensity;
  }
  if (paused) {
    if (rain) rain.update(weatherElapsed, dt, camera, weatherState.rain);
    composer.render();
    return;
  }
  if (state === 'title') return;
  elapsed += dt;
  if (!track || !city || !player) return;
  city.update(elapsed, dt);
  track.update(elapsed, player);

  if (state === 'countdown') {
    countdown -= dt;
    const n = Math.ceil(countdown);
    if (n !== lastBeep) {
      lastBeep = n; const el = $('countdown'); el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
      if (n > 0) { el.textContent = n; audio.sfx('beep'); } else { el.innerHTML = 'GO!'; audio.sfx('go'); }
    }
    if (countdown <= 0) { if (params.has('cam')) camMode = requestedCamMode; state = 'race'; raceTime = 0; lapStart = 0; setTimeout(() => $('countdown').classList.add('hidden'), 900); hud.message('START', 'スタート!', 1.2); }
  }
  const racing = state === 'race' || state === 'results';
  let audioInput = null;
  if (racing) {
    raceTime += dt;
    player.wetness = weatherState.wet;
    audioInput = params.has('autodrive') ? botInput(player, track) : player.finished ? autoInput() : readInput();
    if (turboQueued) { audioInput.turbo = true; turboQueued = false; }
    player.update(dt, audioInput, sparks);
    rivals.forEach(r => r.update(dt, player.dist, cars, true, sparks));
    resolveCollisions(cars, track, (a, b) => { if (a === player || b === player) { rumble(0.5, 0.3, 120); if (shake < 0.2) audio.sfx('bump'); shake = Math.max(shake, 0.3); } });
    handleEvents();
    // drafting
    player.draft = 0;
    for (const r of rivals) { const ds = r.dist - player.dist; if (ds > 6 && ds < 30 && Math.abs(r.d - player.d) < 3 && player.speed > 40) player.draft = 1; }
    // laps
    const lap = Math.floor(player.dist / track.length) + 1;
    if (!player.finished && lap > lastLap && player.dist > 0) {
      const lt = raceTime - lapStart; lapTimes.push(lt); lapStart = raceTime;
      if (lt < best) { best = lt; }
      lastLap = lap; audio.sfx('lap');
      if (lap > LAPS) { player.finished = true; player.finishTime = raceTime; hud.message('FINISH', 'ゴール!', 3); finishRace(); }
      else if (lap === LAPS) hud.message('FINAL LAP', 'ファイナルラップ', 2);
      else hud.message(`LAP ${lap}`, `${fmt(lt)}`, 1.6);
    }
    if (lap < lastLap) lastLap = Math.max(1, lap);
    rivals.forEach(r => { if (!r.finished && r.dist >= LAPS * track.length) { r.finished = true; r.finishTime = raceTime; } });
    // wrong way
    const rel = wrapAngle(player.heading - track.headingAt(player.s));
    if (Math.abs(rel) > 2.0 && player.speed > 5 && hud.msgT <= 0) hud.message('WRONG WAY', '逆走', 0.5);
  } else if (state === 'title') {
    cars.forEach(c => c.updateVisual(dt));
  }
  sparks.update(dt);
  skidMarks?.update(dt, player);

  updateCamera(dt, elapsed);
  updateStunts(player, state, dt); // [vehicles]
  if (state !== 'title' && player) {
    const order = standings();
    hud.update(dt, { player, place: order.indexOf(player) + 1, total: cars.length, lap: lastLap, laps: LAPS, time: state === 'countdown' ? 0 : raceTime, best, lapTimes, cars });
  }
  const speedF = state === 'title' ? 0 : clamp((Math.abs(player.speed) - 55) / 60, 0, 1) + player.boosting * 0.25;
  grade.uniforms.uSpeed.value = Math.min(1, speedF * 0.8); grade.uniforms.uTime.value = elapsed;
  hitFlash = Math.max(0, hitFlash - dt * 2); grade.uniforms.uHit.value = hitFlash;
  drawSpeedLines(state === 'race' ? Math.abs(player.speed) * 3.6 : 0, state === 'race' && player.boosting > 0);
  audio.update(player ? player.speed : 0, state === 'race' && audioInput && audioInput.throttle > 0,
    player && player.boosting > 0, player && (player.drifting || player.skid > 0.3), state === 'race' || state === 'countdown',
    player && player.gear, player && player.rpm, audioInput && audioInput.brake || 0);
  camera.updateMatrixWorld();
  if (rain) rain.update(weatherElapsed, dt, camera, weatherState.rain);
  if (frameNo++ % 12 === 0) updateEnv();
  if (refl) {
    const ry = player ? track.sample(player.s).y : 0.12;
    refl.update(scene, camera, ry);
    track.uniforms.uReflMat.value.copy(refl.matrix);
  }
  if (cockpit && cockpit.group.visible && state !== 'title') cockpit.renderMirrors(scene, [player.car], track.uniforms);
  composer.render();
  if (firstRaceFrameResolve && (state === 'countdown' || state === 'race')) {
    const resolve = firstRaceFrameResolve;
    firstRaceFrameResolve = null;
    resolve();
  }
  adaptResolution();
}

// Keep the highest pixel ratio the GPU can hold at the target frame rate.
let perfT = 0, perfN = 0, perfLast = performance.now(), slowStreak = 0, fastStreak = 0, fpsShown = 0;
function applyPR(pr) {
  curPR = pr;
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight);
  sizeBloom();
  if (refl) refl.resize();
}
function adaptResolution() {
  const now = performance.now(); perfT += now - perfLast; perfLast = now; perfN++;
  if (perfT < 1000) return;
  const ms = perfT / perfN; fpsShown = 1000 / ms; perfT = 0; perfN = 0;
  const perf = $('perf');
  if (perf && !perf.classList.contains('hidden')) {
    const b = renderer.getDrawingBufferSize(new THREE.Vector2());
    perf.textContent = `${fpsShown.toFixed(0)} FPS  ·  ${b.x}×${b.y}  ·  ${QUALITY.toUpperCase()}`;
  }
  if (state !== 'race' && state !== 'countdown' || params.has('fixedres')) return;
  const slowFrameMs = QUALITY === 'phone' ? 18 : nativeApp ? 13 : 21;
  const fastFrameMs = QUALITY === 'phone' ? 12 : nativeApp ? 9.5 : 14;
  if (ms > slowFrameMs) { fastStreak = 0; if (++slowStreak >= 2 && curPR > MIN_PR) { applyPR(Math.max(MIN_PR, curPR - 0.25)); slowStreak = 0; } }
  else if (ms < fastFrameMs) { slowStreak = 0; if (++fastStreak >= 4 && curPR < MAX_PR) { applyPR(Math.min(MAX_PR, curPR + 0.25)); fastStreak = 0; } }
  else { slowStreak = 0; fastStreak = 0; }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  applyPR(curPR); sizeSL();
});

build();
frame();
window.__game = {
  get player() { return player; },
  get THREE() { return THREE; },
  get track() { return track; },
  get state() { return state; },
  get city() { return city; },
  get cockpit() { return cockpit; },
  get renderer() { return renderer; },
  get camera() { return camera; },
  get scene() { return scene; },
  get audio() { return audio; },
  get camMode() { return camMode; },
  get mode() { return gameMode; },
  get rivals() { return rivals; },
  get raceTime() { return raceTime; },
  get turboCharges() { return player?.turboCharges ?? 0; },
  get quality() { return QUALITY; },
  get touchEnabled() { return touchControls?.enabled ?? false; },
  get botInput() { return botInput; },
  get lap() { return lastLap; },
  get stunt() { return player?.stunt; },
  stuntTest: script => stuntTest(player, script), // [vehicles]
  startRace,
  readInput,
  keys,
};
