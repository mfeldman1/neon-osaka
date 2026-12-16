import { buildShowroomMotorcycle } from './showroom-motorcycle.js';

export function buildDucatiShowroom(def,plateKind='naniwa') {
  return buildShowroomMotorcycle(def,plateKind,{bmw:false});
}
