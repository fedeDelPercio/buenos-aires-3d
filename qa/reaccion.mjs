// Run the real crowd solver, animation state and replication without WebGL.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import * as T from 'three'

const root = (name) => new URL('../src/' + name + '.js', import.meta.url).href
const sources = new Map(
  Object.entries({
    engine:
      'export const PI=Math.PI,TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,k)=>a+(b-a)*k',
    autos:
      'export {lengthOf,modelOf} from "./dimensiones.js";export const mount=(o,x,z)=>[o.x+x*Math.cos(o.a)+z*Math.sin(o.a),o.z-x*Math.sin(o.a)+z*Math.cos(o.a)]',
    audio: 'export function thump(){}',
    city: 'export const collide=(x,z,r)=>[Math.min(x,30-r),Math.max(z,-30+r)]',
  }).map(([name, source]) => [root(name), source]),
)
const hook = registerHooks({
  load(url, ctx, next) {
    if (sources.has(url)) return { format: 'module', shortCircuit: true, source: sources.get(url) }
    return next(url, ctx)
  },
})
const { walkers, walkersStep, vehicles, bodyGap, advanceCar } = await import(root('mobility'))
const { intersectCivil, alertar, derribar, bajasRecientes, aplicarBajas, cercanosAlPulso } = await import(root('reaccion'))
const { victimas } = await import(root('victimas'))
hook.deregister()
const bin = (x, z) => Math.floor(x / 15) * 500 + Math.floor(z / 15)
const spawn = (x, z, civilId) => ({
  x,
  z,
  a: Math.PI / 2,
  civilId,
  id: 3,
  scale: 1,
  ready: true,
  phase: 1,
  len: 50,
  t: x + 25,
  p: [-25, z, 25, z],
  v: 1.25,
  walk: 1,
})
const player = { x: 0, y: 1.67, z: 0, a: 0 }
const tick = (duration, watch = () => {}, fps = 60) => {
  for (let n = 0; n < Math.ceil(duration * fps); n++) {
    const bins = new Map(vehicles.map((o) => [bin(o.x, o.z), [o]]))
    walkersStep(1 / fps, bins, bin, player)
    for (const w of walkers) if (!w.invisible) assert([w.x, w.z, w.a, w.phase].every(Number.isFinite))
    watch(n / fps)
  }
}
const dir = { x: 0, y: 0, z: 1 },
  first = spawn(0, 4, 1),
  second = spawn(0, 7, 2),
  remote = { ...spawn(0, 2, 3), remote: true, staged: true },
  far = spawn(-19, 33, 4)
walkers.push(second, first, remote, far)
assert.deepEqual(cercanosAlPulso(player, 5), [first])
assert.equal(intersectCivil(player, dir, 3.7), null)
assert.equal(intersectCivil(player, dir, 60)?.actor, first)
assert.equal(intersectCivil(player, { x: 0, y: 0, z: -1 }, 60), null)
assert.equal(derribar(first, player), true)
assert.equal(derribar(first, player), false)
assert.equal(intersectCivil(player, dir, 60)?.actor, second)
assert.equal(alertar(player, { x: 0, y: 1.1, z: 4 }), 1)
assert(!remote.flee && !far.flee && !first.flee)
tick(0.29)
assert(first.fall > 0 && first.fall < 1)
const at = first.fallTime
const rows = bajasRecientes()
assert.equal(rows.length, 1)
aplicarBajas(rows)
assert.equal(first.fallTime, at)
tick(0.74)
assert.equal(first.fall, 1)
assert(second.flee && second.run > 0.8 && Math.abs(second.x) > 2)
const previous = second.flee.elapsed
alertar(player, { x: 0, y: 1.1, z: 4 })
assert.equal(second.flee.elapsed, previous)
tick(7)
assert(!second.flee && !second.recover && !second.alarmed)
tick(31)
assert(first.down && !first.absent)
player.z = 142
tick(1)
assert(!first.down && !first.absent && first.id !== 3)
player.z = 0
aplicarBajas([
  [2, 503, 0, 0],
  [3, 0, 2, 0],
  [4, 'bad', 0, 1],
  [2, Infinity, 0, 0],
])
assert(!second.down && !remote.down && !far.down)
aplicarBajas([[2, second.x, second.z, 1]])
tick(1)
assert.equal(second.fall, 1)
assert.equal(bajasRecientes().length, 1)
console.log('OK · cobertura, prioridad, aparición fuera de cámara, réplica sin eco, jugador remoto exento')

for (const fps of [32, 60, 120]) {
  const line = Array.from({ length: 11 }, (_, i) => ({
    x: -400 + i * 0.84,
    z: 11,
    a: 0,
    civilId: 30 + i,
    id: 7,
    phase: i,
    home: [-400 + i * 0.84, 11, 0],
  }))
  walkers.splice(0, walkers.length, ...line)
  Object.assign(player, { x: -396, z: 7, a: 0 })
  tick(0.5, () => {}, fps)
  assert.equal(line[4].walk, 0)
  alertar(player, { x: -396, y: 1.67, z: 12 })
  tick(2, () => {}, fps)
  assert(line.every((o) => o.run > 0.1))
  assert(line[0].x < -404 && line[10].x > -388)
  tick(37, () => {}, fps)
  assert(
    line.every((o) => !o.alarmed && o.walk === 0),
    'Güerrín no quedó en reposo a ' + fps,
  )
}
console.log('OK · fila en reposo, dispersión de la fila y regreso al orden a 32, 60 y 120 Hz')

Object.assign(player, { x: 0, z: 0, a: 0 })
const civilian = spawn(4, 1, 93)
walkers.splice(0, walkers.length, civilian)
const obstacle = { id: 1, x: 12, z: 1, a: 0, speed: 0 }
vehicles.push(obstacle)
alertar(player, { x: 4, y: 1.15, z: 1 })
tick(7, () => {
  assert(bodyGap(obstacle, civilian.x, civilian.z) >= 0.4)
  assert(civilian.x <= 29.77 && civilian.z >= -29.77)
})
vehicles.length = 0
Object.assign(civilian, spawn(0, 2.57, 93))
alertar(player, { x: 0, y: 1, z: 4.96 })
const driver = { id: 0, a: 0, x: 0, z: 0, car: {}, speed: 8 }
advanceCar(driver, 8, 0, 0.025)
assert.equal(civilian.fallTime, 0)
assert.equal(driver.speed, 0)
tick(4)
assert(civilian.fallTime == null && !civilian.down)
console.log('OK · vehículo, vereda y caída por choque preservada')

// Exercise the actual street event lifecycle including prop visibility and CTA.
const code = (name) =>
  readFileSync(new URL(root(name)), 'utf8')
    .replace(/^import [^]*?from ['"].+?['"]\s*$/gm, '')
    .replace(/^export /gm, '')
const noop = () => {}
const env = vm.runInNewContext(
  [
    code('utileria').split('function model(')[0],
    code('calle'),
    'park=new Stage(["trapito","","",0,0]);clean=new Stage(["limpia","","",0,0]);({agenda,Stage,sites,eventStep,eventPrompt})',
  ].join('\n'),
  {
    T,
    scene: new T.Group(),
    model: () => new T.Mesh(),
    sign: noop,
    coffee: noop,
    walkers,
    vehicles,
    PI: Math.PI,
    TAU: 2 * Math.PI,
    clamp: (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    ease: (n) => n,
    crossingPeople: new Set(),
    collide: (x, z) => [x, z],
    bodyGap,
    say: () => false,
    ambience: noop,
  },
)
walkers.length = 0
const stage = new env.Stage(env.agenda.find((row) => row[0] === 'cafe'))
env.sites.push(stage)
stage.start()
const actor = stage.actors[0]
Object.assign(player, { x: stage.x, z: stage.z - 2.9 })
let t = 0
function refresh() {
  env.eventStep(player, { time: (t += 0.02), hour: 9, cycle: 2 }, 0.02, false)
}
refresh()
assert.match(env.eventPrompt(), /cortado/)
alertar(player, { x: actor.x, y: 1.2, z: actor.z })
refresh()
assert(!env.eventPrompt() && !actor.node.visible && !actor.active)
tick(30, refresh)
assert(actor.node.visible && actor.active)
assert.match(env.eventPrompt(), /cortado/)
assert(derribar(actor, player))
tick(3, refresh)
assert(!env.eventPrompt() && !actor.node.visible && !actor.active && actor.fall === 1)
stage.end()
stage.start()
refresh()
assert(!actor.down && !actor.absent && actor.node.visible)
assert.match(env.eventPrompt(), /cortado/)
console.log('OK · evento de café suspendido, sin accesorios flotantes, con nueva visita habilitada')
env.eventStep(player, { time: t, hour: 9, cycle: 2, outbreak: true }, 0.02, false)
assert(!derribar(actor, player))
assert(!victimas().targets([actor]).includes(actor))
stage.end()
env.sites.length = 0
const used = new Set()
for (const key of ['parada', 'julio', 'bondi', 'moto', 'foto', 'perros', 'ayuda', 'limpia', 'trapito', 'agua']) {
  const s = new env.Stage(env.agenda.find(([name]) => name === key))
  const actor = s.actor(11, 0, 0)
  if (key === 'moto') Object.assign(actor, { bike: true, seat: 1, platform: 0.39 })
  assert(actor.civilId >= 1500 && actor.civilId <= 2047 && !used.has(actor.civilId))
  used.add(actor.civilId)
  s.update = () => actor.place(1, 0)
  s.start()
  env.sites.push(s)
  Object.assign(player, { x: s.x, z: s.z - 3 })
  assert.equal(cercanosAlPulso(player, 4)[0], actor)
  if (!actor.bike) assert(victimas().targets([actor]).includes(actor))
  assert(derribar(actor, player))
  tick(1.5, refresh)
  assert(actor.down && actor.fall === 1 && !actor.node.visible && !actor.seat)
  assert(!cercanosAlPulso(player, 4).includes(actor))
  s.end()
  env.sites.pop()
}
console.log('OK · 10 elencos, IDs únicos, caída persistente y café disponible durante el brote')
