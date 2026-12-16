import * as THREE from 'three';
import { FOG_PARS } from '../../shaders.js';

const signs = [
  ['コンビニ', 'DAILY MART', '#164853', '#65eed0'],
  ['パチンコ', 'PACHINKO', '#7b254d', '#fdb1d4'],
  ['ラーメン', 'RAMEN', '#783935', '#ffbb72'],
  ['カラオケ', 'KARAOKE', '#433b80', '#c9c6ff'],
  ['ゲーム', 'GAME CLUB', '#283f79', '#8de9ff'],
  ['居酒屋', 'IZAKAYA', '#7a412c', '#ffd6a0'],
  ['漫画喫茶', 'MANGA CAFE', '#36575c', '#bce5d9'],
  ['薬', 'PHARMACY', '#336749', '#b9f7bc'],
];

function marqueeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  signs.forEach(([jp, en, base, trim], i) => {
    ctx.save();
    ctx.translate(i % 4 * 256, Math.floor(i / 4) * 128);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = trim;
    ctx.fillRect(0, 3, 256, 5);
    ctx.fillRect(0, 120, 256, 5);
    ctx.fillRect(14, 23, 4, 83);
    ctx.fillRect(238, 23, 4, 83);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff9ed';
    ctx.font = '700 42px "Zen Kaku Gothic New", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif';
    ctx.fillText(jp, 128, 54, 208);
    ctx.fillStyle = trim;
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText(en, 128, 95);
    ctx.restore();
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export const SIGN = [-3, 0, 0];
export function signUV(i) {
  const x = i % 4 * 256, y = (1 - Math.floor(i / 4)) * 128;
  return [(x + 2) / 1024, (y + 2) / 256, (x + 254) / 1024, (y + 126) / 256];
}

export function tokyoMaterial(api) {
  // One batch draws concrete, steel, panes and atlas signs; negative windowLight.x
  // identifies the non-solid surfaces. Fog is injected by the city plugin API.
  return api.fogMaterial(new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: { uMarquees: { value: marqueeAtlas() } },
    vertexShader: `
      attribute vec3 windowLight;
      varying vec3 vN, vTint, vLight;
      varying vec2 vFaceUV;
      void main() {
        vN = mat3(modelMatrix) * normal;
        vTint = color;
        vLight = windowLight;
        vFaceUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      ${FOG_PARS}
      uniform sampler2D uMarquees;
      varying vec3 vN, vTint, vLight;
      varying vec2 vFaceUV;
      vec3 pane(vec2 f, float seed, float power, float fresnel) {
        vec3 lamp = mix(vec3(1.0, 0.76, 0.49), vec3(0.58, 0.82, 1.0), step(0.60, hash11(seed*6.8)));
        vec3 reflection = vec3(0.020, 0.034, 0.051) * (0.72 + f.y*0.45);
        float interior = mix(0.38, 1.0, smoothstep(0.0, 0.32, f.y));
        interior *= mix(0.55, 1.0, smoothstep(0.0, 0.27, min(f.x, 1.0-f.x)));
        float blind = 0.83+0.17*smoothstep(0.33, 0.66, fract(f.y*9.0));
        float stripe = mix(1.0, blind, step(0.63, hash11(seed*18.7)));
        return reflection*(0.54+1.2*fresnel) + lamp*power*interior*stripe*(1.0-0.72*fresnel);
      }
      vec3 retail(vec2 f, vec2 eye, float tag, float display, float fresnel) {
        float tenant = floor(tag);
        vec2 p = clamp(f+eye*0.075,0.0,1.0);
        float inner = smoothstep(0.0,0.10,min(p.x,1.0-p.x));
        float ceiling = smoothstep(0.81,0.9,p.y);
        float tube = smoothstep(0.87,0.89,p.y)*(1.0-smoothstep(0.92,0.94,p.y))*inner;
        vec3 room = mix(vec3(0.15,0.095,0.061),vec3(0.19,0.30,0.27),step(0.7, hash11(tenant+4.0)));
        room *= 0.48+0.37*inner+ceiling*0.9;
        room += tube*vec3(0.65,0.59,0.46);
        if (tenant < 0.5) {
          vec2 shelf = p*vec2(8.0,6.0);
          vec2 product = fract(shelf);
          float id = hash21(floor(shelf)+tag*52.1);
          float bottles = step(0.13,product.x)*step(product.x,0.83)*step(0.15,product.y)*step(product.y,0.78);
          vec3 packageColor = mix(vec3(0.49,0.34,0.12),vec3(0.11,0.37,0.27),step(0.47,id));
          room = mix(room,room*0.48+bottles*packageColor+step(0.91,product.y)*0.19,display*step(0.14,p.y)*step(p.y,0.73)*inner);
        } else if (tenant < 1.5) {
          float machine = step(0.16,fract(p.x*2.0))*step(fract(p.x*2.0),0.9)*step(0.2,p.y)*step(p.y,0.69);
          float screen = machine*step(0.48,p.y)*step(p.y,0.61);
          room = mix(room*vec3(1.4,0.62,0.93),vec3(0.11,0.027,0.067)+screen*vec3(0.69,0.25,0.50),display*machine);
          room += vec3(0.48,0.05,0.21)*step(0.78,p.y)*step(p.y,0.83);
        } else {
          float poster = step(0.17,p.x)*step(p.x,0.66)*step(0.35,p.y)*step(p.y,0.63);
          room += display*poster*mix(vec3(0.32,0.12,0.06),vec3(0.094,0.21,0.29),step(0.5,hash11(tag)));
        }
        return mix(room,vec3(0.035,0.060,0.074),fresnel*0.8);
      }
      void main() {
        vec3 n = safeNormalize(vN), viewDir = safeNormalize(cameraPosition-vCityPluginWorld);
        float fresnel = pow(clamp(1.0-abs(dot(n, viewDir)),0.0,1.0), 3.0);
        float key = 0.52+0.42*max(0.0, dot(n, vec3(0.35,0.58,-0.73)))+0.12*n.y;
        vec3 col = vTint*key;
        if (vLight.x < -3.5) {
          vec3 tangent = vec3(-n.z,0.0,n.x);
          col = retail(vFaceUV,vec2(dot(tangent,viewDir),viewDir.y),vLight.y,vLight.z,fresnel);
        } else if (vLight.x < -2.5) {
          col = texture2D(uMarquees, vFaceUV).rgb*1.25;
        } else if (vLight.x < -1.5) {
          col = pane(vFaceUV, vLight.y, vLight.z, fresnel) + col*0.16;
        } else if (vLight.x < -0.5) {
          float style = vLight.y;
          vec2 pitch = style < 0.5 ? vec2(2.2,3.85) : style < 1.5 ? vec2(3.35,3.4) : vec2(4.2,3.55);
          vec2 cell = vFaceUV/pitch;
          vec2 f = fract(cell);
          float xInset = style < 0.5 ? 0.045 : 0.15;
          vec2 shift = min(f, 1.0-f);
          vec2 aa = min(fwidth(cell), vec2(0.35));
          float windowMask = smoothstep(xInset, xInset+max(aa.x,0.002), shift.x)
                           * smoothstep(0.15, 0.15+max(aa.y,0.002), shift.y);
          float seed = hash21(floor(cell)+vLight.z*33.1);
          float power = step(0.57,seed)*(0.10+seed*0.34);
          col *= 0.78+0.42*smoothstep(0.02,0.14,f.y);
          col = mix(col, pane(f, seed, power, fresnel), windowMask);
        } else {
          col += vLight + vec3(0.013,0.020,0.032)*fresnel;
        }
        gl_FragColor = vec4(applyFog(col, vCityPluginWorld), 1.0);
      }`,
  }));
}
