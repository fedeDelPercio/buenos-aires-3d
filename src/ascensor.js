import { T, Batch, scene, PI, TAU, clamp, mix, canvasTex, textures } from './engine.js'
import { ding } from './audio.js'

const lift = new T.Group(),
  leaves = []
let clock = 0,
  progress = 0,
  radius = 0.62,
  display,
  previous
const ease = (u) => u * u * (3 - 2 * u)
function doors(open) {
  for (const [m, s] of leaves) m.position.z = s * (0.416 + 0.425 * open)
}
function floor(h) {
  lift.position.y = h
  let v = Math.round(h)
  if (v === previous) return
  previous = v
  const c = display
  c.fillStyle = '#101820'
  c.fillRect(0, 0, 512, 640)
  c.fillStyle = '#fed567'
  c.textAlign = 'center'
  c.font = 'bold 46px Arial'
  c.fillText('OBELISCO', 256, 83)
  c.font = 'bold 138px Arial'
  c.fillStyle = 'white'
  c.fillText(h < 1.52 ? 'PB' : v + ' m', 256, 301)
  c.fillStyle = '#52606c'
  c.fillRect(58, 369, 396, 9)
  c.fillStyle = '#ffd259'
  c.fillRect(58, 369, (396 * h) / 55, 9)
  c.font = 'bold 37px Arial'
  c.fillText('MIRADOR', 256, 504)
  c.fillStyle = 'white'
  c.font = '32px Arial'
  c.fillText('Buenos Aires', 256, 558)
  textures.heightDisplay.needsUpdate = true
}
export function resetLift() {
  progress = 0
  radius = 0.62
  clock = 0
  floor(1.5)
  doors(1)
}
export function elevator() {
  scene.add(lift)
  const b = new Batch()
  b.box(0.84, -0.037, 0, 1.61, 0.072, 1.78, 0x585759, 0, 5)
  b.box(0.84, 2.31, 0, 1.61, 0.064, 1.78, 0xb5ac9c, 0, 5)
  b.box(0.84, 2.266, 0, 1.1, 0.03, 1.48, 0xffebc7, 0, 1)
  for (let s of [-1, 1]) {
    b.box(0.83, 1.13, 0.893 * s, 1.64, 2.28, 0.042, 0x77787b, 0, 5)
    for (let j = 0; j < 9; j++) b.box(0.12 + 0.18 * j, 1.13, 0.869 * s, 0.009, 2.28, 0.007, 0x424243, 0, 5)
    b.box(0.82, 0.9, 0.793 * s, 1.42, 0.038, 0.05, 0xd4c9b8, 0, 1)
    b.box(1.61, 1.15, 0.804 * s, 0.083, 2.28, 0.156, 0x383836, 0, 5)
    b.box(0.075, 1.15, 0.805 * s, 0.085, 2.28, 0.177, 0x635d58, 0, 5)
    b.box(0.112, 1.15, 0.703 * s, 0.015, 2.23, 0.026, 0xffdc9a, 0, 1)
    let panel = new Batch()
    panel.box(0.048, 1.138, 0, 0.042, 2.265, 0.833, 0x848182, 0, 5)
    panel.box(0.072, 1.15, -s * 0.405, 0.012, 2.26, 0.023, 0x252428, 0, 5)
    leaves.push([panel.mesh('mobile', lift, 1), s])
  }
  b.box(1.602, 0.928, 0, 0.05, 0.042, 1.74, 0xbbb5ae, 0, 1)
  b.box(1.624, 0.19, 0, 0.04, 0.39, 1.72, 0x363433, 0, 5)
  b.box(1.616, 1.552, 0.417, 0.053, 0.69, 0.543, 0x121213, 0, 5)
  b.box(0.38, 1.16, 0.84, 0.203, 0.59, 0.052, 0x302f31, 0, 5)
  for (let i = 0; i < 4; i++)
    b.box(0.38, 0.98 + i * 0.112, 0.805, 0.065, 0.049, 0.023, i === 3 ? 0xffdb76 : 0xbebdb9, 0, 1)
  b.mesh('mobile', lift, 1)
  textures.heightDisplay = canvasTex(512, 640, (c) => (display = c))
  const sign = new Batch()
  sign.panel(1.586, 1.55, 0.417, 0.482, 0.612, -PI / 2, 0xffffff, 1)
  sign.mesh('heightDisplay', lift, 1)
  const glass = new Batch()
  glass.panel(1.634, 1.31, 0, 1.54, 1.86, -PI / 2, 0x394151, 3)
  const pane = glass.mesh('windows', lift, 1)
  pane.material = new T.MeshBasicMaterial({
    color: 0x728591,
    transparent: true,
    opacity: 0.16,
    side: T.DoubleSide,
    depthWrite: false,
  })
  resetLift()
}
export function liftAction(p) {
  if (p.ride === 'steps') return p.x > 0.29 ? 'Subir en ascensor' : ''
  if (p.ride === 'lift' || p.ride === 'return') return 'Ascensor · ' + previous + ' m · Acelerar'
  if (p.ride === 'top') return 'Volver a la escalera'
  if (p.ride && progress < 0.32) return 'Bajar en ascensor'
  return ''
}
export function useLift(p) {
  if ((p.ride === 'steps' && p.x > 0.29) || (['spiral', 'down'].includes(p.ride) && progress < 0.32)) {
    p.ride = p.ride === 'steps' ? 'lift' : 'return'
    clock = 0
    ding()
  } else if (['lift', 'return'].includes(p.ride)) {
    clock = Math.max(clock, 59.3)
  } else if (p.ride === 'top') {
    p.ride = 'down'
    progress = 38
    radius = 0.62
    p.look = 0
    p.pitch = -0.81
  }
}
export function walkTower(p, dt, f, r, sprint) {
  let a = p.a
  if (p.ride === 'steps') {
    let v = dt * (sprint ? 2.15 : 1.51)
    p.x = clamp(p.x + v * (f * Math.sin(a) - r * Math.cos(a)), -3.65, 1.163)
    p.z = clamp(p.z + v * (f * Math.cos(a) + r * Math.sin(a)), -0.506, 0.506)
    const stair = clamp((p.x + 3.44) / 0.28, 0, 8)
    p.y = 1.64 + 0.1875 * (Math.floor(stair) + ease(stair % 1))
    if (p.x < -3.54) {
      p.ride = ''
      p.y = 1.715
    }
    return Math.abs(f) + Math.abs(r) > 0.1 ? 0.4 : 0
  }
  if (p.ride === 'top') {
    const v = dt * 1.21
    let x = clamp(p.x + v * (f * Math.sin(a) - r * Math.cos(a)), -1.43, 1.43),
      z = clamp(p.z + v * (f * Math.cos(a) + r * Math.sin(a)), -1.43, 1.43)
    const d = Math.hypot(x + 0.862, z)
    if (d < 1.01) {
      x = -0.862 + ((x + 0.862) * 1.01) / d
      z *= 1.01 / d
    }
    if (Math.abs(x) < 1.44) {
      p.x = x
      p.z = z
    }
    return Math.abs(f) + Math.abs(r) > 0.1 ? 0.45 : 0
  }
  const reverse = p.ride === 'return'
  if (p.ride === 'lift' || reverse) {
    clock += dt * (sprint ? 5 : 1)
    let k = ease(clamp((clock - 0.85) / 59)),
      h = mix(1.5, 55, reverse ? 1 - k : k)
    floor(h)
    doors(1 - clamp(clock / 0.83) + clamp((clock - 59.85) / 0.85))
    p.x = mix(p.x, 0.8, clamp(dt * 6))
    p.z = mix(p.z, 0, clamp(dt * 6))
    p.y = h + 1.64
    if (clock > 58) p.a += Math.atan2(Math.sin(-PI / 2 - p.a), Math.cos(-PI / 2 - p.a)) * clamp(dt * 3)
    if (clock >= 60.7) {
      p.ride = reverse ? 'steps' : 'spiral'
      progress = 0
      p.pitch = reverse ? -0.27 : -0.51
      p.a = -PI / 2
      ding()
    }
    return 0
  }
  const down = p.ride === 'down'
  const dir = down ? -1 : 1
  const before = progress
  progress = clamp(progress + f * dt * dir * (sprint ? 6.9 : 3.82), 0, 38)
  radius = clamp(radius + 0.36 * r * dir * dt, 0.463, 0.68)
  const k = clamp(progress - 2.5, 0, 35),
    ang = 1.22 + (k * TAU) / 18
  const R = radius + (1.14 - radius) * ease(clamp((progress - 37.35) / 0.65))
  if (progress < 2.5) {
    const u = clamp(progress / 2.5)
    p.x = mix(0.8, -0.862 + radius * Math.cos(ang), 1 - (1 - u) ** 2)
    p.z = radius * Math.sin(ang) * u * u
  } else {
    p.x = -0.862 + Math.cos(ang) * R
    p.z = Math.sin(ang) * R
  }
  const yaw = progress < 2.5 ? mix(-PI / 2, -1.22, ease(progress / 2.5)) : -ang
  if (Math.abs(f) > 0.04) {
    const target = yaw + (down ? PI : 0) - dir * 0.68 * clamp(progress / 3)
    p.a += Math.atan2(Math.sin(target - p.a), Math.cos(target - p.a)) * clamp(dt * 12)
  }
  p.y = 56.575 + (5.2 * (Math.floor(k) + ease(k % 1))) / 35
  if (progress >= 38 && (!down || f < 0)) {
    p.ride = 'top'
    p.a = 0.05
    p.look = 0
    p.pitch = -0.22
    ding()
  }
  if (progress === 0 && down) {
    useLift(p)
  }
  return before !== progress ? 0.286 : 0
}
