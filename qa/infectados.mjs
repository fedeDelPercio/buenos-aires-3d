import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
const engine = new URL('../src/engine.js', import.meta.url).href
const stub = registerHooks({
  load(url, ctx, next) {
    if (url !== engine) return next(url, ctx)
    return {
      format: 'module',
      shortCircuit: true,
      source: `
      import * as T from 'three'
      export {T}
      export const u={},textures={},scene=new T.Scene(),camera=new T.PerspectiveCamera(),lightProfile=false
    `,
    }
  },
})
const { scene, camera } = await import(engine)
const { infectados } = await import('../src/infectados.js')
stub.deregister()
const h = infectados()
h.tick(0, [])
assert.equal(scene.children.length, 0)
const layers=h.warm()
assert.equal(h.warm(), layers)
assert.equal(scene.children.length, 3)
h.clear()
assert(scene.children.every(mesh=>!mesh.visible))
const mobs = Array.from({ length: 48 }, (_, i) => ({
  id: i + 1,
  x: i % 8,
  z: Math.floor(i / 8) * 5,
  a: i / 7,
  speed: 1.1 + i / 13,
  kind: i % 3,
  bite: i / 48,
  hurt: i / 48,
  dead: i === 1 ? 0.67 : 0,
}))
h.tick(1 / 60, mobs)
assert.equal(scene.children.length, 3)
const [near, far, shadow] = scene.children
const count = (mesh) => mesh.geometry.index.count / 3
assert(count(far) < count(near) * 0.3)
assert.equal(near.count + far.count, 48)
assert.equal(shadow.count, 48)
for (const mesh of scene.children) {
  assert(mesh.visible)
  const a = mesh.geometry.attributes
  for (const b of Object.values(a)) assert(b.array.every(Number.isFinite))
  assert(mesh.geometry.index.array.every((i) => i < a.position.count))
  assert(mesh.instanceMatrix.array.every(Number.isFinite))
}
const phase = () => near.geometry.attributes.gait.getX(0)
const before = phase()
h.tick(0, mobs)
assert.equal(before, phase())
h.tick(0.1, mobs)
assert.equal(before, phase(), 'Un zombi detenido conserva el paso aunque pase el tiempo')
mobs[0].x += 0.11
h.tick(0.1, mobs)
assert.notEqual(before, phase(), 'Un desplazamiento real debe mover las piernas')
const start = performance.now()
for (let i = 0; i < 1000; i++) h.tick(1 / 60, mobs)
const ms = (performance.now() - start) / 1000
console.log({
  nearTriangles: count(near),
  farTriangles: count(far),
  instances: near.count + far.count,
  calls: scene.children.length,
  cpuMsPerPoseStep: ms,
})
camera.position.z = 60
h.tick(0.016, mobs)
assert.equal(far.count, 48)
assert(!near.visible)
mobs[1].dead = 2.41
h.tick(0.016, mobs)
assert.equal(shadow.count, 47)
assert.equal(far.count, 47)
h.clear()
assert(scene.children.every((m) => !m.visible))
h.tick(0.016, mobs)
assert.equal(scene.children.length, 3)
assert.equal(far.count, 47)
console.log('OK · pausa, cambio de detalle, caída, desvanecido y reutilización de las tres mallas')
