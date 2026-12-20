// The street routes, walkers and order of fleet slots come from the map seed.
// Send distance along those routes, not a second copy of the map or all matrices.
// Local brakes, collisions, players and occupied vehicles always have priority.
import { routes, walkers, overlap, bodyGap } from './mobility.js'
const delta = (a, b, len) => ((a - b + len * 1.5) % len) - len * 0.5
export function ciudadCompartida(p) {
  const fleet = routes.flatMap((r) => r.cars.map((car) => [r, car]))
  const feet = walkers.filter((w) => w.p && w.len && !w.staged)
  const carBytes = fleet.length * 2
  const size = carBytes + feet.length
  // Preserve five-centimetre increments on the smaller routes. Long
  // routes use the whole word without wrapping at the old 3276 m limit.
  const carScale = fleet.map(([r])=>Math.min(20,65534/r.len))
  let owner,
    seq = 0,
    sent = -Infinity,
    last = 0
  const free = (o) =>
    !o.driven &&
    !o.parked &&
    !o.busy &&
    !o.remote &&
    !o.reserved &&
    !o.special &&
    p.roof !== o &&
    p.transit?.o !== o &&
    p.change?.o !== o
  function pack() {
    if (performance.now() - sent < 590) return
    sent = performance.now()
    const data = new Uint8Array(size)
    const cars = new Uint16Array(data.buffer,0,fleet.length)
    for(let i=0;i<fleet.length;i++) {
      const [,o]=fleet[i]
      cars[i]=free(o)?Math.min(65534,Math.max(0,Math.round(carScale[i]*o.t))):65535
    }
    let j=carBytes
    for (const w of feet)
      data[j++] =
        w.fallTime == null && !w.recover && !w.flee && !w.down && !w.absent
          ? Math.min(254,Math.max(0,Math.round(254*w.t/(w.len*2))))
          : 255
    return btoa(String.fromCharCode(...data))
  }
  function clear() {
    for (const [, v] of fleet) v.pace = 1
    for (const w of feet) w.pace = 1
    owner = null
    seq = last = 0
    sent = -Infinity
  }
  function apply(packet, uid) {
    if (!packet || uid !== packet.uid || packet.stamp <= seq || packet.data.length > 6000) return
    let bytes
    try {
      bytes = Uint8Array.from(atob(packet.data), (s) => s.charCodeAt(0))
    } catch {
      return
    }
    if (bytes.length !== size) return
    const data = new Uint16Array(bytes.buffer,0,fleet.length)
    const first = owner !== uid
    owner = uid
    seq = packet.stamp
    last = performance.now()
    const changed = new Set()
    let i = 0
    for (const [route, car] of fleet) {
      const packed = data[i], t=packed/carScale[i++], len=route.len
      if (packed===65535 || !free(car) || t >= len || car.hold > 0) {
        car.pace = 1
        continue
      }
      const error = delta(t, car.t, len)
      const [x, z, a] = route.at(t)
      if (
        first ||
        (Math.abs(error) > 12 &&
          Math.min(Math.hypot(car.x - p.x, car.z - p.z), Math.hypot(x - p.x, z - p.z)) > 115)
      ) {
        const test = { x, z, a, bus: car.bus, id: car.id }
        if (
          (p.drive ? overlap(test, p) < -0.4 : bodyGap(test, p.x, p.z) > 1.7) &&
          !route.cars.some((o) => o !== car && !free(o) && overlap(test, o) > -0.35)
        ) {
          Object.assign(car, { x, z, a, t, pace: 1, shift: 0, pendingShift: 0 })
          changed.add(route)
          continue
        }
      }
      car.pace = 1 + Math.max(-0.25, Math.min(0.22, error * 0.083))
    }
    for (const route of changed) route.cars.sort((a, b) => a.t - b.t)
    let j=carBytes
    for (const w of feet) {
      const packed=bytes[j++], t=packed*(w.len*2)/254
      if (packed>=254 || w.recover || w.fallTime != null || w.flee || w.down || w.absent) {
        w.pace = 1
        continue
      }
      const error = delta(t, w.t, w.len * 2)
      if (first || (Math.abs(error) > 5 && Math.hypot(w.x - p.x, w.z - p.z) > 75)) {
        w.t = t
        w.ready = false
        w.pace = 1
      } else w.pace = 1 + Math.max(-0.18, Math.min(0.18, error * 0.19))
    }
  }
  return {
    pack,
    apply,
    clear,
    get seq() {
      return seq
    },
    tick() {
      if (last && performance.now() - last > 3600) clear()
    },
  }
}
