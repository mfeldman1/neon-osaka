export function makeKit(api) {
  const { THREE, rng } = api;
  const batches = new Map();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const face = new THREE.PlaneGeometry(1, 1); face.rotateY(Math.PI / 2);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 6);
  const blob = new THREE.SphereGeometry(1, 8, 5);
  const mat = (color, extra = {}) => api.fogMaterial(new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }));
  const materials = {
    plaster: mat(0xffffff), white: mat(0xeee9dc), dark: mat(0x283333),
    glass: mat(0x8c9b9c, { roughness: 0.38, metalness: 0.2, side: THREE.DoubleSide }),
    warm: mat(0xd8bd8e, { emissive: 0xffcf8b, emissiveIntensity: 0.48, side: THREE.DoubleSide }),
    metal: mat(0x6b776e, { metalness: 0.35 }), wood: mat(0x776247),
    leaf: mat(0xffffff), bark: mat(0x6a6250), green: mat(0x4caa51),
    awning: mat(0x637e70), red: mat(0xba3025, { emissive: 0xff2310, emissiveIntensity: 1.1 }),
    bulb: mat(0xffdb99, { emissive: 0xffc078, emissiveIntensity: 1.4 }),
  };
  const surface = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, side: THREE.DoubleSide });
  surface.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 instanceGlow; attribute vec2 instanceSurface; varying vec3 vLocalGlow; varying vec2 vLocalSurface;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalGlow = instanceGlow; vLocalSurface = instanceSurface;');
    shader.fragmentShader = 'varying vec3 vLocalGlow; varying vec2 vLocalSurface;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vLocalGlow;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vLocalSurface.x;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vLocalSurface.y;');
  };
  surface.customProgramCacheKey = () => 'telaviv-instanced-surfaces-v1';
  api.fogMaterial(surface);
  function put(name, geo, material, b, position, scale, extra = {}) {
    if (material === materials.white) {
      material = materials.plaster;
      extra = { color: new THREE.Color(0xeee9dc), ...extra };
    }
    if (!batches.has(name)) batches.set(name, { geo, material, entries: [] });
    batches.get(name).entries.push({ x: b.x, z: b.z, rot: b.rot, position: [position[0], position[1] + (b.baseY || 0), position[2]], scale, ...extra });
  }
  const color = value => new THREE.Color(value);
  const reserved = (s, side, margin = 0) => side > 0 && s > 3050 - margin && s < 4350 + margin;
  function anchor(s, d) {
    const p = api.track.sample(s, d);
    return { x: p.x, z: p.z, rot: api.track.headingAt(s) };
  }
  return { ...api, box, face, cylinder, blob, materials, put, color, reserved, anchor,
    rand: (a, b) => a + rng() * (b - a),
    flush() {
      const cells = new Map();
      for (const [name, batch] of batches) for (const entry of batch.entries) {
        const merge = batch.material.isMeshStandardMaterial && !batch.material.map && !batch.material.transparent;
        const material = merge ? surface : batch.material;
        const cell = `${Math.floor(entry.x / 180)},${Math.floor(entry.z / 180)}`;
        const key = `${batch.geo.uuid}:${material.uuid}:${cell}`;
        if (!cells.has(key)) cells.set(key, { ...batch, material, name, cell, entries: [], glow: [], finish: [] });
        const group = cells.get(key);
        group.entries.push(merge ? { ...entry, color: batch.material.color.clone().multiply(entry.color || color(0xffffff)) } : entry);
        if (merge) {
          const glow = batch.material.emissive.clone().multiplyScalar(batch.material.emissiveIntensity);
          group.glow.push(glow.r, glow.g, glow.b);
          group.finish.push(batch.material.roughness, batch.material.metalness);
        }
      }
      for (const b of cells.values()) {
        const geometry = b.material === surface ? b.geo.clone() : b.geo;
        if (b.material === surface) {
          geometry.setAttribute('instanceGlow', new THREE.InstancedBufferAttribute(new Float32Array(b.glow), 3));
          geometry.setAttribute('instanceSurface', new THREE.InstancedBufferAttribute(new Float32Array(b.finish), 2));
        }
        const mesh = api.addOrientedInstances(geometry, b.material, b.entries, `telaviv-${b.name}-${b.cell}`);
        mesh.computeBoundingSphere(); mesh.frustumCulled = true;
      }
    },
  };
}
