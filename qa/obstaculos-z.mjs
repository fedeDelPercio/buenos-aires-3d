import assert from 'node:assert/strict'
import { Horda, intersectZ } from '../src/horda.js'
import { alturaLanus, via } from '../src/lanusPlano.js'
import { ObstaculosZ, hull } from '../src/obstaculosZ.js'
import { RutasZ } from '../src/rutasZ.js'

const dt = 0.025
const identity = (x, z) => [x, z]
const traffic = new ObstaculosZ(identity)
const player = { uid: 'local', x: 0, z: 4, a: 0 }
function setup(who, x, z, libre) {
  let seed = 91
  const model = new Horda(2, {
    libre,
    slide: traffic.slide,
    dynamic: traffic.clear,
    rng: () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
    carHit: (car, n) => {
      car.hp = Math.max(0, car.hp - n)
    },
  })
  model.timer = 0
  const tick = () => model.advance(dt, [who])
  tick()
  model.list.length = 1
  model.reserve = 0
  const o = Object.assign(model.list[0], { x, z, pace: 2, bodyTarget: false })
  return { o, tick, host: model.team.get(who.uid) }
}

for (const bus of [true, false]) {
  const v = { id: bus ? 15 : 0, bus, netId: 0, x: 0, z: 0, a: bus ? Math.PI / 2 : 1.05 }
  traffic.update([v])
  const { o, tick, host } = setup(player, 0, -4)
  let excursion = 0
  for (let i = 0; i < 800 && !host.bites; i++) {
    tick()
    assert(traffic.clear(o.x, o.z, 0.32))
    excursion = Math.max(excursion, Math.abs(o.x))
  }
  assert(excursion > (bus ? 6.2 : 1.6) && host.bites, 'Rodea el vehículo y reanuda la persecución')
}

{
  traffic.update([{ id: 15, bus: true, netId: 3, x: 0, z: 0, a: Math.PI / 2 }])
  const { o, tick, host } = setup(player, 0, -1.7)
  for (let i = 0; i < 30; i++) tick()
  assert(o.z < -1.63)
  traffic.update([])
  for (let i = 0; i < 180 && !host.bites; i++) tick()
  assert(host.bites, 'Si el colectivo se va, corta el rodeo y vuelve a avanzar')
}

{
  const car = { netId: 0, x: 0, z: 0, a: 0, width: 0.94, length: 2.18, roof: true, hp: 7, speed: 0 }
  const who = { ...player, car }
  traffic.update([], [who])
  const { o, tick, host } = setup(who, 0, -4)
  for (let i = 0; i < 500 && !host.bites; i++) {
    tick()
    assert(hull(o, car).gap > 0.32)
    if (car.hp > 0) assert.equal(host.bites, 0)
  }
  assert.equal(car.hp, 0)
  assert.equal(host.bites, 1, 'Al romperse el techo se pierde la protección')
}

{
  traffic.update([])
  const libre = (x, z, r = 0.33) => Math.abs(z) > r || Math.abs(x) > 3 + r
  const { o, tick, host } = setup({ ...player, z: 0.35 }, 0, -0.35, libre)
  let around = false
  for (let i = 0; i < 600 && !host.bites; i++) {
    tick()
    assert(libre(o.x, o.z, 0.32))
    around ||= Math.abs(o.x) > 3.32
    if (!around) assert.equal(host.bites, 0, 'Nunca muerde a través de la pared')
  }
  assert(around && host.bites)
  const guest = new RutasZ(libre, traffic.slide, traffic.clear)
  assert(guest.move({ x: 1, z: -0.4 }, 1, 1.7)[1] < -0.32, 'El invitado tampoco atraviesa la pared')
}

for (const t of [21, 94]) {
  const [x, z] = via(0, t)
  const q = { x, z, a: 0, bite: 0 }
  const check = (y) => intersectZ({ x, z: z - 3, y }, { x: 0, y: 0, z: 1 }, [q], 10)
  assert.equal(check(alturaLanus(x, z) + 1.62).target, q)
  assert.equal(check(1.62).target, null)
}
console.log('OK · colectivo, auto oblicuo, techo, pared, interpolación, túnel y puente')
