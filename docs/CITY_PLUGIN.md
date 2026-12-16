# City and music plug-ins

Cities and their optional scores live in self-contained ES modules. Production currently registers Osaka, Kyoto, Tokyo, and Boston in `js/cities/index.js`; the example modules are intentionally not included there.

## City module

`js/cities/<id>.js` exports:

```js
import musicModule from '../music/seattle.js'; // when a city score exists

export const theme = {
  id: 'seattle',
  label: 'SEATTLE',
  kanji: 'シアトル',
  subtitle: 'CITY NIGHT RUN',
  sky: {}, fog: {}, light: {}, bloom: {}, env: [],
  buildings: {}, lamps: {}, barrier: {}, signs: {}, ads: {},
  landmarks: 'seattle',
  landmarkConfig: {},
  music: 'seattle',
  plate: 'seattle',
  ui: {},
};

export { musicModule };               // when imported above
export const ads = [];                 // optional atlas cells
export function buildLandmarks(api) {} // optional
export function buildBuildings(api) {} // optional; replaces the generic building generator
export function buildExtras(api) {}    // optional; may return { update(dt, t) {} }
```

The `theme` object has the same fields as the built-in city themes. If a hook is absent, existing `City` behavior remains in effect: the built-in landmark builder uses `theme.landmarks`, and the generic building generator uses `theme.buildings.style`. When `buildBuildings` exists, the generic generator is skipped. `buildExtras` is called once during city construction; its returned `update(dt, t)` is called from `City.update`.

### City API

The API is built from the current `City` instance and contains:

| Name | Signature / value |
| --- | --- |
| `THREE` | The game's imported Three.js module. |
| `scene` | Shared Three.js scene. |
| `track` | Native track object: `sample(s, d = 0, out = new THREE.Vector3())`, `headingAt(s)`, `project(v)` (returns `{ i, s, d, y }`), `right[]`, `length`, `seg`, and `idx(i)`. Track methods keep their native behavior and units (world metres/radians). |
| `HALF_W` | Track half-width in world metres. |
| `rng` | `rng(): number` — the game's seeded `util.js` PRNG function. It is shared with the city build; calls advance its sequence. |
| `theme` | The selected module's theme object. |
| `fog` | Shared uniforms `{ uFogColor: { value: Color }, uFogDensity: { value: number } }`. |
| `time` | Shared time uniform `{ value: seconds }`. |
| `clearOfTrack(x, z, r)` | Returns `true` if a radius-`r` footprint at world `(x,z)` clears the track. |
| `addBuilding({ x, z, w, d, h, rot = 0 })` | Registers a building descriptor in `buildingList` and its circular footprint in the city block list, and returns the descriptor. It does not create geometry; a custom `buildBuildings` hook adds its own mesh/instances to `scene`. The descriptor is consumed by shared ad placement; the footprint prevents later city placements from overlapping it. |
| `signs`, `adSigns`, `screenSigns` | The city's three `SignBatch` instances. Their `quad(center, right, up, w, h, uv, flick = 0)` method batches one sign face; `uv` is `[u0, v0, u1, v1]`. |
| `adCell(kind, i)` | Returns a city-selected atlas cell, wrapping `i`; `kind` is `wide`, `strip`, or `tall`. |
| `adUV(kind, cell)` | Returns the atlas UV rectangle for a `wide`, `strip`, or `tall` cell. |
| `makeCanvasTexture(w, h, draw)` | Creates an sRGB `CanvasTexture` and calls `draw(context)` with its 2D context. |
| `fogMaterial(material)` | Returns the same material after wiring it to the game's fog and shader-safety path. Built-in Three.js materials enable scene fog and clamp invalid/oversized fragment output. `ShaderMaterial` supports GLSL 1 shaders that write `gl_FragColor`; it receives shared world-position fog uniforms, fog application, and safe output handling. Unsupported GLSL 3/custom-output shaders throw rather than silently skipping injection. |
| `registerLandmark(name, point)` | Registers a `THREE.Vector3` target in `City.landmarkTargets[name]`; returns the target record. |
| `addOrientedInstances(geometry, material, entries, name = '')` | Adds and returns a shared `InstancedMesh`. Each entry is `{ x, z, position = [0,0,0], rot = 0, tilt = 0, scale = [1,1,1], color }`; `position` is local to `(x,0,z)`, `rot`/`tilt` are radians, and `color` is optional. Returns `null` for an empty `entries` array. |

`addBuilding` is a metadata registration helper because custom modules own their geometry and material choices. This keeps the API useful for instanced or merged architecture without forcing one draw call per building. Its returned `buildingList` entry includes the inferred track-side fields used by shared ad placement.

### Ad cell format

Set `theme.ads.region` to a region name (normally the city id) and export one or more cell records in `ads`. Each record uses the existing `ads.js` drawing path:

```js
export const ads = [{
  brand: 'NORTHSTAR',
  product: 'CITY TOURING',
  line: 'Made for the long way home.',
  url: 'northstar.example',
  kind: 'car',
  bg: '#243746',
  accent: '#d6a85d',
  ink: '#f8f2e6',
}];
```

`brand`, `product`, `line`, `url`, `kind`, `bg`, `accent`, and `ink` are the cell fields; empty/missing text and colors receive safe defaults. `kind` selects one of the existing product illustrations (for example `car`, `coffee`, `beer`, `tire`, `shoe`, or `package`); it is not the atlas layout. The same 16-cell layout is retained for each of `wide`, `strip`, and `tall`. Short custom `ads` arrays are repeated cyclically to fill those 48 cells. A city can restrict placement with `theme.ads.cells`, just like the built-in regions.

## Music module

`js/music/<id>.js` default-exports:

```js
export default {
  bpm: 120,
  bars: 32,                  // score pattern length; one bar is 16 steps
  setup(a) {},               // optional; called once after the audio graph is ready
  step(a, t, step) {},       // called once per sixteenth note; t is AudioContext seconds
};
```

`Audio` resolves the selected `theme.music` id against the optional `musicModule` export on the registered city module. A missing export uses `js/music/osaka.js` without requesting a missing URL. Keep the city theme's music id even while that city's score is still absent; it will play the Osaka reference score until the module is added. When adding a score, import its default export from `../music/<id>.js` in the city module and re-export it as `musicModule`; the city registry remains the only registration line.

`step` receives a monotonically increasing sixteenth-note index; the scheduler does not reset it at `bars`. Use `step % (bars * 16)` (or an equivalent pattern) to wrap a score.

The `a` argument is the `Audio` instance. Its helpers use audio-context seconds, MIDI note numbers, and Web Audio nodes:

```text
a.ctx
a.spb
a.music                              // music output bus
a.verbIn                             // reverb send
a.padBus
a.duck(t)
a.freq(midi)
a.kick(t)
a.snare(t)
a.hat(t, volume)
a.clap(t, volume)
a.noise(t, duration, volume, filterType, frequency, destination = a.music)
a.bass(t, midi, duration, volume)
a.pad(t, midiNotes[], duration, volume)
a.bell(t, midi, volume)
a.pluck(kind, t, midi, volume, bend = false)
a.shaku(t, midi, duration, volume, bend = false)
a.taiko(t, volume, rim = false)
a.ks(kind, midi)                     // cached { buf, rate } Karplus–Strong sample
a.synth(t, midi, duration, volume, {
  type, attack, release, cutoff, q, detune, dest
})
```

The compatible instrument names are `shaku` (the Audio method name for shakuhachi) and `taiko(..., rim)` (the boolean is named `small` internally for the existing rim-hit timbre); `pluck(kind, ...)` currently supports `koto` and `shami`. A module needing another instrument can create it from `a.ctx` in `setup(a)`.

## Registering a city

1. Add `js/cities/<id>.js` and, when a custom score is ready, `js/music/<id>.js`.
2. Add the module namespace to `CITIES` in `js/cities/index.js`. The import and array entry are kept together as the single registration edit, for example:

   ```js
   import * as seattle from './seattle.js'; export const CITIES = [osaka, kyoto, tokyo, boston, seattle];
   ```

   Keep the existing order and append new cities. The title picker renders the module's `theme.label`, `theme.kanji`, and `theme.ui`; ↑/↓ selection, `localStorage` key `nocity`, and `?city=` precedence are unchanged.
3. Set `theme.landmarks` and `theme.music` to the city id. Export `ads` and set `theme.ads.region` when the city needs a custom atlas. If a score is available, import it in the city file and re-export it as `musicModule`.
4. Add city hooks only where needed. `_example.js` is a runnable reference and remains absent from production `CITIES`.

The test-only page `tools/city-plugin-example.html?city=example&lowres=1` uses an import map to substitute `tools/city-plugin-example-index.js`; production `js/cities/index.js` remains unchanged by the example. It exercises custom building registration, a landmark, two ad cells, an extras update, and the example score/synth helper.

## Headless test command

With the app's static server running on port 8080, run:

```sh
python3 tools/city-plugin-smoke.py --base-url http://127.0.0.1:8080
```

The script uses Python Playwright with headless Chrome, checks the four production cities plus the example city and `rain=1`, records console/page/shader errors, verifies the example hooks, and writes the picker screenshots to `/home/ubuntu/shots/`. The picker check expands the preview to ten cards and verifies that the grid stays inside the viewport and above the car picker at 1440×900 and 1512×982.

To reproduce the Osaka soundtrack parity check using the saved pre-plugin `audio.js` snapshot:

```sh
python3 tools/city-plugin-audio-compare.py --baseline /home/ubuntu/audio-pre-city-plugin.js
```

This renders 20 seconds from both schedulers with deterministic noise, reports RMS and peak, and compares a Hann-windowed 2048-point spectrum at 8 seconds.
