import { descontar, iniciarGaraje } from '../src/desgaste.js'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { jump, ground } from '../src/salto.js'

const stubs = {
  engine: 'export const PI=Math.PI,TAU=2*PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+k*(b-a)',
  autos: 'export { lengthOf, modelOf } from "./dimensiones.js"; export const mount=(o,x,z)=>[o.x+x*Math.cos(o.a)+z*Math.sin(o.a),o.z-x*Math.sin(o.a)+z*Math.cos(o.a)]',
  audio: 'export function thump(){}',
  city: 'export const collide=(x,z)=>[x,z]',
}
const hooks = registerHooks({
  load(url, ctx, next) {
    const source = stubs[/\/src\/(\w+)\.js$/.exec(url)?.[1]]
    return source ? { format: 'module', shortCircuit: true, source } : next(url, ctx)
  },
})
const { vehicles, onFoot, local } = await import('../src/mobility.js')
hooks.deregister()

for (const status of ['drive', 'change', 'indoors', 'shared', 'transit', 'ride', 'airborne']) {
  assert(!jump({ [status]: true }))
}
for (const hz of [32, 60, 120]) {
  const dt = 1 / hz
  for (const id of [0, 1, 2, 12, 27, 28, 29, 15]) {
    const car = { id, x: 0, z: 0, a: 1.27, bus: id === 15 }
    vehicles.splice(0, vehicles.length, car)
    const p = { x: -Math.cos(car.a) * 2.2, z: Math.sin(car.a) * 2.2 }
    ground(p)
    function step(speed, angle = car.a) {
      ;[p.x, p.z] = onFoot(
        p.x + speed * dt * Math.cos(angle),
        p.z - speed * dt * Math.sin(angle),
        p.x, p.z, p, dt,
      )
      return local(car, p.x, p.z)[0]
    }
    for (let i = 0; i < hz; i++) assert(step(3.25) < -1)
    assert(jump(p))
    let peak = 0
    for (let i = 0; i < 1.25 * hz; i++) {
      if (p.airborne) assert(!jump(p))
      step(i < hz * 0.63 ? 3.25 : 0)
      peak = Math.max(peak, p.jump)
    }
    assert(peak > 2 && peak < 2.06)
    if (car.bus) {
      assert(step(0) < -1 && !p.jump)
      continue
    }
    // Walking lands on a roof. The next impulse can only start after landing.
    assert(p.roof === car && !p.airborne, JSON.stringify({ id, hz, p }))
    assert(jump(p))
    for (let i = 0; i < hz * 2; i++) {
      step(6.7)
      assert(p.jump >= 0 && p.jump < 3.8)
    }
    assert(step(0) > 3 && !p.jump && !p.roof && !p.airborne)
    // A running jump at the near side clears the full width in one go.
    p.x = -Math.cos(car.a) * 2.45
    p.z = Math.sin(car.a) * 2.45
    assert(jump(p))
    for (let i = 0; i < hz * 1.25; i++) step(6.7)
    assert(step(0) > 3 && !p.jump && !p.roof && !p.airborne)
    // The roof supports the player even with no movement input.
    p.x = p.z = 0
    Object.assign(p, { airborne: true, jump: 1.95, jumpSpeed: -1 })
    for (let i = 0; i < hz; i++) step(0)
    assert(p.roof === car && p.jump > 1.4)
    for (let i = 0; i < hz * 2; i++) step(3.25, car.a - Math.PI / 2)
    assert(!p.jump && !p.roof && !p.airborne)
  }
}
// Start on a sedan. Crossing the gap at a walk should clear the bus edge.
for(const hz of [32,60,120]){
  iniciarGaraje({mission:'salto'})
  const car={id:0,netId:12,x:-2.7,z:0,a:0}, bus={id:20,netId:13,x:0,z:0,a:0,bus:true}
  vehicles.splice(0,vehicles.length,car,bus)
  const p={x:car.x-.13,z:.01,roof:car,jump:1.5,airborne:false}
  function step(speed=0){
    ;[p.x,p.z]=onFoot(p.x+speed/hz,p.z,p.x,p.z,p,1/hz)
  }
  assert(jump(p))
  for(let i=0;i<hz;i++)step(p.x<-.7?3.25:0)
  assert.equal(p.roof,bus)
  assert(p.jump>=3.2)
  descontar(bus,100)
  for(let i=0;i<hz;i++)step()
  assert(!p.jump && !p.airborne && !p.roof)
}
console.log('OK · salto sin impulsos infinitos, techos, bajada y colectivo sólido a 32/60/120 Hz')
