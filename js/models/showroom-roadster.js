import { buildShowroomEV } from './showroom-ev.js';

export function buildRoadsterShowroom(def,plateKind='naniwa') {
  return buildShowroomEV(def,plateKind,{roadster:true});
}
