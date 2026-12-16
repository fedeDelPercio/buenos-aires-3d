import { paint, profile, eyeOffset } from './dimensiones.js'
import { windshield } from './lluvia.js'
import { habitaculo } from './habitaculo.js'
let beads, bonnet, bonnetKey
import { T, camera, scene, Batch, PI, TAU, canvasTex, textures, mix, clamp } from './engine.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
let rearBridge,
  wheel,
  gauges,
  screen,
  badge,
  last = '',
  lastScreen = '',
  lastBadge = -1,
  lastGaugeTime = -1,
  sweep = [],
  dash
const dark = 0x18191e,
  alloy = 0x858789,
  vinyl = 0x26282c

let cabin, streetNear
export function cabinClip(inside) {
  if (!inside && streetNear === undefined) return
  streetNear ??= camera.near
  const near = inside ? 0.085 : streetNear
  if (!inside) streetNear = undefined
  if (camera.near !== near) {
    camera.near = near
    camera.updateProjectionMatrix()
  }
}

const ease = (n) => {
  const k = clamp(n)
  return k * k * (3 - 2 * k)
}
// Seats are indexed as in invitados.js. Lean between the front seats when
// looking down the road from the back, and past the inner shoulder to turn.
export function cabinView(car, seat, look, pitch) {
  const rear = seat === 1 || seat === 2
  const side = seat === -1 || seat === 2 ? 1 : -1
  const turn = Math.abs(look)
  const lateral = ease((turn - 0.22) / 1.04)
  // Keep some distance from the other rider's face until the view actually
  // reaches the back window. Blend symmetrically through a full turn.
  const overShoulder = rear ? ease((turn - 2.13) / 0.96) : ease((turn - 1.49) / 1.3)
  const upright = rear ? 0.046 + lateral * 0.275 : seat === -1 ? 0.31 : 0.364
  const x = side * mix(upright, rear ? 0.057 : 0.035, overShoulder)
  const y = (rear ? 1.352 - 0.054 * lateral : 1.256 + lateral * 0.023) + eyeOffset(car.id)
  const z = rear
    ? -1.073 + lateral * 0.089 - 0.044 * overShoulder
    : -0.19 + 0.131 * lateral - 0.092 * overShoulder
  const c = Math.cos(car.a),
    s = Math.sin(car.a)
  camera.position.set(car.x + c * x + s * z, y, car.z - s * x + c * z)
  cabin?.occupy(seat)
  if (seat === -1) return pitch - mix(0.165, 0.053, lateral)
  return pitch + 0.046 * overShoulder
}
function bevel(g, x, y, z, w, h, d, c, r = 0.015, fx = 0) {
  const geo = new RoundedBoxGeometry(w, h, d, 2, r),
    p = geo.attributes.position,
    n = geo.attributes.normal
  for (let i = 0; i < p.count; i += 3) {
    const pts = [0, 1, 2].map((k) => [x + p.getX(i + k), y + p.getY(i + k), z + p.getZ(i + k)])
    g.face(pts, c, fx)
    const start = g.n.length - 9
    for (let j = 0; j < 9; j++) g.n[start + j] = n.array[3 * i + j]
  }
  geo.dispose()
}
function clockFace(c, x, value, limit, step, label) {
  c.save()
  c.translate(x, 159)
  let b = c.createRadialGradient(0, -50, 6, 0, 0, 144)
  b.addColorStop(0, '#242e36')
  b.addColorStop(0.9, '#070b0d')
  b.addColorStop(1, '#242933')
  c.fillStyle = b
  c.beginPath()
  c.arc(0, 0, 143, 0, TAU)
  c.fill()
  c.strokeStyle = '#989a9f'
  c.lineWidth = 4
  c.stroke()
  c.strokeStyle = '#1e5368'
  c.beginPath()
  c.arc(0, 0, 131, 0, TAU)
  c.stroke()
  const a = (n) => -2.32 + (n / limit) * 4.64
  for (let i = 0; i <= limit; i += step / 4) {
    let t = a(i),
      major = i % step === 0
    c.save()
    c.rotate(t)
    c.fillStyle = i > limit * 0.79 ? '#e85b41' : '#ebf3f3'
    c.fillRect(-1.4, -130, major ? 4 : 2, major ? 19 : 9)
    c.restore()
    if (major) {
      c.font = '600 21px Arial'
      c.fillStyle = '#e5edf3'
      c.fillText(i, Math.sin(t) * 92, -Math.cos(t) * 92 + 7)
    }
  }
  c.fillStyle = '#9ea9b7'
  c.font = '17px Arial'
  c.fillText(label, 0, 72)
  c.rotate(a(value))
  c.fillStyle = '#ff3825'
  c.shadowColor = '#e63a26'
  c.shadowBlur = 7
  c.beginPath()
  c.moveTo(-5, 26)
  c.lineTo(0, -116)
  c.lineTo(5, 26)
  c.fill()
  c.fillStyle = '#36373a'
  c.beginPath()
  c.arc(0, 0, 15, 0, TAU)
  c.fill()
  c.restore()
}
function rearGlass(parent, s) {
  const housing = new Batch(),
    glass = new Batch(),
    side = s !== 0
  const w = side ? 0.127 : 0.143,
    h = side ? 0.071 : 0.047,
    x = side ? 0.947 * s : 0.038,
    y = side ? 1.046 : 1.445,
    z = side ? 0.718 : 0.587,
    angle = s === 1 ? 0.52 : s === -1 ? -0.76 : -0.193
  const pt = (u, v, d) => [
    x + Math.cos(angle) * u + Math.sin(angle) * d,
    y + v,
    z - Math.sin(angle) * u + Math.cos(angle) * d,
  ]
  const round = (i, m = 1, depth = 0) => {
    const a = (i * TAU) / 48,
      co = Math.cos(a),
      si = Math.sin(a)
    let u = Math.sign(co) * Math.abs(co) ** 0.51,
      v = Math.sign(si) * Math.abs(si) ** 0.51
    if (side) v *= 0.98 - 0.079 * s * u
    return [pt(u * w * m, v * h * m, depth + 0.004 * (u * u + v * v)), 0.5 + u * 0.494, 0.5 + v * 0.494]
  }
  for (let i = 0; i < 48; i++) {
    const a = round(i),
      b = round(i + 1)
    glass.face([pt(0, 0, -0.002), a[0], b[0]], 0xe1ebf2, 1, [0.5, 0.5, a[1], a[2], b[1], b[2]])
    for (let [m, d, M, D, c] of [
      [1, 0, 1.025, -0.004, 0x454a50],
      [1.025, -0.004, 1.068, -0.008, 0x1a1b20],
      [1.068, -0.008, 1.116, 0.002, 0x303135],
      [1.116, 0.002, 1.13, 0.024, 0x1e1f23],
      [1.13, 0.024, 0.86, side ? 0.092 : 0.046, 0x17181a],
    ]) {
      const points = [round(i, m, d), round(i + 1, m, d), round(i + 1, M, D), round(i, M, D)]
      housing.face(
        points.map((p) => p[0]),
        c,
        0,
      )
    }
  }
  housing.mesh('mobile', parent, 1)
  glass.mesh(s > 0 ? 'rearLeft' : s < 0 ? 'rearRight' : 'rear', parent, 1)
}
function dial(g, x, y, z, r) {
  const point = (a, k, d) => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z + d]
  for (let j = 0; j < 44; j++) {
    let a = (TAU * j) / 44,
      b = (TAU * (j + 1)) / 44
    for (const [k, d, K, D, c] of [
      [1, 0.023, 1, 0, j % 2 ? 0x35383c : 0x23262c],
      [1, 0, 0.91, -0.003, 0xc2c5c7],
      [0.91, -0.003, 0.79, -0.004, 0x35393d],
      [0.79, -0.004, 0, -0.005, 0x171920],
    ])
      g.face([point(a, k, d), point(b, k, d), point(b, K, D), point(a, K, D)], c)
  }
  g.box(x, y + r * 0.64, z - 0.006, 0.003, 0.008, 0.002, 0xeefaff, 0, 1)
}
export function cockpit() {
  dash = new T.Group()
  scene.add(dash)
  cabin = habitaculo(dash)
  const g = new Batch()
  // Continuous footwell, carpet and transmission tunnel below eye level.
  g.box(0, 0.223, -0.05, 1.81, 0.108, 2.54, 0x101115)
  g.box(0, 0.401, 0.764, 1.76, 0.32, 0.48, 0x121316)
  for (const [x, w] of [
    [0.18, 0.057],
    [0.341, 0.096],
  ]) {
    g.box(x, 0.423, 0.468, 0.02, 0.22, 0.025, 0x656263)
    bevel(g, x, 0.357, 0.423, w, 0.102, 0.048, 0x222327, 0.01)
    for (let j = 0; j < 5; j++) g.box(x, 0.323 + 0.018 * j, 0.397, w * 0.89, 0.004, 0.008, 0x6d6b6b)
  }
  for (let j = 0; j < 24; j++) g.box(0.346, 0.278, 0.422 - j * 0.026, 0.464, 0.006, 0.008, 0x1d1e20)
  bevel(g, -0.019, 0.389, 0.121, 0.23, 0.276, 0.81, 0x1b1d23, 0.056)
  bevel(g, -0.176, 0.622, 0.387, 0.435, 0.204, 0.125, 0x111215, 0.039)
  bevel(g, -0.022, 0.487, 0.251, 0.223, 0.137, 0.316, 0x36373c, 0.047)
  bevel(g, -0.018, 0.533, 0.21, 0.154, 0.133, 0.157, 0x151619, 0.043)
  bevel(g, -0.018, 0.633, 0.22, 0.074, 0.112, 0.071, 0x24252a, 0.029)
  bevel(g, -0.018, 0.667, 0.218, 0.069, 0.042, 0.071, 0xa9aaad, 0.019)
  for (let i = 0; i < 3; i++) dial(g, -0.295 + i * 0.112, 0.655, 0.298, 0.041)
  for (let i = 0; i < 6; i++)
    g.box(-0.315 + i * 0.052, 0.598, 0.319, 0.049, 0.014, 0.014, i === 3 ? 0xa72817 : 0x353638)
  for (let i = 0; i < 2; i++) {
    const x = -0.275 + i * 0.165
    bevel(g, x, 0.752, 0.429, 0.162, 0.095, 0.055, 0xa3a4a5, 0.019)
    bevel(g, x, 0.752, 0.418, 0.154, 0.086, 0.048, dark, 0.011)
    g.box(x, 0.752, 0.375, 0.018, 0.069, 0.017, 0x38383c)
    g.box(x, 0.752, 0.364, 0.043, 0.009, 0.012, alloy)
  }
  bevel(g, -0.019, 0.48, 0.215, 0.228, 0.049, 0.581, 0x131418, 0.021)
  bevel(g, -0.568, 0.699, 0.416, 0.355, 0.037, 0.047, 0x212226, 0.013)
  g.box(-0.57, 0.74, 0.393, 0.127, 0.011, 0.021, 0x858789)
  for (let i = 0; i < 138; i++) g.box(-0.831 + 0.012 * i, 0.759, 0.411, 0.007, 0.0019, 0.003, 0xb19877)
  for (let i = 0; i < 36; i++) g.box(0.16 + 0.009 * i, 0.899, 1.04, 0.004, 0.003, 0.086, 0x101215)
  // Curved fascia and stitching below the windscreen
  bevel(g, 0, 0.686, 0.83, 1.84, 0.427, 0.762, vinyl, 0.089)
  bevel(g, 0, 0.693, 0.445, 1.764, 0.122, 0.042, alloy, 0.019)
  bevel(g, 0, 0.702, 0.422, 1.761, 0.092, 0.042, dark, 0.018)
  bevel(g, 0, 0.768, 0.451, 1.69, 0.028, 0.041, 0x534236, 0.01)
  bevel(g, 0.299, 0.918, 0.697, 0.565, 0.244, 0.321, dark, 0.096)
  bevel(g, 0.303, 0.917, 0.551, 0.523, 0.192, 0.073, 0x101217, 0.039)
  bevel(g, 0.302, 0.911, 0.521, 0.504, 0.181, 0.033, 0x555859, 0.038)
  bevel(g, 0.302, 0.911, 0.509, 0.495, 0.173, 0.032, 0x0a0b0e, 0.036)
  for (let j = 0; j < 38; j++) g.box(-0.84 + 0.044 * j, 0.835, 0.46, 0.026, 0.002, 0.003, 0x977b69)
  for (let s of [-1, 1]) {
    bevel(g, s * 0.846, 0.957, 0.745, 0.207, 0.057, 0.076, dark, 0.022)
    rearGlass(dash, s)
    g.box(0.735 * s, 0.809, 0.397, 0.029, 0.076, 0.017, 0x1a1c1e)
    g.box(0.735 * s, 0.818, 0.386, 0.045, 0.013, 0.008, alloy)
    bevel(g, 0.733 * s, 0.818, 0.487, 0.194, 0.139, 0.123, 0x4d5055, 0.036)
    bevel(g, 0.733 * s, 0.816, 0.469, 0.18, 0.121, 0.103, 0x111113, 0.029)
    for (let i = 0; i < 6; i++) g.box(0.733 * s, 0.776 + i * 0.016, 0.415, 0.15, 0.004, 0.019, 0x55565b)
  }

  rearBridge = new T.Group()
  dash.add(rearBridge)
  const frame = new Batch()
  frame.box(0.02, 1.525, 0.643, 0.036, 0.116, 0.032, 0x212022)
  frame.box(0.02, 1.391, 0.589, 0.052, 0.016, 0.022, dark)
  frame.mesh('mobile', rearBridge, 1)
  rearGlass(rearBridge, 0)
  bevel(g, -0.195, 0.884, 0.487, 0.346, 0.222, 0.068, 0x8e8d8a, 0.017)
  bevel(g, -0.195, 0.884, 0.478, 0.338, 0.215, 0.069, 0x111213, 0.017)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 5; i++)
      g.box(-0.275 + 0.165 * j, 0.731 + i * 0.015, 0.396, 0.147, 0.005, 0.044, 0x54565a)
  for (let i = 0; i < 3; i++) bevel(g, -0.312 + i * 0.1, 0.616, 0.388, 0.061, 0.061, 0.054, 0x4c4b4c)
  for (let i of [-1, 1]) {
    g.box(0.31 + i * 0.16, 0.856, 0.449, 0.142, 0.023, 0.029, 0x282a2e)
    g.box(0.31 + i * 0.218, 0.856, 0.449, 0.059, 0.033, 0.039, 0x16171a)
  }
  g.mesh('interior', dash, 1)
  let w = new Batch()
  const grip = (i, j) => {
    const a = (i * TAU) / 80,
      b = (j * TAU) / 12,
      r = 0.174 + 0.019 * Math.cos(b)
    return [Math.cos(a) * r, Math.max(-0.158 - 0.019 * Math.cos(b), Math.sin(a) * r), 0.022 * Math.sin(b)]
  }
  for (let i = 0; i < 80; i++)
    for (let j = 0; j < 12; j++)
      w.face([grip(i, j), grip(i + 1, j), grip(i + 1, j + 1), grip(i, j + 1)], j === 8 ? 0x614a40 : 0x29292b)
  bevel(w, 0, -0.012, 0.001, 0.331, 0.067, 0.038, 0x838589, 0.012)
  bevel(w, 0, -0.059, 0.001, 0.064, 0.185, 0.038, alloy, 0.021)
  bevel(w, 0, -0.009, -0.008, 0.348, 0.057, 0.042, 0x1c1e22, 0.02)
  bevel(w, 0, -0.073, -0.007, 0.046, 0.157, 0.042, 0x26272b, 0.02)
  bevel(w, 0, 0, -0.024, 0.157, 0.129, 0.063, 0x252529, 0.031)
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      w.box(0.115 * s, 0.01 - j * 0.016, -0.031, 0.054, 0.014, 0.004, 0x3f4146)
      w.box(0.115 * s, 0.01 - j * 0.016, -0.034, 0.007, 0.0015, 0.001, 0xdfedfc, 0, 1)
    }
  for (let s of [-1, 1]) {
    w.face(
      [
        [s * 0.047, -0.016, -0.036],
        [s * 0.059, -0.035, -0.036],
        [s * 0.025, -0.144, -0.026],
        [s * 0.012, -0.149, -0.025],
      ],
      0x9c9ea1,
    )
    w.face(
      [
        [s * 0.065, 0.029, -0.032],
        [s * 0.161, 0.025, -0.029],
        [s * 0.134, 0.018, -0.033],
        [s * 0.065, 0.021, -0.035],
      ],
      0xc4c3bd,
    )
    for (const j of [-1, 1]) w.box(s * 0.115, 0.01 + j * 0.001, -0.035, 0.0017, 0.008, 0.002, 0xcfdee8, 0, 1)
    for (let j = 0; j < 4; j++) w.box(s * (0.085 + 0.016 * j), -0.025, -0.035, 0.004, 0.003, 0.003, 0xabc2d3)
  }
  for (let i = 0; i < 80; i++) {
    let a = (i * TAU) / 80
    const stitch = (q, r) => [r * Math.cos(q), Math.max(-0.146, r * Math.sin(q)), -0.019]
    w.face([stitch(a, 0.162), stitch(a + 0.046, 0.162), stitch(a + 0.046, 0.164), stitch(a, 0.164)], 0x988775)
  }
  wheel = w.mesh('interior', dash, 1)
  wheel.position.set(0.31, 0.846, 0.451)
  wheel.rotation.x = 0.29
  textures.badge = canvasTex(160, 88, (c) => {
    badge = c
  })
  let emblem = new Batch()
  emblem.panel(0, 0.007, -0.056, 0.061, 0.034, PI, 0xffffff, 1)
  emblem.mesh('badge', wheel, 1)
  textures.gauges = canvasTex(1024, 320, (c) => {
    gauges = c
  })
  let panel = new Batch()
  panel.panel(0.302, 0.919, 0.491, 0.476, 0.148, PI, 0xffffff, 1)
  panel.mesh('gauges', dash, 1)
  textures.stereo = canvasTex(624, 354, (c) => {
    screen = c
  })
  let stereo = new Batch()
  stereo.panel(-0.195, 0.886, 0.441, 0.301, 0.172, PI, 0xffffff, 1)
  stereo.mesh('stereo', dash, 1)
  for (const side of [-1, 1]) {
    const b = new Batch()
    b.box(0.18, 0.007, 0, 0.37, 0.011, 0.017, dark)
    b.box(0.432, 0.017, 0, 0.55, 0.014, 0.014, 0x16181a)
    const blade = b.mesh('mobile', dash, 1)
    blade.position.set(side * 0.378 - 0.318, 0.889, 1.027)
    sweep.push(blade)
  }
  beads = windshield(dash)
  dash.userData.wheel = wheel
  return dash
}
// View from the driver's seat uses the same length, width, hood slope and finish.
function updateBonnet(p) {
  const key = [p.id, p.car?.finish].join('/')
  if (key === bonnetKey) return
  bonnetKey = key
  if (bonnet) {
    dash.remove(bonnet)
    bonnet.geometry.dispose()
  }
  const shape = profile(p.id),
    g = new Batch()
  const color = shape
    ? paint(p.id, p.car?.finish)
    : ([
        0xf2f1ec, 0x8a9297, 0x243048, 0xa3251d, 0xefefeb, 0xf2f2f0, 0x637382, 0x164d76, 0x505457, 0xf8f7f4,
        0x252631, 0xafa59b,
      ][p.id] ?? 0x111215)
  const pt = (i, j) => {
    const x = i / 12 - 1,
      t = j / 8
    const width = (shape?.width ?? 1.75) * 0.47
    const z = mix(1.01, (shape?.length ?? 4.36) / 2 - 0.031, t)
    const line = Math.exp(-(((Math.abs(x) - 0.748) * 12) ** 2))
    return [
      x * (width - 0.055 * t * t),
      0.896 - (shape?.nose ?? 0.103) * t * t - 0.052 * x ** 6 + 0.024 * line - 0.017 * x * x,
      z - 0.097 * x ** 4 * t,
    ]
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 8; j++) g.face([pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)], color, 7)
  bonnet = g.mesh('mobile', dash, 1)
}
export function instruments(p, state) {
  updateBonnet(p)
  beads.visible = state.rain > 0.015
  rearBridge.position.x = clamp((0.88 - camera.aspect) * 0.47, 0, 0.286)
  wheel.rotation.z = -(p.steer || 0) * 2.64
  for (let w of sweep) {
    const t = state.rain > 0.08 ? 0.5 - 0.5 * Math.cos(4.74 * state.time) : 0
    w.rotation.set(-0.704, 0, 0.021 + 1.32 * t, 'XYZ')
  }
  let k = Math.round(Math.abs(p.speed) * 3.6),
    minute = Math.floor(state.hour * 60)
  const meter = p.model === 3 && p.taxiMeter
  const key = p.speed < 0 ? -k - 1 : k
  if (key !== last && (state.time - lastGaugeTime >= 0.065 || !k)) {
    last = key
    lastGaugeTime = state.time
    const c = gauges
    c.fillStyle = '#080a0d'
    c.fillRect(0, 0, 1024, 320)
    c.textAlign = 'center'
    clockFace(c, 177, 0.86 + 0.125 * (k % 22) + Math.min(1.4, k / 45), 8, 1, '×1000 rpm')
    clockFace(c, 847, k, 220, 20, 'km/h')
    c.fillStyle = '#f5fafa'
    c.font = 'bold 111px Arial'
    c.fillText(k, 512, 169)
    c.font = '25px Arial'
    c.fillText('km/h', 512, 204)
    c.font = 'bold 28px Arial'
    c.fillStyle = '#76d9e3'
    c.fillText(p.speed < 0 ? 'R' : k ? 'D' : 'N', 392, 72)
    c.fillStyle = '#bbccdc'
    c.font = '24px Arial'
    c.fillText('074312 km', 512, 274)
    c.fillStyle = '#517480'
    c.fillRect(373, 226, 278, 2)
    textures.gauges.needsUpdate = true
  }
  const radio = meter ? [minute, meter.mode, meter.fare, meter.detail, meter.name].join() : minute
  if (radio !== lastScreen) {
    lastScreen = radio
    screen.fillStyle = '#111820'
    screen.fillRect(0, 0, 624, 354)
    screen.fillStyle = '#314751'
    screen.fillRect(0, 0, 624, 57)
    screen.font = 'bold 28px Arial'
    screen.fillStyle = 'white'
    screen.fillText('FM     •     Buenos Aires', 19, 38)
    screen.fillText(
      String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0'),
      517,
      38,
    )
    screen.font = 'bold 76px Arial'
    screen.fillText('95.9', 45, 181)
    screen.fillStyle = '#91dffa'
    screen.font = 'bold 31px Arial'
    screen.fillText('ROCK & POP', 354, 134)
    screen.font = '23px Arial'
    screen.fillText('FM  •  Estéreo', 356, 173)
    screen.fillStyle = '#c9d5dc'
    screen.font = '29px Arial'
    screen.fillText('MHz', 202, 181)
    for (let i = 0; i < 49; i++) {
      screen.fillStyle = i === 19 ? '#ef5728' : '#6d8090'
      screen.fillRect(22 + i * 12, 222, 3, i % 4 === 0 ? 31 : 17)
    }
    screen.fillStyle = '#e4f3f9'
    screen.font = '26px Arial'
    screen.fillText('87.9      92.1      95.9      100.7      104.3', 32, 315)
    if (meter) {
      screen.fillStyle = '#081115'
      screen.fillRect(0, 0, 624, 354)
      screen.fillStyle = '#ffd843'
      screen.fillRect(0, 0, 624, 70)
      screen.fillStyle = '#16191c'
      screen.font = 'bold 38px Arial'
      screen.fillText(meter.mode.toUpperCase(), 20, 49)
      for (let i = 0; i < 8; i++) screen.fillRect(424 + 25 * i, 10 + 25 * (i % 2), 25, 25)
      screen.fillStyle = '#ff6150'
      screen.font = 'bold 113px monospace'
      screen.fillText(meter.fare, 21, 190, 588)
      screen.fillStyle = '#f6f4e5'
      screen.font = 'bold 51px Arial'
      screen.fillText(meter.name, 23, 260, 578)
      screen.fillStyle = '#87c7cf'
      screen.font = 'bold 37px Arial'
      screen.fillText(meter.detail, 23, 320, 578)
    }
    textures.stereo.needsUpdate = true
  }
  if (lastBadge === p.model) return
  lastBadge = p.model
  badge.fillStyle = '#252528'
  badge.fillRect(0, 0, 160, 88)
  badge.fillStyle = '#c8cacc'
  badge.textAlign = 'center'
  badge.beginPath()
  badge.ellipse(80, 44, p.model === 2 ? 74 : 56, 39, 0, 0, TAU)
  badge.fillStyle = ['#7a141b', '#17212b', '#123668', '#71161b', '#171a20', '#141519', '#272c28'][p.model]
  badge.fill()
  badge.lineWidth = 5
  badge.strokeStyle = '#c0c4cc'
  badge.stroke()
  badge.fillStyle = '#f3f0ed'
  badge.font = p.model === 2 ? 'italic bold 54px Georgia' : 'bold 44px Arial'
  badge.fillText(
    ['FIAT', '208', 'Ford', 'FIAT', 'TOYOTA', 'TOYOTA', 'Jeep'][p.model],
    80,
    61,
    p.model === 2 ? 126 : 81,
  )
  textures.badge.needsUpdate = true
}
