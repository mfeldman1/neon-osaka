import { buildShowroomMotorcycle } from './showroom-motorcycle.js';

export function buildBmwBikeShowroom(def,plateKind='naniwa') {
  return buildShowroomMotorcycle(def,plateKind,{bmw:true});
}
