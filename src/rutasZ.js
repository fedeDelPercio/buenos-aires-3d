import { hull } from './obstaculosZ.js'

// Most pursuit happens in a straight line. Only spend a path search when an
// actor stops making progress. Quantised cells are shared across the whole pack.
const { round, hypot, abs, max, min } = Math
const pitch = 1
const keyOf = (x, z) => x * 8192 + z
const around = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
]

export class RutasZ {
  constructor(libre, slide, dynamic) {
    this.libre = libre
    this.slide = slide
    this.dynamic = dynamic
    this.cells = new Map()
    this.traffic = new Map()
    this.refresh = 0
    this.waiting = []
    this.nextSearch = 0
  }
  clear(x, z, radius = 0.335) {
    if (!this.libre(x, z, radius - 0.002)) return false
    if (this.dynamic) return this.dynamic(x, z, radius - 0.002)
    if (!this.slide) return true
    const [X, Z] = this.slide(x, z, radius)
    return abs(X - x) + abs(Z - z) < 0.002
  }
  segment(x, z, X, Z, r = 0.12) {
    const n = Math.ceil(hypot(X - x, Z - z) / 0.18)
    for (let i = 1; i < n; i++)
      if (!this.clear(x + (X - x) * i / n, z + (Z - z) * i / n, r)) return false
    return true
  }
  // Walk short segments even for a network correction or a crowd shove.
  // Never accept a projection into another obstacle or through a thin wall.
  move(o, X, Z, r = 0.325) {
    let x = o.x, z = o.z
    const n = max(1, Math.ceil(hypot(X - x, Z - z) / 0.18))
    const dx = (X - x) / n, dz = (Z - z) / n
    for (let i = 0; i < n; i++) {
      const u = x + dx, v = z + dz
      if (this.clear(u, v, r)) {
        x = u
        z = v
        continue
      }
      const [a, b] = this.slide ? this.slide(u, v, r) : [x, z]
      if (this.clear(a, b, r) && this.validPush(x, z, a, b, r)) {
        // A single projection can already have cleared the full overlap.
        if ((a - X) * dx + (b - Z) * dz >= 0) return [a, b]
        x = a
        z = b
      } else if (dx && this.clear(u, z, r)) x = u
      else if (dz && this.clear(x, v, r)) z = v
      else break
    }
    return [x, z]
  }
  validPush(x, z, a, b, r) {
    const d = hypot(x - a, z - b)
    if (d < 0.22) return true
    // Only a moving vehicle already overlapping the actor may displace it.
    if (!this.dynamic || this.dynamic(x, z, r)) return false
    const steps = Math.ceil(d / 0.18)
    for (let i = 1; i < steps; i++)
      if (!this.libre(x + (a - x) * i / steps, z + (b - z) * i / steps, 0.14)) return false
    return true
  }
  free(x, z, origin) {
    // Sample half-cells too, otherwise a one-cell step can cross a thin wall.
    const key = keyOf(x * 2, z * 2)
    let open = this.cells.get(key)
    if (open === undefined) {
      open = !!this.libre(x * pitch, z * pitch)
      if (this.cells.size > 18000) this.cells.clear()
      this.cells.set(key, open)
    }
    if (!open || !this.slide || abs(origin.x - x * pitch) > 24 || abs(origin.z - z * pitch) > 24) return open
    // Nearby parked and moving vehicles are present in the slide solver,
    // not in the map. Share these probes briefly, never in the static cache.
    if (!this.traffic.has(key))
      this.traffic.set(key, this.dynamic ? this.dynamic(x * pitch, z * pitch, 0.335) : this.clear(x * pitch, z * pitch))
    return this.traffic.get(key)
  }
  // Tangent steering handles moving traffic. The local search handles concave
  // façades, cul-de-sacs, plaza walls and the longer way round a street corner.
  search(o, goal) {
    const x = round(o.x / pitch),
      z = round(o.z / pitch)
    const tx = round(goal.x / pitch),
      tz = round(goal.z / pitch)
    // A small heap bounds worst-case CPU even when the player is unreachable.
    const heap = []
    const costs = new Map()
    const add = (x, z, g, prev) => {
      const key = keyOf(x, z)
      if (costs.has(key) && g >= costs.get(key)) return
      costs.set(key, g)
      const dx = abs(tx - x),
        dz = abs(tz - z)
      const node = { x, z, g, prev, rank: g + 1.17 * (max(dx, dz) + 0.414 * min(dx, dz)) }
      let j = heap.length
      while (j > 0) {
        const parent = (j - 1) >> 1
        if (heap[parent].rank <= node.rank) break
        heap[j] = heap[parent]
        j = parent
      }
      heap[j] = node
    }
    const pop = () => {
      const top = heap[0],
        last = heap.pop()
      if (!heap.length) return top
      let j = 0
      for (;;) {
        let next = j * 2 + 1
        if (next >= heap.length) break
        if (next + 1 < heap.length && heap[next + 1].rank < heap[next].rank) next++
        if (heap[next].rank >= last.rank) break
        heap[j] = heap[next]
        j = next
      }
      heap[j] = last
      return top
    }
    const start = { x, z }
    // The nearest grid centre can be inside the obstacle we are touching.
    for (let u = x - 1; u <= x + 1; u++)
      for (let v = z - 1; v <= z + 1; v++) {
        if (!this.free(u, v, o)) continue
        const dx = u * pitch - o.x,
          dz = v * pitch - o.z
        if (
          !this.clear(o.x + dx * 0.35, o.z + dz * 0.35, 0.31) ||
          !this.clear(o.x + dx * 0.7, o.z + dz * 0.7, 0.31)
        )
          continue
        add(u, v, hypot(dx, dz) / pitch, start)
      }
    let best = null,
      closest = Infinity
    for (let n = 0; n < 750 && heap.length; n++) {
      const p = pop()
      if (p.g > costs.get(keyOf(p.x, p.z))) continue
      const dist = hypot(p.x * pitch - goal.x, p.z * pitch - goal.z)
      if (dist < closest) {
        closest = dist
        best = p
      }
      const edge = goal.car && dist < goal.car.length + 1.5 && hull(p, goal.car)
      if (edge
        ? edge.gap < 0.97 && this.segment(p.x, p.z, p.x - edge.nx * edge.gap, p.z - edge.nz * edge.gap, 0.08)
        : dist < 1.05 && this.segment(p.x, p.z, goal.x, goal.z)) {
        best = p
        break
      }
      for (const [dx, dz] of around) {
        if (costs.get(keyOf(p.x + dx, p.z + dz)) <= p.g + (dx && dz ? 1.414 : 1)) continue
        if (!this.free(p.x + dx, p.z + dz, o) || !this.free(p.x + dx / 2, p.z + dz / 2, o)) continue
        if (dx && dz && (!this.free(p.x + dx, p.z, o) || !this.free(p.x, p.z + dz, o))) continue
        add(p.x + dx, p.z + dz, p.g + (dx && dz ? 1.414 : 1), p)
      }
    }
    const route = []
    while (best?.prev) {
      route.push({ x: best.x * pitch, z: best.z * pitch })
      best = best.prev
    }
    return route
  }
  steer(o, target, time) {
    if (o.route?.length && !(o.probe > time)) {
      o.probe = time + 0.24
      if (!target.car && hypot(target.x - o.x, target.z - o.z) < 12 &&
          this.segment(o.x, o.z, target.x, target.z, 0.325)) {
        o.route = null
        o.check = 0
        o.request = false
      }
    }
    if (
      o.route &&
      (o.goalId !== (target.uid ?? target.civilId) ||
        abs(target.x - o.goalX) > 4 ||
        abs(target.z - o.goalZ) > 4)
    ) {
      o.route = null
      o.check = 0
    }
    const goal = o.route?.at(-1) || target
    if (!o.check || time > o.check) {
      const d = hypot(goal.x - o.x, goal.z - o.z)
      if (
        o.check &&
        d > 0.36 &&
        !o.rest &&
        o.progress - d < 0.13 &&
        hypot(o.lastX - o.x, o.lastZ - o.z) < max(0.7, o.pace * 0.38)
      )
        o.request = true
      o.progress = d
      o.lastX = o.x
      o.lastZ = o.z
      o.check = time + 0.54
    }
    // A dense pack used to spend the full search budget on the first few
    // actors in the array. Hand the next search to the oldest active request.
    if (o.request && !(o.retry > time)) {
      if (!o.queued) {
        o.queued = true
        this.waiting.push(o)
      }
      o.lastRequest = time
    }
    while (this.waiting.length) {
      const front = this.waiting[0]
      if (!front.dead && front.request && front.lastRequest > time - 0.12) break
      this.waiting.shift().queued = false
    }
    if (this.waiting[0] === o && time >= this.nextSearch) {
      this.waiting.shift().queued = false
      o.request = false
      this.nextSearch = time + 0.055
      if (time >= this.refresh) {
        this.traffic.clear()
        this.refresh = time + 0.14
      }
      o.retry = time + 1.12
      o.goalId = target.uid ?? target.civilId
      o.goalX = target.x
      o.goalZ = target.z
      o.route = this.search(o, target)
      o.check = 0
      if (o.route.length) o.side = 0
      const end = o.route[0] || o
      if (target.uid && hypot(end.x - target.x, end.z - target.z) > 1.5 && !target.car)
        o.detour = { uid: target.uid, until: time + 4 }
    }
    while (o.route?.length) {
      const node = o.route.at(-1)
      if (hypot(node.x - o.x, node.z - o.z) > 0.32) return node
      o.route.pop()
      o.check = 0
    }
    return target
  }
}
