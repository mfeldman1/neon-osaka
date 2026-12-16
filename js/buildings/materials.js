import * as THREE from 'three';
import { panelMaterial } from './instances.js';

function surfaceAtlas(size) {
  const albedo = document.createElement('canvas'), normal = document.createElement('canvas'), rough = document.createElement('canvas');
  const contexts = [albedo, normal, rough].map(canvas => { canvas.width = canvas.height = size; return canvas.getContext('2d'); });
  const images = contexts.map(ctx => ctx.createImageData(size, size));
  const cell = size / 2, mask=cell-1, heights = new Float32Array(size * size);
  const colors = [[218,215,204],[211,194,169],[170,180,187],[182,173,157]];
  const hashX=new Int32Array(size),streakX=new Float64Array(cell),tileX=new Uint8Array(cell),metalX=new Uint8Array(cell);
  for(let x=0;x<size;x++)hashX[x]=Math.imul(x+17,374761393);
  for(let u=0;u<cell;u++){streakX[u]=0.12*Math.sin(u*0.3)*Math.sin(u*0.017);tileX[u]=u%(cell/42)<1;metalX[u]=u%(cell/4)<2;}
  for (let y=0; y<size; y++) {
    const v=y&mask, hashY=Math.imul(y+71,668265263), tileY=v%(cell/88)<1,metalY=v%(cell/2)<2,sqrtV=Math.sqrt(v/cell),row=y*size;
    for (let x=0; x<size; x++) {
    const kind = (x>=cell?1:0)+(y>=cell?2:0), u=x&mask;
    const hash = ((hashX[x]^hashY)>>>0)/4294967295;
    const grout = kind===1 ? (tileX[u] || tileY) : kind===2 ? (metalX[u] || metalY) : false;
    const streak=kind===0 ? 0.88+streakX[u]*sqrtV : 1;
    const grain = (hash-0.5)*(kind===3?34:17), shade = grout?0.57:streak;
    heights[row+x] = grout ? 0 : hash * (kind===2?0.035:0.15)+0.4;
    const offset = (row+x)*4;
    images[0].data[offset]=(colors[kind][0]+grain)*shade;images[0].data[offset+1]=(colors[kind][1]+grain)*shade;images[0].data[offset+2]=(colors[kind][2]+grain)*shade;
    images[0].data[offset+3]=255;
    const r = kind===2?128:kind===3?185:220;
    images[2].data[offset]=r; images[2].data[offset+1]=r; images[2].data[offset+2]=r; images[2].data[offset+3]=255;
  }}
  for (let y=0;y<size;y++) {
    const row=y*size,up=((y&mask)?y-1:y+mask)*size,down=((y&mask)===mask?y-mask:y+1)*size;
    for (let x=0;x<size;x++) {
    const u=x&mask,left=u?x-1:x+mask,right=u===mask?x-mask:x+1;
    const nx=(heights[row+left]-heights[row+right])*1.1, ny=(heights[up+x]-heights[down+x])*1.1, length=Math.sqrt(nx*nx+ny*ny+1), offset=(row+x)*4;
    images[1].data[offset]=128+127*nx/length; images[1].data[offset+1]=128+127*ny/length;
    images[1].data[offset+2]=128+127/length; images[1].data[offset+3]=255;
  }}
  return contexts.map((ctx,i)=>{
    ctx.putImageData(images[i],0,0);
    const texture = new THREE.CanvasTexture(ctx.canvas);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping; texture.anisotropy=8;
    texture.colorSpace=i===0?THREE.SRGBColorSpace:THREE.NoColorSpace;
    return texture;
  });
}

export function materials(fogMaterial, low) {
  const [map, normalMap, roughnessMap] = surfaceAtlas(low ? 1024 : 2048);
  const result = [0,1,2,3].map(kind=>{
    const material = new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,vertexColors:true,
      metalness:kind===2?0.5:0.04,roughness:1,normalScale:new THREE.Vector2(0.38,0.38),emissive:0xffffff});
    material.onBeforeCompile = shader => {
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 windowLight; varying vec3 vBuildingAccent;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvBuildingAccent=windowLight;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vBuildingAccent;
        vec2 buildingUV(vec2 uv){return (fract(uv/4.0)*0.994+0.003+vec2(${kind%2}.0,${Math.floor(kind/2)}.0))*0.5;}`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance=diffuseColor.rgb*${kind===2?'0.075':'0.16'}+vBuildingAccent;`);
      for (const [chunk, sampler, uv] of [['map_fragment','map','vMapUv'],['normal_fragment_maps','normalMap','vNormalMapUv'],['roughnessmap_fragment','roughnessMap','vRoughnessMapUv']]) {
        shader.fragmentShader = shader.fragmentShader.replace(`#include <${chunk}>`,THREE.ShaderChunk[chunk].replaceAll(`texture2D( ${sampler}, ${uv} )`,`texture2D( ${sampler}, buildingUV(${uv}) )`));
      }
    };
    material.customProgramCacheKey=()=>`building-surface-${kind}`;
    return fogMaterial(material);
  });
  const glass = new THREE.MeshStandardMaterial({color:0x66899d,vertexColors:true,roughness:0.14,metalness:0.65,
    envMapIntensity:1.35,emissive:0xffffff,emissiveIntensity:0.7});
  glass.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 windowLight; varying vec3 vWindowLight; varying vec2 vWindowUV;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWindowLight=windowLight; vWindowUV=uv;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWindowLight; varying vec2 vWindowUV;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float blind=mix(1.0,mix(0.66,1.0,step(0.18,fract(vWindowUV.y*8.0))),step(0.65,fract(vWindowLight.r*313.7)));
        float interior=0.72+0.28*smoothstep(0.0,0.45,fract(vWindowUV.x*0.28+vViewPosition.x/max(abs(vViewPosition.z),1.0)*0.08));
        totalEmissiveRadiance *= vWindowLight*blind*interior;
        if(vWindowLight.r<0.0) {
          vec2 cell=floor(vWindowUV/vec2(1.5,3.5)),f=fract(vWindowUV/vec2(1.5,3.5));
          float pane=step(0.035,f.x)*step(f.x,0.965)*step(0.07,f.y)*step(f.y,0.91);
          float room=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
          diffuseColor.rgb*=mix(0.45,1.0,pane);
          totalEmissiveRadiance=vec3(0.035,0.065,0.085)+vec3(0.34,0.26,0.15)*pane*step(1.0-vWindowLight.g,room);
        }`);
  };
  glass.customProgramCacheKey=()=>'building-window-interiors';
  result.push(fogMaterial(glass));
  const distant = new THREE.MeshStandardMaterial({color:0xc4c2b9,vertexColors:true,roughness:0.65,metalness:0.16,emissive:0xffffff});
  distant.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 windowLight; varying float vRoofGear; varying vec2 vFacadeUV;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFacadeUV=uv; vRoofGear=windowLight.x<-2.0?1.0:0.0;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vFacadeUV; varying float vRoofGear;
      float roomHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float pane=0.0,room=0.0;
        if(vRoofGear<0.5) {
        vec2 cell=floor(vFacadeUV/vec2(2.8,3.5)), f=fract(vFacadeUV/vec2(2.8,3.5));
        pane=step(0.15,f.x)*step(f.x,0.85)*step(0.22,f.y)*step(f.y,0.8);
        room=roomHash(cell);
        diffuseColor.rgb*=mix(0.48,1.0,step(0.1,f.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.08,0.12,0.15),pane); }`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance=diffuseColor.rgb*0.12+vec3(0.18,0.14,0.095)*pane*step(0.55,room);`);
  };
  distant.customProgramCacheKey=()=>'building-flattened-facade';
  result.push(fogMaterial(distant));
  return result.map(panelMaterial);
}
