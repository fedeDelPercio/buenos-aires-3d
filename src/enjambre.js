import { dronArte } from './dronArte.js'
import { collide } from './city.js'

const layout = [
  [0, 0, 0],
  [1, 0, 0, 0],
  [0, 1, 0, 1, 0],
  [1, 0, 1, 0, 1, 0],
  [2, 1, 1, 0, 0],
]
const stats = [
  { r: 0.8, max: 52, y: 3.75, reach: 12.6, speed: 4.8, wind: 0.92, power: 6, pace: 9.8, rest: 4.4 },
  { r: 1.08, max: 128, y: 4.76, reach: 16.3, speed: 3.88, wind: 1.11, power: 10, pace: 11.3, rest: 4.65 },
  { r: 1.95, max: 540, y: 6.08, reach: 18.4, speed: 3.57, wind: 1.18, power: 13, pace: 12.65, rest: 2.17 },
]
const { sin, cos, abs, hypot, min, max, exp, atan2 } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const angle = (x) => atan2(sin(x), cos(x))
const mix = (x, y, t) => x + (y - x) * t
const copy = (q) => ({ x: q.x, y: q.y, z: q.z })
const distance = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const valid = (q) => q && Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.z)

// A circle test at the closest point along a whole frame's path keeps an orb
// avoidable even when the frame rate fluctuates.
function contact(from, to, p) {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    dz = to.z - from.z
  const x = p.x - from.x,
    y = p.y - from.y,
    z = p.z - from.z
  const k = clamp((x * dx + y * dy + z * dz) / max(0.00001, dx * dx + dy * dy + dz * dz), 0, 1)
  return hypot(x - dx * k, y - dy * k, z - dz * k) < 0.56
}

function body(id, kind, point) {
  const { max, r } = stats[kind]
  return {
    id,
    kind,
    r,
    hp: max,
    max,
    ...copy(point),
    a: point.a || 0,
    pitch: 0.14,
    roll: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    flash: 0,
    charge: 0,
    rest: 0,
    lock: null,
    phase: id * 2.399963,
    angle: 0,
  }
}
function avoidColumn(q, x, z, r) {
  const dx = q.x - x,
    dz = q.z - z,
    d = hypot(dx, dz)
  if (d < r) {
    const a = atan2(dx, dz)
    q.x = x + sin(a) * r
    q.z = z + cos(a) * r
  }
}
function limits(q, r) {
  // The encounter is above the central plaza, short of both rows of buildings
  // and the Metrobús station canopies. The open city remains walkable.
  q.x = clamp(q.x, -53 + r, 55 - r)
  q.z = clamp(q.z, -159 + r, 133 - r)
  // Use the city's own street-furniture grid for poles, lamps and trees.
  if (abs(q.x) > 11 || abs(q.z) > 58) {
    const [x, z] = collide(q.x, q.z, r * 1.16)
    q.x = x
    q.z = z
  }
  avoidColumn(q, 0, 0, 4.91 + r * 1.24)
  avoidColumn(q, 2.36, 50.03, 0.38 + r * 1.29)
  const low = 2.48 + r * 0.86
  // Gradual climb over the BA letters and buses before leaving the lawn.
  const letters = clamp(min(11 + r - abs(q.x - 3), 7 + r - abs(q.z + 49)) * 0.2, 0, 1)
  const roads = clamp(max(min(abs(q.z) - 59, abs(q.x) - 3), abs(q.x) - 8, 13 - abs(q.z + 1.5)) * 0.25, 0, 1)
  q.y = max(q.y, mix(low, 5.09 + r, letters), mix(low, 3.76 + 0.69 * r, roads))
  return q
}
function drift(o, target, dt, v) {
  const ease = 1 - exp(-dt * 3.15)
  const dx = target.x - o.x,
    dz = target.z - o.z
  const f = min(1.52, v / max(0.01, hypot(dx, dz)))
  o.vx = mix(o.vx, dx * f, ease)
  o.vz = mix(o.vz, dz * f, ease)
  o.vy = mix(o.vy, clamp((target.y - o.y) * 1.86, -2.5, 2.5), ease)
}
export function enjambre({ blocked = () => false, damage = () => {}, event = () => {} } = {}) {
  const targets = [],
    shots = []
  let render = null,
    clock = 0,
    waveNo = 0,
    number = 0,
    next = 0
  const art = () => (render ??= dronArte())
  function clear() {
    render?.clear()
    targets.length = shots.length = 0
    waveNo = clock = next = 0
  }
  function wave(n, center) {
    clear()
    waveNo = clamp(Math.floor(n) || 1, 1, 5)
    let a = Number.isFinite(center?.a) ? center.a : -0.099
    const x = center?.x ?? 9,
      z = center?.z ?? -81
    // From the edge of the encounter, arrive from the plaza rather than
    // spawning a whole formation against the facades behind the player.
    if (abs(x + sin(a) * 21) > 49 || z + cos(a) * 21 < -155) a = atan2(-x, -48 - z)
    const roster = layout[waveNo - 1]
    for (let i = 0; i < roster.length; i++) {
      const kind = roster[i],
        s = stats[kind]
      const side = i % 2 ? -1 : 1
      let theta = a + side * (i === 0 ? 0 : Math.ceil(i * 0.5) * 0.388 + 0.032 * (waveNo - 1))
      const d = s.reach + 3.47 + Math.floor((i + 1) / 2) * 1.57
      let start
      for (let j = 0; j < 12; j++) {
        start = limits({ x: x + sin(theta) * d, y: s.y + 0.73 + 0.47 * (i % 3), z: z + cos(theta) * d }, s.r)
        if (!targets.some((q) => distance(q, start) < (s.r + q.r) * 1.35) || j === 11) break
        theta += side * 0.19
      }
      start.a = atan2(x - start.x, z - start.z)
      const o = body(waveNo * 10 + i + 1, kind, start)
      o.rest = 1.61 + i * 0.96 - 0.11 * waveNo
      o.angle = theta
      targets.push(o)
    }
    art().render(0, targets, shots)
  }
  function destroy(o) {
    render?.destroy(o)
    event('explode', copy(o))
  }
  function hit(id, amount) {
    const i = targets.findIndex((q) => q.id === id)
    if (i < 0 || !Number.isFinite(amount) || amount <= 0) return false
    const t = targets[i]
    t.hp = max(0, t.hp - amount)
    t.flash = 1
    if (t.hp) return false
    targets.splice(i, 1)
    destroy(t)
    if (!targets.length) shots.length = 0
    return true
  }
  function launch(o, goal) {
    if (shots.length >= 9 || blocked(o, goal)) return
    const s = stats[o.kind],
      d = distance(o, goal)
    if (d < 1) return
    const dx = (goal.x - o.x) / d,
      dy = (goal.y - o.y) / d,
      dz = (goal.z - o.z) / d,
      offset = 0.63 * o.r
    number = (number % 65535) + 1
    const pulse = {
      id: number,
      kind: o.kind,
      x: o.x + dx * offset,
      y: o.y + dy * offset,
      z: o.z + dz * offset,
      dx: dx * s.pace,
      dy: dy * s.pace,
      dz: dz * s.pace,
      age: 0,
      from: copy(o),
    }
    shots.push(pulse)
    event('launch', copy(pulse))
  }
  function chase(o, dt, p) {
    const statsNow = stats[o.kind],
      phase = o.phase
    const dx = p.x - o.x,
      dz = p.z - o.z,
      d = hypot(dx, dz)
    const xt = clock * (o.kind === 2 ? 0.53 : 0.73) + phase
    const radius = statsNow.reach + 1.69 * cos(xt * 0.84)
    const yaw = o.angle + (0.17 + 0.024 * waveNo) * sin(xt)
    const desired = {
      x: p.x + sin(yaw) * radius,
      y: statsNow.y + 0.546 * sin(xt * 1.51) + 0.212 * sin(xt * 3.315),
      z: p.z + cos(yaw) * radius,
    }
    for (const q of targets) {
      if (q === o) continue
      const gap = hypot(o.x - q.x, o.z - q.z),
        minR = 1.65 * (o.r + q.r)
      if (gap < minR) {
        const a = atan2(o.x - q.x, o.z - q.z)
        desired.x += sin(a) * 5 * (minR - gap)
        desired.z += cos(a) * 5 * (minR - gap)
      }
    }
    // Move around the base, rather than getting stuck against the same face.
    const obstacle = hypot(o.x, o.z),
      wall = 5.38 + o.r
    if (obstacle < wall + 4 && o.x * desired.x + o.z * desired.z < obstacle * wall) {
      const direction = o.x * desired.z - o.z * desired.x > 0 ? 1 : -1
      const turn = direction * 0.81
      desired.x = o.x * cos(turn) - o.z * sin(turn)
      desired.z = o.x * sin(turn) + o.z * cos(turn)
    }
    limits(desired, o.r)
    drift(o, desired, dt, statsNow.speed * (1 - 0.56 * o.charge))
    const point = limits({ x: o.x + o.vx * dt, y: o.y + o.vy * dt, z: o.z + o.vz * dt }, o.r)
    if (!blocked(o, point)) {
      o.x = point.x
      o.y = point.y
      o.z = point.z
    } else {
      o.y = min(9, o.y + 1.56 * dt)
      o.angle += dt * (o.id % 2 ? 1 : -1) * 0.46
      o.vx = o.vz = 0
    }
    const f = 1 - exp(-dt * 7)
    o.a += angle(atan2(dx, dz) - o.a) * f
    o.pitch = mix(o.pitch, clamp(atan2(o.y - p.y, d), -0.45, 0.73) + 0.046 * sin(xt * 3), f)
    o.roll = mix(o.roll, 0.066 * sin(xt * 2.04) + 0.048 * (o.vx * cos(o.a) - o.vz * sin(o.a)), f)
    o.flash = max(0, o.flash - dt * 5.7)
    o.rest -= dt
    if (o.lock) {
      o.charge = min(1, o.charge + dt / statsNow.wind)
      if (o.charge < 0.53) o.lock = copy(p)
      if (o.charge >= 1) {
        launch(o, o.lock)
        o.charge = 0
        o.rest = statsNow.rest + 0.42 * cos(phase + clock) - 0.13 * waveNo
        o.lock = null
      }
    } else if (o.rest <= 0 && clock > next && d < 36 && d > 2.3) {
      if (!blocked(o, p)) {
        o.lock = copy(p)
        next = clock + max(0.52, 1.13 - 0.11 * waveNo)
      } else o.rest = 0.42
    }
  }
  function tick(dt, p, team = []) {
    if (!valid(p) || !render || !Number.isFinite(dt)) return
    dt = clamp(dt, 0, 0.14)
    clock += dt
    // The round owner simulates a single set of attacks for all players.
    // Keep each drone focused on the same teammate as others leave the wave.
    for (const o of targets) {
      const index = (o.id - 1) % (1 + team.length)
      chase(o, dt, team[index - 1] || p)
    }
    for (let j = shots.length - 1; j >= 0; j--) {
      const b = shots[j],
        to = { x: b.x + b.dx * dt, y: b.y + b.dy * dt, z: b.z + b.dz * dt }
      b.age += dt
      if (to.y < 0.1 || b.age > 4.2 || blocked(b, to)) {
        shots.splice(j, 1)
        continue
      }
      if (contact(b, to, p) || team.some((m) => contact(b, to, m))) {
        shots.splice(j, 1)
        damage(stats[b.kind].power, b.from)
        if (!targets.length) break
        continue
      }
      b.x = to.x
      b.y = to.y
      b.z = to.z
    }
    render.render(dt, targets, shots)
  }
  // Guest rendering has no attack authority. Only the host advances encounters.
  function sync(peers = [], dt, p, pulses = []) {
    if (!Number.isFinite(dt) || !valid(p)) return
    if (!Array.isArray(peers) || !Array.isArray(pulses)) return
    dt = clamp(dt, 0, 0.15)
    if (!render && !peers?.length && !pulses?.length) return
    const f = 1 - exp(-min(dt, 0.15) * 17)
    for (let j = targets.length - 1; j >= 0; j--) {
      const t = targets[j]
      if (!peers?.some((q) => q?.id === t.id && q.hp > 0)) {
        targets.splice(j, 1)
        destroy(t)
      }
    }
    for (const q of (peers || []).slice(0, 6)) {
      if (!valid(q) || !Number.isInteger(q.kind) || !stats[q.kind] || !Number.isInteger(q.id) || !(q.hp > 0))
        continue
      let t = targets.find((v) => v.id === q.id)
      if (!t) {
        t = body(q.id, q.kind, q)
        targets.push(t)
      }
      const d = distance(t, q)
      const k = d > 7 ? 1 : f
      t.x = mix(t.x, q.x, k)
      t.y = mix(t.y, q.y, k)
      t.z = mix(t.z, q.z, k)
      t.a += angle((Number.isFinite(q.a) ? q.a : atan2(p.x - t.x, p.z - t.z)) - t.a) * k
      t.charge = clamp(q.charge || 0, 0, 1)
      t.flash = q.hp < t.hp ? 1 : max(0, t.flash - dt * 5.7)
      t.hp = q.hp
      t.roll = 0.079 * sin(t.phase + clock)
    }
    const old = shots.splice(0)
    for (const raw of (pulses || []).slice(0, 9)) {
      const b = Array.isArray(raw) ? { id: raw[0], x: raw[1], y: raw[2], z: raw[3], kind: raw[4] } : raw
      if (!valid(b) || !Number.isInteger(b.kind) || !stats[b.kind]) continue
      const v = old.find((c) => c.id === b.id) || b
      const d = distance(v, b) || 1,
        k = stats[b.kind].pace / d
      if (v === b) event('launch', copy(b))
      shots.push({
        id: b.id,
        kind: b.kind,
        x: mix(v.x, b.x, f),
        y: mix(v.y, b.y, f),
        z: mix(v.z, b.z, f),
        dx: (b.x - v.x) * k,
        dy: (b.y - v.y) * k,
        dz: (b.z - v.z) * k,
      })
    }
    clock += dt
    art().render(dt, targets, shots)
  }
  return {
    wave,
    tick,
    hit,
    clear,
    sync,
    get targets() {
      return targets
    },
    get shots() {
      return shots
    },
    get remaining() {
      return targets.length
    },
  }
}
