import { salud, estadoGaraje, aplicarDesgaste, iniciarGaraje } from '../src/desgaste.js'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

const stubs = {
  engine: 'export const PI=Math.PI, TAU=PI*2, clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)), mix=(a,b,k)=>a+(b-a)*k',
  autos: 'export {lengthOf,modelOf} from "./dimensiones.js"; export const mount=(o,x,z)=>[o.x+x*Math.cos(o.a)+z*Math.sin(o.a),o.z-x*Math.sin(o.a)+z*Math.cos(o.a)]',
  audio: 'export function thump(){}',
  city: 'export const collide=(x,z,r)=>[x,Math.min(z,30-r)]',
}
const hooks = registerHooks({
  load(url, ctx, next) {
    const source = stubs[/\/src\/(\w+)\.js$/.exec(url)?.[1]]
    return source ? { format: 'module', shortCircuit: true, source } : next(url, ctx)
  },
})
const { vehicles, routes, overlap, advanceCar } = await import('../src/mobility.js')
hooks.deregister()
const car = (z, x = 0) => ({ id: 0, z, x, t: z, speed: 0, a: 0 })
const p = {}
function init(...pile) {
  Object.assign(p, car(0), { car: { ...car(0), driven: true, netId: 70 } })
  vehicles.splice(0, vehicles.length, p.car, ...pile)
  routes[0] = { cars: pile, at: (t) => [0, t, 0], len: 200 }
}
function drive(steps, sign = 1) {
  for (let i = 0; i < steps; i++) {
    advanceCar(p, sign * Math.min(Math.abs(p.speed) + 0.15, 12), 0, 1 / 60)
    for (let j = 0; j < vehicles.length; j++)
      for (let k = j + 1; k < vehicles.length; k++) assert(overlap(vehicles[j], vehicles[k]) <= 0)
  }
}
init()
drive(45)
assert.equal(salud(p.car),100)
drive(200)
const after = salud(p.car)
assert(after>0 && after<100)
assert.deepEqual(estadoGaraje(),[[70,Math.ceil(after)]])
aplicarDesgaste([[70,100]])
assert.equal(salud(p.car), after)
iniciarGaraje({mission:'abc'})
assert.equal(salud(p.car),100)
aplicarDesgaste([[70,0]],'def')
assert.equal(salud(p.car),100)
aplicarDesgaste([[70,0]],'abc')
assert.equal(salud(p.car),0)
iniciarGaraje(null)
assert.equal(salud(p.car),after)
const tail = car(14)
init(car(4.5), car(9), tail)
drive(180)
assert(tail.z > 18 && tail.z === tail.t && p.z > 5)
drive(900)
assert(tail.z < 28 && tail.z > 27 && p.speed === 0)
const jam = p.z
drive(40, -1)
assert(p.z < jam - 1)
const cross = car(4.5, 0.65)
init(cross)
drive(210)
assert(cross.shift > 1.8 && p.z > cross.z)
const remote = { ...car(9), remote: 'guest' }
init(car(4.5), remote)
drive(120)
assert(remote.z === 9 && p.speed === 0 && p.z < 0.3)
console.log('OK: empuje en cadena, pared, reversa, desvío lateral y conductor remoto')
