import { walkers, vehicles, bodyGap } from './mobility.js'
import { collide } from './city.js'

const { abs, min, max, sqrt, hypot, atan2, sin, cos, PI } = Math
const clamp01 = (x) => min(1, max(x, 0))
const smooth = (t) => ((t = clamp01(t)), t * t * (3 - 2 * t))
const cm = (x) => Math.round(x * 100) / 100
const recent = []
export const civilActivo = (o) =>
  (o.civilId || o.depart != null) &&
  !o.remote &&
  !o.service &&
  (!o.seat || o.bike) &&
  !o.absent &&
  !o.invisible &&
  !o.down &&
  o.fallTime == null &&
  (!o.p || o.ready)

export function cercanosAlPulso(point, radius) {
  const group = []
  if (!(radius > 0)) return group
  for (const o of walkers) {
    if (!civilActivo(o)) continue
    const x = point.x - o.x, z = point.z - o.z
    const y = (point.y ?? 0) - (o.platform || 0) - 1.12 * (o.scale || 1)
    if (x * x + y * y + z * z <= radius * radius) group.push(o)
  }
  return group
}

// The rendering and the simulation share the same actor objects. Exclude hidden
// actors and use the actual height of each model, including platform offsets.
export function intersectCivil(origin, ray, maxDistance) {
  let actor,
    dist = min(95, maxDistance)
  for (const o of walkers) {
    if (!civilActivo(o)) continue
    const x = o.x - origin.x,
      z = o.z - origin.z
    if (abs(x) > dist + 1 || abs(z) > dist + 1) continue
    const scale = o.scale || 1
    const side = x * ray.z - z * ray.x
    if (side * side > 0.13 * scale * scale) continue
    const floor = 0.049 + (o.platform || 0) - origin.y
    // Rounded volumes avoid a screen-space rectangle around the silhouette.
    for (const [center, rx, ry] of volumes) {
      const y = floor + center * scale
      const k = (rx * rx) / (ry * ry)
      const a = 1 + (k - 1) * ray.y * ray.y
      const b = ray.x * x + ray.y * y * k + ray.z * z
      if (b <= 0) continue
      const disc = b * b - a * (x * x + y * y * k + z * z - rx * rx * scale * scale)
      if (disc < 0) continue
      const t = (b - sqrt(disc)) / a
      if (t > 0.07 && t < dist) {
        dist = t
        actor = o
      }
    }
  }
  return actor ? { actor, dist } : null
}
const volumes = [
  [1.58, 0.146, 0.184],
  [1.137, 0.278, 0.426],
  [0.5, 0.198, 0.508],
]

// An acoustic startle spreads around both the source and point of contact.
// A near miss also startles people along the segment, only up to the obstruction.
export function alertar(origin, point, radius = 21) {
  const dx = point.x - origin.x,
    dy = point.y - origin.y,
    dz = point.z - origin.z
  const l = dx * dx + dy * dy + dz * dz || 1
  let count = 0
  for (const o of walkers) {
    if (!civilActivo(o) || o.grab || o.bike) continue
    const x = o.x - origin.x,
      y = 1.12 + (o.platform || 0) - origin.y,
      z = o.z - origin.z
    const t = clamp01((x * dx + y * dy + z * dz) / l)
    const from = x * x + y * y + z * z
    const end = (x - dx) ** 2 + (y - dy) ** 2 + (z - dz) ** 2
    const near = (x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2
    if (from > radius ** 2 && end > min(12, radius) ** 2 && near > 3.75 ** 2) continue
    count++
    const src = from <= end ? origin : point
    const seed = o.civilId || o.id || 1
    const duration = 3.48 + ((seed * 73) % 29) * 0.071
    if (o.flee) {
      // Keep running on repeated shots. Never restart the reaction delay.
      Object.assign(o.flee, { sx: src.x, sz: src.z, left: duration })
      continue
    }
    o.flee = {
      sx: src.x,
      sz: src.z,
      delay: 0.055 + ((seed * 11) % 17) * 0.012,
      left: duration,
      elapsed: 0,
      speed: 3.53 + ((seed * 13) % 17) * 0.089,
      side: seed % 2 === 0 ? -1 : 1,
      replan: 0,
      a: o.a,
      blocked: 0,
    }
    o.alarmed = true
    o.recover = false
    o.offset = 0
    o.pace = 1
    o.talk = 0
  }
  return count
}

function angleForFall(o, angle) {
  // Prefer a free patch of ground over falling through an adjacent wall.
  for (const turn of [0, 0.62, -0.62, 1.25, -1.25, 1.95, -1.95, PI]) {
    const a = angle + turn
    let clear = true
    for (const r of [0.46, 0.93, 1.43, 1.83]) {
      const x = o.x + sin(a) * r,
        z = o.z + cos(a) * r
      const [X, Z] = collide(x, z, 0.22)
      if (
        hypot(x - X, z - Z) > 0.04 ||
        vehicles.some((v) => abs(x - v.x) < 7 && abs(z - v.z) < 7 && bodyGap(v, x, z) < 0.24)
      ) {
        clear = false
        break
      }
    }
    if (clear) return a
  }
  return angle
}

function down(o, x, z, a) {
  if (o.bike) {
    o.seat = 0
    o.platform = 0
  }
  o.flee = null
  o.recover = false
  o.alarmed = true
  o.run = o.walk = o.talk = o.offset = o.fallTime = o.fall = 0
  o.pace = 1
  o.x = x
  o.z = z
  o.down = { a, previous: o.a, hold: 0, check: 0, struggle: o.grab?.phase || 0 }
  o.grab = null
  o.dx = sin(a)
  o.dz = cos(a)
}

export function derribar(o, origin, broadcast = true) {
  if (!civilActivo(o)) return false
  const a = angleForFall(o, atan2(o.x - origin.x, o.z - origin.z))
  down(o, o.x, o.z, a)
  // The base roster has stable IDs. Temporary drivers leaving a vehicle are
  // local actors, never match them against a different driver's array index.
  if (o.civilId && broadcast) {
    recent.unshift({ at: performance.now(), row: [o.civilId, cm(o.x), cm(o.z), cm(a)] })
    if (recent.length > 12) recent.length = 12
  }
  return true
}
export function bajasRecientes() {
  const cutoff = performance.now() - 5000
  while (recent.length && recent.at(-1).at < cutoff) recent.pop()
  return recent.map((entry) => entry.row)
}
export function aplicarBajas(rows) {
  if (!Array.isArray(rows)) return
  for (const row of rows.slice(0, 12)) {
    if (!Array.isArray(row) || row.length !== 4 || !row.every(Number.isFinite)) continue
    const [id, x, z, a] = row
    if (!Number.isInteger(id) || id <= 0 || abs(x) > 1600 || z < -1650 || z > 5100 || abs(a) > 7) continue
    const o = walkers.find((o) => o.civilId === id)
    if (!o || !civilActivo(o) || hypot(o.x - x, o.z - z) > max(28, o.len || 0)) continue
    down(o, x, z, a)
  }
}

function visible(p, x, z) {
  if (!p || p.ride) return false
  const dx = x - p.x,
    dz = z - p.z
  const d = dx * dx + dz * dz
  if (d > 92 * 92) return false
  if (d < 5 * 5 || p.drive) return true
  const a = p.a + (p.look || 0)
  return sin(a) * dx + cos(a) * dz > -2.5
}

// Resolve the initial fall and keep the body grounded. A replacement joins a
// route out of sight, never by playing the vehicle-impact stand-up backwards.
export function caidaCivil(o, dt, player, nearCar) {
  const q = o.down,
    t = (o.fallTime += dt)
  if (t < 0.83) {
    const delta = q.a + PI - q.previous
    o.a = q.previous + atan2(sin(delta), cos(delta)) * smooth(t / 0.36)
    o.fall = smooth((t - 0.024) / 0.63)
    if (t < 0.56) {
      const r = dt * 0.63 * (1 - t / 0.56)
      const [x, z] = collide(o.x + o.dx * r, o.z + o.dz * r, 0.235)
      if (!nearCar(x, z, (v) => bodyGap(v, x, z) < 0.29)) {
        o.x = x
        o.z = z
      }
    }
  } else o.fall = 1
  if (t < 5.5) return
  if ((q.check -= dt) > 0) return
  q.check = 0.43
  if (!o.absent) {
    const obstructs = nearCar(
      o.x,
      o.z,
      (v) => !v.parked && !v.driven && bodyGap(v, o.x, o.z) < 3.15 && abs(v.speed || 0) < 0.5,
    )
    q.hold = obstructs ? q.hold + 0.43 : 0
    if (q.hold < 8.5 && (t < 15 || visible(player, o.x, o.z))) return
    o.absent = true
  }
  if (o.depart != null) return 'remove'
  if ((o.staged && !o.permanent) || t < 33) return
  let x, z, a
  if (o.p) {
    const [x0, z0, x1, z1] = o.p
    const f = 1 - abs(o.t / o.len - 1)
    x = x0 + (x1 - x0) * f
    z = z0 + (z1 - z0) * f
    a = atan2(x1 - x0, z1 - z0) + (o.t > o.len ? PI : 0)
  } else [x, z, a] = o.home
  if (visible(player, x, z) || nearCar(x, z, (v) => bodyGap(v, x, z) < 0.58)) return
  if (walkers.some((b) => b !== o && !b.absent && hypot(b.x - x, b.z - z) < 0.57)) return
  Object.assign(o, {
    x,
    z,
    a,
    id: o.voice || o.permanent ? o.id : 1 + ((o.id + 5) % 15),
    fallTime: null,
    fall: 0,
    down: null,
    absent: false,
    alarmed: false,
    ready: true,
  })
}

// Choose a direction along the local sidewalk, then probe alternatives around
// street furniture and approaching traffic. Neighbour separation stays in the
// existing walker solver so the crowd and the player keep physical contact.
function heading(o, f, nearCar) {
  const away = atan2(o.x - f.sx, o.z - f.sz)
  let a = away
  if (o.p || (abs(o.z) < 15 && abs(o.x) > 74)) {
    const path = o.p || [0, 0, 1, 0]
    a = atan2(path[2] - path[0], path[3] - path[1])
    if (cos(away - a) < 0) a += PI
    // Already clear of the initial disturbance, don't continually change sides.
    if (f.elapsed > 0.45 && cos(a - f.a) < -0.75 && f.blocked < 0.38) a += PI
  }
  const spread = 0.09 * f.side * sin(f.elapsed * 2.51 + o.id)
  for (const turn of [0, 0.51, -0.51, 0.96, -0.96, 1.53, -1.53, 2.18, -2.18, PI]) {
    const theta = a + turn * f.side + spread
    let ok = true
    for (const r of [0.46, 1.02, 1.62]) {
      const x = o.x + sin(theta) * r,
        z = o.z + cos(theta) * r
      const [X, Z] = collide(x, z, 0.27)
      if (hypot(X - x, Z - z) > 0.03 || nearCar(x, z, (v) => bodyGap(v, x, z) < 0.55)) {
        ok = false
        break
      }
    }
    if (ok) return theta
  }
  return f.a
}

export function escapeIntent(o, dt, nearCar) {
  const f = o.flee
  if ((f.delay -= dt) > 0) {
    o.walk = 0
    return null
  }
  f.elapsed += dt
  f.left -= dt
  if (f.left <= 0) {
    if (o.p) {
      const [x, z, X, Z] = o.p
      const dx = (X - x) / o.len,
        dz = (Z - z) / o.len
      const k = min(o.len, max(0, (o.x - x) * dx + (o.z - z) * dz))
      o.t = sin(f.a) * dx + cos(f.a) * dz > 0 ? k : 2 * o.len - k
    }
    o.flee = null
    o.offset = o.run = 0
    o.recover = o.depart == null
    o.alarmed = o.recover
    return null
  }
  if ((f.replan -= dt) <= 0) {
    f.a = heading(o, f, nearCar)
    f.replan = 0.14
  }
  const speed = f.speed * (0.3 + 0.7 * smooth(f.elapsed / 0.34)) * (0.38 + 0.62 * smooth(f.left / 0.85))
  return { a: f.a, speed }
}
