import { halfWidth as width, profiles, tyre } from './dimensiones.js'
import { clamp, mix, PI, TAU } from './engine.js'
import { mount, lengthOf, modelOf } from './autos.js'
import { collide } from './city.js'
import { thump } from './audio.js'
import { escapeIntent, caidaCivil } from './reaccion.js'
import { surface, integrate, land } from './salto.js'
import { choque, destruido } from './desgaste.js'
export const vehicles = [],
  walkers = [],
  routes = []
export const models = ['Fiat Cronos', 'Peugeot 208', 'Ford Focus', 'Taxi', ...profiles.map((p) => p.name)]
export const ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t))

export function local(o, x, z) {
  let dx = x - o.x,
    dz = z - o.z,
    c = Math.cos(o.a),
    s = Math.sin(o.a)
  return [dx * c - dz * s, dx * s + dz * c]
}
// Separating axes of both oriented footprints. Positive is penetration in metres.
export function overlap(o, b, normal) {
  const dx = b.x - o.x,
    dz = b.z - o.z
  if (Math.abs(dx) > 13 || Math.abs(dz) > 13) return -20
  const c = Math.abs(Math.cos(o.a - b.a)),
    s = Math.abs(Math.sin(o.a - b.a))
  const [x, z] = local(o, b.x, b.z),
    [u, v] = local(b, o.x, o.z)
  const side = width(o) + width(b) * c + lengthOf(b) * s - Math.abs(x),
    end = lengthOf(o) + lengthOf(b) * c + width(b) * s - Math.abs(z),
    otherSide = width(b) + width(o) * c + lengthOf(o) * s - Math.abs(u),
    otherEnd = lengthOf(b) + lengthOf(o) * c + width(o) * s - Math.abs(v),
    depth = Math.min(side, end, otherSide, otherEnd)
  if (normal && depth > 0) {
    const ours = depth === side || depth === end
    const lateral = ours ? depth === side : depth === otherSide
    const angle = (ours ? o.a : b.a) + (lateral ? PI / 2 : 0)
    const sign = Math.sign(ours ? (lateral ? x : z) : lateral ? -u : -v) || 1
    normal.x = sign * Math.sin(angle)
    normal.z = sign * Math.cos(angle)
  }
  return depth
}
export function bodyGap(o, x, z) {
  const [u, v] = local(o, x, z),
    a = Math.abs(u) - width(o),
    b = Math.abs(v) - lengthOf(o)
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b))
}
export function onFoot(x, z, oldX, oldZ, player, dt = 0) {
  const elevated = player && (player.airborne || player.jump > 0)
  const next = elevated ? integrate(player, dt) : 0
  let floor = 0, support = null
  for (const o of walkers) {
    if (o.absent || Math.abs(x - o.x) > 1 || Math.abs(z - o.z) > 1 || o.fall > 0.5) continue
    let d = Math.hypot(x - o.x, z - o.z),radius=o.radius?o.radius+.29:.57
    if (d < radius && d < Math.hypot(oldX - o.x, oldZ - o.z)) {
      const k = radius / Math.max(0.0001, d)
      x = o.x + (x - o.x) * k
      z = o.z + (z - o.z) * k
    }
  }
  for (const o of vehicles) {
    if (Math.abs(o.x - x) > 7 || Math.abs(o.z - z) > 7) continue
    const gap = bodyGap(o, x, z)
    if (gap >= 0.323) continue
    let [a, b] = local(o, x, z),
      w = width(o) + 0.324,
      L = lengthOf(o) + 0.324
    if (elevated && !destruido(o)) {
      const height = surface(o, b, a)
      const reach = Math.max(player.jump, next) + (player.airborne ? 0 : 0.22)
      if (height <= reach || player.roof === o) {
        if (gap <= 0.11 && height > floor) {
          floor = height
          support = o
        }
        continue
      }
      // Feet have passed the far edge and are now dropping beside the car.
      if (gap > 0 && gap >= bodyGap(o, oldX, oldZ)) continue
    }
    if (w - Math.abs(a) < L - Math.abs(b)) a = Math.sign(a || 1) * w
    else b = Math.sign(b || 1) * L
    ;[x, z] = mount(o, a, b)
  }
  if (elevated) land(player, next, floor, support)
  const [X, Z] = collide(x, z, 0.31)
  if (Math.abs(X - x) + Math.abs(Z - z) > 0.08) return [oldX, oldZ]
  // The second contact can push the player back into the first one in a tight queue.
  // Accept only positions which respect all contacts, or reduce an existing penetration.
  for (const o of walkers) {
    if (o.absent || Math.abs(X - o.x) > 1 || Math.abs(Z - o.z) > 1 || o.fall > 0.5) continue
    const d = (X - o.x) ** 2 + (Z - o.z) ** 2
    if (d < (o.radius?o.radius+.28999:.56999) ** 2 && d < (oldX - o.x) ** 2 + (oldZ - o.z) ** 2) return [oldX, oldZ]
  }
  return [X, Z]
}
// Ray against the actual rotated footprint. A car off the side of the screen
// must not steal the prompt from the door or bonnet in front of the player.
function sightDistance(p,o){
  const [x,z]=local(o,p.x,p.z)
  let from=0,to=4.3
  for (const [value,dir,extent] of [[x,Math.sin(p.a-o.a),width(o)],[z,Math.cos(p.a-o.a),lengthOf(o)]]){
    if(Math.abs(dir)<.0001){if(Math.abs(value)>extent)return Infinity;continue}
    const a=(-extent-value)/dir,b=(extent-value)/dir
    from=Math.max(from,Math.min(a,b))
    to=Math.min(to,Math.max(a,b))
    if(to<from)return Infinity
  }
  return from
}
export function nearest(p) {
  let d = Infinity,
    car = null
  for (const o of vehicles) {
    if (o.bus || o.reserved || o.special || o.driven || Math.abs(p.x - o.x) > 5 || Math.abs(p.z - o.z) > 5)
      continue
    const gap = bodyGap(o, p.x, p.z)
    if (gap > 2.56 || o.speed > 1.65) continue
    // Prefer the car in view when two lanes are stopped next to the player.
    const alignment =
      ((o.x - p.x) * Math.sin(p.a) + (o.z - p.z) * Math.cos(p.a)) / (Math.hypot(o.x - p.x, o.z - p.z) || 1)
    const looking=sightDistance(p,o)
    if (!Number.isFinite(looking)&&(gap>1.96 || (alignment<0.03&&gap>.8))) continue
    const score = Number.isFinite(looking)?looking-5:gap+2.4*(1-alignment)
    if (score >= d) continue
    const [x, z] = local(o, p.x, p.z)
    const [X, Z] = mount(o, clamp(x, -width(o), width(o)), clamp(z, -lengthOf(o), lengthOf(o)))
    let blocked = false
    for (let j = 0.12; j < 1; j += 0.13) {
      let a = mix(p.x, X, j),
        b = mix(p.z, Z, j),
        [u, v] = collide(a, b, 0.095)
      if (Math.abs(a - u) + Math.abs(b - v) > 0.014) {
        blocked = true
        break
      }
    }
    if (!blocked) {
      d = score
      car = o
    }
  }
  return car
}
export function waitCar(x, z, a, id) {
  const o = { x, z, a, id, speed: 0, spin: 0, parked: true, occupied: true, driver: 2 + (id % 11) }
  if (!vehicles.some((v) => overlap(v, o) > 0)) vehicles.push(o)
  return o
}
export function free(x, z, skip) {
  let [X, Z] = collide(x, z, 0.33)
  return (
    Math.hypot(X - x, Z - z) < 0.022 &&
    !vehicles.some(
      (o) =>
        o !== skip && !o.driven && Math.abs(o.x - x) < 8 && Math.abs(o.z - z) < 8 && bodyGap(o, x, z) < 0.33,
    )
  )
}
export function board(p, car) {
  if (Math.abs(p.speed) > 1.25 || p.change) return false
  const o = p.drive ? p.car : car
  if (!o || o.special || o.reserved || o.busy) return false
  const exit = p.drive
  const [start, along] = local(o, p.x, p.z)
  const occupied = !exit && o.occupied !== false
  let s = 0,
    path,
    distance
  // Try both sides and, if necessary, take the clear end of the car.
  sides: for (const side of [1, -1]) {
    if (![0.02, 0.57, -0.38, -0.95].every((q) => free(...mount(o, side * 1.78, q), o))) continue
    for (let dir of [Math.sign(along) || 1, -Math.sign(along) || -1]) {
      path = [[start, along]]
      const end = dir * (lengthOf(o) + 0.51)
      if (!exit) {
        if (Math.sign(start) !== side || Math.abs(start) < 1.09) {
          if (Math.abs(start) > 1.05) path.push([Math.sign(start) * Math.max(Math.abs(start), 1.4), end])
          else if (Math.sign(along) !== dir) continue
          path.push([1.78 * side, end])
        }
        path.push([side * 1.78, -0.95])
      }
      distance = 0
      let valid = true
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1],
          [X, Z] = path[i]
        for (let t = 0.1; t < 1; t += 0.12)
          if (!free(...mount(o, mix(x, X, t), mix(z, Z, t)), o)) {
            valid = false
            break
          }
        distance += Math.hypot(x - X, z - Z)
      }
      if (valid) {
        s = side
        break sides
      }
    }
  }
  if (!s) return false
  const delay = exit ? 0 : Math.max(occupied ? 1.38 : 0.43, distance / 3.85)
  p.change = { o, exit, s, path, distance, t: 0, occupied, delay, duration: delay + 1.39 }
  o.steer = o.speed = p.speed = 0
  o.busy = true
  const r = routes.find((r) => r.cars.includes(o))
  if (r) r.cars.splice(r.cars.indexOf(o), 1)
  o.parked = true
  return true
}
export function parkCurrent(p) {
  const o = p.car || p.change?.o
  if (o) {
    if (p.drive) Object.assign(o, { x: p.x, z: p.z, a: p.a, spin: p.spin, occupied: false })
    Object.assign(o, { busy: false, driven: false, door: 0, speed: 0 })
  }
  p.transit = null
  p.bus = false
  p.car = p.change = null
  p.drive = false
  p.impact = 0
  p.pushing = false
  p.speed = 0
  p.steer = 0
}
const actor = (o, id, x, z, a, seat = 0, walk = 0, phase = 0) => {
  let [X, Z] = mount(o, x, z)
  return { x: X, z: Z, id, a: o.a + a, seat, walk, phase, scale: 0.98 }
}
export function exchange(p, dt) {
  const b = p.change,
    { o, s, duration, path, exit, delay } = b
  const t = (b.t += dt),
    localTime = t - delay
  o.door = s * ease(t / 0.36) * ease((duration - t) / 0.36)
  if (t > duration - 0.15 && !b.closed) {
    b.closed = true
    thump(0.08)
  }
  if (b.occupied && !b.departed) {
    const k = ease((t - 0.21) / 0.67),
      w = clamp((t - 0.87) / 1.2)
    b.driver = actor(
      o,
      o.driver,
      mix(0.38, 1.58 * s, k) + s * w * 0.45,
      mix(0.093, -0.21, k) + w * 1.94,
      s * (1.48 * Math.sin(k * PI * 0.57)) * (1 - ease(w * 3)),
      1 - k,
      clamp(w * 9),
      w * 9,
    )
    // Transfer the occupant once, as soon as both feet clear the sill. From
    // here on it is an independent pedestrian even if boarding is interrupted.
    if(t>=1.23){
      const d=b.driver
      d.depart=0;d.a=o.a;d.departYaw=o.a;d.side=s
      walkers.push(d)
      b.driver=null
      b.departed=true
      o.occupied=false
      o.driver=null
    }
  }
  if (exit || localTime >= 0) {
    const k = exit ? 1 - ease((t - 0.21) / 0.81) : ease(localTime / 0.98)
    b.avatar = actor(
      o,
      8,
      mix(s * 1.78, 0.38, k),
      mix(exit ? -0.24 : -0.95, 0.09, k) + 0.38 * Math.sin(k * PI),
      -s * (exit ? -1 : 1) * Math.sin(k * PI) * 1.3,
      k,
      Math.sin(PI * k) * 0.36,
      k * 5,
    )
  } else {
    let d = clamp(t * 3.85, 0, b.distance)
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [X, Z] = path[i],
        l = Math.hypot(X - x, Z - z)
      if (d > l && i < path.length - 1) {
        d -= l
        continue
      }
      const k = clamp(d / (l || 1))
      b.avatar = actor(
        o,
        8,
        mix(x, X, k),
        mix(z, Z, k),
        Math.atan2(X - x, Z - z) * (1 - ease((k - 0.86) / 0.14)),
        0,
        clamp((b.distance - t * 3.85) * 3),
        t * 10,
      )
      break
    }
  }
  if (t < duration) return

  o.occupied = false
  o.door = 0
  o.busy = false
  o.driven = !exit
  p.drive = !exit
  p.change = null
  p.car = exit ? null : o
  Object.assign(p, {
    a: o.a,
    look: 0,
    pitch: exit ? -0.13 : 0,
    y: 1.715,
    speed: 0,
    steer: 0,
    id: o.id,
    model: modelOf(o.id),
    spin: o.spin || 0,
  })
  if (exit) {
    ;[p.x, p.z] = mount(o, s * 1.78, -0.24)
    p.a = o.a - s * 1.21
  } else {
    p.x = o.x
    p.z = o.z
  }
}
function impact(o, b, speed) {
  if (b.invisible || b.fallTime != null || Math.abs(speed) < 1.35) return
  b.flee = null
  b.run = 0
  let [x, z] = local(o, b.x, b.z)
  const lateral = Math.abs(x) > 0.86 && Math.abs(z) < lengthOf(o) + 0.08
  const a = o.a + (lateral ? (Math.sign(x) * PI) / 2 : speed < 0 ? PI : 0)
  o.hit = true
  b.fallTime = 0
  b.walk = 0
  b.fall = 0
  b.previous = b.a
  b.a = a + PI
  b.dx = Math.sin(a)
  b.dz = Math.cos(a)
  b.force = clamp(Math.abs(speed) * 0.114, 0.36, 1.54)
  thump(0.11)
}
const neighbourhood = new Map()
export function walkersStep(dt, bins, bin, player, observed, tick) {
  const key = (x, z) => Math.floor(x / 2.5) * 2048 + Math.floor(z / 2.5)
  const elapsed = dt
  // Reuse a compact pool. Keeping every street cell ever visited made the
  // per-step cost grow with time, even with a constant number of pedestrians.
  const used = walkersStep.cells || (walkersStep.cells = [])
  neighbourhood.clear()
  let count = 0
  for (const o of walkers) {
    if(o.absent)continue
    const id = key(o.x, o.z)
    let cell = neighbourhood.get(id)
    if (cell) cell.push(o)
    else {
      cell = used[count] || (used[count] = [])
      count++
      cell[0] = o
      cell.length = 1
      neighbourhood.set(id, cell)
    }
  }
  const onFoot = player && !player.transit && !player.drive && !player.ride && !player.change

  function nearCar(x, z, test) {
    let base = bin(x, z)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        let cell = bins.get(base + i * 500 + j)
        if (cell && cell.some(test)) return true
      }
    return false
  }
  for (let i = walkers.length - 1; i >= 0; i--) {
    let o = walkers[i]
    // Only routine footpaths use a lower cadence outside all viewers' range.
    // Falls, fleeing, encounters and network corrections are immediate.
    let dt = elapsed
    if (observed && o.p && o.ready && !o.down && !o.grab && !o.staged && !o.flee &&
        !o.alarmed && o.fallTime == null && !o.recover && o.depart == null) {
      dt += o.footDebt || 0
      if (((tick + (o.civilId || i)) % 6) && dt < .115 && !observed(o, 132)) {
        o.footDebt = dt
        continue
      }
    }
    if (o.footDebt) o.footDebt = 0
    if (o.down) {
      if (caidaCivil(o,dt,player,nearCar)==='remove') walkers.splice(i,1)
      continue
    }
    if (o.grab && o.fallTime == null) continue
    if (o.staged && o.fallTime == null && !o.recover && !o.flee) continue
    if (o.fallTime != null) {
      const t = (o.fallTime += dt)
      o.fall = ease((t - 0.055) / 0.56) * (1 - ease((t - 2.08) / 1.31))
      const distance = o.force * 3.4 * Math.exp(-3.4 * t) * dt
      let [x, z] = collide(o.x + o.dx * distance, o.z + o.dz * distance, 0.23)
      if (!nearCar(x, z, (v) => Math.abs(v.x - x) < 7 && Math.abs(v.z - z) < 7 && bodyGap(v, x, z) < 0.265)) {
        o.x = x
        o.z = z
      }
      if (t > 3.44) {
        o.fallTime = null
        o.a = o.previous
        o.recover = true
      }
      continue
    }
    let x, z, a, fleeing
    if (o.flee) {
      fleeing = escapeIntent(o,dt,nearCar)
      if(!fleeing)continue
      a = fleeing.a
      x = o.x + Math.sin(a)*fleeing.speed*dt
      z = o.z + Math.cos(a)*fleeing.speed*dt
    } else if (o.depart != null) {
      o.depart += dt
      if (o.depart > 25) {
        walkers.splice(i, 1)
        continue
      }
      a = o.a
      // Walk along the lane until a clear route to the side opens up.
      if(o.departYaw!=null){
        const desired=o.departYaw+o.side*.31*ease((o.depart-.85)/1.29)
        for(const turn of [0,-.31,.66,-.92,1.34,-1.62,2.28,PI]){
          const h=desired+turn*o.side,tx=o.x+Math.sin(h)*.69,tz=o.z+Math.cos(h)*.69
          const wall=collide(tx,tz,.28)
          if(Math.hypot(wall[0]-tx,wall[1]-tz)>.024||nearCar(tx,tz,v=>bodyGap(v,tx,tz)<.46))continue
          a=h
          break
        }
      }
      x = o.x + Math.sin(a) * 1.68 * dt
      z = o.z + Math.cos(a) * 1.68 * dt
      ;[x, z] = collide(x, z, 0.26)
    } else if (o.p || o.recover) {
      if (o.p) {
        if (!o.recover) o.t = (o.t + dt * o.v * (o.pace || 1)) % (o.len * 2)
        const [u, v, U, V] = o.p,
          k = 1 - Math.abs(o.t / o.len - 1)
        x = mix(u, U, k)
        z = mix(v, V, k)
        // The walking route bends towards the kerb around the TV crew and the couple.
        if (v > 8 && v < 10 && v === V && u < -200) {
          const outside = Math.min(Math.abs(x+412), Math.abs(x+282))
          z -= 3.58 * ease((9-outside)/6)
        }
        a = Math.atan2(U - u, V - v) + (o.t > o.len ? PI : 0)
        if (!o.ready) {
          o.ready = true
          o.x = x
          o.z = z
          o.a = a
        }
      } else {
        x = o.home[0]
        z = o.home[1]
        a = o.home[2]
      }
      if (o.recover) {
        let d = Math.hypot(o.x - x, o.z - z)
        if (d < 0.038) {
          o.recover = false
          o.alarmed = false
        }
        else {
          a = Math.atan2(x - o.x, z - o.z)
          x = mix(o.x, x, clamp((1.28 * dt) / d))
          z = mix(o.z, z, clamp((1.28 * dt) / d))
        }
      }
    } else {
      o.walk = 0
      continue
    }
    // Predict a meeting ahead and steer apart before the bodies make contact.
    const strideLimit = (fleeing?.speed || o.v || 1.65) * dt
    let lateral = 0,
      co = Math.cos(a),
      si = Math.sin(a)
    const neighbours = [],
      base = key(o.x, o.z)
    if (onFoot && Math.abs(player.x - o.x) < 2.6 && Math.abs(player.z - o.z) < 2.6) neighbours.push(player)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const cell = neighbourhood.get(base + 2048 * i + j)
        if (cell)
          for (const b of cell)
            if (b !== o && Math.abs(b.x - o.x) < 2.5 && Math.abs(b.z - o.z) < 2.5 && !(b.fall > 0.55))
              neighbours.push(b)
      }
    for (const b of neighbours) {
      const along = si * (b.x - o.x) + co * (b.z - o.z),
        across = co * (b.x - o.x) - si * (b.z - o.z)
      if (along > -0.06 && along < 1.88 && Math.abs(across) < 0.76)
        lateral += (across < -0.035 ? 1 : -1) * (0.81 - Math.abs(across)) * clamp((1.9 - along) * 1.35)
    }
    let offset = (o.offset || 0) * Math.exp(-dt * 2.1) + lateral * dt * 3.55
    o.offset = offset = clamp(offset, -0.94, 0.94)
    const avoid = fleeing ? clamp(lateral * dt * 2.68,-strideLimit,strideLimit) : offset
    x += co * avoid
    z -= si * avoid
    let k = clamp((strideLimit * 1.13) / (Math.hypot(x - o.x, z - o.z) || 1))
    x = mix(o.x, x, k)
    z = mix(o.z, z, k)
    for (const b of neighbours) {
      const d = Math.hypot(x - b.x, z - b.z),
        r = b === player ? 0.588 : 0.51
      if (d < r && d > 0) {
        const push = Math.min(r - d, strideLimit)
        x += ((x - b.x) * push) / d
        z += ((z - b.z) * push) / d
      }
    }
    if (fleeing || o.alarmed || Math.abs(offset) > 0.01 || neighbours.length) {
      ;[x, z] = collide(x, z, 0.24)
      k = clamp((strideLimit * 1.22) / (Math.hypot(x - o.x, z - o.z) || 1))
      x = mix(o.x, x, k)
      z = mix(o.z, z, k)
      if (Math.hypot(x - o.x, z - o.z) > 0.001) a = Math.atan2(x - o.x, z - o.z)
    }
    if (
      nearCar(
        x,
        z,
        (v) =>
          Math.abs(v.x - x) < 7 &&
          Math.abs(v.z - z) < 7 &&
          bodyGap(v, x, z) < 0.43 &&
          bodyGap(v, x, z) < bodyGap(v, o.x, o.z),
      )
    ) {
      if (o.p && !o.recover && !fleeing) o.t = (o.t - dt * o.v + 2 * o.len) % (2 * o.len)
      if (fleeing) {
        o.flee.blocked += dt
        o.flee.replan = 0
      }
      o.run = o.walk = 0
      continue
    }
    const stride = Math.hypot(o.x - x, o.z - z)
    if (fleeing) {
      o.flee.blocked = stride<strideLimit*.37 ? o.flee.blocked+dt : 0
      if(o.flee.blocked>.2)o.flee.replan=0
    }
    if (o.p && !o.recover && !fleeing && stride < strideLimit * 0.65)
      o.t = (o.t + stride - strideLimit + o.len * 2) % (o.len * 2)
    o.run = fleeing ? clamp((stride/(dt||1)-1.48)*.47) : 0
    o.phase = (o.phase || 0) + stride * (4.61-2.36*o.run)
    o.walk = clamp((stride / (dt || 1)) * 0.83)
    o.x = x
    o.z = z
    o.a += Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a)) * clamp(dt * 11)
  }
}
function wallDepth(o) {
  let depth = 0
  for (let q of o.bus
    ? [-5.13, -3.8, -2.54, -1.27, 0, 1.27, 2.54, 3.8, 5.13]
    : [-lengthOf(o) + 0.75, 0, lengthOf(o) - 0.75]) {
    let [x, z] = mount(o, 0, q),
      [X, Z] = collide(x, z, width(o) + 0.01)
    depth = Math.max(depth, Math.hypot(X - x, Z - z))
  }
  return depth
}
// Resolve a short queue as one transaction. A wall or occupied vehicle at
// the far end must not leave the earlier cars overlapping after a failed push.
function clearQueue(p, b, deflect) {
  const moves = new Map(), pending = [[p, b]], normal = {}
  for (let i = 0; i < pending.length; i++) {
    const [prev, next] = pending[i]
    for (const o of vehicles) {
      if (o === prev || o === p.car || Math.abs(o.x - next.x) > 13 || Math.abs(o.z - next.z) > 13) continue
      const current = moves.get(o) || o
      const depth = overlap(next, current, normal)
      if (depth <= 0 || depth < overlap(prev, current) - 0.00001) continue
      if (o.remote || o.driven || o.busy || o.reserved || o.special || o.bus || moves.has(o) || moves.size >= 8)
        return null
      const step = depth + 0.001
      // An off-centre bump can open a gap instead of pushing the same
      // bumper indefinitely. Retry straight ahead if that side is blocked.
      const offset = (o.x - b.x) * normal.z - (o.z - b.z) * normal.x
      const slip = deflect && !i ? clamp(offset * 0.85, -0.7, 0.7) * step : 0
      const moved = {
        ...o,
        x: o.x + normal.x * step + normal.z * slip,
        z: o.z + normal.z * step - normal.x * slip,
      }
      if (wallDepth(moved) > 0.002 || overlap(b, moved) > 0) return null
      for (const w of walkers) {
        if (w.absent || Math.abs(w.x - o.x) > 5 || Math.abs(w.z - o.z) > 5) continue
        const d = bodyGap(moved, w.x, w.z)
        if (d < (w.radius || 0.34) && d < bodyGap(o, w.x, w.z)) return null
      }
      moves.set(o, moved)
      pending.push([o, moved])
    }
  }
  return moves
}
function displace(o, moved) {
  const [, distance] = local(o, moved.x, moved.z)
  o.spin = (o.spin || 0) + distance / tyre(o.id)
  o.x = moved.x
  o.z = moved.z
  if (o.parked) return
  // Reproject onto the AI lane so it steers back instead of snapping back.
  const lane = routes.find((r) => r.cars.includes(o))
  if (!lane) return
  const [x, z, a] = lane.at(o.t)
  const [shift, along] = local({ x, z, a }, o.x, o.z)
  o.shift = o.pendingShift = shift
  o.t = clamp(o.t + along, 0, lane.len - 0.001)
  o.speed = Math.min(o.speed, 1.5)
}
function stopAtObstacle(p, v) {
  if (Math.abs(v) >= 5) choque(p.car, Math.abs(v))
  p.pushing = false
  return (p.car.speed = p.speed = 0)
}
export function advanceCar(p, v, a, dt) {
  const b = { bus: !!p.bus, id: p.id, a, x: p.x + Math.sin(a) * v * dt, z: p.z + Math.cos(a) * v * dt }
  const depth = wallDepth(b)
  if (depth > 0.002 && depth >= wallDepth(p) - 0.0001) return stopAtObstacle(p, v)
  let moves
  for (const o of vehicles) {
    if (o.driven || Math.abs(o.x - b.x) > 13 || Math.abs(o.z - b.z) > 13) continue
    const d = overlap(b, o)
    if (d <= 0 || d < overlap(p, o) - 0.00001) continue
    moves = clearQueue(p, b, true) || clearQueue(p, b, false)
    if (!moves) return stopAtObstacle(p, v)
    break
  }
  for (const w of walkers) {
    if (w.absent || Math.abs(w.x - b.x) > 8 || Math.abs(w.z - b.z) > 8) continue
    if (w.fall > 0.2) {
      for (let r of [0.56, 1.13, 1.56]) {
        let x = w.x + w.dx * r * w.fall,
          z = w.z + w.dz * r * w.fall
        if (bodyGap(b, x, z) < 0.31 && bodyGap(b, x, z) < bodyGap(p, x, z)) return (p.car.speed = p.speed = 0)
      }
    }
    let d = bodyGap(b, w.x, w.z)
    if (d < (w.radius||.34) && d < bodyGap(p, w.x, w.z)) {
      // Remote bodies are authoritative on their owner's client.
      if (!w.remote) impact(b, w, v)
      if (b.hit) p.impact = 1
      return (p.car.speed = p.speed = 0)
    }
  }
  const travel = v * dt
  if (moves?.size) {
    for (const [o, moved] of moves) displace(o, moved)
    if (!p.pushing && Math.abs(v) > 2.5) {
      if (Math.abs(v) >= 5) choque(p.car, Math.abs(v))
      thump(0.085)
      p.impact = 1
    }
    const limit = (p.bus ? 6 : 4.5) / Math.sqrt(moves.size)
    v = clamp(v, -limit, limit)
  }
  p.pushing = !!moves?.size
  Object.assign(p, b, { speed: v, spin: (p.spin || 0) + travel / (p.bus ? 0.49 : tyre(p.id)) })
  Object.assign(p.car, b, { speed: v, spin: p.spin, steer: p.steer })
}
