import { RutasZ } from './rutasZ.js'
import { hull } from './obstaculosZ.js'
import { alturaLanus } from './lanusPlano.js'

// Pure gameplay model. Only the host advances this clock and assigns bites.
export const niveles = [
  // name, first wave, growth, pace, runner share, body hits, time between bites
  ['Fácil', 7, 2, 1.16, 0.04, 12, 2.15],
  ['Normal', 10, 3, 1.62, 0.16, 16, 1.92],
  ['Difícil', 14, 4, 2.06, 0.26, 20, 1.7],
  ['Pesadilla', 19, 6, 2.76, 0.39, 26, 1.48],
  ['Imposible', 26, 8, 3.97, 0.57, 34, 1.25],
].map(([name, base, step, pace, runners, hp, grace]) => ({ name, base, step, pace, runners, hp, grace }))
const { min, max, cos, sin, abs, hypot, atan2, PI } = Math
const bound = (v, lo, hi) => max(lo, min(hi, v))
export const plan = (level, wave, players = 1) => {
  const d = niveles[level - 1]
  return Math.round((d.base + d.step * (wave - 1)) * (1 + min(0.65, 0.21 * (players - 1))))
}
export const inside = (x, z) => Number.isFinite(x) && Number.isFinite(z)
const garden = (x, z) => z >= -97 && z <= -52 && abs(x - 2) < 19
const free = (x, z) => [x, z]
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const chase = (a, b, t) => a + atan2(sin(b - a), cos(b - a)) * t
const impactSpeed = 3.8
export const TRAPITO = 3
export const escalaTrapito = 1.2

// Reserve a slot early in each wave without replacing the opening civilian
// encounter. Later waves and larger teams face more than one attendant.
function trapitoSlot(n, wave, level) {
  return n >= 3 && (n - 3) % (15 - level - Math.floor(wave / 2)) === 0
}

// A short wind-up precedes each charge. Recover between runs so that a
// player who sidesteps has time to get clear. Only the host advances it.
function rush(o, d, time) {
  if (o.rest || o.route?.length || d < 1.5 || d > 11) return 1
  if (o.chargeAt == null || time - o.chargeAt >= 3.85) o.chargeAt = time
  const elapsed = time - o.chargeAt
  return elapsed < 0.25 ? 0.28 : elapsed < 1.52 ? 1.66 : 1
}

// Remote drivers can move several metres between snapshots. Sweep their last
// short segment so that a fast pass can't tunnel between two simulation steps.
function swept(o, car, old) {
  if (!old) return false
  const dx = old.x - car.x,
    dz = old.z - car.z,
    d2 = dx * dx + dz * dz
  if (d2 < 0.25 || d2 > 144) return false
  const t = bound(((o.x - car.x) * dx + (o.z - car.z) * dz) / d2, 0, 1)
  return hull(o, { ...car, x: car.x + t * dx, z: car.z + t * dz }).gap < 0.265
}

// Finite hit volumes follow the head through the lunge. Resolve the nearest
// surface first, then compare against the world and pedestrians in pulso.js.
function ellipsoid(from, ray, x, y, z, w, h) {
  x -= from.x
  y -= from.y
  z -= from.z
  const k = (w / h) ** 2,
    a = 1 + (k - 1) * ray.y * ray.y
  const b = x * ray.x + y * ray.y * k + z * ray.z
  const disc = b * b - a * (x * x + y * y * k + z * z - w * w)
  return disc < 0 || b <= 0 ? Infinity : max(0.04, (b - Math.sqrt(disc)) / a)
}
export function intersectZ(from, ray, list, far) {
  let target = null,
    head = false
  for (const o of list) {
    if (o.dead || abs(o.x - from.x) > far + 1 || abs(o.z - from.z) > far + 1) continue
    const lunge = sin(PI * o.bite ** 1.35) ** 2
    const scale = o.kind === TRAPITO ? escalaTrapito : 1
    const floor = alturaLanus(o.x, o.z)
    const reach = (0.1 + 0.3 * lunge) * scale
    const top = ellipsoid(
      from,
      ray,
      o.x + sin(o.a) * reach,
      floor + (1.62 - 0.13 * lunge) * scale,
      o.z + cos(o.a) * reach,
      0.176 * scale,
      0.198 * scale,
    )
    const body = min(
      ellipsoid(from, ray, o.x, floor + 1.107 * scale, o.z, (o.kind >= 2 ? 0.339 : 0.292) * scale, 0.367 * scale),
      ellipsoid(from, ray, o.x, floor + 0.49 * scale, o.z, 0.229 * scale, 0.51 * scale),
    )
    const d = min(top, body)
    if (d < far) {
      target = o
      head = top <= body
      far = d
    }
  }
  return { target, head, dist: far }
}
export const rescueSeconds = 2
export function withinReach(a, b, libre) {
  if (a.car || b.car || hypot(a.x - b.x, a.z - b.z) > 2.6) return false
  for (let i = 1; i <= 3; i++)
    if (!libre(a.x + ((b.x - a.x) * i) / 4, a.z + ((b.z - a.z) * i) / 4, 0.06)) return false
  return true
}
export class Horda {
  constructor(level, { slide = free, libre = inside, dynamic, carHit = () => {}, rng = Math.random } = {}) {
    this.level = level
    this.d = niveles[level - 1]
    this.slide = slide
    this.libre = libre
    this.routes = new RutasZ(libre, slide, dynamic)
    this.carHit = carHit
    this.cars = new Map()
    this.assault = new Map()
    this.lastCars = new Map()
    this.rejoin = 0
    this.random = rng
    this.team = new Map()
    this.incoming = []
    this.retryAt = 0
    this.aid = []
    this.list = []
    this.wave = 1
    this.stage = 'count'
    this.timer = 4
    this.time = 0
    this.kills = this.heads = this.serial = this.reserve = this.delta = 0
    this.total = plan(level, 1)
    this.pending = new Map()
  }
  get remaining() {
    return this.reserve + this.list.reduce((n, o) => n + (!o.dead ? 1 : 0), 0)
  }
  roster(players, dt) {
    this.alive = []
    this.cars.clear()
    for (const player of players) {
      const { uid, x, z, car } = player
      if (!this.team.has(uid)) this.team.set(uid, { uid, bites: 0, safe: 0, away: 0, waveKills: 0 })
      const a = this.team.get(uid)
      a.x = car?.x ?? x
      a.z = car?.z ?? z
      a.a = player.a ?? car?.a ?? 0
      if (a.car && !car) a.safe = max(a.safe, 1.5)
      a.car = car
      a.safe = max(0, a.safe - dt)
      if (a.bites < 3) {
        this.alive.push(a)
        if (car) this.cars.set(car.netId, car)
      }
    }
  }
  // Only the host times uninterrupted, on-foot assistance. Multiple helpers
  // can't stack their timers or give the same teammate two lives.
  rescue(players, dt) {
    const active = []
    for (const { uid, rescue } of players) {
      if (!rescue || !players.some((q) => q.uid === rescue)) continue
      const a = this.team.get(uid),
        b = this.team.get(rescue)
      if (a.bites >= 3 || b.bites !== 3 || !withinReach(a, b, this.libre)) continue
      const prev = this.aid.find((r) => r.uid === uid && r.target === rescue)
      const elapsed = (prev?.elapsed || 0) + dt
      if (elapsed >= rescueSeconds - 1e-6) {
        b.bites = 2
        b.safe = 3
        this.alive.push(b)
      } else active.push({ uid, target: rescue, elapsed })
    }
    this.aid = active.filter((r) => this.team.get(r.target).bites === 3)
  }
  unseen(x, z, trapped = false) {
    for (const p of this.alive) {
      const dx = x - p.x,
        dz = z - p.z,
        d = hypot(dx, dz)
      // Beyond the distance where the crowd shader has fully faded into haze.
      if (d > 225) continue
      // Nearby actors can only leave a dead end if a solid building actually
      // hides them. Looking the other way alone is not enough at this range.
      if (d < 15 && (!trapped || d < 7)) return false
      // Include the chase camera's extra offset behind the vehicle.
      const view = dx * sin(p.a) + dz * cos(p.a)
      if (d >= 15 && view < d * 0.25 - (p.car ? 6 : 0)) continue
      // A bollard or lamp post isn't enough to hide the entire model.
      let hidden = false,
        blocked = false
      for (let i = 2.2; i < d - 1; i += 2.2) {
        const wall = !this.libre(p.x + (dx * i) / d, p.z + (dz * i) / d)
        if (wall && blocked) {
          hidden = true
          break
        }
        blocked = wall
      }
      if (!hidden) return false
    }
    return true
  }
  placement(center, n, returning = false) {
    const rnd = this.random
    const intro = !returning && this.wave === 1 && garden(center.x, center.z) && !center.car
    const driving = abs(center.car?.speed || 0) > impactSpeed
    let best = 0,
      point = null
    for (let i = 0; i < 42; i++) {
      const front = intro && n < (this.level <= 2 ? this.total - 1 : this.total * 0.65)
      const group = this.incoming.at(-1) || this.list.at(-1)
      const together =
        !returning &&
        group &&
        n > 1 &&
        n % 5 !== 1 &&
        i < 9 &&
        !group.dead &&
        distance(group, center) > 11 &&
        distance(group, center) < 35
      const angle = (rnd() + i * 0.618) % 1
      const a = front
        ? (angle - 0.5) * 1.33 - 0.09
        : driving && i < 14
          ? center.car.a + (center.car.speed < 0 ? PI : 0) + (angle - 0.5) * 1.62
          : 2 * PI * angle
      const dist = returning ? (driving ? 31 : 20) + rnd() * 12 : (this.wave === 1 ? 13.5 : 11) + rnd() * 12
      let z = together ? group.z + (rnd() - 0.5) * 5.3 : center.z + cos(a) * dist
      let x = together ? group.x + (rnd() - 0.5) * 5.3 : center.x + sin(a) * dist
      if (intro) {
        z = bound(z, -92, -25)
        const w = 18 - max(0, -65 - z) * 0.34
        x = bound(x, 2 - w, 2 + w)
      }
      if (abs(z + 49) < 1.5 && x > -3 && x < 9) continue
      if (!this.libre(x, z)) continue
      const [X, Z] = this.slide(x, z, 0.38)
      if (hypot(X - x, Z - z) > 0.9 || !this.routes.clear(X, Z)) continue
      if (returning && !this.unseen(X, Z)) continue
      let room = 31
      for (const p of this.alive) room = min(room, hypot(X - p.x, Z - p.z))
      for (const b of this.list) room = min(room, 8 * hypot(X - b.x, Z - b.z))
      for (const b of this.incoming) room = min(room, 8 * hypot(X - b.x, Z - b.z))
      if (room > best) {
        best = room
        point = [X, Z]
      }
      if (room > 10.2) break
    }
    return best > 5 ? point : null
  }
  // Reserve real, navigable positions ahead of time. Both the map and the
  // next wave consume this same queue, including reinforcements mid-wave.
  reservePoint(n, civilians) {
    let center = this.alive[n % this.alive.length]
    let x, z, prey = null
    if (n === 0 && this.wave === 1 && garden(center.x, center.z) && !center.car) {
      // Choose an actual pedestrian in front of the plaza entrance.
      let best = Infinity
      for (const c of civilians) {
        if (c.z < -74 || c.z > -55 || c.x < -8 || c.x > 16) continue
        const rank = hypot(c.x - 6, c.z + 64)
        if (rank < best) {
          best = rank
          prey = c
        }
      }
    }
    if (prey) {
      x = prey.x + (sin(prey.a) < 0 ? -1.12 : 1.12)
      z = prey.z + 0.69
    } else {
      let location = this.placement(center, n)
      // A single player in an inaccessible courtyard should not stall the
      // entire group's wave. Try a teammate's street before deferring the spawn.
      for (let i = 1; !location && i < this.alive.length; i++) {
        center = this.alive[(n + i) % this.alive.length]
        location = this.placement(center, n)
      }
      if (!location) return null
      ;[x, z] = location
    }
    ;[x, z] = this.slide(x, z, 0.38)
    if (!this.routes.clear(x, z)) return null
    return { x, z, prey: prey?.civilId }
  }
  preview(civilians) {
    const count = this.stage === 'count'
    const remaining = count ? this.total : this.reserve
    if (!remaining) return
    const first = min(this.total, 8 + this.level * 3)
    const interval = 0.45 - 0.055 * this.level
    const ahead = min(remaining, (count ? first : 0) + max(1, Math.ceil((1.6 - (count ? this.timer : this.delta)) / interval)))
    if (this.incoming.length > remaining) this.incoming.length = remaining
    if (this.time < this.retryAt) return
    const start = this.total - remaining
    // Fast travel, a moving car or a player standing on a marker can invalidate it.
    for (let i = 0; i < ahead; i++) {
      const o = this.incoming[i]
      if (o) {
        const d = min(...this.alive.map(a => distance(a, o)))
        if (d >= 4 && d < 52 && (this.cars.size === 0 || !this.alive.some(a => a.car && hull(o,a.car).gap < 0.6))) continue
        this.incoming.length = i
      }
      const point = this.reservePoint(start+i, civilians)
      if (!point) {
        this.retryAt = this.time + 0.12
        break
      }
      this.incoming.push(point)
    }
  }
  spawn(civilians) {
    const next = this.incoming.shift()
    if (!next || !this.routes.clear(next.x, next.z, 0.325)) {
      this.delta = 0.12
      return
    }
    const n = this.total - this.reserve--
    const center = this.alive[n % this.alive.length]
    const prey = next.prey ? civilians.find(c => c.civilId === next.prey && !c.down && !c.absent) : null
    const [x,z] = this.slide(next.x, next.z, 0.38)
    const rnd = this.random
    const d = this.d
    const kind = trapitoSlot(n, this.wave, this.level)
      ? TRAPITO
      : n === 0
        ? 0
        : rnd() < d.runners + 0.025 * (this.wave - 1)
          ? 1
          : rnd() < 0.19
            ? 2
            : 0
    const pace = d.pace * (1 + (this.wave - 1) * 0.069) * (0.91 + 0.18 * rnd()) * [1, 1.61, 0.84, 1.24][kind]
    const hp = kind === TRAPITO ? 2 * d.hp : d.hp + (kind === 2 ? 6 : 0)
    this.list.push({
      id: ++this.serial,
      x,
      z,
      a: atan2((prey || center).x - x, (prey || center).z - z),
      speed: 0,
      kind,
      hp,
      max: hp,
      pace,
      bite: 0,
      victim: 0,
      dead: 0,
      hurt: 0,
      rest: 0,
      prey: prey?.civilId,
      carId: null,
      bodyTarget: kind !== TRAPITO && n % 5 === 0,
      turn: rnd() < 0.5 ? -1 : 1,
      stuck: 0,
      side: 0,
    })
  }
  damage(id, count, head, uid) {
    if (this.stage !== 'fight') return false
    const o = this.list.find((q) => q.id === id)
    if (!o || o.dead) return false
    o.hp = head ? 0 : max(0, o.hp - count)
    o.hurt = 1
    if (o.hp > 0) return false
    o.dead = 0.001
    o.speed = 0
    o.bite = o.victim = 0
    this.kills++
    const player = this.team.get(uid)
    if (player) player.waveKills++
    if (head) this.heads++
    return true
  }
  // Cumulative hit reports tolerate duplicate, lost and reordered frames.
  receive(uid, rows) {
    if (this.team.get(uid)?.bites >= 3) return
    for (const [id, total, head] of rows) {
      const key = uid + '_' + id
      const n = this.pending.get(key) || 0
      if (total <= n || !this.list.some((o) => o.id === id && !o.dead)) continue
      this.pending.set(key, total)
      this.damage(id, total - n, head, uid)
    }
  }
  // Push a slow overlap clear of the paint. At speed, only the leading half
  // of the vehicle can run someone down. A retreating bumper doesn't count.
  contact(o) {
    for (const car of this.cars.values()) {
      const old = this.lastCars.get(car.netId)
      const gap = hull(o, car)
      const speed = car.speed || 0
      if (
        car.hp > 0 &&
        abs(speed) >= impactSpeed &&
        ((gap.gap <= 0.29 && gap.v * Math.sign(speed) > -0.1) ||
          (swept(o, car, old) && hull(o, { ...car, x: old.x, z: old.z }).v * Math.sign(speed) > -0.1))
      ) {
        if (this.damage(o.id, o.hp, false, car.driver)) {
          o.a = car.a + (speed < 0 ? PI : 0)
          o.runOver = true
          this.carHit(car, o.kind >= 2 ? 2 : 1, 'crush', o)
        }
        return true
      }
      if (gap.gap < 0.32) {
        ;[o.x, o.z] = this.routes.move(o, o.x + (0.325 - gap.gap) * gap.nx, o.z + (0.325 - gap.gap) * gap.nz)
      }
    }
    return false
  }
  // Repulsion accelerates a dense crowd enough to push a front-row zombie
  // through its target. Respect the same footprint as the player controller.
  separate(x, z, o) {
    for (const car of this.cars.values()) {
      if (abs(x - car.x) > car.length + 1 || abs(z - car.z) > car.length + 1) continue
      const h = hull({ x, z }, car)
      if (h.gap < 0.32) {
        x += (0.32 - h.gap) * h.nx
        z += (0.32 - h.gap) * h.nz
      }
    }
    for (const p of this.alive) {
      if (p.car || abs(x - p.x) > 0.66 || abs(z - p.z) > 0.66) continue
      const d = hypot(x - p.x, z - p.z)
      if (d >= 0.66) continue
      const a = d < 0.001 ? o.a + PI : atan2(x - p.x, z - p.z)
      x = p.x + 0.66 * sin(a)
      z = p.z + 0.66 * cos(a)
    }
    return this.routes.move(o, x, z)
  }
  reachable(o, target, contact) {
    if (!contact) return this.routes.segment(o.x, o.z, target.x, target.z)
    // Stop at the nearest panel, never trace through the vehicle's centre.
    const d = max(0, contact.gap - 0.08)
    return this.routes.segment(o.x, o.z, o.x - contact.nx * d, o.z - contact.nz * d)
  }
  canBite(o, player) {
    if (!player.car) return distance(o, player) < 1.47 && this.reachable(o, player)
    if (!player.car.roof || player.car.hp > 0) return false
    const contact = hull(o, player.car)
    return contact.gap < 1.04 && this.reachable(o, player, contact)
  }
  strike(o, dt) {
    const before = o.bite
    const vehicle = o.carId != null
    const car = vehicle && this.cars.get(o.carId)
    const contact = car && hull(o, car)
    if (vehicle && (!car || car.hp <= 0 || contact.gap > 1.04 || abs(car.speed) >= impactSpeed ||
        !this.reachable(o, car, contact))) {
      o.bite = 0
      o.carId = null
      o.rest = 0.2
      return
    }
    if (vehicle) o.a = chase(o.a, atan2(-contact.nx, -contact.nz), min(1, dt * 10))
    const duration = o.victim ? 1.75 : vehicle ? 1.45 - this.level * 0.09 : 1.12 - this.level * 0.087
    o.bite = min(1, o.bite + dt / duration)
    if (before < 0.6 && o.bite >= 0.6) {
      if (vehicle) {
        const count = this.assault.get(car.netId) || 1
        const amount =
          (1.7 + 0.42 * this.level + (o.kind === 2 ? 1.25 : 0)) * min(1.65, 1 + 0.125 * (count - 1))
        this.carHit(car, Math.round(amount * (o.kind === TRAPITO ? 2.5 : 1)), 'attack', o)
      } else if (!o.victim) {
        const player = this.alive.find((v) => v.uid === o.attacking)
        if (player && player.bites < 3 && !player.safe && this.canBite(o, player)) {
          player.bites++
          player.safe = this.d.grace
          player.from = o
        }
      }
    }
    if (o.bite >= 1) {
      o.rest = o.victim ? 0.42 : 0.53
      o.bite = o.victim = 0
      o.carId = null
      o.prey = null
      o.bodyTarget = false
    }
  }
  // Keep the same enemy, health and identifier when a car has left the
  // encounter behind. Neither end of a relocation may be visible to a player.
  catchUp(o, target, nearest) {
    // A small oscillation behind a parked vehicle is motion, but not progress.
    if (nearest < 7) {
      o.anchor = null
      return false
    }
    if (!o.anchor || hypot(o.anchor.x - o.x, o.anchor.z - o.z) > 2.2) {
      o.anchor = { x: o.x, z: o.z, since: this.time }
    }
    if (nearest < 47 && this.time - o.anchor.since < 5.5) return false
    if (this.time < this.rejoin || (o.again || 0) > this.time) return false
    o.again = this.time + 0.46
    if (!this.unseen(o.x, o.z, true)) return false
    this.rejoin = this.time + 0.09
    const p = this.placement(target, 0, true)
    if (!p) return false
    o.x = p[0]
    o.z = p[1]
    o.a = atan2(target.x - o.x, target.z - o.z)
    o.speed = o.side = o.stuck = o.check = 0
    o.anchor = null
    o.route = o.prey = null
    o.stride = o.detour = null
    o.request = false
    // Allow the rest of the pack to rejoin before this one retries at speed.
    o.again = this.time + max(0.65, this.list.length * 0.12)
    return true
  }
  advance(dt, players, civilians = []) {
    if (this.stage === 'lost' || this.stage === 'won') return
    this.time += dt
    this.roster(players, dt)
    if (!this.alive.length) {
      this.stage = 'lost'
      return
    }
    if (this.aid.length || players.some((q) => q.rescue)) this.rescue(players, dt)
    this.list = this.list.filter((o) => !o.dead || (o.dead += dt) < 2.4)
    if (this.stage === 'count') {
      this.total = plan(this.level, this.wave, this.alive.length)
      this.preview(civilians)
      this.timer = max(0, this.timer - dt)
      if (this.timer > 0) return
      this.stage = 'fight'
      this.reserve = this.total
      this.delta = 0
    }
    this.preview(civilians)
    this.delta -= dt
    while (this.reserve && this.list.length < 46 && this.delta <= 0) {
      this.spawn(civilians)
      if (this.total - this.reserve >= min(this.total, 8 + this.level * 3))
        this.delta += 0.45 - 0.055 * this.level
    }
    const held = new Set(this.list.map((q) => q.victim).filter(Boolean))
    this.assault.clear()
    for (const o of this.list)
      if (o.carId != null && o.bite && !o.dead)
        this.assault.set(o.carId, (this.assault.get(o.carId) || 0) + 1)
    for (const o of this.list) {
      if (o.dead) continue
      o.hurt = max(0, o.hurt - 4.4 * dt)
      o.rest = max(0, o.rest - dt)
      if (this.cars.size && this.contact(o)) continue
      if (o.bite) {
        ;[o.x, o.z] = this.separate(o.x, o.z, o)
        this.strike(o, dt)
        continue
      }
      let target = null,
        nearest = Infinity
      for (const a of this.alive) {
        if (this.alive.length > 1 && o.detour?.uid === a.uid && o.detour.until > this.time) continue
        const d =
          (a.car ? hull(o, a.car).gap : distance(a, o)) + (a.safe > 0 && this.alive.length > 1 ? 3.7 : 0)
        if (d < nearest) {
          nearest = d
          target = a
        }
      }
      if (this.catchUp(o, target, nearest)) continue
      let prey
      if (o.bodyTarget && nearest > (target.car ? 10 : 3.3)) {
        let best = min(10, nearest * 0.83)
        for (const c of civilians) {
          if (held.has(c.civilId) || c.down || c.absent || !inside(c.x, c.z)) continue
          const d = distance(o, c)
          if (d < best) {
            prey = c
            best = d
          }
          if (o.prey === c.civilId && d < 3.4) {
            prey = c
            break
          }
        }
      }
      // A fleeing pedestrian can be faster than the whole first wave. Give
      // up after one short chase, even if successive passers-by take its place.
      if (prey) {
        o.chaseUntil ??= this.time + 3.5
        if (this.time < o.chaseUntil) target = prey
        else {
          prey = null
          o.prey = null
          o.bodyTarget = false
        }
      }
      const car = target.car
      const contact = car && hull(o, car)
      const d = (car ? contact.gap : distance(target, o)) || 0.01
      const facing = car ? atan2(-contact.nx, -contact.nz) : atan2(target.x - o.x, target.z - o.z)
      const brokenRoof = car?.roof && car.hp <= 0
      const near = car
        ? d < 0.67 && abs(car.speed) < impactSpeed && (car.hp > 0 || (brokenRoof && target.safe <= 0.15))
        : d < (prey ? 0.89 : o.kind === TRAPITO ? 1.22 : 1.07) && (prey || target.safe <= 0.15)
      const blocked = d < 1.45 && !this.reachable(o, target, contact)
      if (near && !blocked && !o.rest) {
        ;[o.x, o.z] = this.separate(o.x, o.z, o)
        o.bite = 0.001
        o.speed = 0
        o.a = facing
        o.route = null
        o.stride = null
        o.request = false
        o.side = 0
        if (prey) {
          o.victim = prey.civilId
          held.add(o.victim)
        } else if (car && !brokenRoof) o.carId = car.netId
        else o.attacking = target.uid
        continue
      }
      const node = d > (car ? 0.68 : 1.06) || blocked ? this.routes.steer(o, target, this.time) : target
      let dx = node.x - o.x,
        dz = node.z - o.z
      if (car && !blocked && d < 2.6 && node === target) {
        // Crowd along the sides instead of converging on the centre of the roof.
        dx = -contact.nx
        dz = -contact.nz
      }
      // Go around the two ends of the BA lettering instead of pushing into it.
      if (node === target && (o.z + 49) * (target.z + 49) < 0) {
        const cross = o.x + (dx * (-49 - o.z)) / dz
        if (cross > -3.1 && cross < 9.1) {
          const left = o.x + target.x < 6
          dx = (left ? -3.65 : 9.65) - o.x
          dz = -49 + Math.sign(o.z + 49) * 1.08 - o.z
          if (abs(dx) < 0.7) dz = -Math.sign(o.z + 49) * 2
        }
      }
      const k = 1 / (hypot(dx, dz) || 1)
      dx *= k
      dz *= k
      let ax = 0,
        az = 0
      for (const b of this.list) {
        if (b === o || b.dead || abs(o.x - b.x) > 1.25 || abs(o.z - b.z) > 1.25) continue
        const sx = o.x - b.x,
          sz = o.z - b.z
        const gap = hypot(sx, sz) || 0.01
        if (gap >= 1.22) continue
        const pressure = (max(0, 0.77 - gap) * 4.4 + 0.18 * (1.22 - gap)) / gap
        ax += sx * pressure
        az += sz * pressure
      }
      const pace = o.kind === TRAPITO ? min(10.5, o.pace * rush(o, d, this.time)) : o.pace
      const desired = blocked || node !== target ? pace : min(pace, max(0, d - (car ? 0.4 : prey ? 0.56 : 0.72)) * 5)
      const speed = desired * (o.rest ? 0.14 : 1)
      if (o.side > 0) {
        o.side -= dt
        ;[dx, dz] = [0.33 * dx + o.turn * dz, 0.33 * dz - o.turn * dx]
      }
      dx = dx * speed + ax * o.pace
      dz = dz * speed + az * o.pace
      const step = dt * min(1, (pace * 1.15) / (hypot(dx, dz) || 1))
      const [x, z] = this.separate(o.x + dx * step, o.z + dz * step, o)
      const moved = hypot(x - o.x, z - o.z)
      o.stuck = moved < dt * speed * 0.14 && (d > 1.06 || blocked) ? o.stuck + dt : 0
      if (o.stuck > 0.24) {
        o.side = 0.46
        o.request = true
        o.stuck = 0
      }
      const look = node === target && !blocked && d < 1.5 ? facing : atan2(dx, dz)
      o.a = chase(o.a, look, min(1, dt * 10))
      o.speed = min(11, pace * 1.12, moved / (dt || 1))
      // Drive the gait from net travel instead of pressure jitter in a
      // packed front row. A short window keeps turns and starts responsive.
      if (!o.stride || this.time - o.stride.time >= 0.18) {
        const prev = o.stride
        const idle = prev && hypot(x - prev.x, z - prev.z) < 0.035
        o.stride = { x, z, time: this.time, idle }
      }
      if (o.stride.idle && hypot(x - o.stride.x, z - o.stride.z) < 0.035) o.speed = 0
      o.x = x
      o.z = z
    }
    this.lastCars.clear()
    for (const car of this.cars.values()) this.lastCars.set(car.netId, { x: car.x, z: car.z })
    if (!this.alive.some((a) => a.bites < 3)) {
      this.stage = 'lost'
      return
    }
    if (!this.remaining) {
      if (this.wave === 5) {
        this.stage = 'won'
        return
      }
      this.stage = 'count'
      this.timer = 5
      this.wave++
      this.incoming.length = 0
      this.retryAt = 0
      for (const member of this.team.values()) member.waveKills = 0
      this.pending.clear()
    }
  }
}
