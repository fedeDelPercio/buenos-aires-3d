import { destruido } from './desgaste.js'
import { clamp, PI, mix } from './engine.js'
import { mount } from './autos.js'
import { local, vehicles, walkers, routes, overlap, free } from './mobility.js'
import { ding, thump } from './audio.js'

export const doors = [4.862, -0.754, -4.966]
export const busFloor = (z) => 0.415 + 0.168 * clamp((-z - 1.64) * 5) + 0.168 * clamp((-z - 2.03) * 5)
export function busAtDoor(p) {
  if (p.drive || p.change || p.ride || p.indoors || p.transit) return
  for (const o of vehicles) {
    if (
      !o.bus || o.remote || destruido(o) ||
      o.driven ||
      Math.abs(o.z - p.z) > 8 ||
      Math.abs(o.x - p.x) > 8 ||
      Math.abs(o.speed) > 0.28
    )
      continue
    const [x, z] = local(o, p.x, p.z)
    if (x < -1.23 && x > -3.86 && Math.abs(z - doors[0]) < 1.91) return o
  }
}
// Pull in to the central island without moving the path of through traffic.
export function configureService(r, platforms) {
  if (!r.cars[0].bus) return
  if(platforms) {
    r.loop=true
    r.stations=platforms.map(([X,Z])=>{
      let best=0, nearest=Infinity
      for(let t=0;t<r.len;t+=0.25) {
        const [x,z]=r.at(t),distance=(x-X)**2+(z-Z)**2
        if(distance<nearest){nearest=distance;best=t}
      }
      return best
    }).sort((a,b)=>a-b)
    return
  }
  const north = !r.cars[0].south
  r.stations = []
  for (const z of north ? [195, -180] : [-195, 180]) {
    let t = 0
    while (t < r.len && (r.at(t)[1] - z) * (north ? 1 : -1) > 0) t += 0.5
    r.stations.push(t)
  }
  const at = r.at
  r.at = (t) => {
    const [x, z, a] = at(t)
    const stop = r.stations.find((value) => Math.abs(t - value) < 34)
    if (stop == null) return [x, z, a]
    const d = t - stop
    const s = clamp((Math.abs(d) - 6) / 28),
      shift = -2.71 * (1 - s * s * (3 - 2 * s))
    return [
      x + shift * Math.cos(a),
      z - shift * Math.sin(a),
      a + Math.atan((2.71 * 6 * s * (1 - s) * Math.sign(d)) / 28),
    ]
  }
  for (const o of r.cars) {
    ;[o.x, o.z, o.a] = r.at(o.t)
  }
}
export function serviceGap(o, r, dt, gap, rider) {
  if (o.hold > 0) {
    o.hold = Math.max(0, o.hold - dt)
    return 0
  }
  if (rider) {
    if(!r.loop)gap = Math.min(gap, r.len - o.t - 3)
    if (rider.stop != null) {
      let left = rider.stop - o.t
      if(r.loop&&left<-0.025)left+=r.len
      if (left < 0.3 || o.speed === 0) return 0
      gap = Math.min(gap, left)
    }
  }
  for (const t of r.stations) {
    let d = t - o.t
    if(r.loop&&d<-0.05)d+=r.len
    if (d > 40 || d < -0.05 || o.lastStop === t) continue
    if (d < 0.05) {
      o.hold = 5
      o.lastStop = t
      return 0
    }
    gap = Math.min(gap, d)
  }
  return gap
}
// Fast travel uses one of the buses already on the corridor, preserving the fleet size.
export function visitBus(p) {
  const route = routes.find((r) => r.stations && r.cars.length && !r.cars[0].south)
  let o
  if (route) {
    for (const t of route.stations) {
      const [x, z, a] = route.at(t)
      const next = route.cars.reduce((u, v) => (Math.abs(v.t - t) < Math.abs(u.t - t) ? v : u))
      const stop = { x, z, a, bus: true }
      if (vehicles.some((v) => v !== next && overlap(stop, v) > -0.4)) continue
      o = next
      const hundred = route.cars.find((v) => v.id === 25)
      if (hundred) hundred.id = o.id
      Object.assign(o, { x, z, a, t, id: 25, shift: 0, pendingShift: 0, lastStop: t, steer: 0 })
      route.cars.sort((a, b) => a.t - b.t)
      break
    }
  }
  if (!o) o = vehicles.find((v) => v.bus && !v.remote && v.id === 25) || vehicles.find(v=>v.bus&&!v.remote&&!v.driven)
  if (!o) return
  o.speed = 0
  o.hold = 12
  ;[p.x, p.z] = mount(o, -2.55, 4.64)
  p.a = o.a + PI / 2 + 0.19
  p.pitch = -0.16
}
function stand(p, o) {
  p.transit = { o, x: -0.075, z: 4.07, a: o.a, phase: 0, level: 0.415 }
  Object.assign(p, {
    a: o.a + PI,
    pitch: -0.125,
    look: 0,
    speed: 0,
    steer: 0,
    impact: 0,
    bus: false,
    drive: false,
    car: null,
  })
  followBus(p)
}
export function followBus(p) {
  const q = p.transit
  if (!q) return
  const { o } = q
  ;[p.x, p.z] = mount(o, q.x, q.z)
  p.a += o.a - q.a
  q.a = o.a
  p.y = 1.695 + q.level + Math.sin(q.phase) * 0.017
}
export function walkAisle(p, dt, f, r) {
  const q = p.transit,
    a = p.a - q.o.a
  const step = (dt * 1.79) / Math.max(1, Math.hypot(f, r))
  const z = clamp(q.z + (Math.cos(a) * f + Math.sin(a) * r) * step, -4.96, 5.03)
  const doorway = doors.some((d) => Math.abs(z - d) < 0.46)
  const x = clamp(
    q.x + (Math.sin(a) * f - Math.cos(a) * r) * step,
    doorway ? -0.85 : z > 3.82 ? -0.42 : -0.147,
    z > 3.82 ? 0.025 : 0.139,
  )
  const stride = Math.hypot(q.x - x, q.z - z)
  q.phase += stride * 5
  q.x = x
  q.z = z
  q.level = mix(q.level, busFloor(z), clamp(dt * 14))
  return stride > 0.001 ? 0.39 : 0
}
function nearbyExit(q) {
  return doors.findIndex((z, i) => Math.abs(q.z - z) < (i === 0 ? 0.42 : 0.94))
}
export function busPrompt(p, o) {
  if (p.bus) return Math.abs(p.speed) < 0.36 ? 'Dejar el volante' : ''
  if (!p.transit) return o ? 'Subir al ' + o.line : ''
  const q = p.transit
  if (q.z > 3.22 && nearbyExit(q) !== 0) return 'Manejar el ' + q.o.line
  if (q.o.speed > 0.12) return q.stop == null ? 'Tocar timbre' : ''
  if (nearbyExit(q) >= 0) return 'Bajar del colectivo'
  if (!q.o.parked && q.stop == null) return 'Tocar timbre'
  return ''
}
export function signalStop(p) {
  const q = p.transit
  if (!q || q.o.parked || q.stop != null) return
  const { o } = q
  q.stop = o.t + (o.speed * o.speed) / 12
  const lane = routes.find((r) => r.cars.includes(o))
  if(lane?.loop)q.stop%=lane.len
  for (const b of lane?.blocks || []) {
    if (q.stop > b.stop && q.stop < b.end) q.stop = o.t <= b.stop ? b.stop : b.end + 0.2
  }
  o.hold = 0
  ding()
}
export function busAction(p, o, toast) {
  if (p.bus) {
    if (Math.abs(p.speed) >= 0.36) return toast('Frená para dejar el volante')
    Object.assign(p.car, { driven: false, occupied: false, parked: true, speed: 0 })
    stand(p, p.car)
    return
  }
  if (!p.transit) {
    o.hold = 3.7
    o.speed = 0
    stand(p, o)
    ding()
    return
  }
  const q = p.transit
  o = q.o
  const exit = nearbyExit(q)
  if (q.z > 3.22 && exit !== 0) {
    const r = routes.find((r) => r.cars.includes(o))
    if (r) r.cars.splice(r.cars.indexOf(o), 1)
    Object.assign(o, { driven: true, parked: true, occupied: false, hold: 0 })
    Object.assign(p, {
      transit: null,
      car: o,
      drive: true,
      bus: true,
      id: o.id,
      x: o.x,
      z: o.z,
      a: o.a,
      pitch: 0,
      look: 0,
      steer: o.steer || 0,
      spin: o.spin || 0,
      speed: o.speed,
    })
    return
  }
  if (o.speed > 0.12 || exit < 0) {
    if (o.speed > 0.12 && q.stop != null) return toast('Esperá a que frene')
    if (o.parked || q.stop != null) return toast('Acercate a una puerta para bajar')
    signalStop(p)
    return
  }
  for (const side of [-1.99, -2.42, -1.71])
    for (const d of [0, 0.41, -0.41]) {
      const [x, z] = mount(o, side, doors[exit] + d)
      if (!free(x, z, o) || walkers.some((w) => Math.hypot(w.x - x, w.z - z) < 0.58)) continue
      Object.assign(p, { x, z, y: 1.71, transit: null, a: o.a - PI / 2, pitch: -0.09 })
      o.hold = 2.7
      o.speed = 0
      thump(0.045)
      return
    }
  toast('Salida bloqueada. Probá otra puerta')
}
