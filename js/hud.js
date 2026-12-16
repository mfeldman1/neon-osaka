const $ = id => document.getElementById(id);
export function fmt(t) { if (!isFinite(t)) return '--:--.---'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(3).padStart(6, '0')}`; }
export function monoText(el, str) {
  const value = String(str);
  if (el.dataset.monoText === value) return;
  el.dataset.monoText = value;
  el.innerHTML = [...value].map(char => {
    const escaped = char.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const punct = char === ':' || char === '.' ? ' mono-p' : '';
    return `<span class="mono-d${punct}">${escaped}</span>`;
  }).join('');
}
const SUF = ['st', 'nd', 'rd', 'th', 'th', 'th'];
export class HUD {
  constructor(track) {
    this.track = track; this.mm = $('minimap'); this.mctx = this.mm.getContext('2d');
    this.arc = $('spd-arc'); this.arcLen = this.arc.getTotalLength(); this.arc.style.strokeDasharray = this.arcLen;
    this.turboWrap = $('turbo-wrap'); this.turboLabel = $('turbo-label');
    this.turboCount = $('turbo-count'); this.turboMeterFill = $('turbo-meter-fill');
    this.turboPulseTimer = 0;
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    track.pos.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z); });
    const sc = 360 / Math.max(maxX - minX, maxZ - minZ);
    this.map = p => [220 + (p.x - (minX + maxX) / 2) * sc, 220 + (p.z - (minZ + maxZ) / 2) * sc];
    this.msgT = 0;
    this.lapMarkup = null;
  }
  show(v) { $('hud').classList.toggle('hidden', !v); }
  message(main, jp, dur = 1.6) { $('msg').innerHTML = `${main}${jp ? `<span class="jp">${jp}</span>` : ''}`; $('msg').classList.add('show'); this.msgT = dur; }
  pulseTurbo() {
    this.turboWrap.classList.remove('pickup');
    void this.turboWrap.offsetWidth;
    this.turboWrap.classList.add('pickup');
    clearTimeout(this.turboPulseTimer);
    this.turboPulseTimer = setTimeout(() => this.turboWrap.classList.remove('pickup'), 360);
  }
  update(dt, st) {
    const { player, place, total, lap, laps, time, best, lapTimes, cars } = st;
    const kmh = Math.round(Math.abs(player.speed) * 3.6);
    monoText($('spd-num'), kmh);
    this.arc.style.strokeDashoffset = this.arcLen * (1 - Math.min(1, kmh / 420));
    $('gear').textContent = player.speed < -0.5 ? 'R' : kmh < 2 ? 'N' : player.gear;
    $('pos-num').textContent = place; $('pos-suf').textContent = SUF[place - 1]; $('pos-tot').textContent = '/' + total;
    $('lap').innerHTML = `${Math.min(lap, laps)}<span>/${laps}</span>`;
    monoText($('time'), fmt(time)); monoText($('best'), fmt(best));
    const lapsEl = $('laps-list');
    const lapMarkup = lapTimes.map((_, i) => `L${i + 1} <span class="lap-time"></span>`).join('<br>');
    if (this.lapMarkup !== lapMarkup) {
      lapsEl.innerHTML = lapMarkup;
      this.lapMarkup = lapMarkup;
    }
    lapTimes.forEach((t, i) => monoText(lapsEl.querySelectorAll('.lap-time')[i], fmt(t)));
    const coldGas = player.def.thrusters === true;
    const charges = Math.max(0, Math.floor(player.turboCharges || 0));
    const meter = Math.max(0, Math.min(100, player.meter || 0));
    this.turboLabel.textContent = coldGas ? 'COLD GAS N₂' : 'TURBO';
    this.turboCount.textContent = `×${charges}`;
    this.turboMeterFill.style.width = `${meter}%`;
    this.turboWrap.classList.toggle('coldgas', coldGas);
    this.turboWrap.setAttribute(
      'aria-label',
      `${coldGas ? 'Cold gas' : 'Turbo'} charges: ${charges}; meter ${Math.round(meter)}%`,
    );
    const dt2 = $('drift-tag'); const tier = player.drifting ? player.driftTier() : 0;
    dt2.classList.toggle('hidden', !player.drifting); dt2.className = player.drifting ? 't' + Math.max(1, tier) : 'hidden';
    if (player.drifting) dt2.innerHTML = (tier >= 3 ? 'ULTRA ' : tier >= 2 ? 'SUPER ' : '') + 'DRIFT <span class="jp">ドリフト</span>';
    if (this.msgT > 0) { this.msgT -= dt; if (this.msgT <= 0) $('msg').classList.remove('show'); }
    // minimap
    const c = this.mctx; c.clearRect(0, 0, 440, 440);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const tr = this.track;
    const path = () => { c.beginPath(); for (let i = 0; i < tr.N; i += 4) { const [x, y] = this.map(tr.pos[i]); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    path(); c.strokeStyle = 'rgba(255,43,214,0.35)'; c.lineWidth = 18; c.stroke();
    path(); c.strokeStyle = 'rgba(0,240,255,0.9)'; c.lineWidth = 6; c.shadowColor = '#00f0ff'; c.shadowBlur = 10; c.stroke(); c.shadowBlur = 0;
    const [sx, sy] = this.map(tr.pos[0]); c.fillStyle = '#fff'; c.fillRect(sx - 6, sy - 6, 12, 12);
    cars.forEach(car => { if (car === player) return; const [x, y] = this.map(car.pos); c.fillStyle = '#' + car.def.accent.getHexString(); c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); });
    const [px, py] = this.map(player.pos); c.fillStyle = '#ffe14a'; c.shadowColor = '#ffe14a'; c.shadowBlur = 14; c.beginPath(); c.arc(px, py, 11, 0, 7); c.fill(); c.shadowBlur = 0;
  }
}
