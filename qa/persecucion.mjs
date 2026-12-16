import assert from 'node:assert/strict'
import { Horda, plan } from '../src/horda.js'
import { extraRoads, LIM_X, LIM_Z } from '../src/extension.js'

const dt = 1 / 40
const driver = (car, uid = 'host') => ({ uid, x: car.x, z: car.z, a: car.a, car })
const auto = (props = {}) => ({
  netId: 0,
  x: 200,
  z: -340,
  a: 0,
  width: 0.91,
  length: 2.24,
  speed: 0,
  hp: 100,
  ...props,
})
const person = (x, z, uid = 'host') => ({ uid, x, z, a: 0 })
const fixtures = (level = 2, settings = {}) => {
  let seed = 171
  const hits = []
  const model = new Horda(level, {
    rng: () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
    carHit: (car, damage, type, o) => {
      assert(car.hp > 0)
      assert(damage > 0)
      hits.push({ type, id: o.id, damage, car })
      car.hp = Math.max(0, car.hp - damage)
    },
    ...settings,
  })
  const run = (actors, t = dt, civilians = []) => {
    for (let n = 0; n < Math.round(t / dt); n++) model.advance(dt, actors, civilians)
  }
  const place = (actors, ...points) => {
    model.timer = 0
    run(actors)
    model.list.length = points.length
    model.reserve = 0
    points.forEach(([x, z], i) =>
      Object.assign(model.list[i], { x, z, kind: 0, prey: null, bodyTarget: false }),
    )
  }
  return { model, hits, run, place }
}

// No timer outside the plaza, even near the edges of the expanded map.
// Limit the available corridor to the width of each new road, with no sidewalks.
for (const { x, z, X, Z, ax, az, w } of extraRoads) {
  const mx = (x + X) / 2,
    mz = (z + Z) / 2
  const libre = (x, z) =>
    Math.abs(x) < LIM_X && Math.abs(z) < LIM_Z && Math.abs((x - mx) * az - (z - mz) * ax) < w / 2
  const { model, run } = fixtures(5, { libre })
  model.timer = 0
  run([person(mx, mz)])
  assert(model.list.length >= 20)
  assert(model.list.every((z) => libre(z.x, z.z)))
}
{
  const { model, run } = fixtures(3, {
    libre: (x, z) => Math.abs(x) < 915 && Math.abs(z) < 915 && (x > 900 || z > 900),
  })
  const actors = [person(911, 911)]
  model.timer = 10
  run(actors, 8)
  assert.equal(model.team.get('host').bites, 0)
  assert.equal(model.stage, 'count')
  run(actors, 2.3)
  assert.equal(model.stage, 'fight')
  assert.equal(model.remaining, plan(3, 1))
  assert(model.list.length > 5)
  assert(model.list.every((o) => model.libre(o.x, o.z)))
}
{
  const { model, run } = fixtures()
  run([person(9, -81)], 4.1, [{ civilId: 42, x: 6, z: -64, a: 1 }])
  assert.equal(model.list[0].prey, 42, 'Preservar la escena de apertura')
}
{
  // The pack must not push the front row through an immobile player.
  const { model, run } = fixtures(5)
  const host = person(-520, 715)
  while (model.time < 20 && model.stage !== 'lost') {
    run([host])
    for (const z of model.list) assert(Math.hypot(z.x - host.x, z.z - host.z) > 0.659)
  }
  assert.equal(model.stage, 'lost')
}

// Front and back are measured along the local axes of each car.
for (const a of [0, Math.PI / 2, -1.52, 2.24])
  for (const speed of [7, -8]) {
    const car = auto({ a, speed })
    const actors = ['a', 'b', 'c', 'd'].map((uid) => driver(car, uid))
    const { model, hits, place, run } = fixtures()
    const point = (v, u = 0) => [
      car.x + v * Math.sin(a) + u * Math.cos(a),
      car.z + v * Math.cos(a) - u * Math.sin(a),
    ]
    const front = (car.length + 0.15) * Math.sign(speed)
    place(actors, point(front), point(-front), point(0.22, car.width + 0.43))
    run(actors, dt * 2)
    assert.equal(model.kills, 1)
    assert(model.list[0].dead)
    assert.equal(hits.length, 1)
    assert.equal(hits[0].type, 'crush')
    assert.equal(hits[0].car, car)
    assert.equal(car.hp, 99)
  }

// A remote car can cover several metres with a single update. A teleport
// between sessions should never clear the entire street.
for (const jump of [8, 120]) {
  const { model, place, run } = fixtures()
  const car = auto({ speed: 23 })
  place([driver(car)], [car.x, car.z + 4])
  car.z += jump
  run([driver(car)])
  assert.equal(model.kills, jump === 8 ? 1 : 0)
}

// Attack damage is per zombie, never per passenger. A stopped player can
// escape during wind-up, or gets a short grace period after being ejected.
const parked = (size, passengers, level = 2) => {
  const car = auto()
  const actors = Array.from({ length: passengers }, (_, i) => driver(car, String(i)))
  const { model, hits, place, run } = fixtures(level)
  place(
    actors,
    ...Array.from({ length: size }, (_, i) => [
      car.x + (i % 2 ? 1 : -1) * 1.4,
      car.z - 1.8 + Math.floor(i / 2) * 1.2,
    ]),
  )
  run(actors, 0.5)
  assert(model.list.every((o) => o.bite > 0))
  assert.equal(car.hp, 100)
  run(actors, 0.55)
  assert.equal(hits.length, size)
  assert(hits.every((q) => q.type === 'attack'))
  assert.equal(model.kills, 0)
  assert(actors.every((q) => model.team.get(q.uid).bites === 0))
  return { car, model, hits, run, actors }
}
{
  const alone = parked(1, 1)
  const crowd = parked(8, 1)
  const coop = parked(8, 4)
  assert.equal(crowd.car.hp, coop.car.hp)
  assert(100 - crowd.car.hp > 8 * (100 - alone.car.hp))
  while (coop.car.hp && coop.model.time < 12) coop.run(coop.actors)
  assert.equal(coop.car.hp, 0)
  const onFoot = [person(coop.car.x - 1.55, coop.car.z, '0')]
  coop.run(onFoot, 1.3)
  assert.equal(coop.model.team.get('0').bites, 0)
  coop.run(onFoot, 3)
  assert(coop.model.team.get('0').bites > 0)
}
{
  const { hits, place, run } = fixtures()
  const car = auto({ speed: 1.25 })
  place([driver(car)], [car.x + 1.44, car.z])
  run([driver(car)], 0.55)
  car.speed = 6
  car.z += 5
  run([driver(car)], 0.7)
  assert.equal(hits.length, 0, 'Sale antes del ataque')
}

// A U-shaped dead end forces the pursuer to move away from its goal.
{
  const walls = [
    [-5, 5, 2, 3],
    [-5, -4, -4, 2],
    [4, 5, -4, 2],
  ]
  function slide(x, z, r) {
    for (const [a, b, c, d] of walls) {
      if (x <= a - r || x >= b + r || z <= c - r || z >= d + r) continue
      const sx = x < (a + b) / 2 ? a - r : b + r,
        sz = z < (c + d) / 2 ? c - r : d + r
      if (Math.abs(sx - x) < Math.abs(sz - z)) x = sx
      else z = sz
    }
    return [x, z]
  }
  const libre = (x, z) =>
    walls.every(([a, b, c, d]) => x < a - 0.4 || x > b + 0.4 || z < c - 0.4 || z > d + 0.4)
  const { model, place, run } = fixtures(3, { slide, libre })
  const actors = [person(0, 8)]
  place(actors, [0, 0])
  let turned = false
  while (model.time < 25 && !model.team.get('host').bites) {
    const o = model.list[0]
    const { x, z } = o
    run(actors)
    assert(Math.hypot(x - o.x, z - o.z) < 0.15, 'Sin teletransporte junto al jugador')
    if (o.z < -4) turned = true
  }
  assert(turned)
  assert(model.team.get('host').bites > 0, 'Sale de una calle sin salida')
}

// Crosswise parked traffic only exists in the sliding collider, not the
// building grid. A side step alone is too short to get around a colectivo.
{
  const slide = (x, z, r) => {
    const side = 5.96 + r - Math.abs(x), end = 1.28 + r - Math.abs(z)
    if (side > 0 && end > 0) {
      if (side < end) x += Math.sign(x || 1) * side
      else z += Math.sign(z || 1) * end
    }
    return [x, z]
  }
  const { model, place, run } = fixtures(2, { slide })
  const actors = [person(0, 4)]
  place(actors, [0, -4])
  let around = false
  while (model.time < 20 && !model.team.get('host').bites) {
    const o = model.list[0]
    const { x, z } = o
    run(actors)
    assert(Math.hypot(x - o.x, z - o.z) < 0.12)
    if (Math.abs(o.x) > 6.2) around = true
  }
  assert(around && model.team.get('host').bites, 'Rodea el colectivo sin atravesarlo')
}

// Never spend the entire wave chasing a civilian running in circles.
{
  const { model, place, run } = fixtures(2)
  const actors = [person(0, 16)]
  place(actors, [0, 0])
  const o = model.list[0]
  o.bodyTarget = true
  while (model.time < 20 && !model.team.get('host').bites)
    run(actors, dt, [{ civilId: 1, x: o.x + 2, z: o.z }])
  assert(model.team.get('host').bites > 0)
}

// A bystander watching from another angle must never see the relocation.
{
  const { model, place, run } = fixtures()
  const actors = [person(5, 90), { ...person(7, 90, 'guest'), a: Math.PI }]
  place(actors, [5, 10])
  run(actors, 1.2)
  assert(model.list[0].z < 14)
  actors[1].a = 0
  run(actors, 1.2)
  assert(model.list[0].z > 50)
}

// A disconnected patio behind a building must not stall the last kill.
{
  const libre = (x, z) => Math.hypot(x, z) < 0.75 || Math.hypot(x, z) > 6
  const slide = (x, z) => (libre(x, z) ? [x, z] : [0, 0])
  const { model, place, run } = fixtures(2, { libre, slide })
  const actors = [person(0, 11)]
  place(actors, [0, 0])
  run(actors, 6.5)
  const enemy = model.list[0]
  assert(Math.hypot(enemy.x, enemy.z) > 6)
}

{
  const { model, place, run } = fixtures(4)
  const car = auto({ speed: 14 })
  const actors = [driver(car)]
  place(actors, [car.x, car.z - 90], [car.x, car.z + 90])
  const [rear, front] = model.list
  rear.hp = 3
  const id = rear.id
  run(actors, 0.35)
  assert.equal(rear.id, id)
  assert.equal(rear.hp, 3)
  assert(Math.hypot(rear.x - car.x, rear.z - car.z) < 45)
  assert(rear.z < car.z + 5)
  assert(front.z > car.z + 80, 'El que está a la vista sigue ahí')
  for (let t = 0; t < 12 / dt; t++) {
    car.z += car.speed * dt
    run([driver(car)])
  }
  assert(model.kills >= 1)
  assert(Math.hypot(rear.x - car.x, rear.z - car.z) < 52)
}

console.log(
  'OK ·',
  extraRoads.length,
  'tramos, intro, atropellos en ambos sentidos, 4 ocupantes, daño del cerco, escape, calle sin salida y reingreso',
)
