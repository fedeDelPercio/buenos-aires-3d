// Reuse the CPU-only renderer fixture initialized by the model regression test.
import './infectados.mjs'
import { strict as assert } from 'node:assert'

const { camera } = await import('../src/engine.js')
const { infectados } = await import('../src/infectados.js')
const crowd = infectados()
const [near, far, shadow] = crowd.warm()
const actors = [
  { id: 1, x: 0, z: -10, a: 0 },
  { id: 2, x: 0, z: 10, a: 0 },
]
camera.position.set(0, 1.71, 0)
camera.lookAt(0, 1.71, -10)
crowd.tick(0.016, actors, true)
assert.equal(near.count + far.count, 1)
assert.equal(near.geometry.attributes.extra.getX(0), 1)
assert.equal(shadow.count, 1)
// An off-camera walker must resume in stride when the camera turns.
actors[1].x += 0.1
crowd.tick(0.016, actors, true)
camera.lookAt(0, 1.71, 10)
crowd.tick(0.016, actors, true)
assert.equal(near.count, 1)
assert.equal(near.geometry.attributes.extra.getX(0), 2)
assert.ok(near.geometry.attributes.gait.getX(0) > 2 * 2.39996 + 0.1)
// Rear-view mirrors, spectator view and wet streets require the other side.
crowd.tick(0.016, actors, false)
assert.equal(near.count, 2)
assert.equal(shadow.count, 2)
console.log('OK · giro de cámara, continuidad del paso y reflejos')
