import { modelOf, profile } from './dimensiones.js'

// Foot height relative to the pavement. An impulse is only available on a
// supporting surface, including the roof of a stopped car.
const gravity = 16
export function jump(p) {
  if (p.airborne || p.drive || p.transit || p.shared || p.change || p.ride || p.indoors) return false
  p.airborne = true
  p.jumpSpeed = 8.1
  p.roof = null
  return true
}
export function ground(p) {
  p.jump = p.jumpSpeed = 0
  p.airborne = false
  p.roof = null
}

// Match the roof, sloped windows, hood and trunk of the body in autos.js.
// Coordinates are longitudinal metres in the vehicle's own frame.
export function surface(o, z, x = 0) {
  // A street-level jump peaks at 2.05 m. The 3.22 m bus roof is reachable
  // from a car, including the taller A/C housing behind the middle door.
  if (o.bus) return z > -3.61 && z < -0.03 && Math.abs(x) < 0.865 ? 3.384 : 3.221
  if (o.special === 'same') return Infinity
  const type = modelOf(o.id)
  const spec = profile(o.id)
  const hatch = type === 1, focus = type === 2
  const h = spec?.height ?? (hatch ? 1.453 : focus ? 1.469 : 1.515)
  const front = spec?.front ?? (hatch ? 1.091 : focus ? 1.124 : 1.042)
  const rake = spec?.rake ?? (hatch || focus ? 0.252 : 0.288)
  const rear = spec?.rear ?? (hatch ? -1.948 : focus ? -1.817 : -1.622)
  const back = spec?.back ?? (hatch ? -1.427 : focus ? -1.016 : -0.99)
  if (z > rake) return h + ((spec?.waist ?? 0.94) - h) * Math.min(1, (z - rake) / (front - rake))
  if (z < back) return h + (1.08 - h) * Math.min(1, (back - z) / (back - rear))
  return h
}
export function integrate(p, dt) {
  const next = p.jump + dt * (p.jumpSpeed - 0.5 * gravity * dt)
  p.jumpSpeed -= gravity * dt
  return next
}
export function land(p, next, floor, car) {
  if (next > floor && !(p.roof === car && !p.airborne)) {
    p.jump = next
    p.airborne = true
    p.roof = null
  } else {
    ground(p)
    p.roof = car
    p.jump = floor
  }
}
