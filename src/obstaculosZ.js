import { halfWidth, lengthOf } from './dimensiones.js'

const { abs, cos, sin, hypot, floor } = Math
// Vehicle axes follow mount() in the traffic simulation. All dimensions are
// half extents, so short hatchbacks and long saloons make different contacts.
export function hull(o, car) {
  const c = cos(car.a),
    s = sin(car.a)
  const x = o.x - car.x,
    z = o.z - car.z
  const u = x * c - z * s,
    v = x * s + z * c
  const a = abs(u) - car.width,
    b = abs(v) - car.length
  let nx = 0,
    nz = 0,
    gap
  if (a > 0 && b > 0) {
    gap = hypot(a, b)
    nx = (u < 0 ? -a : a) / gap
    nz = (v < 0 ? -b : b) / gap
  } else if (a > b) {
    gap = a
    nx = u < 0 ? -1 : 1
  } else {
    gap = b
    nz = v < 0 ? -1 : 1
  }
  return { gap, u, v, nx: nx * c + nz * s, nz: nz * c - nx * s }
}

// Rebuild only the mobile layer each frame. Constant-time queries keep a queue of
// buses cheap during path searches, even with a horde on either side of town.
const cell = (v) => floor(v / 10)
const key = (i, j) => i * 8192 + j
const empty = []
export class ObstaculosZ {
  constructor(collide) {
    this.collide = collide
    this.cells = new Map()
    this.pool = []
    this.shapes = []
    this.occupied = new Set()
  }
  update(vehicles, players = [], actors = []) {
    // Keep all possible spawns, routes and stragglers. Don't index traffic
    // on the other map or dozens of blocks away from the active horde.
    let x0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      z1 = -Infinity
    for (const points of [players, actors])
      for (const o of points) {
        if (o.x < x0) x0 = o.x
        if (o.z < z0) z0 = o.z
        if (o.x > x1) x1 = o.x
        if (o.z > z1) z1 = o.z
      }
    const bounded = Number.isFinite(x0)
    let n = 0
    for (const list of this.cells.values()) {
      list.length = 0
      this.pool.push(list)
    }
    this.cells.clear()
    this.occupied.clear()
    for (const { car } of players) {
      if (!car || this.occupied.has(car.netId)) continue
      this.occupied.add(car.netId)
      this.add(car)
    }
    for (const v of vehicles) {
      if (bounded && (v.x < x0 - 94 || v.x > x1 + 94 || v.z < z0 - 94 || v.z > z1 + 94)) continue
      if (this.occupied.has(v.netId)) continue
      const shape = (this.shapes[n] ??= {})
      n++
      shape.x = v.x
      shape.z = v.z
      shape.a = v.a
      shape.width = halfWidth(v)
      shape.length = lengthOf(v)
      this.add(shape)
    }
  }
  add(car) {
    const c = abs(cos(car.a)),
      s = abs(sin(car.a))
    const x = c * car.width + s * car.length + 0.5
    const z = s * car.width + c * car.length + 0.5
    for (let i = cell(car.x - x); i <= cell(car.x + x); i++)
      for (let j = cell(car.z - z); j <= cell(car.z + z); j++) {
        const id = key(i, j)
        if (!this.cells.has(id)) this.cells.set(id, this.pool.pop() || [])
        this.cells.get(id).push(car)
      }
  }
  clear = (x, z, r) => {
    for (const car of this.cells.get(key(cell(x), cell(z))) || empty) {
      if (abs(x - car.x) > car.length + 1 || abs(z - car.z) > car.length + 1) continue
      if (hull({ x, z }, car).gap < r) return false
    }
    return true
  }
  slide = (x, z, r) => {
    // A car can push an actor against a wall or a second car. Recheck both
    // after contact. RutasZ validates the result before accepting the movement.
    for (let i = 0; i < 4; i++) {
      const X = x,
        Z = z
      for (const car of this.cells.get(key(cell(x), cell(z))) || empty) {
        const h = hull({ x, z }, car)
        if (h.gap >= r) continue
        x += (r - h.gap + 0.0001) * h.nx
        z += (r - h.gap + 0.0001) * h.nz
      }
      ;[x, z] = this.collide(x, z, r)
      if (abs(x - X) + abs(z - Z) < 0.0001) break
    }
    return [x, z]
  }
}
