// Node 22.15+ — real map, Three.js batches, grid, collision and route tests.
// Only the browser drawing surface is replaced. No browser or server needed.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { barrios, extraAxes, extraRoads, outerAxis, LIM_X, LIM_Z, tramoReemplazado, zona } from '../src/extension.js'
import { textureFiles } from '../src/recursos.js'

const three = import.meta.resolve('three')
const hooks = registerHooks({
  resolve(id, context, next) {
    if (id === 'three')
      return {
        shortCircuit: true,
        url:
          'data:text/javascript,' +
          encodeURIComponent('export * from ' + JSON.stringify(three) + ';export class WebGLRenderer {}'),
      }
    return next(id, context)
  },
  load(url, context, next) {
    if (url.endsWith('lavalle.json'))
      return {
        shortCircuit: true,
        format: 'module',
        source: 'export default ' + readFileSync(new URL(url), 'utf8'),
      }
    return next(url, context)
  },
})
const canvas = new Proxy({}, { get: (o, k) => o[k] || (() => canvas) })
globalThis.document = { querySelector: () => null, createElement: () => canvas }
globalThis.Path2D = class Path2D {}
const city = await import('../src/city.js')
const engine = await import('../src/engine.js')
hooks.deregister()
for (const k in textureFiles) engine.textures[k] = { image: { width: 1024, height: 1024 } }
const data = JSON.parse(readFileSync(new URL('../public/mapa.json', import.meta.url), 'utf8'))
const start = performance.now()
city.city(data)
engine.finish()
const ms = Math.round(performance.now() - start)
assert.equal(extraRoads.length, 1152)
assert.equal(extraAxes.length, 74)
for (const row of extraAxes) {
  for (const [k, s] of row.entries()) {
    assert(Math.abs(Math.hypot(s.ax, s.az) - 1) < 1e-6)
    if (k) assert.deepEqual([row[k - 1].X, row[k - 1].Z], [s.x, s.z])
    if(tramoReemplazado(s))continue
    const d = Math.hypot(s.X - s.x, s.Z - s.z)
    for (let t = 0; t <= d; t += 1.2) {
      const x = s.x + t * s.ax,
        z = s.z + t * s.az
      assert(city.sueloLibre(x, z, 1.1), s.name + ' obstruida ' + x + ', ' + z)
    }
    for (const side of [-1, 1]) {
      for (let t = 12; t < d - 12; t += 1.2) {
        const offset = side * (s.w / 2 + 2.4)
        const x = s.x + t * s.ax - offset * s.az,
          z = s.z + t * s.az + offset * s.ax
        assert(city.sueloLibre(x, z), s.name + ' sin vereda ' + x + ', ' + z)
      }
    }
  }
}
// Drive through the seam and into the existing street, not just to the
// border intersection itself. This catches small offsets at either end.
for (let i = 16; i < outerAxis; i++) {
  const dir = i % 2 === 0 ? 1 : -1
  const road = dir === 1 ? extraAxes[i].at(-1) : extraAxes[i][0]
  if(tramoReemplazado(road))continue
  const x = dir === 1 ? road.X : road.x,
    z = dir === 1 ? road.Z : road.z
  for (let m = 0; m < 20; m++) {
    assert(
      city.sueloLibre(x + dir * road.ax * m, z + dir * road.az * m, 1.1),
      road.name + ' sin conexión al centro en ' + [x + dir * road.ax * m, z + dir * road.az * m],
    )
  }
}
assert.equal(zona(9, -81), 'SAN NICOLÁS')
for (const { name, x, z, contains } of barrios) {
  assert(contains(x, z), name + ' sin rótulo')
  assert.notEqual(zona(x, z), 'SAN NICOLÁS')
  assert(city.sueloLibre(x, z), name)
  assert(city.closest(x, z, true).d < 11, name)
  for (let k = 0; k < 30; k += 0.2) assert(city.sueloLibre(x, z + k), name + ' entrada bloqueada')
}
for (const i of [-1, 1])
  for (const j of [-1, 1]) {
    assert(city.sueloLibre(i * 1058, j * 998))
    assert(city.sueloLibre(i * 1522, j * 1462))
    assert(!city.sueloLibre(i * 1000, j * 940))
    assert.deepEqual(city.collide(i * 1750, j * 1750, 0.3), [i * LIM_X, j * LIM_Z])
    assert(!city.sueloLibre(i * 1750, j * 1750))
  }
assert(!city.sueloLibre(0, 0))
assert(city.sueloLibre(9, -81))
assert(city.sueloLibre(-402, 5.74))
const tris = engine.groups.reduce((n, [m]) => n + m.geometry.index.count / 3, 0)
for (const [mesh] of engine.groups) {
  assert(Number.isFinite(mesh.geometry.boundingSphere.radius))
  assert(mesh.geometry.attributes.uv.array.every(Number.isFinite))
  // A local instead of a world Z coordinate can stretch an arch across the entire city.
  const positions = mesh.geometry.attributes.position.array
  const indices = mesh.geometry.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3
    if (Math.min(positions[a + 1], positions[b + 1], positions[c + 1]) < 0.5) continue
    for (const axis of [0, 2]) {
      const u = positions[a + axis],
        v = positions[b + axis],
        w = positions[c + axis]
      if (Math.max(Math.abs(u), Math.abs(v), Math.abs(w)) > 1010)
        assert(Math.max(u, v, w) - Math.min(u, v, w) < 240, 'Geometría fuera de escala ' + [u, v, w])
    }
  }
}
console.log({
  barrios: barrios.length,
  calzadas: extraRoads.length,
  edificios: city.map.buildings.length,
  arboles: city.trees.length,
  luces: city.lights.length,
  signs: city.signs.length,
  groups: engine.groups.length,
  tris,
  ms,
})
