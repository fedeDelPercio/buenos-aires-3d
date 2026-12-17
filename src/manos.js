import { T } from './engine.js'
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const { sin, cos, PI } = Math
const skin = 0xc78563,
  flush = 0xc77a59
const steel = 0x929fa5,
  strap = 0x242a31
// Hand coordinates in millimetres. The back of the hand faces +Z, with +Y along
// the fingers. A shared mesh for each grip is reflected to make the left hand.
function sculpt() {
  const vertices = [],
    colors = [],
    indices = []
  const color = new T.Color()
  const vert = (p, c, light = 1) => {
    color.setHex(c).multiplyScalar(light)
    vertices.push(p.x * 0.001, p.y * 0.001, p.z * 0.001)
    colors.push(color.r, color.g, color.b)
  }
  function grid(m, n, point, wrap = true) {
    const start = vertices.length / 3
    for (let i = 0; i <= m; i++)
      for (let j = 0; j < (wrap ? n : n + 1); j++) {
        point(i, j)
        if (i > 0 && j < n) {
          const w = wrap ? n : n + 1
          const a = start + (i - 1) * w + j,
            b = start + (i - 1) * w + ((j + 1) % w)
          indices.push(a, a + w, b, b, a + w, b + w)
        }
      }
  }
  // Sweep soft elliptical cross-sections along each finger's centre line.
  function sweep(rows, base, sub = 14, axis = V(1), flute = 0) {
    const centers = rows.map(([x, y, z]) => V(x, y, z))
    let tangent, lateral, back
    grid(rows.length - 1, sub, (i, j) => {
      const [x, y, z, rx, rz, shade = 1, c = base] = rows[i]
      if (!j) {
        tangent = centers[Math.min(i + 1, rows.length - 1)]
          .clone()
          .sub(centers[Math.max(0, i - 1)])
          .normalize()
        back = V().crossVectors(axis, tangent).normalize()
        lateral = V().crossVectors(tangent, back)
      }
      const a = (j * PI * 2) / sub,
        k = 1 + flute * cos(a * 32)
      const pt = centers[i]
        .clone()
        .addScaledVector(lateral, k * rx * cos(a))
        .addScaledVector(back, k * rz * sin(a))
      vert(pt, c, shade * (0.965 + 0.035 * sin(a)) * (1 + flute * 4 * cos(a * 32)))
    })
    return { tangent, lateral, back }
  }
  function oval(x, y, z, rx, ry, rz, c, axis = V(1), up = V(0, 1), out = V(0, 0, 1), n = 16) {
    grid(9, n, (i, j) => {
      const u = PI * (i / 9 - 0.5),
        a = (2 * PI * j) / n
      vert(
        V(x, y, z)
          .addScaledVector(axis, rx * cos(u) * cos(a))
          .addScaledVector(up, ry * sin(u))
          .addScaledVector(out, rz * cos(u) * sin(a)),
        c,
        0.92 + 0.08 * sin(a),
      )
    })
  }
  function line(p, q, r, c) {
    const axis = Math.abs(p[0] - q[0]) > Math.abs(p[1] - q[1]) ? V(0, 1) : V(1)
    sweep(
      [
        [...p, r, r],
        [...q, r, r],
      ],
      c,
      6,
      axis,
    )
  }
  function geo() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return { sweep, oval, line, geo, grid, vert, count: () => vertices.length / 3 }
}
// The thumb rests across the folded index and middle fingers. Sculpt the
// ridges into the back of the hand so the knuckles have no intersecting caps.
function clenched() {
  const { grid, vert, sweep, oval, geo, count } = sculpt()
  const fingers = [
    [-30, 28, 10.8, 34],
    [-9, 30, 11, 36],
    [12, 26, 10.1, 34],
    [31, 20, 9.2, 30],
  ]
  const palm = [
    // centre Y, width, depth, dorsal offset, raised knuckles, colour
    [-145, 30, 21, 0, 0, 0.58],
    [-123, 32, 22, 0, 0, 0.76],
    [-104, 31, 21, 0, 0, 0.94],
    [-83, 29, 20, 0, 0, 0.98],
    [-69, 29.5, 20.5, 0, 0, 0.99],
    [-56, 31, 21, 0, 0, 0.98],
    [-44, 33, 21, 0, 0, 0.96],
    [-31, 36, 20, 0, 0.1, 0.99],
    [-15, 40, 21, -3, 0.15, 1],
    [0, 42, 22, -5, 0.2, 1],
    [13, 42, 21, -6, 0.45, 1],
    [20, 41.5, 17, -4, 0.85, 1],
    [26, 40.5, 12, -2, 1, 1.01],
    [31, 38, 9, -3, 0.8, 0.98],
    [33, 34, 4, -5, 0.45, 0.92],
    [33, 0.01, 0.01, -6, 0, 0.8],
  ]
  grid(palm.length - 1, 64, (i, j) => {
    const [cy, w, h, cz, raised, light] = palm[i]
    const a = (j * 2 * PI) / 64
    const arc = Math.abs(sin(a)) ** (cy < -39 ? 1 : 0.68) * Math.sign(sin(a))
    const x = w * cos(a)
    let ridge = 0
    for (const [fx] of fingers) {
      const dx = x - fx * Math.min(1, (cy + 100) / 115)
      ridge += Math.exp((-dx * dx) / (raised > 0.3 ? 59 : 26))
    }
    const y = cy - Math.max(0, x / 37) ** 2 * raised * 10
    const base = Math.exp(-((y + 9) ** 2) / 840) * Math.max(0, -cos(a)) * Math.max(0, -arc)
    const z = cz + h * arc + Math.max(0, arc) * raised * 5.3 * ridge - base * 17
    vert(
      V(x - base * 12, y, z),
      cy >= 22 ? 0xc68060 : skin,
      light * (0.93 + 0.058 * arc + raised * 0.07 * ridge),
    )
  })
  const palmEnd = count()
  for (const [x, y, r, d] of fingers) {
    const rows = [
      // Section along the bent phalanges, with a crease on each joint.
      [x * 0.92, y - 12, 1, 0.78, 1, 0.91],
      [x, y - 6, 2, 1.01, 1.05, 1.04],
      [x, y - 3, 0, 1.01, 1.06, 1.05],
      [x, y, -4, 1, 1.04, 1.02],
      [x, y + 1, -10, 0.98, 0.99, 0.98],
      [x, y + 1, -d + 12, 0.96, 0.92, 0.9],
      [x, y, -d + 5, 1, 0.98, 0.98],
      [x, y - 2, -d + 1, 1, 0.97, 0.92],
      [x, y - 5, -d - 1, 0.98, 0.97, 1],
      [x, y - 6, -d - 1, 0.98, 0.94, 0.76],
      [x, y - 7, -d - 1, 0.98, 0.97, 0.94],
      [x, y - 15, -d - 2, 0.94, 0.91, 0.88],
      [x * 0.98, y - 25, -d, 0.92, 0.9, 0.85],
      [x * 0.97, y - 29, -d + 2, 0.9, 0.85, 0.76],
      [x * 0.95, y - 33, -d + 9, 0.85, 0.81, 0.7],
      [x * 0.91, y - 37, -d + 21, 0.35, 0.36, 0.68],
    ]
    sweep(
      rows.map(([x, y, z, w, h, l]) => [x, y, z, r * w, r * h, l]),
      0xc9815f,
      18,
    )
  }
  // Opposed thumb. Its nail follows the distal segment, away from the palm.
  const thumb = [
    [-18, -40, -4, 13, 12, 0.91],
    [-21, -32, -8, 14, 14, 0.92],
    [-27, -18, -13, 16, 16, 0.99],
    [-34, -4, -21, 16, 16, 1.02],
    [-37, 4, -30, 14.5, 13.5, 1.03],
    [-34, 9, -39, 12.9, 12, 0.99],
    [-28, 12, -44, 12.3, 11, 0.98],
    [-23, 14, -47, 12, 10, 1.02],
    [-20, 15, -48, 12, 10.1, 0.96],
    [-19, 15.5, -48.4, 11.8, 9.8, 0.77],
    [-18, 16, -48.8, 11.9, 10, 1],
    [-12, 18.7, -50, 11, 9.5, 1],
    [-6, 21, -51, 10.6, 9, 1.01],
    [-2, 22.5, -51, 9, 7.5, 1],
    [1, 23.5, -51, 5.6, 5.7, 0.97],
    [2.5, 24, -51, 0.05, 0.05, 0.91],
  ]
  const thumbStart = count()
  sweep(thumb, skin, 24, V(-0.25, 1, 0))
  const across = V(-0.35, 0.94, 0),
    along = V(0.94, 0.35, -0.1)
  const out = V().crossVectors(across, along).normalize()
  oval(-8.5, 20, -58, 7.2, 8, 2.3, 0xe49e87, across, along, out)
  oval(-3.3, 22.2, -58.4, 4.5, 1, 1.72, 0xedbb9f, across, along, out)
  const mesh = geo()
  // Let the thumb and palm share a smooth highlight at the thenar eminence.
  // Only the root is blended, keeping the folds of the fingers distinct.
  const { position, normal } = mesh.attributes
  const p = V(),
    n = V(),
    smooth = V()
  for (const [start, end] of [
    [0, palmEnd],
    [thumbStart, thumbStart + 24 * 5],
  ]) {
    for (let i = start; i < end; i++) {
      p.fromBufferAttribute(position, i)
      const blend = 1 - Math.hypot((p.x + 0.036) / 0.021, (p.y + 0.012) / 0.035, (p.z + 0.019) / 0.029)
      if (blend <= 0) continue
      n.fromBufferAttribute(normal, i)
      smooth.set(p.x + 0.019, (p.y - 0.002) * 0.48, p.z + 0.005).normalize()
      n.lerp(smooth, Math.min(1, blend * 1.6)).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
  }
  return mesh
}
function hand(kind) {
  const { sweep, oval, line, geo } = sculpt()
  const point = kind === 'point',
    cup = kind === 'cafe',
    wheel = kind === 'wheel',
    pizza = kind === 'pizza',
    push = kind === 'push'
  const pay = kind === 'pay'
  const wrap = wheel || cup
  // Wrist, the heel of the palm, metacarpals and knuckle line.
  sweep(
    [
      [0, -80, 0, 0.01, 0.01, 0.93],
      [0, -76, 0, 18, 13, 0.97],
      [0, -68, 0, 28, 19, 0.99],
      [0, -53, 0, 31, 20],
      [0, -40, 0, 34, 19, 0.97],
      [-2, -26, -1, 39, 19, 1.03],
      [-1, -12, -1, 42, 19],
      [0, 3, 0, 43, 17, 1.01],
      [0, 17, 0, 42, 15.2, 0.98],
      [0, 24, 0, 40, 13, 0.95],
      [0, 29, -1, 32, 10, 0.94, flush],
      [0, 33, -1, 18, 6, 0.76],
      [0, 34, -1, 0.1, 0.1, 0.76],
    ],
    skin,
    28,
  )
  oval(-24, -14, -8, 21, 28, 14, skin)
  const nail = (center, f, rad, len) => {
    const { lateral, back, tangent } = f
    const pt = center.clone().addScaledVector(back, rad * 0.884)
    oval(...pt.toArray(), rad * 0.69, len, rad * 0.179, 0xd9967e, lateral, tangent, back)
    pt.addScaledVector(tangent, len * 0.68)
    oval(...pt.toArray(), rad * 0.51, len * 0.19, rad * 0.115, 0xe5b095, lateral, tangent, back)
  }
  for (let i = 0; i < 4; i++) {
    const x = [-30, -9, 12, 31][i],
      y = [21, 24, 21, 15][i],
      r = [10.6, 11, 10.1, 9.3][i],
      length = [81, 88, 81, 68][i]
    const angle = point
      ? i === 0
        ? [0.02, 0.04, 0.06]
        : [1.23, 2.71, 3.83]
      : wheel
        ? [0.78, 1.96, 3.28]
        : cup
          ? [0.54, 1.19, 1.91]
          : pay
            ? [0.046, 0.055, 0.097]
            : pizza
              ? [0.12, 0.19, 0.41]
              : push
                ? [0.045, 0.06, 0.095]
                : [0.66 + 0.089 * i, 1.43 + 0.18 * i, 1.91 + 0.19 * i]
    const spread = (i - 1.38) * (push ? 0.125 : point && i === 0 ? 0.023 : wrap ? 0.011 : 0.046)
    const paths = []
    let pt = V(x, y, 1)
    const row = (size, shade, c = skin) => paths.push([...pt.toArray(), r * size, r * size * 0.98, shade, c])
    paths.push([x * 0.88, y - 15, -1, r * 0.76, r * 0.87, 0.91])
    row(1.053, 0.99)
    const base = pt.clone()
    let last
    for (let k = 0; k < 3; k++) {
      const dir = V(spread, cos(angle[k]), -sin(angle[k])).normalize()
      const size = length * [0.46, 0.303, 0.237][k]
      pt.addScaledVector(dir, size * 0.25)
      row(1 - k * 0.085, 0.96)
      pt.addScaledVector(dir, size * 0.46)
      row(0.904 - k * 0.052, 1)
      pt.addScaledVector(dir, size * 0.23)
      row(0.946 - k * 0.069, k < 2 ? 0.91 : 1, k < 2 ? flush : skin)
      pt.addScaledVector(dir, size * 0.06)
      row(0.948 - k * 0.083, k < 2 ? 0.96 : 1.045, k < 2 ? flush : skin)
      last = dir
    }
    const tip = pt.clone().addScaledVector(last, -3.2)
    pt.addScaledVector(last, r * 0.34)
    row(0.664, 1.05, flush)
    pt.addScaledVector(last, r * 0.254)
    row(0.43, 1.04, flush)
    pt.addScaledVector(last, r * 0.119)
    row(0.14, 0.97, flush)
    pt.addScaledVector(last, 0.12)
    row(0.005, 0.92)
    const frame = sweep(paths, skin)
    nail(tip, frame, r * 0.85, r * 0.671)
    // Dorsal knuckle cap and shallow tendons.
    oval(x, y - 1, 6, r * 1.052, 13, 8.96, 0xc37b59)
    const bx = base.x * 0.59
    sweep(
      [
        [bx * 0.65, -43, 16.5 - 3 * Math.abs(bx / 22), 0.08, 0.08],
        [bx, -19, 17 - 3 * Math.abs(bx / 22), 2.46, 1.15],
        [base.x * 0.85, 6, 15.15 - 5.6 * Math.abs(x / 31), 2.5, 1.62],
        [x, y - 2, 10, 0.2, 0.2],
      ],
      0xcc8966,
      8,
    )
  }
  const path = cup
    ? [
        [-27, -24, -3],
        [-34, -34, -9],
        [-36, -42, -24],
        [-38, -45, -44],
        [-40, -44, -59],
        [-35, -39, -74],
      ]
    : wheel
      ? [
          [-31, -30, -2],
          [-45, -20, -11],
          [-51, -7, -27],
          [-51, 4, -44],
          [-42, 11, -58],
          [-32, 15, -62],
        ]
      : push
        ? [
            [-29, -31, -3],
            [-45, -18, -4],
            [-57, -5, -6],
            [-66, 5, -7],
            [-78, 12, -9],
            [-83, 14, -10],
          ]
        : pay
          ? [
              [-28, -30, -5],
              [-39, -21, -17],
              [-40, -3, -26],
              [-36, 10, -30],
              [-26, 23, -30],
              [-17, 32, -29],
            ]
          : pizza
            ? [
                [-27, -30, -5],
                [-42, -18, -18],
                [-49, -4, -36],
                [-44, 9, -51],
                [-31, 23, -56],
                [-23, 28, -55],
              ]
            : [
                [-27, -31, -6],
                [-42, -22, -14],
                [-51, -7, -22],
                [-50, 11, -27],
                [-43, 27, -31],
                [-36, 34, -29],
              ]
  const end = V(...path[5]),
    dir = end
      .clone()
      .sub(V(...path[4]))
      .normalize()
  const row = path.map((v, i) => [
    ...v,
    [15, 15, 13, 12, 11, 9][i],
    [14, 15, 13.5, 12, 11, 9][i],
    i === 3 ? 0.91 : 1,
  ])
  row.push(
    [...end.clone().addScaledVector(dir, 4).toArray(), 6, 6],
    [...end.clone().addScaledVector(dir, 6).toArray(), 0.1, 0.1],
  )
  const f = sweep(row, skin, 16, cup ? V(-1, 0, 0) : V(0.85, -0.3, -0.35))
  nail(end.clone().addScaledVector(dir, -4.7), f, 10.3, 7.8)
  return geo()
}
// Forearms pivot independently at the wrist. Navy knit, a folded cuff and
// a steel-cased wristwatch keep the player's left and right sides distinct.
function sleeve(watch, extended = false) {
  const { sweep, oval, line, geo } = sculpt()
  const fabric = 0x273243,
    band = 0x182131
  const h = watch ? -67 : -47
  sweep(
    [
      ...(extended ? [[0, -710, 0, 82, 76, 0.42]] : []),
      [0, -380, 0, 73, 68, 0.57],
      [2, -290, -3, 65, 60, 0.97],
      [1, -238, 1, 59, 57, 0.97],
      [-4, -196, 0, 62, 56, 0.83],
      [1, -174, 0, 55, 52, 0.96],
      [3, -164, 1, 52, 51, 0.67],
      [0, -153, -2, 56, 50, 1.14],
      [1, h - 74, 1, 51, 46, 1],
      [0, h - 66, 1, 54, 50, 1.16],
      [0, h - 53, 0, 49, 44, 0.74],
      [0, h - 48, 0, 54, 47, 1],
      [0, h - 40, 0, 48, 43, 0.87],
      [0, h - 33, 0, 43, 37, 0.53],
    ],
    fabric,
    30,
  )
  sweep(
    [
      [0, h - 39, 0, 45, 38, 0.92],
      [0, h - 35, 0, 46, 39, 1.08],
      [0, h - 33, 0, 45, 38, 0.82],
      [0, h - 8, 0, 41, 34, 0.88],
      [0, h - 4, 0, 41, 34, 1.23],
      [0, h, 0, 39, 33, 1.08],
      [0, h + 1, 0, 34, 26, 0.46],
      [0, h - 2, 0, 27, 18, 0.21],
    ],
    band,
    96,
    V(1),
    0.016,
  )
  sweep(
    [
      [0, h - 9, 0, 42, 35],
      [0, h - 7, 0, 42, 35],
    ],
    0x535969,
    42,
  )
  if (!extended)
    sweep(
      [
        [0, h - 11, 0, 34, 26, 0.56],
        [0, h + 1, 0, 32, 23, 0.76],
        [0, -8, 0, 30, 21, 0.96],
        [0, 4, 0, 27, 19, 0.97],
        [0, 10, 0, 24, 17],
        [0, 17, 0, 16, 10],
        [0, 19, 0, 0.01, 0.01],
      ],
      skin,
      22,
    )
  if (watch) {
    sweep(
      [
        [0, -41, 0, 33, 24],
        [0, -40, 0, 37, 27],
        [0, -18, 0, 36, 26],
        [0, -17, 0, 32, 23],
      ],
      strap,
      42,
    )
    for (let a of [-1, 1]) {
      line([a * 14, -43, 25], [a * 14, -15, 25], 1.9, steel)
      line([a * 19, -31, 29], [a * 22, -31, 29], 2.25, steel)
    }
    for (let [z, r, h, c] of [
      [26, 21, 6.2, 0x42454a],
      [30, 20.4, 4, steel],
      [32, 18.7, 3.45, 0x171924],
      [34, 15, 2, 0x18212b],
    ])
      oval(0, -29, z, r, r, h, c, V(1), V(0, 1), V(0, 0, 1), 32)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      line(
        [12 * cos(a), -29 + 12 * sin(a), 35.9],
        [15 * cos(a), -29 + 15 * sin(a), 35.7],
        i % 3 ? 0.48 : 0.83,
        0xe0e6db,
      )
    }
    line([0, -29, 36.42], [-6, -24, 36.4], 0.96, 0xd1ddd9)
    line([0, -29, 36.5], [10, -23, 36.5], 0.71, 0xd1ddd9)
    line([0, -29, 36.7], [1, -41, 36.7], 0.5, 0xf9824a)
  }
  return geo()
}
export function arms(scene) {
  const material = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 14,
    specular: 0x141419,
    side: T.DoubleSide,
  })
  const hands = Object.fromEntries(
    ['idle', 'point', 'push', 'wheel', 'pizza', 'cafe', 'pay'].map((k) => [k, hand(k)]),
  )
  return [-1, 1].map((s) => {
    const palm = new T.Mesh(hands.idle, material),
      arm = new T.Mesh(sleeve(s < 0), material)
    const regular = arm.geometry
    const wrist = V(),
      axis = V(),
      back = V(),
      lateral = V(),
      frame = new T.Matrix4()
    let longSleeve
    scene.add(palm, arm)
    palm.scale.x = s
    return {
      s,
      palm,
      arm,
      hide() {
        arm.visible = palm.visible = false
      },
      put(name, pos, rot, elbow) {
        const fist = name === 'fist'
        if (fist) hands.fist ??= clenched()
        arm.geometry = fist ? (longSleeve ??= sleeve(s < 0, true)) : regular
        palm.geometry = hands[name]
        palm.visible = arm.visible = true
        palm.position.copy(pos)
        palm.quaternion.copy(rot)
        wrist.set(0, -0.061, 0).applyQuaternion(rot).add(pos)
        axis.copy(wrist).sub(elbow).normalize()
        back.set(0, 0, 1).applyQuaternion(rot)
        lateral.crossVectors(axis, back).normalize()
        arm.position.copy(wrist)
        arm.quaternion.setFromRotationMatrix(frame.makeBasis(lateral, axis, back.crossVectors(lateral, axis)))
        arm.scale.y = fist ? 1 : Math.max(0.9, Math.min(1.85, wrist.distanceTo(elbow) / 0.338))
      },
    }
  })
}
