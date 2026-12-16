(function () {
  'use strict';

  var cities = {
    osaka: { label: 'OSAKA', kanji: '大阪', accent: '#cb8c54', deep: '#17202a' },
    kyoto: { label: 'KYOTO', kanji: '京都', accent: '#c69b68', deep: '#17202b' },
    tokyo: { label: 'TOKYO', kanji: '東京', accent: '#a9c3dc', deep: '#111b2b' },
    boston: { label: 'BOSTON', kanji: 'ボストン', accent: '#d09a68', deep: '#192131' },
    london: { label: 'LONDON', kanji: 'ロンドン', accent: '#b82c35', deep: '#111e31' },
    istanbul: { label: 'ISTANBUL', kanji: 'イスタンブール', accent: '#ac3538', deep: '#101d32' },
    telaviv: { label: 'TEL AVIV', kanji: 'テルアビブ', accent: '#d8c59e', deep: '#162b37' },
    paris: { label: 'PARIS', kanji: 'パリ', accent: '#d8b073', deep: '#1a1d2a' },
    montreal: { label: 'MONTRÉAL', kanji: 'モントリオール', accent: '#ce995d', deep: '#192630' },
    newyork: { label: 'NEW YORK', kanji: 'ニューヨーク', accent: '#d6a445', deep: '#18232f' },
    ibiza: { label: 'IBIZA', kanji: 'イビサ', accent: '#e08a52', deep: '#16202b' },
    barcelona: { label: 'BARCELONA', kanji: 'バルセロナ', accent: '#e6b56b', deep: '#182b36' },
    mumbai: { label: 'MUMBAI', kanji: 'ムンバイ', accent: '#d59c47', deep: '#192b35' },
    hongkong: { label: 'HONG KONG', kanji: '香港', accent: '#cd4a3b', deep: '#152a31' },
    stpetersburg: { label: 'ST PETERSBURG', kanji: 'サンクトペテルブルク', accent: '#c9a45c', deep: '#1f2a33' },
    miami: { label: 'MIAMI', kanji: 'マイアミ', accent: '#d4a6b6', deep: '#202e3a' }
  };
  var tips = [
    'Shift fires one stored turbo — collect as many as you can',
    'Boost pads add a stored turbo',
    'Drift with Space to fill the turbo meter',
    'Hold full lock into a corner to slide',
    'C cycles chase / far / cockpit camera',
    'V toggles Easy / Advanced',
    'P or Esc pauses'
  ];
  var loader = document.getElementById('loader');
  var cityLabel = document.getElementById('loader-city');
  var cityKanji = document.getElementById('loader-kanji');
  var stageLabel = document.getElementById('loader-stage');
  var percentLabel = document.getElementById('loader-percent');
  var progressFill = document.getElementById('loader-progress-fill');
  var progressTrack = loader.querySelector('[role="progressbar"]');
  var tipLabel = document.getElementById('loader-tip');
  var tipIndex = 0;
  var tipTimer = null;
  var stillA = document.getElementById('city-still-a');
  var stillB = document.getElementById('city-still-b');
  var activeStill = null;
  var stillToken = 0;
  var stillPromise = Promise.resolve();

  function setStill(id) {
    if (!stillA || !stillB || activeStill && activeStill.dataset.city === id) return Promise.resolve();
    var token = ++stillToken;
    var next = activeStill === stillA ? stillB : stillA;
    var previous = activeStill;
    return new Promise(function (resolve) {
      var settled = false;
      function activate() {
        if (settled) return;
        settled = true;
        if (token === stillToken) {
          next.dataset.city = id;
          next.classList.add('active');
          if (previous) previous.classList.remove('active');
          activeStill = next;
        }
        window.setTimeout(resolve, 460);
      }
      next.onload = activate;
      next.onerror = activate;
      next.src = 'assets/cities/' + encodeURIComponent(id) + '.jpg';
      if (next.complete && next.naturalWidth) activate();
    });
  }

  function resolveCity() {
    var params = new URLSearchParams(location.search);
    var id = params.has('city') ? params.get('city') : null;
    if (id === null) {
      try { id = localStorage.getItem('nocity'); } catch (e) { id = null; }
    }
    return Object.prototype.hasOwnProperty.call(cities, id) ? id : 'osaka';
  }

  function setCity(id) {
    if (!Object.prototype.hasOwnProperty.call(cities, id)) id = 'osaka';
    var city = cities[id];
    loader.dataset.city = id;
    loader.classList.toggle('city-long', city.label.length > 9 || city.kanji.length > 6);
    loader.style.setProperty('--loader-accent', city.accent);
    loader.style.setProperty('--loader-deep', city.deep);
    cityLabel.textContent = city.label;
    cityKanji.textContent = city.kanji;
    stillPromise = setStill(id);
    return city;
  }

  function set(fraction, label) {
    var value = Math.max(0, Math.min(1, Number(fraction) || 0));
    var percent = Math.round(value * 100);
    progressFill.style.width = percent + '%';
    percentLabel.textContent = percent + '%';
    progressTrack.setAttribute('aria-valuenow', String(percent));
    if (label) stageLabel.textContent = label;
  }

  function show(id) {
    setCity(id);
    loader.classList.remove('hidden', 'is-leaving');
    loader.setAttribute('aria-hidden', 'false');
    set(0.05, 'Loading ' + cities[id].label);
    if (tipTimer === null) tipTimer = startTips();
    return stillPromise;
  }

  function preview(id) {
    setCity(id);
    return stillPromise;
  }

  function finish() {
    set(1, 'Ready');
    loader.classList.remove('hidden');
    loader.classList.add('is-leaving');
    loader.setAttribute('aria-hidden', 'true');
    window.clearInterval(tipTimer);
    tipTimer = null;
    return stillPromise.then(function () {
      return new Promise(function (resolve) {
        window.setTimeout(function () {
          loader.classList.add('hidden');
          resolve();
        }, 420);
      });
    });
  }

  setCity(resolveCity());
  set(0.05, 'Loading engine');
  tipLabel.textContent = tips[tipIndex];
  tipTimer = startTips();
  window.__loader = { cities: cities, set: set, setCity: setCity, preview: preview, show: show, finish: finish };

  function startTips() {
    return window.setInterval(function () {
      tipIndex = (tipIndex + 1) % tips.length;
      tipLabel.textContent = tips[tipIndex];
    }, 3500);
  }
}());
