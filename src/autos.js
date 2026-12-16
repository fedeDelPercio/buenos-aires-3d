import { frontEnd, wingMirror } from './trompas.js'
import { Batch, TAU, PI, mix, clamp, rect } from './engine.js'
import { profile, modelOf, lengthOf, axle } from './dimensiones.js'
export { modelOf, lengthOf, axle, stance } from './dimensiones.js'
export const mount = (o, x, z) => [
  o.x + Math.cos(o.a) * x + Math.sin(o.a) * z,
  o.z - Math.sin(o.a) * x + Math.cos(o.a) * z,
]
// Sweep a rounded section through the length of the car. Positive X is the driver's side.
export function body(id, col) {
  const g = new Batch(),
    door = [new Batch(), new Batch()],
    glass = new Batch(),
    panes = [new Batch(), new Batch()],
    detail = new Batch(),
    trim = new Batch()
  const type = modelOf(id),
    spec = profile(id),
    etios = type === 4,
    corolla = type === 5,
    jeep = type === 6,
    hatch = type === 1,
    taxi = type === 3,
    focus = type === 2,
    L = lengthOf({ id }),
    roof = taxi ? 0xffbf03 : col
  // Profile stations in metres, rear to front. The Focus has a low swept C pillar,
  // the Cronos a higher boot and the 208 a short, nearly upright tailgate.
  const rear = spec ? spec.rear : hatch ? -1.948 : focus ? -1.817 : -1.622,
    back = spec ? spec.back : hatch ? -1.427 : focus ? -1.016 : -0.99,
    front = spec ? spec.front : hatch ? 1.091 : focus ? 1.124 : 1.042,
    rake = spec ? spec.rake : hatch ? 0.252 : focus ? 0.252 : 0.288,
    height = spec ? spec.height - (jeep ? 0.063 : 0) : hatch ? 1.453 : focus ? 1.469 : 1.515,
    half = spec ? spec.width * 0.5 : hatch ? 0.873 : focus ? 0.9115 : 0.863,
    waist = spec ? spec.waist : hatch ? 0.944 : focus ? 0.933 : 0.94,
    raxle = axle({ id }, false),
    faxle = axle({ id }, true)
  const rubber = 0x131419,
    seal = 0x242629,
    chrome = 0xb9babc
  const belt = (z) =>
    waist -
    (spec ? spec.slope : focus ? 0.068 : 0.05) * z +
    (hatch ? 0.088 : 0.045) * clamp((-z - 0.8) * 1.4) ** 2
  const breadth = (z) =>
    half -
    0.019 -
    0.02 * (z / L) ** 2 -
    (spec ? spec.taper : focus ? 0.124 : 0.089) * (z / L) ** 10 +
    0.02 * Math.exp(-(((z - raxle) * 2.8) ** 2)) +
    0.017 * Math.exp(-(((z - faxle) * 3) ** 2))
  const top = (z) =>
    waist -
    (jeep ? 0.007 : 0.037) * z -
    (spec ? spec.nose : hatch ? 0.126 : focus ? 0.117 : 0.088) * clamp((z - 0.98) / 1.24) ** 1.8 +
    0.031 * Math.exp(-(((z + 1.65) * 2.2) ** 2)) -
    (jeep ? 0.004 : 0.032) * clamp((-z - 1.85) * 3)
  const hood = (z, t) => [
    t * breadth(z),
    top(z) + 0.026 - 0.082 * t ** 6 - 0.016 * t * t + 0.026 * Math.exp(-(((Math.abs(t) - 0.72) * 9) ** 2)),
    z -
      Math.sign(z) *
        (spec ? spec.wrap : focus ? 0.195 : 0.136) *
        t ** 4 *
        clamp((Math.abs(z) - 1.54) / (L - 1.54)),
  ]
  const rf = (t, u) => [
    t * ((spec ? spec.roof : hatch ? 0.609 : focus ? 0.647 : 0.6) + 0.027 * Math.sin(PI * u)),
    height -
      0.039 * t * t -
      0.027 * t ** 6 -
      (jeep ? 0.021 : corolla ? 0.082 : focus ? 0.062 : 0.054) * (2 * u - 1) ** 2,
    mix(back, rake, u) + 0.069 * (1 - t * t) * (2 * u - 1),
  ]
  // Corresponding bottom and top stations keep the front and back glass curved
  // and continuous with the roof pressing.
  const sill = (z, t) => [t * (half - 0.057 - 0.03 * (z / L) ** 2), belt(z) + 0.034 * (1 - t * t), z]
  const edge = (z, t) => rf(t, clamp((z - back) / (rake - back)))
  const windshield = (x, u) => {
    let a = sill(front, x),
      b = rf(x, 1)
    return [
      mix(a[0], b[0], u),
      mix(a[1], b[1], u) + 0.038 * Math.sin(PI * u),
      mix(front, b[2], u) + 0.094 * (1 - u) * (1 - x * x),
    ]
  }
  const rw = (x, u) => {
    let a = sill(rear, x),
      b = rf(x, 0)
    return [
      mix(a[0], b[0], u),
      mix(a[1], b[1], u) + 0.028 * Math.sin(PI * u),
      mix(rear, b[2], u) - 0.051 * (1 - u) * (1 - x * x),
    ]
  }
  for (const s of [-1, 1]) {
    const d = door[s > 0 ? 1 : 0],
      pane = panes[s > 0 ? 1 : 0]
    const ends = [
      -L,
      rear,
      front,
      -1.14,
      raxle,
      faxle,
      -L + 0.15,
      -1.77,
      -1.6,
      -1.37,
      -1.18,
      -1.05,
      -0.92,
      -0.2,
      0.33,
      0.9,
      1.03,
      1.23,
      1.41,
      1.59,
      1.72,
      L - 0.13,
      L,
    ]
      .sort((a, b) => a - b)
      .filter((v, i, a) => !i || v - a[i - 1] > 0.0001)
    const cross = (z) => {
      const w = breadth(z),
        h = top(z),
        edge = hood(z, s),
        Z = edge[2]
      return [
        [s * (w - 0.058), 0.186, Z],
        [s * w, 0.29, Z],
        [s * (w - (focus ? .024 : .011)), focus ? .457 : .415, Z],
        [s * (w + 0.004), h - 0.226, Z],
        [s * (w + (focus?.019:.014)), h - (focus?.164:.17), Z],
        [s * (w - 0.001), h - 0.146, Z],
        edge,
        hood(z, s * 0.88),
        hood(z, s * 0.61),
        hood(z, 0),
      ]
    }
    for (let j = 1; j < ends.length; j++) {
      const z = ends[j - 1],
        Z = ends[j],
        A = cross(z),
        B = cross(Z)
      for (let i = 0; i < A.length - 1; i++) {
        const center = (Z + z) / 2
        if (center > front || (i >= 6 && center > rear)) continue
        const b = i < 6 && z >= -0.2 && Z <= 0.9 ? d : g
        b.face([A[i], A[i + 1], B[i + 1], B[i]], i === 0 ? 0x343537 : col, i === 0 ? 0 : 7)
      }
    }
    frontEnd({ g, trim, detail, col, type, L, half, front, cross, side: s, hood })
    for (let q of [-0.2, 0.9, -1.14]) {
      const w = s * (breadth(q) + 0.017)
      g.wall(w, q, w, q + 0.012, 0.26, top(q) - 0.086, rubber)
    }
    const panel = (b, a, e, f, h, c, fx = 0) => b.face([a, e, f, h], c, fx)
    const split = -0.2
    const rows = [
      // end points of belt and roof, surface, colour
      [rear, back, g, roof],
      [
        rear + (jeep ? 0.26 : etios ? 0.239 : corolla ? 0.39 : focus ? 0.486 : hatch ? 0.397 : 0.375),
        back + 0.117,
        glass,
        0x203244,
      ],
      [jeep ? -1.23 : -0.82, back + (jeep ? 0.61 : 0.202), glass, 0x203244],
      [-0.63, -0.632, glass, 0x203244],
      [-0.312, -0.32, g, rubber],
      [split, split, d, seal],
      [-0.16, -0.16, pane, 0x192a3a],
      [0.34, mix(-0.16, rake, 0.53), pane, 0x192a3a],
      [focus?.926:.784, rake - 0.059, d, roof],
      [front, rake, g, roof],
    ]
    for (let j = 0; j < rows.length - 1; j++) {
      const [a, b, part, c] = rows[j],
        [A, B] = rows[j + 1],
        isGlass = part === glass || part === pane
      const frame = part === pane ? d : part === glass ? g : part
      const side = (i, k) => {
        const z = mix(a, A, i),
          up = edge(mix(b, B, i), s),
          dn = sill(z, s)
        let h = up[1] - 0.049
        return [mix(dn[0], up[0], k) + s * 0.028 * Math.sin(k * PI), mix(dn[1], h, k), mix(z, up[2], k)]
      }
      for (let l = 0; l < 3; l++) {
        const u = l / 3,
          v = (l + 1) / 3
        panel(part, side(0, u), side(1, u), side(1, v), side(0, v), c, isGlass ? 3 : c === roof ? 7 : 0)
      }
      panel(frame, side(0, 1), side(1, 1), edge(B, s), edge(b, s), roof, 7)
      const se = (z, h) => {
        let p = sill(z, s)
        p[0] += 0.004 * s
        p[1] += h
        return p
      }
      panel(frame, se(a, 0), se(A, 0), se(A, 0.016), se(a, 0.016), focus || corolla ? chrome : seal)
      panel(frame, side(0, 0.958), side(1, 0.958), side(1, 1), side(0, 1), seal)
    }
    for (let [a, b, part] of [
      [rear, -0.2, g],
      [-0.2, 0.9, d],
      [0.9, front, g],
    ]) {
      let last = a
      for (const u of [...ends.filter((z) => z > a && z < b), b]) {
        panel(part, sill(last, s), sill(u, s), hood(u, s), hood(last, s), col, 7)
        last = u
      }
    }
    if (jeep) {
      // Long roof rails, upright quarter window, lower rubbing strip and wheel cladding.
      for (const z of [-1.48, 0.29]) g.box(0.615 * s, height - 0.023, z, 0.082, 0.119, 0.175, rubber)
      g.box(0.615 * s, height + 0.045, -0.593, 0.069, 0.054, 1.984, seal)
      g.box(0.615 * s, height + 0.067, -0.593, 0.064, 0.018, 1.945, chrome)
      g.box(0.708 * s, 1.279, -1.229, 0.051, 0.469, 0.07, rubber)
      g.box(0.872 * s, 0.284, -0.05, 0.057, 0.161, 1.85, seal)
      g.box(0.896 * s, 0.353, -0.05, 0.017, 0.016, 1.71, chrome)
    }
    if(focus){
      // Pressed sill, shadow under the shoulder crease and a kick-up into
      // the C-pillar. The front half moves with the door.
      for(const [part,from,to] of [[g,-1.12,-.201],[d,-.2,.9]]){
        for(let j=0;j<8;j++){
          const z=mix(from,to,j/8),Z=mix(from,to,(j+1)/8)
          const pt=(u,h,depth)=>[s*(breadth(u)+depth),h,u]
          const cut=u=>top(u)-.174
          panel(part,pt(z,.298,.006),pt(Z,.298,.006),pt(Z,.34,-.001),pt(z,.34,-.001),col,7)
          panel(part,pt(z,cut(z),.019),pt(Z,cut(Z),.019),pt(Z,cut(Z)+.008,.019),pt(z,cut(z)+.008,.019),0x525860)
        }
      }
    }
    if (corolla) {
      for (const [part, z, Z] of [
        [d, -0.2, 0.874],
        [g, -0.98, -0.2],
      ]) {
        panel(
          part,
          [s * 0.897, 0.29, z],
          [s * 0.897, 0.32, Z],
          [s * 0.897, 0.335, Z],
          [s * 0.897, 0.303, z],
          chrome,
        )
      }
    }
    // Rear lenses follow the wrap of each quarter panel.
    if (!jeep)
      for (let j = 0; j < 9; j++) {
        const lens = (k, t) => {
          const u = k / 9,
            z = -L + (etios ? 0.21 : corolla ? 0.605 : hatch ? 0.28 : focus ? 0.58 : 0.398) * u
          return [
            s * (breadth(z) + 0.018),
            top(z) - 0.176 + 0.035 * u + t * (corolla ? 0.064 : etios ? 0.149 : 0.101) * (1 - 0.86 * u),
            hood(z, s)[2],
          ]
        }
        panel(g, lens(j, 0), lens(j + 1, 0), lens(j + 1, 1), lens(j, 1), 0x741519)
        panel(g, lens(j, 0.28), lens(j + 1, 0.28), lens(j + 1, 0.73), lens(j, 0.73), 0xeb1d12, 2)
      }
    for (let [q, b] of [
      [-0.954, g],
      [-0.061, d],
    ]) {
      b.box((half + 0.001) * s, belt(q) - 0.164, q, 0.017, 0.052, 0.164, seal)
      b.box((half + 0.012) * s, belt(q) - 0.155, q, 0.032, 0.032, 0.18, chrome)
    }
    d.mirrorStart = d.v.length
    wingMirror(d, s, col)
    d.mirrorEnd = d.v.length
    if (spec)
      for (let i = d.mirrorStart; i < d.mirrorEnd; i += 3) {
        d.v[i + 1] += waist - 0.94
        d.v[i + 2] += jeep ? 0.05 : 0
      }
    d.box((half - 0.075) * s, 0.56, 0.35, 0.067, 0.562, 1.076, seal)
    d.box((half - 0.128) * s, 0.629, 0.405, 0.085, 0.065, 0.56, 0x38393a)
    d.box((half - 0.128) * s, 0.766, 0.636, 0.025, 0.024, 0.16, chrome)
    if (taxi) {
      for (let k = 0; k < 22; k++) {
        const vec = (i, r) => [
          s * 0.874,
          0.54 + r * Math.cos((TAU * i) / 22),
          0.39 + r * Math.sin((TAU * i) / 22),
        ]
        d.face([vec(k, 0.176), vec(k + 1, 0.176), vec(k + 1, 0.12), vec(k, 0.12)], 0xffc100)
      }
      d.box(s * 0.875, 0.534, 0.39, 0.008, 0.089, 0.212, 0xffc600)
    }
    for (const q of [raxle, faxle]) {
      const size = spec ? spec.tyre / 0.319 : 1
      const edge = (k, r, x) => [
        (x - 0.89 + half) * s,
        (0.317 + Math.sin((k * PI) / 16) * r) * size,
        q + Math.cos((k * PI) / 16) * r * size,
      ]
      for (let j = 0; j < 16; j++) {
        g.face(
          [
            edge(j, 0.367, 0.908),
            edge(j + 1, 0.367, 0.908),
            edge(j + 1, jeep ? 0.418 : 0.38, 0.905),
            edge(j, jeep ? 0.418 : 0.38, 0.905),
          ],
          jeep ? seal : col,
          jeep ? 0 : 7,
        )
        g.face([edge(j, 0.365, 0.909), edge(j + 1, 0.365, 0.909), [(half - 0.001) * s, 0.172, q]], rubber)
      }
    }
    for (const z of [-0.94, 0.04]) {
      g.box(0.381 * s, 0.473, z, 0.472, 0.155, 0.47, 0x26262a)
      g.box(0.381 * s, 0.758, z - 0.229, 0.476, 0.575, 0.139, 0x272629)
      g.box(0.381 * s, 1.124, z - 0.23, 0.268, 0.213, 0.133, 0x1c1c1d)
      g.box(0.381 * s, 1.041, z - 0.229, 0.106, 0.14, 0.045, chrome)
    }
  }
  // Rounded roof, rear glass and windscreen, separate from the doors
  for (let i = 0; i < 12; i++) {
    const u = i / 6 - 1,
      v = (i + 1) / 6 - 1
    for (let [b, f, c, fx] of [
      [g, rf, roof, 7],
      [glass, windshield, 0x233344, 3],
      [glass, rw, 0x1d2837, 3],
    ]) {
      const steps = b === g ? 9 : 4
      for (let j = 0; j < steps; j++) {
        const a = j / steps,
          d = (j + 1) / steps
        b.face([f(u, a), f(v, a), f(v, d), f(u, d)], c, fx)
      }
    }
    for (let [f, k] of [
      [windshield, 1],
      [rw, 0],
    ]) {
      g.face([f(u, 0.956), f(v, 0.956), f(v, 1), f(u, 1)], seal)
      g.face([f(u, 0), f(v, 0), hood(f(v, 0)[2], v), hood(f(u, 0)[2], u)], col, 7)
    }
  }
  g.box(0, 0.195, 0, 1.61, 0.081, 2.97, rubber)
  g.box(0, 0.64, 0.872, 1.58, 0.406, 0.363, seal)
  // Rear bulkhead and parcel shelf hide the inside face of the tailgate.
  const parcel = etios || hatch ? -0.938 : jeep ? -1.06 : -1.04
  const trayEnd = rear + 0.035
  g.box(0, 0.61, parcel - 0.155, half * 1.76, 0.59, 0.29, seal)
  g.box(0, waist - 0.021, (parcel + trayEnd) / 2, half * 1.72, 0.067, parcel - trayEnd, 0x2b2c30)
  g.box(0, 0.55, trayEnd + 0.037, half * 1.59, waist - 0.27, 0.091, rubber)
  g.box(0, height - 0.011, back + 0.19, 0.048, 0.069, 0.146, rubber)
  if (jeep || etios) {
    g.box(0, height - 0.068, back - 0.083, jeep ? 1.46 : 1.22, 0.046, 0.273, col, 0, 7)
    g.box(0, height - 0.089, back - 0.211, 0.397, 0.023, 0.022, 0xaf211a, 0, 2)
  }
  if (corolla) g.box(0, 0.988, -2.174, 1.32, 0.027, 0.126, col, 0, 7)
  if (hatch) g.box(0, 1.396, -1.52, 1.256, 0.048, 0.237, col, 0, 7)
  if (taxi) {
    g.box(0, 1.554, -0.336, 0.445, 0.134, 0.147, 0xffd873, 0, 2)
    for (let s of [-1, 1]) {
      let z = -0.336 + s * 0.075
      for (let [x, y, w, h] of [
        [-0.107, 0.035, 0.068, 0.014],
        [-0.107, 0, 0.014, 0.078],
        [-0.054, -0.002, 0.012, 0.076],
        [-0.008, -0.002, 0.012, 0.076],
        [-0.031, 0.032, 0.056, 0.012],
        [-0.031, -0.008, 0.048, 0.014],
        [0.134, 0, 0.014, 0.08],
      ]) {
        g.box(s * x, 1.554 + y, z, w, h, 0.004, rubber)
      }
      for (let k of [-1, 1])
        g.face(
          [
            [s * 0.014, 1.554 + 0.04 * k, z],
            [s * 0.031, 1.554 + 0.04 * k, z],
            [s * 0.103, 1.554 - 0.04 * k, z],
            [s * 0.086, 1.554 - 0.04 * k, z],
          ],
          rubber,
        )
    }
  }
  // UVs follow the bumper curvature. Lamps live under the lens, flush with the sheet metal.
  for (const sign of [-1]) {
    const back = sign < 0,
      H = top(L * sign) + 0.043
    const pt = (t, y) => [
      sign * t * breadth(L),
      mix(0.183, H, y) - 0.11 * t ** 6 * y - 0.02 * t * t * y,
      sign * (L - (spec ? spec.wrap : focus ? 0.195 : 0.136) * t ** 4 + 0.016 + 0.019 * Math.sin(y * PI)),
    ]
    for (let i = 0; i < 16; i++) {
      let l = i / 8 - 1,
        r = (i + 1) / 8 - 1
      for (let j = 0; j < 3; j++) {
        let a = j / 3,
          b = (j + 1) / 3
        let ps = [pt(l, a), pt(r, a), pt(r, b), pt(l, b)]
        const h = spec ? 0.326 : focus ? 0.996 : 0.498
        trim.face(
          ps,
          col,
          back ? 8 : 9,
          rect(
            (back ? 0.001 : 0.501) + (i * 0.498) / 16,
            (spec ? (6 - type) / 3 + 0.003 : hatch || focus ? 0.001 : 0.501) + a * h,
            0.498 / 16,
            h / 3,
          ),
        )
      }
      for (let v of [0, 1])
        g.face(
          [
            pt(l, v),
            pt(r, v),
            v ? hood(L * sign, sign * r) : [sign * r * 0.71, 0.171, sign * (L - 0.155)],
            v ? hood(L * sign, sign * l) : [sign * l * 0.71, 0.171, sign * (L - 0.155)],
          ],
          col,
          7,
        )
    }
    for (let s of [-1, 1]) {
      const q = hood(sign * L, s)
      for (let j = 0; j < 3; j++) {
        const edge = (t) => [s * (breadth(L) - 0.058 * clamp(1 - t * 4)), mix(0.186, q[1], t), q[2]]
        g.face([edge(j / 3), pt(sign * s, j / 3), pt(sign * s, (j + 1) / 3), edge((j + 1) / 3)], col, 7)
      }
    }
  }
  // wheel visible behind the glass
  for (let j = 0; j < 24; j++) {
    const point = (i, r) => [
      0.377 + Math.cos((i * TAU) / 24) * r,
      0.904 + Math.sin((i * TAU) / 24) * r,
      0.48 + 0.04 * Math.sin((i * TAU) / 24),
    ]
    g.face([point(j, 0.178), point(j + 1, 0.178), point(j + 1, 0.151), point(j, 0.151)], rubber)
  }
  g.box(0.377, 0.91, 0.47, 0.336, 0.042, 0.031, rubber)
  // Roll the bumper corners into the wings and pull the valances in under the car.
  // Deform adjacent meshes together so the lenses, boot and hood meet at one seam.
  for (const mesh of [g, trim, glass, detail, ...door, ...panes]) {
    for (let i = 0; i < mesh.v.length; i += 3) {
      const x = mesh.v[i],
        y = mesh.v[i + 1],
        z = mesh.v[i + 2],
        mag = Math.abs(z),
        f = clamp((mag - L + 0.48) / 0.48)
      if (z < 0 && y < 1.16 && f > 0) {
        const tip = clamp((0.54 - y) / 0.36) ** 2,
          edge = clamp(Math.abs(x) / half)
        mesh.v[i + 2] -=
          Math.sign(z) * f * f * (0.088 * tip + 0.078 * edge ** 3 + 0.037 * clamp((y - 0.76) / 0.3) ** 2)
        mesh.v[i] *= 1 - f * f * (0.035 * tip + 0.024)
        mesh.v[i + 1] += 0.031 * edge * edge * f - 0.024 * f * f
      }
      if (y > 1.01 && y < 1.53) {
        mesh.v[i + 1] -=
          (jeep ? 0.002 : corolla ? 0.05 : etios ? 0.01 : focus ? 0.046 : hatch ? 0.021 : 0.036) *
          clamp((y - 1.01) / 0.3) *
          clamp((-z - 0.52) / 0.72)
      }
    }
  }
  // Calibrate after rounding the bumpers. Only the overhangs are shortened.
  // Axles and door pivots stay at their design stations. Mirrors are measured separately.
  if (spec) {
    const meshes = [g, trim, glass, detail, ...door, ...panes]
    const isMirror = (mesh, i) => i >= mesh.mirrorStart && i < mesh.mirrorEnd
    let left = 0,
      right = 0,
      width = 0,
      top = 0,
      mirrors = 0
    for (const mesh of meshes)
      for (let i = 0; i < mesh.v.length; i += 3) {
        const x = Math.abs(mesh.v[i])
        if (isMirror(mesh, i)) mirrors = Math.max(mirrors, x)
        else width = Math.max(width, x)
        top = Math.max(top, mesh.v[i + 1])
        left = Math.min(left, mesh.v[i + 2])
        right = Math.max(right, mesh.v[i + 2])
      }
    for (const mesh of meshes)
      for (let i = 0; i < mesh.v.length; i += 3) {
        const z = mesh.v[i + 2],
          y = mesh.v[i + 1]
        mesh.v[i] *= isMirror(mesh, i) ? spec.mirrors / (2 * mirrors) : half / width
        mesh.v[i + 1] = y + (spec.height - top) * clamp((y - 0.82) / (top - 0.82))
        if (z > faxle + 0.35)
          mesh.v[i + 2] -= (right - L) * clamp((z - faxle - 0.35) / (right - faxle - 0.35))
        if (z < raxle - 0.35)
          mesh.v[i + 2] += (-L - left) * clamp((raxle - 0.35 - z) / (raxle - 0.35 - left))
      }
  }
  // Blend normals along painted panels but preserve the hard edges of trim.
  for (let mesh of [g, ...door]) {
    const cache = new Map()
    for (let i = 0; i < mesh.n.length; i += 3) {
      if (mesh.c[(i / 3) * 4 + 3] !== 7) continue
      const key = mesh.v
        .slice(i, i + 3)
        .map((v) => Math.round(v * 1000))
        .join()
      let entries = cache.get(key)
      if (!entries) cache.set(key, (entries = []))
      entries.push(i)
    }
    for (let list of cache.values()) {
      if (list.length < 2) continue
      const normals = list.map((i) => mesh.n.slice(i, i + 3))
      for (let j = 0; j < list.length; j++) {
        const N = normals[j],
          out = N.slice()
        for (const M of normals) {
          const d = M[0] * N[0] + M[1] * N[1] + M[2] * N[2]
          if (d < 0.61) continue
          for (let k = 0; k < 3; k++) out[k] += M[k]
        }
        let length = Math.hypot(...out) || 1
        for (let k = 0; k < 3; k++) mesh.n[list[j] + k] = out[k] / length
      }
    }
  }
  return { g, door, glass, panes, trim, detail }
}

export function rim(detail, style = 0) {
  const g = new Batch(),
    n = detail ? 28 : 10
  const pt = (k, r, x) => [x, r * Math.cos((k * TAU) / n), r * Math.sin((k * TAU) / n)]
  for (let j = 0; j < n; j++) {
    const band = (a, b, r, x, R, X, c) => g.face([pt(a, r, x), pt(b, r, x), pt(b, R, X), pt(a, R, X)], c)
    band(j, j + 1, 0.319, -0.177, 0.319, 0, 0x19191c)
    band(j, j + 1, 0.319, 0, 0.292, 0.027, 0x27282a)
    band(j, j + 1, 0.292, 0.027, 0.213, 0.029, 0x161619)
    band(j, j + 1, 0.213, 0.029, 0.196, 0.036, 0xb4b6b9)
    band(j, j + 1, 0.196, 0.036, 0.189, 0.009, 0x5a5757)
    g.face([pt(j, 0.19, 0.01), pt(j + 1, 0.19, 0.01), [0.01, 0, 0]], 0x25252a)
    if (detail) {
      band(j, j + 1, 0.163, 0.019, 0.08, 0.018, 0x626262)
      band(j, j + 1, 0.06, 0.043, 0.002, 0.04, 0x9c9da4)
    }
  }
  const spokes = style === 2 ? 8 : style === 1 ? 6 : 5
  for (let i = 0; i < spokes; i++) {
    const a = (n * i) / spokes
    for (let s of [-1, 1]) {
      let k = a + s * n * (style === 2 ? 0.012 : 0.032)
      g.face(
        [
          pt(a - 0.025 * n, 0.039, 0.042),
          pt(a + 0.025 * n, 0.039, 0.042),
          pt(k + n * 0.015, 0.201, 0.037),
          pt(k - n * 0.015, 0.201, 0.037),
        ],
        0xb9bdc2,
      )
    }
  }
  return g
}
