import { batch, poly, PI } from './engine.js'

// Plaza Constitución, Buenos Aires. Original geometry based on views from
// Avenida Brasil and the historic hall.
const stone = 0xd2ad94
const pale = 0xe4c9ab
const shadow = 0xad8a76
const plinth = 0x827871
const roof = 0x363c43
const iron = 0x29363a
const glass = 0x3c4a4e
const warm = 0xfbe2ab

export function buildConstitucion(ctx, [ox, oz], yaw = 0) {
  const { barrier, label } = ctx
  const co = Math.cos(yaw),
    si = Math.sin(yaw)
  const widthScale = 1.22,
    lengthScale = 1.28
  const point = (x, z) => [
    ox + x * widthScale * co + z * lengthScale * si,
    oz - x * widthScale * si + z * lengthScale * co,
  ]
  const vertex = ([x, y, z]) => {
    const [X, Z] = point(x, z)
    return [X, y, Z]
  }
  const group = (x = 0, z = 0, range = 390, key = 'solid') => batch(key, ...point(x, z), range)
  let body = group(0, 3, 800)
  const box = (x, y, z, w, h, d, color, a = 0, fx = 0) => {
    if (w > 0.001 && h > 0.001 && d > 0.001)
      body.box(...vertex([x, y, z]), w * widthScale, h, d * lengthScale, color, yaw + a, fx)
  }
  const face = (verts, color, fx = 0) => body.face(verts.map(vertex), color, fx)
  const edge = (x, z, X, Z, r = 0.16) => barrier(...point(x, z), ...point(X, Z), r)
  const sign = (str, x, y, z, w, h, a = PI, bg = '#17282f', fg = '#eff3e8', fx = 0.8) =>
    label?.(str, ...vertex([x, y, z]), w * widthScale, h, yaw + a, bg, fg, fx)
  const paving = (a, b, c, d, y, color, key = 'stone', scale = 2.1) =>
    poly(
      group((a + b) * 0.5, (c + d) * 0.5, 430, key),
      [point(a, c), point(a, d), point(b, d), point(b, c)],
      y,
      color,
      0,
      scale,
    )

  function front(x, z, y, Y, w, color, fx = 0) {
    face(
      [
        [x + w / 2, y, z],
        [x - w / 2, y, z],
        [x - w / 2, Y, z],
        [x + w / 2, Y, z],
      ],
      color,
      fx,
    )
  }
  function archPoint(x, y, r, ry, z, i, steps) {
    const a = (i * PI) / steps
    return [x + r * Math.cos(a), y + ry * Math.sin(a), z]
  }
  function ring(x, z, y, r, ry, size, color, steps = 14) {
    for (let i = 0; i < steps; i++)
      face(
        [
          archPoint(x, y, r, ry, z, i + 1, steps),
          archPoint(x, y, r, ry, z, i, steps),
          archPoint(x, y, r + size, ry + size, z, i, steps),
          archPoint(x, y, r + size, ry + size, z, i + 1, steps),
        ],
        color,
      )
  }
  function archGlass(x, z, y, r, ry, mullions = 5, tint = glass) {
    for (let i = 0; i < 14; i++)
      face([[x, y, z], archPoint(x, y, r, ry, z, i + 1, 14), archPoint(x, y, r, ry, z, i, 14)], tint)
    for (let i = 1; i < mullions; i++) {
      const xx = r * ((i / mullions) * 2 - 1)
      const h = ry * Math.sqrt(1 - (xx / r) ** 2)
      box(x + xx, y + h * 0.5, z - 0.026, 0.065, h, 0.09, iron)
    }
    box(x, y + ry * 0.38, z - 0.029, r * 1.85, 0.07, 0.09, iron)
  }
  function window(x, z, y, Y, w, arched = false, tint = glass) {
    const r = w * 0.5,
      spring = arched ? Y - w * 0.3 : Y
    front(x, z - 0.014, y, spring, w, tint)
    if (arched) {
      archGlass(x, z - 0.016, spring, r, Y - spring, 4, tint)
      ring(x, z - 0.09, spring, r, Y - spring, 0.17, pale)
    } else box(x, Y + 0.12, z - 0.13, w + 0.33, 0.23, 0.21, pale)
    for (const s of [-1, 1]) {
      box(x + s * (r + 0.075), (y + spring) * 0.5, z - 0.083, 0.15, spring - y, 0.17, pale)
      box(x + (s * r) / 3, (y + spring) * 0.5, z - 0.043, 0.065, spring - y, 0.09, iron)
    }
    box(x, y - 0.075, z - 0.15, w + 0.35, 0.17, 0.28, pale)
    box(x, y + (spring - y) * 0.64, z - 0.075, w, 0.095, 0.12, iron)
  }
  function cornice(x, z, y, w, depth = 0.85) {
    box(x, y - 0.35, z - depth * 0.3, w, 0.19, depth, shadow)
    box(x, y - 0.13, z - depth * 0.34, w + 0.15, 0.21, depth * 1.15, pale)
    box(x, y + 0.1, z - depth * 0.39, w + 0.22, 0.18, depth * 1.32, stone)
    box(x, y + 0.22, z - depth * 0.47, w + 0.39, 0.1, depth * 1.47, pale)
  }
  function pilaster(x, z, from, to, w, c = pale) {
    box(x, (from + to) / 2, z, w * 0.66, to - from, 0.53, c)
    for (const y of [from + 0.19, to - 0.19]) {
      box(x, y, z - 0.06, w, 0.32, 0.66, c)
      box(x, y + (y > from + 1 ? 0.22 : -0.22), z - 0.11, w * 1.1, 0.17, 0.75, c)
    }
  }
  function roofLoft(x, z, rings, steps = 4, tint = roof) {
    const at = (r, i) => {
      const [y, w, d] = r
      if (steps === 4) {
        const square = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]
        const [u, v] = square[i % 4]
        return [x + w * u, y, z + d * v]
      }
      const a = (i * PI * 2) / steps
      return [x + Math.cos(a) * w, y, z + Math.sin(a) * d]
    }
    for (let j = 1; j < rings.length; j++) {
      for (let i = 0; i < steps; i++) {
        const shades = [tint, 0x4b5157, 0x41484d, 0x444a50]
        face(
          [at(rings[j - 1], i + 1), at(rings[j - 1], i), at(rings[j], i), at(rings[j], i + 1)],
          shades[(steps === 4 ? i * 3 + j : i + j) % shades.length],
        )
      }
    }
    for (let i = 0; i < steps; i++)
      face([at(rings.at(-1), i + 1), at(rings.at(-1), i), [x, rings.at(-1)[0], z]], tint)
  }
  function balustrade(a, b, z, y) {
    box((a + b) * 0.5, y, z, b - a, 0.14, 0.25, shadow)
    box((a + b) * 0.5, y + 1.02, z, b - a, 0.19, 0.33, pale)
    for (let x = a + 0.28; x < b; x += 0.58) {
      box(x, y + 0.52, z, 0.15, 0.82, 0.16, pale)
      box(x, y + 0.49, z, 0.22, 0.25, 0.23, pale)
    }
  }
  // Brasil axis. Doors are open through the masonry at the central entrance.
  for (const side of [-1, 1]) {
    const x = side * 34.5
    box(x, 11.2, 10.2, 43.6, 22.4, 17.5, stone)
    box(x, 1.34, 1.26, 43.6, 2.68, 0.65, plinth)
    edge(side * 13, 1.22, side * 56.4, 1.22)
    edge(side * 56.37, 1.22, side * 56.37, 19.1)
    edge(side * 13, 19.1, side * 56.4, 19.1)
    for (const y of [3.3, 8.6, 14.35, 21.75]) cornice(x, 1.4, y, 43.7)
    balustrade(x - 20.5, x + 20.5, 1.78, 22.1)
    for (let i = 0; i < 8; i++) {
      const xx = side * (15.5 + i * 5.24)
      window(xx, 1.32, 3.65, 7.68, i % 3 ? 2.57 : 3.06, true)
      window(xx, 1.32, 9.37, 13.49, 2.41, false, i % 2 ? 0x59645f : glass)
      window(xx, 1.32, 15.38, 20.74, 2.21, true, i % 3 ? glass : 0x6e7269)
      if (i < 7) {
        pilaster(xx + side * 2.62, 1.3, 8.92, 14.02, 0.65, stone)
        pilaster(xx + side * 2.62, 1.28, 14.85, 21.48, 0.98)
      }
      for (let y = 0.62; y < 3; y += 0.48) box(xx, y, 0.914, 4.8, 0.027, 0.09, 0x726761)
      for (const y of [8.19, 14.0, 21.29])
        for (const sx of [-1, 1]) box(xx + sx * 1.32, y, 1.21, 0.08, 0.095, 0.08, shadow)
    }
    // Raised corner pavilion, slate mansard, dormers and finials.
    const corner = side * 50.7
    box(corner, 18.82, 6.9, 12.3, 12.64, 15.4, stone)
    for (const y of [12.7, 17.08, 21.82, 24.8]) cornice(corner, -0.81, y, 12.45)
    for (const dx of [-3.41, 0, 3.41]) {
      window(corner + dx, -0.82, 13.22, 16.51, 1.82, false)
      window(corner + dx, -0.82, 17.55, 21.12, 2.18, true)
      window(corner + dx, -0.82, 22.21, 24.31, 1.32, false, 0x69726c)
    }
    for (const dx of [-5.46, -1.69, 1.69, 5.46]) pilaster(corner + dx, -0.93, 17.26, 21.57, 0.7)
    roofLoft(corner, 6.92, [
      [25, 6.55, 8.07],
      [27.8, 5.81, 6.72],
      [31.3, 3.83, 4.97],
    ])
    for (const dx of [-3.31, 0, 3.31]) {
      box(corner + dx, 27.22, -0.28, 1.72, 2.72, 1.56, stone)
      window(corner + dx, -1.07, 26.37, 28.1, 0.89, true)
      box(corner + dx, 28.65, -0.34, 1.94, 0.17, 1.67, pale)
    }
    for (const dx of [-5, 5])
      body.cyl(...vertex([corner + dx, 24.8, -0.41]), 0.25, 1.27, pale, 8, 0, 0.05)
    const wingRoof = side * 29.81
    roofLoft(wingRoof, 10.5, [
      [22.2, 14.4, 8.73],
      [24.75, 13.91, 6.61],
      [26, 13.48, 5.15],
    ])
  }
  // Sculpted entrance and clock. The lower piers are interrupted at five bays.
  const archZ = -0.72
  const openings = [-9, -4.5, 0, 4.5, 9]
  const ar = 1.76,
    spring = 4.38
  let start = -13
  for (const x of openings) {
    const left = x - ar,
      right = x + ar
    box((start + left) / 2, 4.0, archZ + 0.38, left - start, 8, 0.77, stone)
    edge(start, archZ, left, archZ)
    for (let i = 0; i < 16; i++) {
      const a = archPoint(x, spring, ar, 1.66, archZ, i, 16)
      const b = archPoint(x, spring, ar, 1.66, archZ, i + 1, 16)
      face([a, b, [b[0], 8, archZ], [a[0], 8, archZ]], stone)
      face([a, [a[0], a[1], archZ + 0.78], [b[0], b[1], archZ + 0.78], b], pale)
    }
    for (const s of [-1, 1]) pilaster(x + s * (ar + 0.23), archZ, 0, spring, 0.31)
    ring(x, archZ - 0.06, spring, ar, 1.66, 0.29, pale, 16)
    box(x, spring + 1.8, archZ - 0.315, 0.43, 0.65, 0.33, pale)
    start = right
  }
  edge(start, archZ, 13, archZ)
  box((start + 13) / 2, 4, archZ + 0.38, 13 - start, 8, 0.77, stone)
  box(0, 15.02, archZ + 0.63, 27.1, 14.16, 1.29, stone)
  for (const y of [8.1, 14.78, 21.6]) cornice(0, archZ - 0.03, y, 27.9)
  for (const x of [-12.52, -7.15, 7.15, 12.52]) pilaster(x, archZ - 0.03, 15.58, 21.3, 0.91)
  for (const x of [-10.02, 10.02]) {
    window(x, archZ - 0.085, 9.0, 13.97, 2.5, true)
    window(x, archZ - 0.092, 15.73, 20.31, 2.49, true)
  }
  window(0, archZ - 0.089, 9.08, 14.11, 10.72, true, 0x647375)
  sign('ESTACIÓN PLAZA CONSTITUCIÓN', 0, 7.43, archZ - 0.14, 23.5, 0.87, PI, '#d3af97', '#752c31', 0.17)
  const clockY = 18.1,
    clockZ = archZ - 0.21
  const disk = (r, z, c) => {
    for (let i = 0; i < 32; i++) {
      const a = (i / 16) * PI,
        b = ((i + 1) / 16) * PI
      face(
        [
          [0, clockY, z],
          [Math.cos(b) * r, clockY + Math.sin(b) * r, z],
          [Math.cos(a) * r, clockY + Math.sin(a) * r, z],
        ],
        c,
      )
    }
  }
  disk(1.42, clockZ, 0x846c57)
  disk(1.22, clockZ - 0.012, 0xece0c5)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      c = Math.sin(a),
      s = Math.cos(a)
    box(
      c * 1.04,
      clockY + s * 1.04,
      clockZ - 0.05,
      Math.abs(s) > 0.7 ? 0.052 : 0.19,
      Math.abs(s) > 0.7 ? 0.19 : 0.052,
      0.053,
      iron,
    )
  }
  for (const [x, y, w, h] of [
    [-0.34, -0.12, 0.72, 0.08],
    [0, 0.39, 0.085, 0.85],
  ])
    box(x, clockY + y, clockZ - 0.078, w, h, 0.041, iron)
  box(0, 22.1, 5.6, 26.8, 1.26, 13.94, pale)
  box(0, 22.64, 5.6, 25.45, 0.75, 12.32, shadow)
  roofLoft(
    0,
    5.3,
    [
      [22.5, 12.8, 7.0],
      [25.8, 11, 6.5],
      [29.45, 8.2, 5.3],
      [32.55, 5.2, 3.85],
      [34.55, 2.62, 2.45],
      [35.39, 1.46, 1.5],
    ],
    20,
  )
  body.cyl(...vertex([0, 35.35, 5.3]), 0.31, 1.86, pale, 10, 0, 0.041)
  for (const x of [-12.21, 12.21]) box(x, 23.21, 0, 0.63, 1.4, 0.63, pale)
  // Side walls and pedestrian-only approach. Leave Avenida Brasil clear.
  for (const side of [-1, 1]) {
    const x = 20 * side
    box(x, 7.58, 33, 1.15, 15.17, 45, pale, 0, 6)
    edge(x, 10.5, x, 55.5)
    edge(side * 13, 1.2, side * 19.43, 10.52)
    box(24.2 * side, 4.74, 36, 7.73, 9.48, 37, stone)
    edge(28.1 * side, 18.5, 28.1 * side, 54.52)
    for (const z of [25, 34, 43, 51]) {
      box(28.14 * side, 6.2, z, 0.16, 3.35, 4.23, glass)
      box(28.29 * side, 4.48, z, 0.21, 0.19, 4.6, pale)
    }
  }
  paving(-59, 59, -7.04, 2, 0.062, [0.91, 0.85, 0.8])
  for (const x of [
    -52, -49, -46, -43, -40, -37, -34, -31, -28, -25, -22, -19, -16, -13, -10, -7, -4, -1, 2, 5, 8, 11,
    14, 17, 20, 23, 26, 29, 32, 35, 38, 41, 44, 47, 50,
  ]) {
    body.cyl(...vertex([x, 0.06, -5.17]), 0.105, 0.86, iron, 8)
    box(x, 0.815, -5.17, 0.22, 0.063, 0.13, 0xeceade)
    edge(x, -5.17, x, -5.17, 0.11)
  }

  body = group(0, 31, 310)
  if (ctx.lights) {
    for (const x of [-11, 11]) for (const z of [7, 19, 31, 43, 54]) ctx.lights.push(vertex([x, 5.5, z]))
  }
  paving(-19.46, 19.46, -0.73, 57.19, 0.071, [0.91, 0.78, 0.68], 'floor', 2.42)
  const floorLine = (x, z, w, d, color) =>
    paving(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0.0748, color, 'mark')
  for (const x of [-17.34, -14.33, -6.16, 6.16, 14.33, 17.34]) floorLine(x, 28.4, 0.1, 54.3, 0x977f6c)
  for (let z = 2; z < 55; z += 4) {
    floorLine(0, z, 37, 0.11, 0x9a8171)
    for (const x of [-13.24, 0, 13.24]) {
      box(x, 0.074, z, 0.68, 0.014, 0.68, 0xaa907c, PI * 0.25)
      box(x, 0.083, z, 0.405, 0.009, 0.405, 0xd2b28f, PI * 0.25)
      box(x, 0.09, z, 0.167, 0.006, 0.167, 0x8e7363, PI * 0.25)
    }
  }
  // Deep coffered barrel vault, glazed ridgelights and stone ribs.
  const springing = 11.7
  const vault = (i, z, scale = 1) => [
    Math.cos((i / 26) * PI) * 19.65 * scale,
    springing + Math.sin((i / 26) * PI) * 10.35 * scale,
    z,
  ]
  for (let z = 1; z < 54; z += 6) {
    for (let i = 0; i < 26; i++) {
      const a = vault(i, z),
        b = vault(i + 1, z),
        c = vault(i + 1, z + 6),
        d = vault(i, z + 6)
      const sky = i >= 11 && i <= 14 && z >= 13 && z <= 43
      face([a, b, c, d], sky ? 0xadc5ce : i % 3 ? 0xc5ab90 : 0xc8af97, sky ? 1 : 6)
      const A = vault(i, z + 0.42, 0.979),
        B = vault(i + 1, z + 0.42, 0.979)
      const C = vault(i + 1, z + 5.58, 0.979),
        D = vault(i, z + 5.58, 0.979)
      const O = vault(i, z + 0.1, 0.993),
        P = vault(i + 1, z + 0.1, 0.993)
      const Q = vault(i + 1, z + 5.9, 0.993),
        R = vault(i, z + 5.9, 0.993)
      if (!sky) {
        face([O, P, B, A], pale, 6)
        face([D, C, Q, R], pale, 6)
        face([O, A, D, R], shadow, 6)
        face([B, P, Q, C], shadow, 6)
      } else {
        face([A, B, C, D], 0xbdd5db, 0.67)
        face([O, A, D, R], 0x638187, 6)
        face([B, P, Q, C], 0x638187, 6)
        face(
          [
            vault(i, z + 2.9, 0.976),
            vault(i + 1, z + 2.9, 0.976),
            vault(i + 1, z + 3.04, 0.976),
            vault(i, z + 3.04, 0.976),
          ],
          iron,
        )
      }
      face(
        [
          vault(i, z - 0.14, 0.962),
          vault(i + 1, z - 0.14, 0.962),
          vault(i + 1, z + 0.17, 0.962),
          vault(i, z + 0.17, 0.962),
        ],
        pale,
        6,
      )
    }
  }
  // Seal the ends with lunettes; the clear lower opening leads to the platforms.
  for (const z of [1.02, 55.01]) {
    for (let i = 0; i < 26; i++) {
      const p = vault(i, z),
        q = vault(i + 1, z)
      face([p, q, [q[0], springing, z], [p[0], springing, z]], i < 4 || i > 21 ? pale : 0xa5b7bb, 0.45)
      if (i % 2 === 0) box(p[0], (p[1] + springing) / 2, z, 0.145, p[1] - springing, 0.16, iron)
    }
    box(0, springing + 0.29, z, 39.1, 0.38, 0.28, pale)
    box(0, springing + 2.17, z, 37.2, 0.16, 0.19, iron)
  }
  for (const s of [-1, 1]) {
    for (const [y, w, h] of [
      [1.22, 0.42, 0.18],
      [4.28, 0.36, 0.16],
      [10.6, 0.43, 0.25],
      [11.24, 0.52, 0.16],
    ]) {
      box(s * 19.39, y, 29.5, w, h, 49.82, y > 2 ? pale : plinth, 0, 6)
    }
    for (const z of [6.55, 13, 19, 25, 31, 37, 43, 49, 54]) {
      const x = s * 19.34
      box(x, 5.8, z, 0.46, 11.58, 0.72, pale)
      box(x - s * 0.16, 0.42, z, 0.88, 0.79, 1.12, shadow)
      box(x - s * 0.17, 11.27, z, 0.89, 0.61, 1.17, pale)
      box(x - s * 0.31, 6.14, z, 0.37, 0.48, 0.6, iron)
      box(x - s * 0.46, 6.13, z, 0.24, 0.37, 0.42, warm, 0, 4)
    }
    for (const z of [9.72, 16, 22, 28, 34, 40, 46, 51.78]) {
      const x = s * 19.39,
        y = 8.82
      box(x, 7.43, z, 0.065, 2.78, 3.74, 0x8e9892, 0, 2)
      const p = (i, r, h) => [
        x - s * 0.043,
        y + Math.sin((i / 12) * PI) * h,
        z + Math.cos((i / 12) * PI) * r,
      ]
      for (let i = 0; i < 12; i++) {
        face([[x - s * 0.038, y, z], p(i, 1.86, 1.51), p(i + 1, 1.86, 1.51)], 0x8e9892, 2)
        face([p(i, 1.86, 1.51), p(i + 1, 1.86, 1.51), p(i + 1, 2.04, 1.69), p(i, 2.04, 1.69)], pale, 6)
      }
      for (const dz of [-1.89, -0.63, 0.63, 1.89])
        box(
          x - s * 0.057,
          y - (Math.abs(dz) > 1 ? 1.4 : 0.71),
          z + dz,
          0.09,
          Math.abs(dz) > 1 ? 2.9 : 4.24,
          0.1,
          Math.abs(dz) > 1 ? pale : iron,
        )
      for (const low of [7.5, 8.82]) box(x - s * 0.061, low, z, 0.078, 0.089, 3.8, iron)
      box(x - s * 0.104, 5.99, z, 0.39, 0.19, 4.04, pale, 0, 6)
    }
    for (const z of [12.43, 27.22, 43.0]) {
      const x = s * 16.91
      box(x, 1.8, z, 3.68, 3.45, 7.23, s > 0 ? 0x747665 : 0x5d6d70)
      box(x - s * 1.84, 1.74, z, 0.11, 2.2, 6.83, 0x495b5a)
      for (const dz of [-3.27, -2.18, -1.09, 0, 1.09, 2.18, 3.27])
        box(x - s * 1.923, 1.83, z + dz, 0.105, 2.01, 0.074, iron)
      for (const dz of [-2.58, -1.64, -0.7, 0.4, 1.26, 2.34, 2.97]) {
        const c = dz % 0.5 > 0.1 ? 0xa47953 : 0xbfb487
        box(x - s * 1.925, 1.2, z + dz, 0.164, 0.37, 0.26, c)
        box(x - s * 1.927, 1.61, z + dz - 0.23, 0.158, 0.31, 0.22, 0xc7baa2)
      }
      box(x - s * 1.97, 0.86, z, 0.34, 0.17, 6.92, 0xbca988)
      box(x - s * 1.77, 2.87, z, 0.41, 0.13, 6.88, warm, 0, 4)
      edge(x - s * 1.99, z - 3.61, x - s * 1.99, z + 3.61)
      edge(x - s * 1.99, z - 3.61, x + s * 1.85, z - 3.61)
      edge(x - s * 1.99, z + 3.61, x + s * 1.85, z + 3.61)
      sign(
        z < 13 ? (s > 0 ? 'BOLETERÍAS' : 'INFORMES') : z < 30 ? 'CAFETERÍA' : 'KIOSCO',
        x - s * 1.91,
        3.24,
        z,
        5.47,
        0.54,
        (-s * PI) / 2,
      )
    }
  }
  for (const x of [-8.7, 8.7]) {
    box(x, 4.86, 38.02, 0.12, 3.68, 0.12, iron)
    sign('LÍNEA ROCA   ·   PRÓXIMAS SALIDAS', x, 3.54, 37.94, 9.72, 1.1)
    sign(
      x < 0 ? 'LANÚS      ANDÉN  4' : 'TEMPERLEY      ANDÉN  6',
      x,
      2.77,
      37.93,
      9.72,
      0.51,
      PI,
      '#18252d',
      '#ffd78e',
    )
  }
  sign('ANDENES   ·   LÍNEA ROCA', 0, 7.7, 54.9, 21, 1.28)
  box(0, 8.25, 55.1, 39.7, 0.48, 0.86, pale)
  for (let x = -15; x < 16; x += 3.9) {
    box(x, 0.57, 53.64, 0.52, 1.13, 1.32, 0x7a8385)
    box(x, 1.15, 53.26, 0.24, 0.08, 0.26, 0x85df9c, 0, 3.6)
    edge(x, 52.99, x, 54.29, 0.26)
  }

  body = group(0, 106, 365)
  paving(-25, 25, 55, 166, 0.074, [0.84, 0.84, 0.8], 'stone', 2.67)
  for (const x of [-19.13, -7.31, 8.53, 20.37]) {
    paving(x - 1.75, x + 1.75, 61.0, 164, 0.08, [0.33, 0.34, 0.33], 'road', 2.5)
    for (const side of [-1, 1]) {
      box(x + side * 0.83, 0.2, 112.5, 0.075, 0.14, 101.92, 0x675d57)
      box(x + side * 0.83, 0.279, 112.5, 0.061, 0.033, 101.92, 0xc2c0b9)
      edge(x + side * 1.77, 61.08, x + side * 1.77, 164, 0.04)
      floorLine(x + side * 2.11, 112.94, 0.13, 103.0, 0xf4c04f)
    }
    edge(x - 1.8, 61.1, x + 1.8, 61.1)
    for (let z = 62.1; z < 163.9; z += 1.22) box(x, 0.12, z, 2.53, 0.11, 0.23, 0x65584c)
    box(x, 0.66, 61.25, 2.37, 0.84, 0.43, 0x804b40)
  }
  // Platform canopy groups with riveted ribs and diffused light.
  for (const x of [-13, 1, 14.76]) {
    box(x, 6.67, 109, 8.24, 0.17, 101.8, 0x727572)
    for (const side of [-1, 1]) {
      box(x + side * 3.99, 6.5, 109, 0.19, 0.39, 101.8, iron)
      for (let z = 64; z < 159; z += 8.5) {
        box(x + side * 2.43, 3.3, z, 0.17, 6.6, 0.19, iron)
        box(x + side * 2.43, 0.43, z, 0.37, 0.86, 0.37, stone)
        edge(x + side * 2.43, z, x + side * 2.43, z, 0.19)
        box(x + side * 1.14, 6.45, z + 2.3, 0.109, 0.12, 3.4, warm, 0, 3.1)
      }
    }
    for (const z of [64.28, 95.8, 128.02, 153.87]) {
      box(x, 0.56, z, 0.49, 0.15, 2.68, 0x667273)
      box(x - 0.19, 0.9, z, 0.096, 0.57, 2.66, 0x5e6666)
    }
  }
  sign('4   ·   LANÚS', 1, 3.63, 64, 5.35, 0.7)
  sign('2   ·   ROCA', -13, 3.63, 64, 5.35, 0.7)
  sign('6   ·   TEMPERLEY', 14.76, 3.63, 64, 5.35, 0.7)
  edge(-25.35, 54.95, -25.35, 166)
  edge(25.35, 54.95, 25.35, 166)
  edge(-25.35, 166, 25.35, 166)
  for (const x of [-25.35, 25.35]) {
    box(x, 1.08, 110.475, 0.12, 2.16, 111.03, iron)
    box(x, 2.27, 110.475, 0.19, 0.23, 111.03, plinth)
  }

  // Parked Roca consist behind the platform edge. Streets and halls stay at
  // ground level, so the locomotion controller does not need a new mode.
  body = group(8.5, 104, 310)
  const navy = 0x146088,
    blue = 0x5095be,
    pearl = 0xcbd4d6
  for (let n = 0; n < 4; n++) {
    const x = 8.53,
      z = 74.17 + n * 19.18
    box(x, 1.1, z, 2.55, 0.44, 18.61, iron)
    box(x, 2.39, z, 2.53, 2.45, 18.61, pearl)
    box(x, 3.72, z, 2.1, 0.27, 18.61, 0xb8c4c6)
    box(x, 1.04, z + 9.52, 1.25, 0.37, 0.82, iron)
    for (const s of [-1, 1]) {
      box(x + s * 1.274, 1.49, z, 0.023, 0.43, 18.63, navy)
      box(x + s * 1.28, 3.31, z, 0.035, 0.13, 18.64, blue)
      for (const d of [-6.49, 0, 6.49]) {
        box(x + s * 1.289, 2.33, z + d, 0.044, 1.98, 1.29, blue)
        box(x + s * 1.321, 2.7, z + d, 0.038, 0.96, 1.1, 0x344852)
        box(x + s * 1.354, 2.31, z + d, 0.035, 1.93, 0.037, iron)
        box(x + s * 1.351, 1.363, z + d, 0.041, 0.068, 1.22, 0xe7b841)
      }
      for (const d of [-8.02, -4.54, -2.0, 2.0, 4.54, 8.02]) {
        box(x + s * 1.301, 2.66, z + d, 0.062, 1.0, 1.875, iron)
        box(x + s * 1.325, 2.66, z + d, 0.052, 0.873, 1.748, 0x415862)
        box(x + s * 1.362, 2.61, z + d, 0.019, 0.029, 1.72, 0x60737c)
      }
      for (const d of [-7.29, -5.92, 5.92, 7.29]) {
        box(x + s * 0.9, 0.58, z + d, 0.34, 0.7, 0.76, iron)
        box(x + s * 0.93, 0.63, z + d, 0.32, 0.27, 0.56, 0x596164)
      }
    }
    if (n === 0) {
      const nose = z - 9.322
      box(x, 1.8, nose - 0.11, 2.49, 0.88, 0.26, blue)
      box(x, 3.19, nose - 0.05, 2.45, 0.67, 0.26, pearl)
      box(x, 2.68, nose - 0.19, 2.15, 0.83, 0.11, iron)
      for (const s of [-1, 1]) {
        box(x + s * 0.542, 2.67, nose - 0.254, 0.97, 0.73, 0.04, 0x344952)
        box(x + s * 0.884, 1.73, nose - 0.27, 0.28, 0.17, 0.083, 0xf84f33, 0, 3.3)
      }
      box(x, 0.985, nose - 0.27, 0.56, 0.31, 0.65, iron)
      sign('TRENES ARGENTINOS', x, 3.23, nose - 0.26, 1.85, 0.29)
    }
  }
}
