export function touchControlsEnabled(search = location.search) {
  const params = new URLSearchParams(search);
  if (params.get('touch') === '1') return true;
  if (params.get('touch') === '0') return false;
  if (params.get('platform') === 'ios') return true;

  const nav = navigator;
  const ua = nav.userAgent || '';
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(ua)
    || nav.userAgentData?.mobile === true;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const hasTouch = (nav.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  return mobileUA || coarse || hasTouch;
}

const WHEEL_DEADZONE = 0.1;
const WHEEL_GAMMA = 1.35;
const WHEEL_MAX_STEER = 0.85;
const WHEEL_MAX_DEG = 105;
const STEER_RATE_IN = 7.5;
const STEER_RATE_OUT = 13;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function shapeSteer(raw) {
  const mag = Math.abs(raw);
  if (mag <= WHEEL_DEADZONE) return 0;
  const norm = (mag - WHEEL_DEADZONE) / (1 - WHEEL_DEADZONE);
  return Math.sign(raw) * Math.pow(norm, WHEEL_GAMMA) * WHEEL_MAX_STEER;
}

const WHEEL_SVG = `
<svg class="wheel-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
  <circle cx="60" cy="60" r="49" stroke="currentColor" stroke-width="8.5" stroke-opacity="0.72"/>
  <circle cx="60" cy="60" r="49" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.35"/>
  <path d="M55.5 11.2 A49 49 0 0 1 64.5 11.2" stroke="#7ef3ff" stroke-width="5.5" stroke-linecap="round" class="wheel-top-mark"/>
  <path d="M16.5 47 C13.5 55 13.5 65 16.5 73" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-opacity="0.32"/>
  <path d="M103.5 47 C106.5 55 106.5 65 103.5 73" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-opacity="0.32"/>
  <path d="M16 58 L44 55.5 L44 65.5 L16.5 63.5 Z" fill="currentColor" fill-opacity="0.62"/>
  <path d="M104 58 L76 55.5 L76 65.5 L103.5 63.5 Z" fill="currentColor" fill-opacity="0.62"/>
  <path d="M54.5 75 L65.5 75 L63.5 106 L56.5 106 Z" fill="currentColor" fill-opacity="0.62"/>
  <circle cx="60" cy="60" r="15.5" fill="rgba(10,16,26,0.45)" stroke="currentColor" stroke-width="2.4" stroke-opacity="0.82"/>
  <circle cx="60" cy="60" r="5.5" stroke="#ffffff" stroke-width="1.4" stroke-opacity="0.5"/>
</svg>`;

const WHEEL_ARC_SVG = `
<svg class="wheel-arc-svg" viewBox="0 0 140 40" fill="none" aria-hidden="true">
  <path d="M24 30 A56 56 0 0 1 116 30" stroke="rgba(255,255,255,0.24)" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="3 6"/>
  <line x1="70" y1="6" x2="70" y2="13" stroke="rgba(126,243,255,0.78)" stroke-width="2" stroke-linecap="round"/>
</svg>`;

const GAS_PEDAL_SVG = `
<svg class="pedal-svg" viewBox="0 0 56 96" fill="none" aria-hidden="true">
  <path d="M11 8 C11 4.5 14 2 18 2 L38 2 C42 2 45 4.5 45 8 L49 84 C49.3 89.5 45.2 94 39.8 94 L16.2 94 C10.8 94 6.7 89.5 7 84 Z"
        fill="rgba(12,18,28,0.28)" stroke="currentColor" stroke-width="2" stroke-opacity="0.72"/>
  <rect x="17" y="14" width="22" height="4.5" rx="2.2" fill="currentColor" fill-opacity="0.52"/>
  <rect x="16" y="26" width="24" height="4.5" rx="2.2" fill="currentColor" fill-opacity="0.52"/>
  <rect x="15.5" y="38" width="25" height="4.5" rx="2.2" fill="currentColor" fill-opacity="0.52"/>
  <rect x="15" y="50" width="26" height="4.5" rx="2.2" fill="currentColor" fill-opacity="0.52"/>
  <rect x="14.5" y="62" width="27" height="4.5" rx="2.2" fill="currentColor" fill-opacity="0.52"/>
</svg>`;

const BRAKE_PEDAL_SVG = `
<svg class="pedal-svg" viewBox="0 0 64 74" fill="none" aria-hidden="true">
  <rect x="4" y="4" width="56" height="66" rx="11"
        fill="rgba(12,18,28,0.28)" stroke="currentColor" stroke-width="2" stroke-opacity="0.72"/>
  <rect x="14" y="14" width="36" height="5" rx="2.5" fill="currentColor" fill-opacity="0.5"/>
  <rect x="14" y="26" width="36" height="5" rx="2.5" fill="currentColor" fill-opacity="0.5"/>
  <rect x="14" y="38" width="36" height="5" rx="2.5" fill="currentColor" fill-opacity="0.5"/>
</svg>`;

const DRIFT_ICON_SVG = `
<svg class="action-icon-svg" viewBox="0 0 28 28" fill="none" aria-hidden="true">
  <path d="M5 20 C9 20 11 10 18 10 L22 10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M18.5 6.5 L22.5 10 L18.5 13.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M5 14 C8 14 10 18 14 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.55" stroke-dasharray="2 3"/>
</svg>`;

const TURBO_ICON_SVG = `
<svg class="action-icon-svg" viewBox="0 0 28 28" fill="none" aria-hidden="true">
  <path d="M15.8 3.5 L7.5 15.2 H13.8 L12.2 24.5 L20.5 12.8 H14.2 Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" fill="currentColor" fill-opacity="0.22"/>
</svg>`;

export function createTouchControls({ onAction, onInteract } = {}) {
  let enabled = touchControlsEnabled();
  let visible = false;
  let mounted = false;
  let autoGas = false;
  let turboPending = false;
  let steerTarget = 0;
  let steerSmooth = 0;
  let lastVisualDeg = NaN;
  let lastReadMs = 0;
  let steerPointer = null;
  let wheelCenterX = 0;
  let wheelRadiusPx = 62;
  let lastTurboCharges = -1;
  let lastRoadster = false;

  const held = new Map();
  let root = null;
  let wheelZone = null;
  let wheelRotor = null;
  let gasBtn = null;
  let driftBtn = null;
  let turboBtn = null;
  let turboBadge = null;
  let autoBtn = null;

  const addHeld = (action, pointerId) => {
    if (!held.has(action)) held.set(action, new Set());
    held.get(action).add(pointerId);
  };

  const removePointer = pointerId => {
    for (const pointers of held.values()) pointers.delete(pointerId);
    if (steerPointer === pointerId) {
      steerPointer = null;
      steerTarget = 0;
      wheelZone?.classList.remove('active');
    }
  };

  function syncWheelRotation(force = false) {
    if (!wheelRotor) return;
    const deg = (steerSmooth / WHEEL_MAX_STEER) * WHEEL_MAX_DEG;
    if (!force && Math.abs(deg - lastVisualDeg) < 0.25) return;
    lastVisualDeg = deg;
    wheelRotor.style.transform = `rotate(${deg.toFixed(1)}deg)`;
  }

  function updateSteerFromClientX(clientX) {
    const raw = clamp((clientX - wheelCenterX) / wheelRadiusPx, -1, 1);
    steerTarget = shapeSteer(raw);
    wheelZone?.setAttribute('aria-valuenow', String(Math.round(steerTarget * 100)));
  }

  function updateAutoVisual() {
    if (autoBtn) autoBtn.classList.toggle('active', autoGas);
    if (gasBtn) gasBtn.classList.toggle('auto-on', autoGas);
  }

  function makeActionButton(action, label, parent, extraClass = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `touch-button touch-${action}${extraClass ? ' ' + extraClass : ''}`;
    button.dataset.action = action;
    button.setAttribute('aria-label', label);

    if (action === 'gas') {
      button.innerHTML = `${GAS_PEDAL_SVG}<span class="pedal-label">GAS</span>`;
    } else if (action === 'brake') {
      button.innerHTML = `${BRAKE_PEDAL_SVG}<span class="pedal-label">BRAKE</span>`;
    } else if (action === 'drift') {
      button.innerHTML = `${DRIFT_ICON_SVG}<span class="touch-btn-label">${label}</span>`;
    } else if (action === 'turbo') {
      button.innerHTML = `${TURBO_ICON_SVG}<span class="touch-turbo-badge">×0</span>`;
      turboBadge = button.querySelector('.touch-turbo-badge');
    } else {
      const text = document.createElement('span');
      text.className = 'touch-btn-label';
      text.textContent = label;
      button.append(text);
    }

    button.addEventListener('pointerdown', event => {
      if (!visible) return;
      event.preventDefault();
      event.stopPropagation();
      onInteract?.();
      try { button.setPointerCapture(event.pointerId); } catch (e) {}

      if (action === 'camera') {
        button.classList.add('pressed');
        onAction?.('camera');
      } else if (action === 'pause') {
        button.classList.add('pressed');
        onAction?.('pause');
      } else if (action === 'reset') {
        button.classList.add('pressed');
        onAction?.('reset');
      } else if (action === 'autogas') {
        autoGas = !autoGas;
        updateAutoVisual();
      } else if (action === 'turbo') {
        button.classList.add('pressed');
        turboPending = true;
      } else {
        button.classList.add('pressed');
        addHeld(action, event.pointerId);
      }
    });

    const release = event => {
      button.classList.remove('pressed');
      removePointer(event.pointerId);
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('contextmenu', e => e.preventDefault());
    parent.append(button);
    return button;
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    enabled = true;
    document.body.classList.add('touch-ui');

    root = document.createElement('div');
    root.id = 'touch-controls';
    root.className = visible ? '' : 'hidden';
    root.setAttribute('aria-label', 'Touch driving controls');
    root.setAttribute('aria-hidden', String(!visible));

    // Bottom-left: translucent 3-spoke virtual steering wheel with generous hit area
    wheelZone = document.createElement('div');
    wheelZone.id = 'touch-wheel-zone';
    wheelZone.setAttribute('role', 'slider');
    wheelZone.setAttribute('aria-label', 'Steering wheel');
    wheelZone.setAttribute('aria-valuemin', '-100');
    wheelZone.setAttribute('aria-valuemax', '100');
    wheelZone.setAttribute('aria-valuenow', '0');

    const wheelMount = document.createElement('div');
    wheelMount.className = 'wheel-mount';

    const arc = document.createElement('div');
    arc.className = 'wheel-arc';
    arc.innerHTML = WHEEL_ARC_SVG;

    wheelRotor = document.createElement('div');
    wheelRotor.className = 'wheel-rotor';
    wheelRotor.innerHTML = WHEEL_SVG;

    wheelMount.append(arc, wheelRotor);
    wheelZone.append(wheelMount);

    wheelZone.addEventListener('pointerdown', event => {
      if (!visible) return;
      event.preventDefault();
      event.stopPropagation();
      onInteract?.();
      const rect = wheelRotor.getBoundingClientRect();
      wheelCenterX = rect.left + rect.width * 0.5;
      wheelRadiusPx = Math.max(54, rect.width * 0.56);
      steerPointer = event.pointerId;
      wheelZone.classList.add('active');
      updateSteerFromClientX(event.clientX);
      try { wheelZone.setPointerCapture(event.pointerId); } catch (e) {}
    });

    wheelZone.addEventListener('pointermove', event => {
      if (event.pointerId !== steerPointer) return;
      event.preventDefault();
      updateSteerFromClientX(event.clientX);
    });

    const releaseWheel = event => {
      if (event.pointerId !== steerPointer) return;
      event.preventDefault();
      wheelZone.setAttribute('aria-valuenow', '0');
      removePointer(event.pointerId);
    };
    wheelZone.addEventListener('pointerup', releaseWheel);
    wheelZone.addEventListener('pointercancel', releaseWheel);
    wheelZone.addEventListener('lostpointercapture', releaseWheel);
    wheelZone.addEventListener('contextmenu', e => e.preventDefault());

    // Top-center: minimal translucent utility pills
    const topControls = document.createElement('div');
    topControls.className = 'touch-top-controls';
    autoBtn = makeActionButton('autogas', 'AUTO', topControls);
    makeActionButton('camera', 'CAM', topControls);
    makeActionButton('reset', '↺', topControls);
    makeActionButton('pause', '❚❚', topControls);

    // Bottom-right: translucent racing pedals + circular action buttons
    const drivingControls = document.createElement('div');
    drivingControls.className = 'touch-driving-controls';
    driftBtn = makeActionButton('drift', 'DRIFT', drivingControls);
    turboBtn = makeActionButton('turbo', 'TURBO', drivingControls);
    makeActionButton('brake', 'BRAKE', drivingControls);
    gasBtn = makeActionButton('gas', 'GAS', drivingControls);

    root.append(wheelZone, drivingControls, topControls);
    document.body.append(root);
    updateAutoVisual();

    const unlockAudio = () => {
      onInteract?.();
      document.removeEventListener('pointerdown', unlockAudio, true);
    };
    document.addEventListener('pointerdown', unlockAudio, { capture: true, passive: false });
  }

  if (enabled) {
    mount();
  } else {
    const onFirstTouch = () => {
      if (new URLSearchParams(location.search).get('touch') === '0') return;
      mount();
    };
    window.addEventListener('touchstart', onFirstTouch, { once: true, passive: true });
  }

  return {
    get enabled() { return enabled; },
    setVisible(nextVisible) {
      const next = !!nextVisible;
      if (visible === next) return;
      visible = next;
      if (!root) return;
      root.classList.toggle('hidden', !visible);
      root.setAttribute('aria-hidden', String(!visible));
      if (!visible) {
        held.clear();
        steerPointer = null;
        steerTarget = 0;
        steerSmooth = 0;
        lastReadMs = 0;
        turboPending = false;
        wheelZone?.classList.remove('active');
        syncWheelRotation(true);
        root.querySelectorAll('.pressed').forEach(button => button.classList.remove('pressed'));
      }
    },
    setHud({ turboCharges = 0, roadster = false } = {}) {
      if (!mounted) return;
      if (turboCharges !== lastTurboCharges && turboBtn && turboBadge) {
        lastTurboCharges = turboCharges;
        turboBadge.textContent = `×${turboCharges}`;
        turboBtn.classList.toggle('ready', turboCharges > 0);
      }
      if (roadster !== lastRoadster && driftBtn) {
        lastRoadster = roadster;
        const lbl = driftBtn.querySelector('.touch-btn-label');
        if (lbl) lbl.textContent = roadster ? 'THRUST' : 'DRIFT';
      }
    },
    read() {
      if (!mounted || !visible) {
        return { throttle: 0, brake: 0, steer: 0, steering: false, analog: true, drift: false, turbo: false };
      }
      const now = performance.now();
      const dt = lastReadMs ? clamp((now - lastReadMs) / 1000, 0.001, 0.05) : 1 / 60;
      lastReadMs = now;

      const returning = steerTarget === 0
        || Math.sign(steerTarget) !== Math.sign(steerSmooth)
        || Math.abs(steerTarget) < Math.abs(steerSmooth);
      const rate = returning ? STEER_RATE_OUT : STEER_RATE_IN;
      steerSmooth += (steerTarget - steerSmooth) * (1 - Math.exp(-rate * dt));
      if (Math.abs(steerSmooth) < 0.004 && steerTarget === 0) steerSmooth = 0;
      syncWheelRotation();

      const braking = !!held.get('brake')?.size;
      const gassing = !!held.get('gas')?.size || (autoGas && !braking);
      const state = {
        throttle: gassing ? 1 : 0,
        brake: braking ? 1 : 0,
        steer: steerSmooth,
        steering: steerPointer !== null || steerSmooth !== 0,
        analog: true,
        drift: !!held.get('drift')?.size,
        turbo: turboPending,
      };
      turboPending = false;
      return state;
    },
  };
}
