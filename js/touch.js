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

export function createTouchControls({ onAction, onInteract } = {}) {
  let enabled = touchControlsEnabled();
  let visible = false;
  let mounted = false;
  let autoGas = false;
  let turboPending = false;
  let steerDir = 0;
  let steerPointer = null;
  let lastTurboCharges = -1;
  let lastRoadster = false;

  const held = new Map();
  let root = null;
  let leftBtn = null;
  let rightBtn = null;
  let steerPad = null;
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
      steerDir = 0;
      updateSteerVisual();
    }
  };

  function updateSteerVisual() {
    if (!leftBtn || !rightBtn) return;
    leftBtn.classList.toggle('pressed', steerDir < 0);
    rightBtn.classList.toggle('pressed', steerDir > 0);
  }

  function updateAutoVisual() {
    if (autoBtn) autoBtn.classList.toggle('active', autoGas);
    if (gasBtn) gasBtn.classList.toggle('auto-on', autoGas);
  }

  function computeSteerFromPoint(clientX) {
    if (!steerPad) return 0;
    const rect = steerPad.getBoundingClientRect();
    const mid = rect.left + rect.width * 0.5;
    return clientX < mid ? -1 : 1;
  }

  function makeActionButton(action, label, parent, extraClass = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `touch-button touch-${action}${extraClass ? ' ' + extraClass : ''}`;
    button.dataset.action = action;
    button.setAttribute('aria-label', label);

    if (action === 'gas' || action === 'brake') {
      const icon = document.createElement('span');
      icon.className = 'pedal-tread';
      icon.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.className = 'touch-btn-label';
      text.textContent = label;
      button.append(icon, text);
    } else if (action === 'turbo') {
      const text = document.createElement('span');
      text.className = 'touch-btn-label';
      text.textContent = label;
      turboBadge = document.createElement('span');
      turboBadge.className = 'touch-turbo-badge';
      turboBadge.textContent = '×0';
      button.append(text, turboBadge);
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

    // Bottom-left: industry-standard Left / Right steering buttons with slide-between support
    steerPad = document.createElement('div');
    steerPad.id = 'touch-steer-pad';
    steerPad.setAttribute('role', 'group');
    steerPad.setAttribute('aria-label', 'Steering controls');

    leftBtn = document.createElement('div');
    leftBtn.className = 'touch-steer-btn touch-steer-left';
    leftBtn.innerHTML = '<span class="steer-arrow" aria-hidden="true">◀</span><span class="steer-sub">LEFT</span>';

    rightBtn = document.createElement('div');
    rightBtn.className = 'touch-steer-btn touch-steer-right';
    rightBtn.innerHTML = '<span class="steer-arrow" aria-hidden="true">▶</span><span class="steer-sub">RIGHT</span>';

    steerPad.append(leftBtn, rightBtn);

    steerPad.addEventListener('pointerdown', event => {
      if (!visible) return;
      event.preventDefault();
      event.stopPropagation();
      onInteract?.();
      steerPointer = event.pointerId;
      steerDir = computeSteerFromPoint(event.clientX);
      updateSteerVisual();
      try { steerPad.setPointerCapture(event.pointerId); } catch (e) {}
    });
    steerPad.addEventListener('pointermove', event => {
      if (event.pointerId !== steerPointer) return;
      event.preventDefault();
      steerDir = computeSteerFromPoint(event.clientX);
      updateSteerVisual();
    });
    const releaseSteer = event => {
      if (event.pointerId !== steerPointer) return;
      event.preventDefault();
      removePointer(event.pointerId);
    };
    steerPad.addEventListener('pointerup', releaseSteer);
    steerPad.addEventListener('pointercancel', releaseSteer);
    steerPad.addEventListener('lostpointercapture', releaseSteer);
    steerPad.addEventListener('contextmenu', e => e.preventDefault());

    // Top-center utility bar
    const topControls = document.createElement('div');
    topControls.className = 'touch-top-controls';
    autoBtn = makeActionButton('autogas', 'AUTO GAS', topControls);
    makeActionButton('camera', 'CAM', topControls);
    makeActionButton('reset', 'RESET', topControls);
    makeActionButton('pause', 'PAUSE', topControls);

    // Bottom-right pedals & action buttons
    const drivingControls = document.createElement('div');
    drivingControls.className = 'touch-driving-controls';
    driftBtn = makeActionButton('drift', 'DRIFT', drivingControls);
    turboBtn = makeActionButton('turbo', 'TURBO', drivingControls);
    makeActionButton('brake', 'BRAKE', drivingControls);
    gasBtn = makeActionButton('gas', 'GAS', drivingControls);

    root.append(steerPad, drivingControls, topControls);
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
        steerDir = 0;
        turboPending = false;
        updateSteerVisual();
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
        return { throttle: 0, brake: 0, steer: 0, steering: false, drift: false, turbo: false };
      }
      const braking = !!held.get('brake')?.size;
      const gassing = !!held.get('gas')?.size || (autoGas && !braking);
      const state = {
        throttle: gassing ? 1 : 0,
        brake: braking ? 1 : 0,
        steer: steerDir,
        steering: steerDir !== 0,
        drift: !!held.get('drift')?.size,
        turbo: turboPending,
      };
      turboPending = false;
      return state;
    },
  };
}
