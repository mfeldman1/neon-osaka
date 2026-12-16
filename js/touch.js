const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function touchControlsEnabled(search = location.search) {
  const params = new URLSearchParams(search);
  if (params.get('touch') === '1') return true;
  if (params.get('touch') === '0') return false;

  const nav = navigator;
  if (params.get('platform') === 'ios') return true;
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent || '')
    || nav.platform === 'MacIntel' && nav.maxTouchPoints > 1
    || nav.userAgentData?.mobile === true;
  const desktopUA = /Windows NT|Macintosh|X11|Linux x86_64/i.test(nav.userAgent || '');
  const desktop = desktopUA && !mobileUA;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  return !desktop && (coarse || nav.maxTouchPoints > 0);
}

export function createTouchControls({ onAction, onInteract } = {}) {
  const enabled = touchControlsEnabled();
  if (!enabled) {
    return {
      enabled: false,
      read: () => ({ throttle: 0, brake: 0, steer: 0, steering: false, drift: false, turbo: false }),
      setVisible() {},
    };
  }

  document.body.classList.add('touch-ui');
  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.className = 'hidden';
  root.setAttribute('aria-label', 'Touch driving controls');
  root.setAttribute('aria-hidden', 'true');

  const steerZone = document.createElement('div');
  steerZone.id = 'touch-steer';
  steerZone.setAttribute('role', 'group');
  steerZone.setAttribute('aria-label', 'Steering zone');
  const steerLabel = document.createElement('span');
  steerLabel.className = 'touch-steer-label';
  steerLabel.textContent = 'STEER';
  steerZone.append(steerLabel);

  const topControls = document.createElement('div');
  topControls.className = 'touch-top-controls';
  const drivingControls = document.createElement('div');
  drivingControls.className = 'touch-driving-controls';

  const held = new Map();
  const addHeld = (action, pointerId) => {
    if (!held.has(action)) held.set(action, new Set());
    held.get(action).add(pointerId);
  };
  const removePointer = pointerId => {
    for (const pointers of held.values()) pointers.delete(pointerId);
    if (steerPointer === pointerId) {
      steerPointer = null;
      steerValue = 0;
    }
  };
  let visible = false;
  let steerPointer = null;
  let steerStartX = 0;
  let steerValue = 0;
  let turboPending = false;

  function makeButton(action, label, parent) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `touch-button touch-${action}`;
    button.dataset.action = action;
    button.textContent = label;
    button.setAttribute('aria-label', label);

    button.addEventListener('pointerdown', event => {
      if (!visible) return;
      event.preventDefault();
      event.stopPropagation();
      button.classList.add('pressed');
      try { button.setPointerCapture(event.pointerId); } catch (e) {}
      if (action === 'camera') onAction?.('camera');
      else if (action === 'pause') onAction?.('pause');
      else if (action === 'turbo') turboPending = true;
      else addHeld(action, event.pointerId);
    });
    const release = event => {
      button.classList.remove('pressed');
      removePointer(event.pointerId);
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    parent.append(button);
    return button;
  }

  makeButton('camera', 'CAM', topControls);
  makeButton('pause', 'PAUSE', topControls);
  makeButton('brake', 'BRAKE', drivingControls);
  makeButton('drift', 'DRIFT', drivingControls);
  makeButton('turbo', 'TURBO', drivingControls);
  makeButton('gas', 'GAS', drivingControls);
  root.append(steerZone, drivingControls, topControls);
  document.body.append(root);

  steerZone.addEventListener('pointerdown', event => {
    if (!visible || steerPointer !== null) return;
    event.preventDefault();
    event.stopPropagation();
    steerPointer = event.pointerId;
    steerStartX = event.clientX;
    steerValue = 0;
    try { steerZone.setPointerCapture(event.pointerId); } catch (e) {}
  });
  steerZone.addEventListener('pointermove', event => {
    if (event.pointerId !== steerPointer) return;
    event.preventDefault();
    steerValue = clamp((event.clientX - steerStartX) / 70, -1, 1);
  });
  const releaseSteer = event => {
    if (event.pointerId !== steerPointer) return;
    event.preventDefault();
    removePointer(event.pointerId);
  };
  steerZone.addEventListener('pointerup', releaseSteer);
  steerZone.addEventListener('pointercancel', releaseSteer);
  steerZone.addEventListener('lostpointercapture', releaseSteer);

  const unlockAudio = () => {
    onInteract?.();
    document.removeEventListener('pointerdown', unlockAudio, true);
  };
  document.addEventListener('pointerdown', unlockAudio, { capture: true, passive: false });

  return {
    enabled: true,
    setVisible(nextVisible) {
      const next = !!nextVisible;
      if (visible === next) return;
      visible = next;
      root.classList.toggle('hidden', !visible);
      root.setAttribute('aria-hidden', String(!visible));
      if (!visible) {
        held.clear();
        steerPointer = null;
        steerValue = 0;
        turboPending = false;
        root.querySelectorAll('.pressed').forEach(button => button.classList.remove('pressed'));
      }
    },
    read() {
      if (!visible) return { throttle: 0, brake: 0, steer: 0, steering: false, drift: false, turbo: false };
      const state = {
        throttle: held.get('gas')?.size ? 1 : 0,
        brake: held.get('brake')?.size ? 1 : 0,
        steer: steerValue,
        steering: steerPointer !== null,
        drift: !!held.get('drift')?.size,
        turbo: turboPending,
      };
      turboPending = false;
      return state;
    },
  };
}
