import { Batch, T, PI, rect, canvasTex, camera, material, scene, textures } from './engine.js'
import { humanModel } from './personas.js'
import { baseLanus } from './lanusPlano.js'

// Local x points east across the track bed. Positive z follows the line south.
// OpenStreetMap ways 23531465, 28057605, 303129282 and 160067712, straightened
// through the station. Both public crossings are independent of this scenery.
const tracks = [-8, -3.94, 8.08, 12.2]
const deck = 1.42
const steel = 0x75848c,
  post = 0x425561,
  ink = 0x1b2835,
  slate = 0x344652
const enamel = 0x09518a,
  sky = 0x32a9de,
  navy = 0x123e7c,
  pearl = 0xe2e8e6,
  white = 0xf5f4eb
const lamp = 0xffefc3,
  safety = 0xe5bc40
const signs = {}
let station, waiting, train
const sides = [-1, 1]
function group(parent) {
  const node = new T.Group()
  parent.add(node)
  return node
}
function sequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function bar(b, x, y, z, X, Y, Z, r, color) {
  const dx = X - x,
    dy = Y - y,
    dz = Z - z
  const d = Math.hypot(dx, dz) || 1
  const a = (r * dz) / d,
    c = (-r * dx) / d
  const h = Math.hypot(dx, dy, dz) || 1
  const k = (x, y, z, i, j) => [
    x + a * i - (dx * dy * r * j) / (d * h),
    y + (j * r * d) / h,
    z + c * i - (dz * dy * r * j) / (d * h),
  ]
  for (const s of sides) {
    b.face([k(x, y, z, s, -1), k(X, Y, Z, s, -1), k(X, Y, Z, s, 1), k(x, y, z, s, 1)], color)
    b.face([k(x, y, z, -1, s), k(X, Y, Z, -1, s), k(X, Y, Z, 1, s), k(x, y, z, 1, s)], color)
  }
}
function sign(b, key, x, y, z, w, h, a = -PI / 2, fx = 1) {
  b.panel(x, y, z, w, h, a, 0xffffff, fx, signs[key])
}
function lettering() {
  return canvasTex(1024, 1024, (c) => {
    const fill = (x, y, w, h, col) => {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    const type = (t, x, y, size, color, w, bold = 700) => {
      c.font = bold + ' ' + size + 'px Arial'
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.fillStyle = color
      c.fillText(t, x, y, w)
    }
    const strip = (key, y, h, col, x = 0, w = 1024) => {
      fill(x, y, w, h, col)
      signs[key] = rect((x + 3) / 1024, 1 - (y + h - 3) / 1024, (w - 6) / 1024, (h - 6) / 1024)
    }
    const blue = '#104478',
      white = '#f9fbfc'
    strip('entrada', 0, 208, blue)
    fill(0, 192, 1024, 16, '#31a8d2')
    c.beginPath()
    c.roundRect(44, 22, 129, 115, 24)
    c.fillStyle = white
    c.fill()
    fill(56, 49, 48, 49, blue)
    fill(112, 49, 48, 49, blue)
    fill(82, 31, 54, 8, blue)
    for (const x of [68, 146]) {
      c.beginPath()
      c.arc(x, 116, 9, 0, 2 * PI)
      c.fillStyle = blue
      c.fill()
      c.beginPath()
      c.moveTo(x, 142)
      c.lineTo(x + (x < 100 ? -29 : 29), 174)
      c.strokeStyle = white
      c.lineWidth = 11
      c.stroke()
    }
    fill(64, 154, 86, 8, white)
    type('Lanús', 431, 108, 138, white, 428)
    fill(661, 33, 3, 127, '#97b6d0')
    type('LÍNEA', 834, 78, 33, '#b7e1fa', 280)
    type('ROCA', 834, 129, 61, white, 280)
    strip('nombre', 208, 192, '#173d6b')
    fill(0, 388, 1024, 12, '#4bbce5')
    type('Lanús', 512, 308, 144, white, 920)
    strip('roca', 400, 120, '#f1f6f7')
    type('TRENES ARGENTINOS', 510, 464, 76, '#007fbc', 974, 800)
    strip('llegada', 520, 104, '#151e22')
    type('PLAZA CONSTITUCIÓN', 512, 575, 80, '#ffc44d', 980, 700)
    for (let y = 523; y < 620; y += 5) fill(0, y, 1024, 1, '#10191a77')
    for (let x = 1; x < 1024; x += 5) fill(x, 523, 1, 98, '#10191a66')
    strip('lado', 624, 128, blue)
    type('Andén 4    •    Constitución', 512, 691, 74, white, 964)
    strip('boleteria', 752, 124, blue, 0, 512)
    type('Boletería', 260, 821, 85, white, 455)
    strip('salida', 752, 124, '#04725b', 512, 512)
    type('Salida   →', 774, 820, 79, white, 456)
    strip('sube', 876, 148, '#157eba', 0, 384)
    type('SUBE', 192, 957, 109, white, 334, 900)
    strip('id', 876, 148, '#147cac', 384, 244)
    type('M.4029', 508, 954, 63, white, 216)
    strip('bandera', 876, 148, '#5badd3', 628, 396)
    fill(628, 925, 396, 50, white)
    c.beginPath()
    c.arc(826, 950, 16, 0, PI * 2)
    c.fillStyle = '#dfaa26'
    c.fill()
  })
}
function ballast() {
  const rand = sequence(52)
  const map = canvasTex(512, 512, (c) => {
    c.fillStyle = '#595653'
    c.fillRect(0, 0, 512, 512)
    const colors = ['#7e7a73', '#585855', '#454543', '#5b5d5c', '#696966', '#494a47', '#89827a']
    for (let i = 0; i < 17000; i++) {
      const x = rand() * 512,
        y = rand() * 512,
        r = rand() * 5 + 1
      c.fillStyle = colors[Math.floor(rand() * colors.length)]
      c.beginPath()
      c.moveTo(x - r, y)
      c.lineTo(x + r * 0.4, y - r)
      c.lineTo(x + r, y + r * 0.6)
      c.lineTo(x - r * 0.7, y + r)
      c.fill()
    }
    for (let i = 0; i < 6; i++) {
      const y = (i * 512) / 6 + 23
      c.fillStyle = '#282923'
      c.fillRect(69, y - 4, 375, 36)
      c.fillStyle = '#87827b'
      c.fillRect(73, y, 366, 28)
      c.fillStyle = '#aba697'
      c.fillRect(73, y, 366, 3)
      for (const x of [148, 364]) {
        c.fillStyle = '#392b25'
        c.fillRect(x - 17, y - 1, 34, 29)
        c.fillStyle = '#a57647'
        c.fillRect(x - 13, y + 6, 26, 12)
      }
    }
    for (const x of [148, 364]) {
      const gradient = c.createLinearGradient(x - 44, 0, x + 44, 0)
      gradient.addColorStop(0, '#37221600')
      gradient.addColorStop(0.5, '#361c16b0')
      gradient.addColorStop(1, '#361c1600')
      c.fillStyle = gradient
      c.fillRect(x - 44, 0, 88, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
function permanentWay(b) {
  const gravel = new Batch()
  for (const x of tracks) {
    gravel.face(
      [
        [x - 1.98, 0.035, -295],
        [x - 1.98, 0.035, 295],
        [x + 1.98, 0.035, 295],
        [x + 1.98, 0.035, -295],
      ],
      0xffffff,
      0,
      [0, 0, 0, 149, 1, 149, 1, 0],
    )
    for (const s of sides) {
      const r = x + s * 0.838
      b.box(r, 0.094, 0, 0.085, 0.124, 590, 0x6e4835)
      b.box(r, 0.155, 0, 0.076, 0.051, 590, 0xaea9a2)
      b.box(r, 0.057, 0, 0.158, 0.026, 590, 0x403a36)
    }
    b.box(x, 5.52, 0, 0.021, 0.021, 590, 0x363837)
    for (let t = -286; t < 265; t += 40) {
      // Contact and messenger wires pass below the pedestrian overbridge.
      for (const s of sides) bar(b, x, 5.98, t + 20 + s * 20, x, 5.65, t + 20, 0.013, 0x3c4141)
      for (const dt of [-15, -10, 10, 15]) b.box(x, 5.695, t + 20 + dt, 0.013, 0.347, 0.013, 0x53585a)
    }
  }
  gravel.mesh('balastolanus', station, 2)
  for (let t = -286; t < 295; t += 40) {
    for (const x of [-14.52, 14.56]) {
      b.box(x, 3.26, t, 0.189, 6.51, 0.29, steel)
      b.box(x, 0.47, t, 0.4, 0.95, 0.5, 0x858179)
      b.box(x, 6.51, t, 0.3, 0.065, 0.39, 0x414f52)
    }
    for (const y of [5.99, 6.45]) b.box(0, y, t, 29.16, 0.083, 0.174, post)
    for (let i = 0; i < 22; i++) {
      const x = -14.5 + i * 1.32
      bar(b, x, i % 2 ? 6.45 : 5.99, t, x + 1.32, i % 2 ? 5.99 : 6.45, t, 0.027, post)
    }
    for (const x of tracks) {
      b.cyl(x, 5.54, t, 0.032, 0.48, 0x403828, 6)
      for (let j = 0; j < 3; j++) b.cyl(x, 5.79 + j * 0.054, t, 0.076, 0.033, 0x9e8a79, 8)
    }
  }
}

// OSM 140598421, 140598423 and 538891823. Keep the eastern platform
// offset to the south and an unobstructed longitudinal path on the west.
function platform(b, labels, x, width, from, to, edges) {
  const z = (from + to) / 2,
    len = to - from
  const slab = (start, end, cut = 0) => {
    const center = (start + end) / 2
    b.box(x + cut / 2, 0.658, center, width - 0.24 - cut, 1.3, end - start, 0x656561)
    b.box(x + cut / 2, 1.316, center, width - cut, 0.202, end - start, 0x968f82)
  }
  if (x < 0) {
    slab(from, -14.18)
    slab(-14.18, -9.82, 1.63)
    slab(-9.82, to)
  } else slab(from, to)
  for (let k = from; k < to; k += 3.28) {
    if (x < 0 && Math.abs(k + 12) < 2.19) continue
    b.box(x, deck, k, width - 0.14, 0.008, 0.018, 0x736e65)
  }
  for (const side of edges) {
    const rim = x + width * side * 0.5
    b.box(rim - side * 0.24, deck, z, 0.48, 0.018, len, 0xc8c6b8)
    b.box(rim - side * 0.056, deck + 0.014, z, 0.112, 0.014, len, 0xf5e8c0)
    b.box(rim - side * 0.67, deck + 0.014, z, 0.269, 0.018, len, safety)
    b.box(rim - side * 0.92, deck + 0.014, z, 0.038, 0.018, len, pearl)
    b.box(rim - side * 0.093, 1.201, z, 0.021, 0.073, len, ink)
    for (let k = from + 3; k < to; k += 8.2) {
      b.box(rim - side * 0.092, 0.65, k, 0.11, 1.13, 0.22, steel)
      b.box(rim - side * 0.066, 0.38, k, 0.043, 0.56, 0.12, slate)
    }
  }
  for (let k = from + 9; k < to - 3; k += 27) {
    if (Math.abs(k - 21) < 6 || Math.abs(k - 94) < 6 || (x < 0 && Math.abs(k + 12) < 27)) continue
    const u = x - (x < 0 ? 1.65 : 0)
    for (const s of sides) {
      b.box(u, deck + 1.24, k + s * 1.41, 0.095, 2.49, 0.083, post)
      b.box(u, deck + 0.172, k + s * 1.41, 0.163, 0.34, 0.167, ink)
      if (s === 1) b.box(u, deck + 2.6, k, 0.113, 0.572, 3.12, ink)
      sign(labels, 'nombre', u + s * 0.062, deck + 2.6, k, 3.04, 0.52, (s * PI) / 2)
    }
    if (width > 3) {
      for (const s of [-1, 1]) {
        b.box(u + 0.38, deck + 0.266, k + s * 0.83, 0.09, 0.508, 0.11, post)
      }
      for (let j = 0; j < 4; j++) b.box(u + 0.16 + j * 0.14, deck + 0.48, k, 0.116, 0.078, 2.58, enamel)
      b.box(u + 0.119, deck + 0.781, k, 0.085, 0.439, 2.58, enamel)
    }
  }
}
function canopy(b, x, w, start, end, count) {
  const span = (end - start) / count,
    mid = (start + end) / 2
  const y = 5.3
  // Folded steel butterfly roof, fascia, strips, beams and cast brackets.
  for (const s of sides) {
    const u = x + s * w * 0.5
    b.face(
      [
        [x, y - 0.43, start],
        [x, y - 0.43, end],
        [u, y, end],
        [u, y, start],
      ],
      0xa9aeac,
    )
    b.box(u, y - 0.07, mid, 0.088, 0.239, end - start, 0xd1d0c6)
    b.box(u + s * 0.045, y - 0.137, mid, 0.022, 0.093, end - start, 0x176494)
    b.box(x + s * w * 0.304, y - 0.327, mid, 0.084, 0.14, end - start, steel)
    for (let t = start + span * 0.5; t < end; t += span) {
      b.box(x + s * w * 0.29, y - 0.422, t, 0.156, 0.075, 3.2, lamp, 0, 2)
      for (const dir of sides) b.box(x + s * w * 0.29, y - 0.417, t + dir * 1.61, 0.165, 0.09, 0.069, slate)
    }
  }
  for (let j = 0; j <= count; j++) {
    const t = start + span * j
    b.cyl(x, deck, t, 0.096, 3.46, post, 8)
    b.cyl(x, deck, t, 0.165, 0.5, slate, 8)
    b.cyl(x, deck + 0.47, t, 0.183, 0.075, steel, 8)
    b.cyl(x, deck + 0.56, t, 0.136, 0.52, enamel, 8)
    for (const s of sides) {
      bar(b, x, y - 0.49, t, x + w * s * 0.5, y - 0.057, t, 0.062, post)
      bar(b, x, y - 1.25, t, x + w * s * 0.34, y - 0.242, t, 0.045, post)
      bar(b, x + w * s * 0.18, y - 0.697, t, x + w * s * 0.183, y - 0.282, t, 0.024, post)
    }
  }
}
function westEntrance(b, labels) {
  const x = -14.58,
    mid = -12
  // The canopy projects over the pavement. The piers stay inside the
  // station envelope so the west approach stays clear below it.
  for (const s of sides) {
    const z = mid + s * 12.36
    b.box(x + 1.38, 2.75, z, 3.17, 5.45, 8.22, 0xae8364)
    b.box(x + 1.38, 5.49, z, 3.44, 0.167, 8.54, 0xeee5ce)
    b.box(x + 1.38, 5.63, z, 3.32, 0.123, 8.34, slate)
    b.box(x - 0.213, 0.43, z, 0.144, 0.87, 8.3, 0x5a6062)
    b.box(x - 0.23, 3.4, z, 0.127, 0.155, 8.31, 0xe0d9c5)
    for (let j = -1; j <= 1; j++) {
      const t = z + j * 2.49
      b.box(x - 0.249, 1.99, t, 0.156, 2.32, 2.18, 0xd5cbb7)
      b.box(x - 0.334, 2.02, t, 0.032, 2.09, 1.99, ink)
      b.box(x - 0.355, 2.01, t, 0.018, 1.96, 1.88, 0x455968, 0, 3)
      for (const dz of [-0.33, 0.33]) b.box(x - 0.38, 2.03, t + dz, 0.03, 2, 0.044, 0xbbc5c7)
      b.box(x - 0.38, 2.477, t, 0.047, 0.058, 1.9, 0xbbc5c7)
      b.box(x - 0.39, 1.067, t, 0.315, 0.132, 2.124, 0xcec7b8)
      b.box(x - 0.264, 4.79, t, 0.159, 0.595, 1.74, slate)
      for (let l = 0; l < 4; l++) b.box(x - 0.367, 4.603 + l * 0.12, t, 0.058, 0.047, 1.67, steel)
    }
    b.box(x - 0.31, 3.897, z, 0.285, 0.84, 3.63, ink)
    sign(labels, s < 0 ? 'boleteria' : 'salida', x - 0.46, 3.9, z, 3.51, 0.751)
  }
  b.box(-14.02, 5.38, mid, 5.98, 0.265, 17.51, 0xc5cec9)
  b.box(-17.026, 5.391, mid, 0.108, 0.35, 17.56, 0x344f63)
  b.box(-17.088, 5.28, mid, 0.042, 0.081, 17.64, sky, 0, 2)
  b.box(-16.87, 6.349, mid, 0.45, 1.86, 10.37, slate)
  b.box(-17.104, 6.35, mid, 0.061, 1.817, 10.23, 0x042445)
  sign(labels, 'entrada', -17.14, 6.34, mid, 10.12, 1.743)
  for (const s of sides) {
    for (const q of [2.36, 5.38, 8.12]) {
      const t = mid + s * q
      b.box(x, 2.64, t, 0.24, 5.2, 0.22, slate)
      b.box(x, 0.393, t, 0.41, 0.81, 0.39, 0x898480)
      bar(b, x, 4.01, t, -16.86, 5.182, t, 0.086, post)
      b.box(-15.64, 5.166, t, 2.68, 0.088, 0.132, steel)
      if (q < 5) b.box(-14.81, 5.91, t, 4.06, 0.128, 0.09, slate)
    }
    for (const q of [1.16, 3.86, 6.62]) {
      b.box(-15.84, 5.191, mid + s * q, 0.21, 0.09, 1.637, 0xfce7ba, 0, 2)
    }
    // Stainless turnstiles and illuminated readers behind the open portal.
    for (let i = 0; i < 4; i++) {
      const t = mid + s * (0.53 + i * 1.08)
      b.box(-13.6, deck + 0.47, t, 0.956, 0.93, 0.231, 0x889598)
      b.box(-13.6, deck + 0.935, t, 1.016, 0.1, 0.237, 0xc3c8c6)
      b.box(-14.115, deck + 0.797, t, 0.07, 0.16, 0.18, 0x28e695, 0, 1)
      b.box(-13.591, deck + 0.68, t + s * 0.281, 0.042, 0.045, 0.47, 0xbeb9a9)
    }
  }
  for (let j = 0; j < 8; j++) {
    const h = ((j + 1) * deck) / 8
    b.box(-14.99 + j * 0.231, h * 0.5, mid, 0.232, h, 4.365, 0xb8b4a8)
    b.box(-15.068 + j * 0.231, h + 0.006, mid, 0.072, 0.013, 4.365, 0xe5c951)
  }
  for (const s of sides) {
    for (let i = 0; i < 12; i++)
      b.box(-14.935, 0.645, mid + s * (2.33 + i * 0.509), 0.089, 1.29, 0.054, steel)
    b.box(-14.935, 1.257, mid + s * 5.12, 0.099, 0.083, 5.81, steel)
    b.box(-14.942, 1.991, mid + s * 5.02, 0.136, 1.247, 1.32, slate)
    sign(labels, 'sube', -15.018, 2.114, mid + s * 5.02, 1.19, 0.512)
    b.box(-15.031, 1.77, mid + s * 5.02, 0.074, 0.09, 0.54, 0x67e8ba, 0, 2)
  }
  b.box(-13.27, 3.976, mid, 0.28, 0.894, 7.82, ink)
  sign(labels, 'lado', -13.424, 3.979, mid, 7.53, 0.771)
}
function passengers(root) {
  const rand = sequence(158)
  const matrix = new T.Object3D()
  for (const [i, id] of [1, 4, 7, 12, 14].entries()) {
    const geo = humanModel(id, false).geo()
    const n = 9
    for (const key of ['gait', 'leftGrip', 'rightGrip']) {
      const size = key === 'gait' ? 4 : 3
      geo.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(n * size), size))
    }
    const mesh = new T.InstancedMesh(geo, material('person'), n)
    mesh.layers.set(1)
    for (let j = 0; j < n; j++) {
      const platform = j % 3
      const x = [-10.95, -0.63, 4.76][platform] + (rand() - 0.5) * 0.56
      let z = -80 + (j * 5 + i) * 3.51 + rand() * 1.21
      if (Math.abs(z - 21) < 5) z += 6.5
      matrix.position.set(x, deck + 0.021, z)
      matrix.rotation.y = (platform === 1 ? -1 : 1) * 1.47 + (rand() - 0.5) * 1.32
      matrix.scale.setScalar(0.913 + 0.16 * rand())
      matrix.updateMatrix()
      mesh.setMatrixAt(j, matrix.matrix)
      geo.attributes.gait.setXYZW(j, rand() * 6.28, 0, 0, 0)
    }
    root.add(mesh)
  }
}

function disc(b, x, y, z, r, color, side = false, fx = 0) {
  const end = (a) => [x + (side ? 0 : r * Math.cos(a)), y + r * Math.sin(a), z + (side ? r * Math.cos(a) : 0)]
  for (let i = 0; i < 12; i++) b.face([[x, y, z], end((i * PI) / 6), end(((i + 1) * PI) / 6)], color, fx)
}

function cab(b, labels, dir, z) {
  const front = (dz) => z + dir * (12.25 + dz)
  // Inclined windshield and tapered corners.
  const rings = [
    [0.67, 1.32, 0.35, navy],
    [1.15, 1.45, 0.54, sky],
    [1.65, 1.49, 0.59, sky],
    [2.12, 1.48, 0.57, white],
    [2.23, 1.51, 0.56, ink],
    [3.61, 1.39, 0.07, ink],
    [3.89, 1.28, -0.15, sky],
    [4.075, 1.19, -0.37, pearl],
  ]
  for (let j = 1; j < rings.length; j++) {
    const [y, x, d] = rings[j - 1],
      [Y, X, D, c] = rings[j]
    b.face(
      [
        [-x, y, front(d)],
        [x, y, front(d)],
        [X, Y, front(D)],
        [-X, Y, front(D)],
      ],
      c,
    )
    for (const s of sides) {
      b.face(
        [
          [x * s, y, front(d)],
          [1.6 * s, y, front(-0.43)],
          [1.6 * s, Y, front(-0.43)],
          [X * s, Y, front(D)],
        ],
        c === ink ? sky : c,
      )
    }
  }
  for (const s of sides) {
    b.face(
      [
        [s * 0.03, 2.32, front(0.54)],
        [s * 1.36, 2.32, front(0.54)],
        [s * 1.23, 3.55, front(0.111)],
        [s * 0.03, 3.55, front(0.111)],
      ],
      0x2b4253,
      3,
    )
    bar(b, 0.3 * s, 2.34, front(0.557), 1.13 * s, 2.61, front(0.46), 0.017, ink)
    b.box(s * 1.135, 1.91, front(0.59), 0.56, 0.284, 0.054, ink)
    for (const u of [1.015, 1.255]) {
      disc(b, s * u, 1.91, front(0.62), 0.107, steel)
      disc(b, s * u, 1.91, front(0.625), 0.078, dir < 0 ? 0xffffd8 : 0xff3421, false, 1)
    }
    for (const v of [0.4, 0.88, 1.36]) {
      const x = v * s
      b.face(
        [
          [x, 1.19, front(0.553)],
          [x - 0.204 * s, 1.19, front(0.553)],
          [x - 0.489 * s, 1.55, front(0.59)],
          [x - 0.285 * s, 1.55, front(0.59)],
        ],
        white,
      )
    }
  }
  b.box(0, 3.416, front(0.163), 1.94, 0.265, 0.106, ink)
  if (dir < 0) sign(labels, 'llegada', 0, 3.41, front(0.225), 1.852, 0.187, PI)
  else sign(labels, 'id', 0, 3.41, front(0.225), 0.36, 0.2, 0)
  sign(labels, 'roca', 0, 1.899, front(0.593), 1.63, 0.202, dir < 0 ? PI : 0)
  b.box(0, 0.988, front(0.53), 0.916, 0.497, 0.342, ink)
  b.box(0, 0.972, front(0.772), 0.45, 0.263, 0.482, slate)
}

function trainCar(b, labels, leaves, glazing, n, ends) {
  const z = n * 25.6
  const interior = n === 0
  b.box(0, 1.24, z, 3.19, 0.349, 24.5, navy)
  b.box(0, 3.627, z, 3.195, 0.294, 24.5, pearl)
  b.box(0, 3.909, z, 2.48, 0.332, 24.5, 0xc1c6c6)
  for (const s of sides) {
    const x = 1.605 * s
    b.face(
      [
        [x, 3.77, z - 12.25],
        [x, 3.77, z + 12.25],
        [1.237 * s, 4.075, z + 12.25],
        [1.237 * s, 4.075, z - 12.25],
      ],
      pearl,
    )
    b.box(1.599 * s, 3.618, z, 0.035, 0.157, 24.5, sky)
    for (const q of sides) {
      const u = z + q * 8.74
      for (const gap of sides) {
        const a = u + gap * 1.23
        disc(b, 0.866 * s, 0.602, a, 0.424, ink, true)
        disc(b, 0.904 * s, 0.602, a, 0.299, slate, true)
        b.box(s * 1.039, 0.618, a, 0.367, 0.323, 0.367, post)
      }
      b.box(s * 1.02, 0.795, u, 0.268, 0.261, 3.386, ink)
    }
    // Doors on the platform side slide in two groups for the entire consist.
    for (const m of [-8.6, 0, 8.6]) {
      const t = z + m
      if (s < 0) {
        b.box(-1.528, 1.421, t, 0.191, 0.041, 1.425, safety)
        if (!interior) b.box(-0.143, 2.49, t, 0.089, 2.16, 1.62, 0x475968)
        b.box(-0.49, 3.431, t, 0.23, 0.048, 1.394, lamp, 0, 2)
        b.cyl(-0.758, 1.424, t, 0.028, 2.044, safety, 6)
      }
      for (const [index, d] of sides.entries()) {
        const leaf = s < 0 ? leaves[index] : b
        const k = t + 0.357 * d
        leaf.box(x, 2.453, k, 0.059, 2.067, 0.704, sky)
        leaf.panel(x + s * 0.031, 2.812, k, 0.542, 1.073, (s * PI) / 2, ink)
        leaf.panel(x + s * 0.035, 2.812, k, 0.459, 0.975, (s * PI) / 2, 0x284152, 3)
        leaf.panel(x + s * 0.034, 1.536, k, 0.695, 0.218, (s * PI) / 2, navy)
        leaf.panel(x + s * 0.034, 2.457, k - d * 0.334, 0.031, 2.054, (s * PI) / 2, ink)
      }
    }
    for (const q of sides) {
      const u = z + q * 4.3
      for (const [center, len] of [
        [u, 7.17],
        [z + q * 10.783, 2.934],
      ]) {
        if (interior) {
          b.box(1.562 * s, 1.913, center, 0.079, 0.967, len, white)
          b.box(1.562 * s, 3.48, center, 0.079, 0.31, len, white)
        } else b.box(1.562 * s, 2.45, center, 0.079, 2.103, len, white)
        b.panel(x, 1.536, center, len, 0.254, (s * PI) / 2, sky)
        if (!interior) b.panel(x, 2.833, center, len, 1.106, (s * PI) / 2, ink)
      }
      const panes = interior ? glazing : b
      for (let j = -1; j <= 1; j++) {
        const t = u + 2.322 * j
        panes.panel(x + s * 0.005, 2.833, t, 2.125, 0.938, (s * PI) / 2, 0x294858, 3)
        b.panel(x + s * 0.01, 3.142, t, 2.141, 0.035, (s * PI) / 2, post)
        if (interior) {
          for (const side of sides) b.box(s * 1.565, 2.853, t + side * 1.139, 0.068, 1.026, 0.182, ink)
          for (const y of [2.356, 3.332]) b.box(s * 1.553, y, t, 0.091, 0.059, 2.345, ink)
        }
      }
      panes.panel(x + s * 0.005, 2.833, z + q * 10.783, 2.34, 0.938, (s * PI) / 2, 0x294858, 3)
      if (interior) for (const side of sides) b.box(s*1.56,2.85,z+q*10.783+side*1.315,0.09,1.07,0.293,white)
      sign(labels, 'roca', x + s * 0.006, 1.948, u, 2.69, 0.31, (s * PI) / 2, 0)
      sign(labels, 'bandera', x + s * 0.006, 1.964, z + q * 10.798, 0.551, 0.201, (s * PI) / 2, 0)
    }
    b.box(0, 0.799, z + s * 3.02, 2.72, 0.525, 4.67, slate)
    b.box(0, 4.145, z + s * 5.85, 2.12, 0.223, 3.73, steel)
    for (let i = -3; i <= 3; i++) b.box(0, 4.27, z + s * 5.85 + i * 0.363, 1.89, 0.046, 0.116, slate)
  }
  if (n < ends[1]) {
    for (let j = 0; j < 6; j++)
      b.box(0, 2.47, z + 12.34 + j * 0.184, 2.663 - (j % 2) * 0.17, 2.232, 0.185, j % 2 ? slate : ink)
  }
  for (const s of sides) {
    if (n === ends[s < 0 ? 0 : 1]) cab(b, labels, s, z)
    else b.box(0, 2.54, z + s * 12.202, 3.195, 2.56, 0.087, steel)
  }
  if (n === -2 || n === 1) {
    b.box(0, 4.137, z, 1.924, 0.123, 2.735, slate)
    for (const s of sides) {
      bar(b, s * 0.45, 4.209, z + 0.88, s * 0.45, 4.82, z - 0.83, 0.048, 0x8d4628)
      bar(b, s * 0.45, 4.82, z - 0.83, s * 0.45, 5.443, z + 0.261, 0.036, post)
    }
    b.box(0, 5.466, z + 0.261, 1.967, 0.067, 0.326, ink)
  }
}

function passengerCabin(b, labels) {
  b.box(0, deck-0.033, 0, 3.08, 0.066, 24.30, 0x5c6870)
  b.box(0, 3.518, 0, 2.43, 0.077, 24.3, 0xb9bfba)
  for (let z=-11.7; z<12.2; z+=1.4) {
    for(const side of sides) b.box(side * 0.86, 3.475, z, 0.126, 0.04, 1.354, 0xeff7ed,0,4)
  }
  for (const direction of sides) {
    const z=direction*12.06
    b.box(0,2.521,z,3.053,2.22,0.102,0xc5cbc8)
    b.box(0,2.515,z-direction*0.061,0.951,2.15,0.104,0x7e8a8d)
    b.box(0,2.776,z-direction*0.128,0.512,0.657,0.032,0x313f49)
    b.box(0.33,2.35,z-direction*0.129,0.08,0.15,0.053,0xdbbc51)
    for(const side of sides){
      for(const t of [1.51,3.29,5.08,6.86]){
        const u=direction*t
        b.box(side*1.245,deck+0.367,u,0.53,0.63,1.41,0xa6aeaf,0)
        b.box(side*1.225,deck+0.655,u,0.58,0.16,1.415,0x356980,0)
        b.box(side*1.465,deck+0.91,u,0.16,0.536,1.415,0x356980,0)
        b.box(side*0.96,deck+0.8,u+0.78,0.095,0.36,0.071,0xdebd55)
        b.box(side*0.96,deck+0.954,u+0.78,0.12,0.094,0.342,0xe5ca6e)
      }
      for(const t of [1.18,7.65,9.7]) {
        const v=direction*t
        b.cyl(side*0.86,deck,v,0.035,2.084,safety,8)
        b.cyl(side*0.86,deck,v,0.059,0.045,steel,10)
      }
      b.box(side*0.78,3.37,direction*6.19,0.041,0.044,11.9,safety)
      for(let t=2.15;t<10.3;t+=0.76) {
        const v=direction*t
        for(const gap of [-0.09,0.09]) b.box(side*0.78,3.245,v+gap,0.023,0.212,0.026,steel)
        b.box(side*0.78,3.149,v,0.045,0.032,0.203,safety)
      }
      sign(labels,'roca',side*1.524,3.447,direction*4.21,1.77,0.177,-side*PI/2,1)
    }
  }
}

export function formarRoca(parent, from, to, clipLanus = false) {
  const root = group(parent)
  root.name = 'Formación Línea Roca'
  const b = new Batch(),
    labels = new Batch(),
    glazing = new Batch(),
    leaves = [new Batch(), new Batch()]
  for (let i = from; i <= to; i++) trainCar(b, labels, leaves, glazing, i, [from,to])
  b.mesh('mobile', root, 1)
  glazing.mesh('windows', root, 1)
  const inside = new Batch()
  passengerCabin(inside, labels)
  inside.mesh('salon', root, 1)
  labels.mesh('lanuspanel', root, 1)
  const doors = leaves.map((leaf) => leaf.mesh('mobile', root, 1))
  const setDoors = opening => {
    doors[0].position.z = -0.71*opening
    doors[1].position.z = 0.71*opening
  }
  if (!clipLanus) return { root, setDoors }
  // Cut the train at the scenic railway boundary, even in aerial views.
  const clipped = new Map()
  for (const mesh of root.children) {
    const src = mesh.material
    if (!clipped.has(src)) {
      const mat = src.clone()
      mat.uniforms = src.uniforms
      mat.fragmentShader = src.fragmentShader.replace(
        'void main(){',
        `void main(){ if(abs(dot(P.xz-vec2(-2.,${baseLanus}.),vec2(-.28,.96)))>294.) discard;`,
      )
      clipped.set(src, mat)
    }
    mesh.material = clipped.get(src)
  }
  return { root, setDoors }
}

export function construirEstacion() {
  if (station) return
  station = group(scene)
  station.position.set(-2, 0, baseLanus)
  station.rotation.y = -Math.asin(0.28)
  station.visible = false
  station.name = 'Estación Lanús'
  // Bake rail geometry during initial loading. Switching maps must not
  // triangulate the entire station on the first playable frame.
  equiparEstacion()
}
function equiparEstacion() {
  textures.lanuspanel = lettering()
  textures.balastolanus = ballast()
  const b = new Batch(),
    labels = new Batch()
  permanentWay(b)
  platform(b, labels, -12.4, 4.98, -148, 86, [1])
  platform(b, labels, 2.05, 8.16, -115, 139, sides)
  platform(b, labels, 15.37, 2.54, 154, 290, [-1])
  canopy(b, -12.48, 4.78, -98, -32, 8)
  canopy(b, -12.48, 4.78, 29, 81, 6)
  canopy(b, 2.02, 7.97, -97, 13, 12)
  canopy(b, 2.02, 7.97, 29, 83, 6)
  canopy(b, 15.36, 2.3, 162, 212, 6)
  westEntrance(b, labels)
  b.mesh('solid', station)
  labels.mesh('lanuspanel', station, 1)
  waiting = group(station)
  passengers(waiting)
  train = formarRoca(station, -3, 3, true)
  train.root.position.x = tracks[0]
  train.setDoors(1)
}

export function moverRocaLanus(offset, doors) {
  if (!train) return
  train.root.position.z = offset
  train.setDoors(doors)
}
export function animarTren() {
  if (!station) return
  const { x, z } = camera.position
  station.visible = Math.abs(z - baseLanus) < 755 && Math.abs(x) < 640
  if (!station.visible) return
  waiting.visible = Math.hypot(x, z - baseLanus) < 235
}
