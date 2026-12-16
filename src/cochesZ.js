import { salud as health, descontar, iniciarGaraje, estadoGaraje, aplicarDesgaste } from './desgaste.js'
import { camera } from './engine.js'
import { vehicles } from './mobility.js'
import { halfWidth, lengthOf } from './dimensiones.js'
import { cue } from './pulsoEfectos.js'

// Durability belongs to the vehicle for the duration of the outbreak.
// One collider per driver, even if there are four people in the car.
export function garajeZ() {
  let session
  let crushed = 0,
    lastId,
    lastHP,
    shake = 0,
    cooldown = 0
  function players(p, uid, roster) {
    const team = [
      {
        uid,
        x: p.x,
        z: p.z,
        a: p.a + (p.look || 0),
        car: p.car,
        roofId: p.roof?.netId,
        exchange: p.change?.o,
        speed: p.speed,
        rideId: p.shared?.uid,
      },
      ...roster,
    ]
    const drivers = new Map()
    for (const q of team) {
      const roof =
        q.roofId >= 0 &&
        vehicles.find((v) => v.netId === q.roofId && Math.abs(v.x - q.x) < 7 && Math.abs(v.z - q.z) < 7)
      const car = roof || q.exchange || q.car
      if (!car || q.bus || q.pulse?.out) continue
      const pos = roof || q.exchange || (q.uid === uid ? car : q)
      drivers.set(q.uid, {
        driver: q.uid,
        netId: car.netId,
        id: car.id,
        x: pos.x,
        z: pos.z,
        a: pos.a,
        speed: roof || q.exchange ? 0 : q.speed,
        roof: !!roof,
        bus: car.bus,
        length: lengthOf(car),
        width: halfWidth(car),
        hp: health(car),
      })
    }
    return team.map((q) => {
      const car = drivers.get(q.rideId || q.uid)
      return { uid: q.uid, x: car?.x ?? q.x, z: car?.z ?? q.z, a: q.a, car }
    })
  }
  function carHit(car, amount, type) {
    if (type === 'crush') crushed++
    descontar(car, amount, false)
    car.hp = health(car)
  }
  function tick(dt, p, s, clock) {
    const car = p.car || p.shared?.car || p.change?.o || p.roof
    const hp = car ? Math.ceil(health(car)) : null
    const id = car?.netId
    cooldown -= dt
    const loss = car && lastId === id && hp < lastHP
    if (loss && (cooldown <= 0 || !hp)) {
      shake = hp ? 0.74 : 1.55
      cue(hp ? 'damage' : 'alarm')
      cooldown = 0.38
    }
    if (shake > 0.01 && car) {
      camera.rotation.z += 0.016 * shake * Math.sin(clock * 59)
      camera.position.y += 0.023 * shake * Math.cos(clock * 46)
    }
    shake *= Math.exp(-dt * 8)
    s.carHP = hp
    s.crushed = crushed
    s.wreckTime = hp === 0 ? (id === lastId ? s.wreckTime : 0) + dt : 0
    s.carHit = loss ? 0.75 : Math.max(0, s.carHit - dt)
    if (hp === 0 && p.drive) p.speed = p.car.speed = 0
    lastId = id
    lastHP = hp
  }
  return {
    players,
    carHit,
    health,
    tick,
    snapshot: estadoGaraje,
    start(s) {
      session = s
      iniciarGaraje(s)
    },
    sync(r) {
      aplicarDesgaste(r.cars, session?.mission)
      crushed = r.crushed || 0
    },
    reset() {
      session = null
      iniciarGaraje(null)
      crushed = shake = cooldown = 0
      lastId = lastHP = undefined
    },
  }
}
