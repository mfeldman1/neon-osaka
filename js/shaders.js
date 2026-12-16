export const FOG_PARS = /* glsl */`
uniform vec3 uFogColor; uniform float uFogDensity;
vec2 safeNormalize(vec2 v){ return v*inversesqrt(max(dot(v,v),1e-8)); }
vec3 safeNormalize(vec3 v){ return v*inversesqrt(max(dot(v,v),1e-8)); }
float safeDenominator(float d){ return abs(d)<1e-4?(d<0.0?-1e-4:1e-4):d; }
float safeRayDistance(float n,float d){ return abs(d)<1e-4?1e4:n/d; }
vec3 applyFog(vec3 col, vec3 wpos){
  vec3 rd = wpos - cameraPosition; float dist = length(rd);
  float f = 1.0 - exp(-uFogDensity*uFogDensity*dist*dist);
  // low-lying rain haze, thicker near street level
  float hz = exp(-max(wpos.y,0.0)/38.0);
  float mist = (1.0 - exp(-dist*0.0035)) * hz * 0.28;
  float h = clamp((wpos.y)/220.0,0.0,1.0);
  vec3 fc = uFogColor*(1.0+0.6*h);
  col = mix(col, fc*1.15 + vec3(0.01,0.008,0.015), clamp(mist,0.0,1.0));
  return mix(col, fc, clamp(f,0.0,1.0));
}
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
`;
