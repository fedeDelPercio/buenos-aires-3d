// Exercise the real traffic solver, pedestrian controller, city packet and
// boarding transitions in Node without creating a renderer or playing audio.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { barrios, buildExtension, LIM_X, LIM_Z } from '../src/extension.js'
import { halfWidth } from '../src/dimensiones.js'
import { vidaExtra } from '../src/vidaExtra.js'

const root = (name) => new URL('../src/' + name + '.js', import.meta.url)
const citySource = readFileSync(root('city'), 'utf8')
const sources = new Map(
  Object.entries({
    engine: `
    export * as T from 'three'
    export const PI=Math.PI,TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,k)=>a+(b-a)*k
    export let Batch, scene, camera, material, textures, canvasTex, strip, u, rect
  `,
    city: `
    import { enLanus, limitesLanus, viaCerrada, lateral, tramo, cruces, via } from './lanusPlano.js'
    import { corredor } from './corredorPlano.js'
    import { callesSur } from './corredorCalles.js'
    import { coreMap, LIM_X, LIM_Z } from './extension.js'
    import { clamp } from './engine.js'
    import data from '../public/mapa.json' with { type:'json' }
    ${citySource.slice(citySource.indexOf('export let map,'), citySource.indexOf('export function closest'))}
    map = coreMap(data)
    map.streets.push(...callesSur)
    export { indexBlocks }
  `,
    audio: 'export function thump(){} export function ding(){}',
    places: 'export const visitors=Array.from({length:20},(_,i)=>[-400,14+i,0,i<4])',
    personas: 'export function humanModel(){}',
  }).map(([name, text]) => [root(name).href, text]),
)
const hook = registerHooks({
  load(url, ctx, next) {
    if (sources.has(url)) return { format: 'module', shortCircuit: true, source: sources.get(url) }
    return next(url, ctx)
  },
})
const { populateTraffic, streetRandom, moveTraffic, autosDelBrote, routes, vehicles, walkers } = await import(
  root('traffic')
)
const { advanceCar, board, exchange, nearest, overlap } = await import(root('mobility'))
const { map, barrier, indexBlocks, sueloLibre } = await import(root('city'))
const { mount } = await import(root('autos'))
const { ciudadCompartida } = await import(root('sincronia'))
const { victimas } = await import(root('victimas'))
hook.deregister()

const noop = () => {}
const batch = () => new Proxy({}, { get: () => noop })
barrier(18, -70, 18, -70, 0.23)
buildExtension({
  map,
  segments: [],
  trees: [],
  lights: [],
  batch,
  barrier,
  label: noop,
  rect: noop,
  crossing: noop,
  signal: noop,
  shade: noop,
  strip: noop,
  poly: noop,
})
indexBlocks()
populateTraffic()

const player = { x: 9, z: -81, a: -0.099, speed: 0, drive: false }
const sync = ciudadCompartida(player)
const packet = sync.pack()
assert(packet.length <= 6000)
const { parked, feet } = vidaExtra(streetRandom(9286))
for (const r of routes) {
  assert(r.len < 4600 && r.len > 400)
  for (let t = 0; t < r.len; t += 1.5) {
    const [x, z, a] = r.at(t)
    if (Math.abs(x) > LIM_X - 2 || Math.abs(z) > LIM_Z - 2) continue
    if (Math.abs(x) < 640 && Math.abs(z) < 570) continue
    const v = { x, z, a, id: 28, bus: r.cars[0].bus }
    assert(sueloLibre(x, z, halfWidth(v)), 'Carril bloqueado en ' + [x, z])
    const obstruction = parked.find((o) => overlap(o, v) > -0.05)
    assert(!obstruction, 'Auto en el recorrido ' + JSON.stringify(obstruction))
  }
}
assert.deepEqual(
  vehicles.filter((o) => o.curb),
  parked,
)
const outerStart = walkers.findIndex(w=>w.p?.every((x,i)=>x===feet[0].p[i]))
assert(outerStart>=0)
const pedestrians = walkers.slice(outerStart,outerStart+feet.length)
assert.deepEqual(
  pedestrians,
  feet.map((o, i) => ({ ...o, civilId: pedestrians[i].civilId })),
)
for (const {
  p: [x, z, X, Z],
  len,
} of feet) {
  for (let t = 0; t < len; t += 0.3)
    assert(
      sueloLibre(x + ((X - x) * t) / len, z + ((Z - z) * t) / len, 0.27),
      'Vereda bloqueada en ' + [x, z, X, Z],
    )
}
const ids = walkers.filter((w) => w.civilId).map((w) => w.civilId)
assert(ids.every(id=>id<=4095&&(id<500||id>=550)&&(id<1500||id>=1628)))
assert.equal(new Set(ids).size, ids.length)
assert.equal(new Set(vehicles.map((o) => o.netId)).size, vehicles.length)
sync.apply({ uid: 'a', stamp: 1, data: packet }, 'a')
assert.equal(sync.seq, 1)
console.log(
  'Red',
  packet.length,
  'caracteres,',
  vehicles.length,
  'vehículos,',
  parked.length,
  'en cordones,',
  feet.length,
  'peatones nuevos. Último ID',
  Math.max(...ids),
)

autosDelBrote(true)
autosDelBrote(true)
moveTraffic(0.016, 0, player)
const starter = () => vehicles.filter((o) => o.netId >= 9700)
assert.equal(starter().length, 2)
const noPileups = () => {
  for (const [i, a] of vehicles.entries())
    for (let j = 0; j < i; j++) {
      const b = vehicles[j]
      if (Math.abs(a.x - b.x) > 13 || Math.abs(a.z - b.z) > 13) continue
      assert(overlap(a, b) <= 0.001, 'Superposición entre ' + [a.netId, b.netId] + ' en ' + [a.x, a.z])
    }
}
noPileups()
const people = victimas()
assert(people.targets().some((w) => w.z < -55 && w.z > -74 && w.x > 0 && w.x < 12))
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const closest = (list, p) => list.reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b))
const local = barrios.map((b) => closest(pedestrians, b))
const prey = people.targets([...local, ...local])
for (const o of local) assert(prey.includes(o))
assert.equal(new Set(prey).size, prey.length)
for (const b of barrios) {
  const parkedDistance = distance(closest(parked, b), b)
  const pedestrianDistance = distance(closest(pedestrians, b), b)
  console.log(
    b.name,
    'auto a',
    Math.round(parkedDistance),
    'm, peatón a',
    Math.round(pedestrianDistance),
    'm',
  )
  assert(parkedDistance < 20 && pedestrianDistance < 40)
}
for (const car of vehicles.filter((v) => v.curb || v.netId >= 9700)) {
  assert(sueloLibre(car.x, car.z, 1))
  assert(!vehicles.some((o) => o !== car && overlap(car, o) > 0), 'Choque inicial ' + JSON.stringify(car))
  let ok = false
  for (const side of [1, -1]) {
    const [x, z] = mount(car, side * 1.78, -0.24)
    if (!sueloLibre(x, z, 0.33)) continue
    const p = { x, z, a: Math.atan2(car.x - x, car.z - z), speed: 0, drive: false }
    if (nearest(p) !== car || !board(p, car)) continue
    assert(!p.change.occupied)
    exchange(p, p.change.duration)
    assert(p.drive && p.car === car)
    assert(board(p, car))
    exchange(p, p.change.duration)
    assert(!p.drive && !p.change)
    ok = true
    break
  }
  assert(ok, 'Sin acceso a ' + JSON.stringify(car))
}
const jeep = starter()[0]
const driver = { car: jeep, x: jeep.x, z: jeep.z, a: jeep.a, id: jeep.id, drive: true }
jeep.driven = true
const startCar = { ...jeep }
for (let i = 0; i < 25; i++) advanceCar(driver, 10, driver.a, 0.05)
assert(distance(jeep, startCar) > 12.4, 'El Jeep tiene bloqueada la salida')
jeep.x = 800
autosDelBrote(false)
assert.equal(starter().length, 1)
jeep.driven = false
autosDelBrote(true)
assert.equal(starter().length, 2)
assert(starter().every((o) => distance(o, player) < 12))
const loan = starter()[1]
loan.remote = 'other'
autosDelBrote(false)
assert.equal(starter().length, 1)
delete loan.remote
moveTraffic(0.016, 0, player)
assert.equal(starter().length, 0)

const start = performance.now()
const steps = 1200 * Math.max(1, Number(process.argv[2]) || 1)
const previous = routes.map((r) => r.cars.map((o) => o.t))
for (let i = 0; i < steps; i++) {
  moveTraffic(0.05, i * 0.05, player)
  if (i % 100 === 0) noPileups()
  if ((i + 1) % 1200 !== 0) continue
  for (const [index, r] of routes.entries()) {
    const stalled = r.cars.filter((o, j) => (o.t - previous[index][j] + r.len) % r.len < 5)
    assert(!stalled.length, 'Recorrido ' + index + ', detenidos ' + stalled.map((o) => o.netId))
    previous[index] = r.cars.map((o) => o.t)
  }
}
for (const w of pedestrians) assert(Number.isFinite(w.a) && sueloLibre(w.x, w.z, 0.23), JSON.stringify(w))
console.log(
  steps / 20,
  's simulados, promedio por paso',
  ((performance.now() - start) / steps).toFixed(2),
  'ms',
)

// Four separated clients can see a civilian grabbed at their own square.
const witnesses = barrios.map((b) => closest(pedestrians, b))
const bites = witnesses.map((w, i) => ({
  id: i + 1,
  x: w.x,
  z: w.z - 0.65,
  a: 0,
  victim: w.civilId,
  bite: 0.1,
}))
people.tick(0.016, bites, true)
assert(witnesses.every((w, i) => w.grab?.by === bites[i].id))
for (const encounter of bites) encounter.bite = 0.62
people.tick(0.016, bites, true)
assert(witnesses.every((w) => w.down && !w.grab))
