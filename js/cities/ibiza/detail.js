import { buildIbizaHouse } from '../../buildings/styles/ibiza.js';

export function createDetailBuilder(kit, cells, startS) {
  const chunks = new Map(), ready = new Set();
  const chunkAt = s => Math.floor((((s % kit.L) + kit.L) % kit.L) / kit.CH);
  function enqueue(house) {
    const chunk = chunkAt(house.s);
    if (!chunks.has(chunk)) chunks.set(chunk, { houses: [], index: 0, x: 0, z: 0 });
    const job = chunks.get(chunk);
    job.houses.push(house); job.x += house.mx; job.z += house.mz;
  }
  function buildHouse(chunk, job) {
    kit.chunk(chunk);
    buildIbizaHouse(kit, job.houses[job.index++], cells);
  }
  function buildInitial() {
    const start = chunkAt(startS);
    for (const [chunk, job] of chunks) {
      job.x /= job.houses.length; job.z /= job.houses.length;
      const delta = Math.abs(chunk - start);
      if (Math.min(delta, kit.NCH - delta) > 1) continue;
      while (job.index < job.houses.length) buildHouse(chunk, job);
      ready.add(chunk);
    }
    window.__ibzDetailPending = chunks.size - ready.size;
  }
  function update(camera, playerS) {
    if (!window.__ibzDetailPending) return [];
    const start = Date.now(), meshes = [];
    const playerChunk = chunkAt(playerS);
    const jobs = [...chunks].filter(([chunk]) => !ready.has(chunk));
    const score = ([chunk, job]) => {
      const ahead = (chunk - playerChunk + kit.NCH) % kit.NCH;
      return Math.hypot(job.x - camera.x, job.z - camera.z) + (ahead > kit.NCH / 2 ? 180 : 0);
    };
    jobs.sort((a, b) => score(a) - score(b));
    for (const [chunk, job] of jobs) {
      do {
        buildHouse(chunk, job);
        if (job.index === job.houses.length) {
          meshes.push(...kit.finish(chunk));
          ready.add(chunk);
          window.__ibzDetailPending = chunks.size - ready.size;
          break;
        }
      } while (Date.now() - start < 4);
      if (Date.now() - start >= 4) break;
    }
    return meshes;
  }
  return { enqueue, buildInitial, update, ready };
}
