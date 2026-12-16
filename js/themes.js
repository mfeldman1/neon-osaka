import { CITIES } from './cities/index.js';

export const CITY_IDS = CITIES.map(({ theme }) => theme.id);
const THEMES = Object.fromEntries(CITIES.map(({ theme }) => [theme.id, theme]));
const CITY_MODULES = new Map(CITIES.map(module => [module.theme.id, module]));
const MUSIC_MODULES = new Map(CITIES.filter(module => module.musicModule).map(module => [module.theme.music, module.musicModule]));

export function currentCityId() {
  const params = new URLSearchParams(location.search);
  let id = params.has('city') ? params.get('city') : null;
  if (id === null) {
    try { id = localStorage.getItem('nocity'); } catch (e) { id = null; }
  }
  return CITY_IDS.includes(id) ? id : 'osaka';
}

export function getTheme(id) {
  return THEMES[CITY_IDS.includes(id) ? id : 'osaka'];
}

export function getCityModule(id) {
  return CITY_MODULES.get(CITY_IDS.includes(id) ? id : 'osaka');
}

export function getMusicModule(id) {
  return MUSIC_MODULES.get(id);
}
