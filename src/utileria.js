import { T, Batch, PI, TAU, canvasTex, textures, rect, strip } from './engine.js'
export const steel = 0xbcc2c6,
  ink = 0x191c24,
  white = 0xf7f4df,
  amber = 0xffae22,
  red = 0xbc1921
export function group(parent, x = 0, y = 0, z = 0, a = 0) {
  const q = new T.Group()
  parent.add(q)
  q.position.set(x, y, z)
  q.rotation.y = a
  return q
}
export function model(parent, make, key = 'mobile') {
  const b = new Batch()
  make(b)
  return b.mesh(key, parent, 1)
}
export function ball(b, x, y, z, w, h, d, c, fx = 0, n = 12) {
  const pt = (a, t) => [
    x + w * Math.cos(a) * Math.cos(t),
    y + h * Math.sin(t),
    z + d * Math.sin(a) * Math.cos(t),
  ]
  const m = Math.max(5, n >> 1)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = (i * TAU) / n,
        A = ((i + 1) * TAU) / n,
        t = PI * (j / m - 0.5),
        T = PI * ((j + 1) / m - 0.5)
      b.face([pt(a, t), pt(a, T), pt(A, T), pt(A, t)], c, fx)
    }
}
export function rod(b, from, to, r, c, top = r, n = 9, fx = 0) {
  const origin = new T.Vector3(...from),
    B = new T.Vector3(...to),
    axis = B.clone().sub(origin).normalize()
  const U = new T.Vector3(Math.abs(axis.x) < 0.85 ? 1 : 0, 0, Math.abs(axis.x) < 0.85 ? 0 : 1)
      .cross(axis)
      .normalize(),
    V = axis.clone().cross(U)
  const p = (a, P, R) =>
    P.clone()
      .addScaledVector(U, Math.cos(a) * R)
      .addScaledVector(V, Math.sin(a) * R)
      .toArray()
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n,
      A = (TAU * (i + 1)) / n,
      L = p(a, B, top),
      R = p(A, B, top)
    b.face([p(a, origin, r), p(A, origin, r), R, L], c, fx)
    if (top) b.face([L, R, to], c, fx)
    b.face([p(A, origin, r), p(a, origin, r), from], c, fx)
  }
}
export function link(parent, r, c) {
  const o = model(parent, (b) => rod(b, [0, 0, 0], [0, 1, 0], r, c, r, 6))
  const dir = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  return (A, B) => {
    o.position.set(...A)
    dir.set(...B).sub(o.position)
    o.scale.y = dir.length()
    o.quaternion.setFromUnitVectors(up, dir.normalize())
  }
}
export function shadow(root, w, d, x = 0, z = 0) {
  const o = model(root, (b) => strip(b, x - w / 2, z, x + w / 2, z, d, 0.023, 0xffffff), 'shade')
  o.layers.set(2)
  return o
}
const designs = [
  ['CANAL  5', '#a4161a'],
  ['EN VIVO', '#be1420'],
  ['NOTICIAS', '#134987'],
  ['CAFÉ  •  AL PASO', '#502415'],
  ['MEDIALUNAS', '#8b3424'],
  ['DELIVERY', '#127564'],
  ['SAME  •  107', '#008c62'],
  ['AMBULANCIA', '#067655'],
  ['FIAT', '#202127'],
  ['147  SPAZIO', '#202127'],
  ['BHF  147', '#15171e'],
  ['GRACIAS', '#624333'],
  ['15  •  LUZ', '#9b4570'],
  ['TAXI', '#15151f'],
  ['BUENOS AIRES', '#15542e'],
  ['3 PARES', '#d12a1c'],
  ['107', '#01845c'],
  ['TV', '#b21b1c'],
]
export function sign(parent, id, x, y, z, w, h, a = 0) {
  if (!textures.rotulos)
    textures.rotulos = canvasTex(512, 128 * designs.length, (c) => {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      designs.forEach(([s, bg], i) => {
        c.fillStyle = bg
        c.fillRect(0, i * 128, 512, 128)
        c.fillStyle = 'white'
        c.font = '900 93px Arial'
        c.fillText(s, 256, i * 128 + 70, 483)
      })
    })
  return model(
    parent,
    (b) =>
      b.panel(
        x,
        y,
        z,
        w,
        h,
        a,
        0xffffff,
        1,
        rect(0.003, 1 - (id + 0.99) / designs.length, 0.994, 0.98 / designs.length),
      ),
    'rotulos',
  )
}
export function lens(b, x, y, z, size = 1) {
  for (const [f, r, c] of [
    [0, 0.081, ink],
    [0.036, 0.079, 0x444348],
    [0.074, 0.093, ink],
    [0.097, 0.088, 0x31363b],
    [0.129, 0.095, ink],
    [0.133, 0.073, 0x141e27],
    [0.135, 0.055, 0x304050],
  ]) {
    rod(b, [x, y, z + (f - 0.032) * size], [x, y, z + f * size], r * size, c, r * size, 18)
  }
  ball(
    b,
    x + 0.018 * size,
    y + 0.017 * size,
    z + 0.135 * size,
    0.013 * size,
    0.011 * size,
    0.004 * size,
    0xaccde3,
  )
}
export function press(reporter, operator, first) {
  const stick = group(reporter.node)
  model(stick, (b) => {
    rod(b, [0, -0.12, 0], [0, 0.11, 0], 0.017, ink, 0.024)
    b.box(0, 0.096, 0, 0.098, 0.082, 0.098, first ? red : 0x0a398c)
    ball(b, 0, 0.183, 0, 0.048, 0.067, 0.048, 0x212229)
  })
  for (let s = 0; s < 4; s++)
    sign(
      stick,
      first ? 17 : 2,
      0.05 * Math.sin((s * PI) / 2),
      0.096,
      0.05 * Math.cos((s * PI) / 2),
      0.096,
      0.065,
      (s * PI) / 2,
    )
  model(operator.node, (b) => {
    b.box(-0.18, 1.538, 0.111, 0.201, 0.187, 0.461, ink)
    b.box(-0.18, 1.53, -0.158, 0.157, 0.154, 0.102, 0x313235)
    b.box(-0.18, 1.427, 0.008, 0.204, 0.055, 0.259, 0x151417)
    for (let i = 0; i < 7; i++) b.box(-0.283, 1.56, 0.005 + i * 0.014, 0.016, 0.055, 0.006, 0x495059)
    for (let x of [-0.195, -0.16]) rod(b, [x, 1.621, -0.05], [x, 1.713, 0.04], 0.014, ink)
    b.box(-0.18, 1.711, 0.128, 0.062, 0.035, 0.21, ink)
    b.box(-0.18, 1.743, 0.204, 0.126, 0.064, 0.052, ink)
    b.box(-0.18, 1.744, 0.233, 0.11, 0.047, 0.008, 0xfff4dd, 0, 1)
    b.box(-0.174, 1.617, 0.346, 0.043, 0.019, 0.012, red, 0, 4)
    b.box(-0.059, 1.594, 0.219, 0.122, 0.066, 0.077, ink)
    lens(b, -0.18, 1.522, 0.342)
    rod(b, [-0.286, 1.68, 0.091], [-0.286, 1.68, 0.435], 0.026, ink, 0.032)
    ball(b, -0.286, 1.68, 0.382, 0.043, 0.043, 0.139, 0x434243)
  })
  sign(operator.node, 1, -0.075, 1.526, 0.057, 0.194, 0.061, PI / 2)
  sign(operator.node, 1, -0.285, 1.51, 0.143, 0.2, 0.065, -PI / 2)
  operator.left = [-0.042, 1.46, 0.323]
  operator.right = [-0.278, 1.479, 0.232]
  return (t, asking, on) => {
    const f = asking ? 0.198 : 0.499
    reporter.extent = (reporter.extent ?? f) + (f - (reporter.extent ?? f)) * 0.16
    const d = reporter.extent
    reporter.right = [-0.113, 1.283 + 0.018 * Math.sin(t * 3), d]
    stick.position.set(...reporter.right)
    stick.rotation.x = asking ? -0.216 : 0.938
    reporter.talk = asking ? 0.44 + 0.25 * Math.sin(19 * t) : 0
    reporter.left = asking ? [0.219, 1.11 + 0.097 * Math.sin(6 * t), 0.32] : null
    operator.phase = 0
  }
}
