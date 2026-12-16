let activePad = null;

export function rumble(strong, weak, ms) {
  try {
    activePad?.vibrationActuator?.playEffect('dual-rumble', {
      startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak,
    })?.catch(() => {});
  } catch (e) { }
}

function stick(x = 0, y = 0) {
  const m = Math.hypot(x, y);
  if (m <= 0.15) return [0, 0];
  const scale = (Math.min(m, 1) - 0.15) / (0.85 * m);
  return [x * scale, y * scale];
}
const pressed = b => !!b && (b.pressed || b.value > 0.5);
const empty = () => ({ active: false, steer: 0, throttle: 0, brake: 0, drift: false, thrust: false, lb: false, pitch: 0, roll: 0 });

export function createGamepad({ onAction }) {
  const history = new Map(), connected = new Map();
  let values = empty(), time = 0, toastTimer;
  function announce(gp) {
    if (connected.get(gp.index) === gp.id) return;
    connected.set(gp.index, gp.id);
    let toast = document.getElementById('pad-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'pad-toast';
      toast.setAttribute('role', 'status');
      document.body.append(toast);
    }
    toast.textContent = `CONTROLLER CONNECTED — ${gp.id}`;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
    document.body.classList.add('pad-active');
  }
  addEventListener('gamepadconnected', e => announce(e.gamepad));
  addEventListener('gamepaddisconnected', e => {
    connected.delete(e.gamepad.index);
    history.delete(e.gamepad.index);
  });
  addEventListener('keydown', () => document.body.classList.remove('pad-active'));
  return {
    poll(dt) {
      time += Math.max(0, dt) * 1000;
      let pads;
      try { pads = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected !== false); }
      catch (e) { pads = []; }
      for (const index of connected.keys()) if (!pads.some(g => g.index === index)) {
        connected.delete(index); history.delete(index);
      }
      const standard = pads.filter(g => g.mapping === 'standard');
      if (standard.length) pads = standard;
      let chosen = pads.find(g => g.index === activePad?.index) || pads[0];
      let latest = -Infinity;
      for (const gp of pads) {
        announce(gp);
        const buttons = gp.buttons.map(pressed);
        const axes = [...stick(gp.axes[0], gp.axes[1]), ...stick(gp.axes[2], gp.axes[3])];
        const old = history.get(gp.index);
        const active = buttons.some(Boolean) || axes.some(v => Math.abs(v) > 0);
        const changed = !old || buttons.some((v, i) => v !== old.buttons[i]) || axes.some((v, i) => Math.abs(v - old.axes[i]) > 0.01);
        const last = active && changed ? time : old?.last ?? -Infinity;
        history.set(gp.index, { buttons, axes, last, previous: old?.buttons || [], dirs: old?.dirs || {}, repeats: old?.repeats || {} });
        if (last > latest) { latest = last; chosen = gp; }
        if (active && changed) document.body.classList.add('pad-active');
      }
      activePad = chosen || null;
      values = empty();
      if (!chosen) return;
      const h = history.get(chosen.index), b = h.buttons;
      values = { active: true, steer: h.axes[0], throttle: chosen.buttons[7]?.value || 0,
        brake: chosen.buttons[6]?.value || 0, drift: !!b[0],
        thrust: !!b[11], lb: !!b[4], pitch: h.axes[3], roll: h.axes[2] };
      const actions = { 0: 'confirm', 1: 'back', 2: 'turbo', 3: 'toggle', 4: 'prevCar', 5: 'nextCar', 8: 'reset', 9: 'start' };
      for (const [i, action] of Object.entries(actions)) if (b[i] && !h.previous[i]) onAction(action);
      const dirs = { up: b[12] || h.axes[1] < -0.5, down: b[13] || h.axes[1] > 0.5,
        left: b[14] || h.axes[0] < -0.5, right: b[15] || h.axes[0] > 0.5 };
      for (const [dir, held] of Object.entries(dirs)) {
        if (held && (!h.dirs[dir] || time >= h.repeats[dir])) {
          h.repeats[dir] = time + 180;
          onAction(dir);
        }
      }
      h.dirs = dirs;
    },
    axes: () => ({ ...values }),
    rumble,
    get id() { return activePad?.id || ''; },
  };
}
