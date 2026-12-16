import assert from 'node:assert/strict'
import { Ciclo, equipos, intersectDrone } from '../src/pulsoSim.js'
const events = []
const c = new Ciclo((e) => events.push(e))
const step = (duration, fps = 60) => {
  for (let j = 0; j < Math.round(duration * fps); j++) c.tick(1 / fps, false, false)
}
for (const fps of [24, 30, 60, 90, 144]) {
  c.reset()
  step(0.4, fps)
  c.triggerDown()
  step(1, fps)
  c.release()
  assert.ok(c.sequence >= 9 && c.sequence <= 10, c.sequence + ' at ' + fps)
  const available = c.left + c.stock
  assert(c.charge())
  step(0.64, fps)
  c.select(1)
  step(0.48, fps)
  assert.equal(c.slot, 1)
  assert.equal(c.reload, -1)
  assert.equal(c.ammo[0] + c.reserve[0], available)
  c.triggerDown()
  step(1.5, fps)
  assert.equal(c.left, c.gun.max - 1)
  c.release()
  c.charge()
  step(c.gun.refill + 0.15, fps)
  assert.equal(c.left, c.gun.max)
  assert.equal(c.stock, c.gun.max * 4 - 1)
  c.sight = true
  step(0.4, fps)
  assert.equal(c.aim, 1)
  assert(c.spread < c.gun.spread)
  c.select(2)
  step(0.64, fps)
  assert.equal(c.gun, equipos[2])
  assert.equal(c.aim, 0)
  c.sight = true
  step(0.4, fps)
  assert.equal(c.spread, 0)
  c.select(0)
  step(0.45, fps)
}
c.reset()
step(1)
c.triggerDown()
step(3.54)
assert(c.reload > 0)
step(2)
assert(c.left > 0 && c.stock === c.gun.max * 3)
assert(events.includes('insert') && events.includes('open') && events.includes('charge'))
const from = { x: 0, y: 1.7, z: 0 },
  dir = { x: 0, y: 0, z: 1 }
const drone = { id: 1, hp: 52, r: 1, x: 0, y: 1.7, z: 10 }
const others = [
  { ...drone, z: -5 },
  { ...drone, x: 2 },
  { ...drone, z: 5, hp: 0 },
  { ...drone, z: 14 },
  drone,
]
assert.deepEqual(intersectDrone(from, dir, others, 100), { target: drone, dist: 9 })
assert.equal(intersectDrone(from, dir, others, 8).target, null)
console.log(
  'OK · 24–144 FPS, cadencia, cambio y recarga interrumpida, reservas, mira, selección por distancia',
)
