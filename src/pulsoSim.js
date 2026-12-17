// Game balance for pulse emitters and arcade actions.
const arcade = { spread: 0, focus: 0, zoom: 1, impulse: 0, max: 1, unlimited: true }
export const equipos = [
  {
    name: 'Ráfaga',
    type: 'Automática',
    max: 28,
    delay: 0.106,
    refill: 1.53,
    auto: true,
    count: 1,
    power: 23,
    spread: 0.014,
    focus: 0.0013,
    zoom: 1.55,
    impulse: 0.016,
    color: 0x78b9ff,
    css: '#91caff',
  },
  {
    name: 'Trueno',
    type: 'Dispersión',
    max: 7,
    delay: 0.68,
    refill: 1.96,
    count: 8,
    power: 14,
    spread: 0.087,
    focus: 0.049,
    zoom: 1.36,
    impulse: 0.062,
    color: 0xff983c,
    css: '#ffb059',
  },
  {
    name: 'Prisma',
    type: 'Precisión',
    max: 5,
    delay: 1.06,
    refill: 2.14,
    count: 1,
    power: 142,
    spread: 0.022,
    focus: 0,
    zoom: 4.6,
    impulse: 0.049,
    color: 0x37ffe4,
    css: '#5affdf',
  },
  {
    ...arcade,
    kind: 'punch',
    name: 'Piñas',
    type: 'Puños',
    delay: 0.44,
    contact: 0.36,
    auto: true,
    color: 0xffce76,
    css: '#ffce76',
  },
  {
    ...arcade,
    kind: 'blade',
    name: 'Cuchillo',
    type: 'Cuerpo a cuerpo',
    delay: 0.53,
    contact: 0.42,
    color: 0xc4ced5,
    css: '#c4ced5',
  },
  {
    ...arcade,
    kind: 'orb',
    name: 'Granada',
    type: 'Arrojadiza',
    delay: 0.84,
    contact: 0.4,
    max: 3,
    unlimited: false,
    color: 0xdabc76,
    css: '#dabc76',
  },
]
const unit = (x) => Math.max(0, Math.min(1, x))
const approach = (a, x, s) => a + Math.max(-s, Math.min(s, x - a))
export class Ciclo {
  constructor(event) {
    this.event = event
    this.slot = 0
    this.reset()
  }
  reset() {
    this.resupply()
    this.nextImpact = null
    this.actionStart = -10
    this.regenerate = true
    this.release()
    this.reload = -1
    this.pending = this.slot
    this.aim =
      this.heat =
      this.kick =
      this.flash =
      this.lock =
      this.time =
      this.yaw =
      this.rise =
      this.run =
      this.walk =
        0
    this.lower = 1
    this.lastShot = -10
    this.nextCharge = 0
    this.sequence = 0
  }
  get gun() {
    return equipos[this.slot]
  }
  get left() {
    return this.ammo[this.slot]
  }
  get stock() {
    return this.reserve[this.slot]
  }
  get spread() {
    const e = this.gun
    return (e.spread * (1 - this.aim) + e.focus * this.aim) * (1 + 0.65 * this.walk + 0.72 * this.heat)
  }
  release() {
    this.queue = 0
    this.trigger = this.sight = this.sprinting = false
  }
  triggerDown() {
    if (!this.trigger) this.queue = 0.21
    this.trigger = true
  }
  select(slot) {
    if (!Number.isInteger(slot) || !equipos[slot] || slot === this.pending) return
    this.release()
    this.pending = slot
    this.reload = -1
    this.event('switch')
  }
  resupply() {
    this.ammo = equipos.map((e) => e.max)
    this.reserve = equipos.map((e) => (e.kind ? 0 : e.max * 4))
    this.reload = -1
    this.nextCharge = 0
  }
  get full() {
    return equipos.every((e, i) => this.ammo[i] === e.max && (e.kind || this.reserve[i] === e.max * 4))
  }
  get actionPhase() {
    const elapsed = this.time - this.actionStart
    return this.gun.kind && elapsed < this.gun.delay ? elapsed / this.gun.delay : 0
  }
  replenish() {
    for (let i = 0; i < 3; i++)
      this.reserve[i] = Math.min(equipos[i].max * 4, this.reserve[i] + equipos[i].max * 2)
  }
  charge() {
    if (this.pending !== this.slot || this.reload >= 0 || this.left >= this.gun.max || !this.stock)
      return false
    this.queue = 0
    this.reload = 0
    this.event('open')
    return true
  }
  tick(dt, walking, running) {
    this.time += dt
    const e = this.gun
    if (this.nextImpact && this.time >= this.nextImpact.at) {
      const { slot } = this.nextImpact
      this.nextImpact = null
      if (slot === this.slot) {
        this.sequence++
        this.event('arcade')
      }
    }
    this.kick = unit(this.kick - dt / 0.2)
    this.flash = unit(this.flash - dt / 0.075)
    this.lock = Math.max(-dt, this.lock - dt)
    this.heat = unit(this.heat - dt * 1.08)
    this.rise *= Math.exp(-dt * 10.2)
    this.yaw *= Math.exp(-dt * 14)
    this.walk = approach(this.walk, walking ? 1 : 0, dt * 7)
    const change = this.slot !== this.pending
    this.lower = approach(this.lower, change ? 1 : 0, dt * (change ? 6.2 : 4.1))
    if (change && this.lower >= 1 && !this.nextImpact) {
      this.actionStart = -10
      this.slot = this.pending
      this.event('ready')
      this.lock = Math.max(0, this.lock)
      this.kick = this.flash = this.heat = 0
      return
    }
    if (this.reload >= 0) {
      const from = this.reload
      this.reload += dt / e.refill
      if (from < 0.36 && this.reload >= 0.36) this.event('remove')
      if (from < 0.71 && this.reload >= 0.71) this.event('insert')
      if (from < 0.86 && this.reload >= 0.86) this.event('charge')
      if (this.reload >= 1) {
        const n = Math.min(this.stock, e.max - this.left)
        this.reserve[this.slot] -= n
        this.ammo[this.slot] += n
        this.reload = -1
      }
    }
    if (this.regenerate && !e.kind && !this.stock && !this.left && this.time >= this.nextCharge) {
      this.reserve[this.slot] = e.max
      this.event('energy')
    }
    const focusing = !e.kind && this.sight && this.reload < 0 && !change && this.lower < 0.23
    this.aim = approach(this.aim, focusing ? 1 : 0, dt * (focusing ? (this.slot === 2 ? 4.2 : 5.8) : 8))
    this.run = approach(
      this.run,
      running && !this.trigger && !focusing && this.time - this.lastShot > 0.26 ? 1 : 0,
      dt * 6.6,
    )
    const fire = this.queue > 0 || (e.auto && this.trigger)
    this.queue = Math.max(0, this.queue - dt)
    if (change || this.lower > 0.18 || this.reload >= 0 || this.lock > 0) return
    if (!this.left) {
      if (this.time - this.lastShot > 0.34) this.charge()
      return
    }
    if (!fire) return
    if (!e.unlimited) this.ammo[this.slot]--
    this.queue = 0
    this.lock = (e.auto && this.time - this.lastShot < e.delay + 0.081 ? this.lock : 0) + e.delay
    this.lastShot = this.time
    if (e.kind) {
      this.actionStart = this.time
      this.actionSide = this.sequence % 2 ? -1 : 1
      this.nextImpact = { at: this.time + e.delay * e.contact, slot: this.slot }
      return
    }
    this.sequence++
    this.event('fire')
    this.flash = this.kick = 1
    this.rise = Math.min(0.097, this.rise + e.impulse * (1 - 0.35 * this.aim))
    this.yaw += (Math.random() - 0.5) * e.impulse * 0.7
    this.heat = unit(this.heat + 0.245)
    if (!this.stock && !this.left) this.nextCharge = this.time + 1.8
  }
}
export function intersectDrone(from, dir, targets, far) {
  let target = null
  for (const q of targets) {
    if (q.hp <= 0) continue
    const x = q.x - from.x,
      y = q.y - from.y,
      z = q.z - from.z
    const s = x * dir.x + y * dir.y + z * dir.z
    if (s <= 0 || s > far + q.r) continue
    const h = q.r * q.r - (x * x + y * y + z * z - s * s)
    if (h < 0) continue
    const d = Math.max(0.05, s - Math.sqrt(h))
    if (d < far) {
      target = q
      far = d
    }
  }
  return { target, dist: far }
}
