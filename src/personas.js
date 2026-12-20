import { portrait } from './retratos.js'
import { Batch, TAU, PI, clamp } from './engine.js'
// All poses use an identical skeleton in metres. Rings above and below each joint
// provide room for the knee, elbow and shoulder bends in the instanced shader.
export function humanModel(id, near = true) {
  const julio = id === 16,
    inspector = id === 17,
    vecino = id === 18,
    guiso = id === 19,
    granate = id === 20,
    guest = julio || inspector
  const g = new Batch(),
    woman = !guest && !guiso && (id % 4 === 1 || id % 4 === 3),
    face = guest ? (julio ? 2 : 1) : ((id >> 1) % 4) + (woman ? 4 : 0)
  const skin = [0xce916c, 0xdba07e, 0xb87a58, 0x935c42, 0xe3aa85, 0xd59977, 0xb47a57, 0xd49773][face]
  const hair = vecino ? 0xb5ada4 : guest
    ? julio
      ? 0x726961
      : 0x302927
    : [0x251915, 0x512a16, 0x171313, 0x271713, 0x736353, 0x94683c, 0x1f1716, 0x41312b][id % 8]
  const shirt = [
    0xfff9ef, 0xbc5351, 0x2f475d, 0x3b534a, 0x864336, 0x24405c, 0x506e92, 0xddd3bc, 0x42474d, 0x898c77,
    0x294034, 0x293039, 0x62666a, 0x8f4a2e, 0x212329, 0xbbabaa, 0x125bc8, 0x212837, 0x394571, 0x32342f, 0x772638,
  ][id]
  const pants = [0x232635, 0x2a3853, 0x524b45, 0x2a292b, 0x424f5d, 0x6c5649, 0x23304a, 0x587089][id % 8]
  const shoes = id % 3 === 2 ? 0xe4e0d9 : 0x252124,
    slim = vecino ? 1.21 : guest ? (julio ? 1.21 : 1.15) : woman ? 0.83 + (id % 5) * 0.022 : 0.97 + (id % 5) * 0.036
  const style = [6, 1, 0, 3, 4, 5, 2, 7, 6, 7, 4, 1, 2, 5, 0, 3, 0, 0, 2, 1, 6][id]
  const n = near ? 16 : 6
  function loft(c, rings, fx = 18, count = n) {
    if (!near && rings.length > 4)
      rings = rings.filter((p, j) => !j || j === rings.length - 1 || j % 3 === 1)
    const point = ([x, y, z, w, d], i) => [
      x + w * Math.sin((i * TAU) / count),
      y,
      z + d * Math.cos((i * TAU) / count),
    ]
    for (let j = 1; j < rings.length; j++) {
      const a = rings[j - 1],
        b = rings[j]
      for (let i = 0; i < count; i++) {
        const start = g.n.length
        const vs = [point(a, i), point(a, i + 1), point(b, i + 1), point(b, i)]
        const rear = Math.cos(((i + 0.5) * TAU) / count) < 0
        const mapped = id !== 0 && !guest && !guiso && !granate && (c === shirt || c === pants)
        const uv =
          guest && c === shirt
            ? vs.flatMap(([x, y]) => {
                const cx = julio ? 396 : 1150
                let dx = x * 1030
                if (fx === 22 || fx === 23)
                  dx = Math.sign(x) * clamp(Math.abs(x) * 1120, 216, clamp(326 - (y - 1.1) * 255, 198, 347))
                if (rear) dx = Math.sign(x || 1) * (130 + Math.abs(dx) * 0.32)
                if (y > 1.367) dx = clamp(dx, -220 + (y - 1.367) * 753, 220 - (y - 1.367) * 753)
                return [4 + (cx + dx) / 1536, 1 - clamp(991 - (y - 0.85) * 1054, 274, 1003) / 1024]
              })
            : mapped
              ? vs.flatMap(([x, y]) => {
                  const center = (style % 4) * 130 + (rear ? 90.5 : 39.8)
                  let sx = x / slim
                  if (fx >= 22)
                    sx = Math.sign(x) * (0.22 + 0.057 * Math.sin(((i + 0.5) * TAU) / count) * Math.sign(x))
                  else if (fx >= 20)
                    sx = Math.sign(x) * (0.102 + 0.075 * Math.sin(((i + 0.5) * TAU) / count) * Math.sign(x))
                  else sx *= 0.91
                  return [
                    2 + (center + (rear ? -1 : 1) * clamp(sx * 62, -16, 16)) / 520,
                    1 - ((style < 4 ? 0 : 130) + 126 - clamp(y * 70, 10, 105)) / 260,
                  ]
                })
              : undefined
        const fabric = vecino && near && (c === shirt || c === hair)
        const tag = c === shirt ? -2 : -3
        const jacket = guiso && c===shirt && (a[1]+b[1])*0.5>1.22?0xe3decb:c
        g.face(vs, jacket, fx, fabric ? [tag, 0, tag, 0, tag, 0, tag, 0] : uv)
        let slope = ((a[3] - b[3] + (a[4] - b[4])) * 0.5) / Math.max(0.001, b[1] - a[1])
        for (let k = 0; k < 4; k++) {
          const t = ((i + (k === 1 || k === 2 ? 1 : 0)) * TAU) / count
          const l = Math.hypot(1, slope)
          g.n[start + 3 * k] = Math.sin(t) / l
          g.n[start + 3 * k + 1] = slope / l
          g.n[start + 3 * k + 2] = Math.cos(t) / l
        }
      }
    }
  }
  const trunk = (c, rings) =>
    loft(
      c,
      rings.map(([y, w, d, z = 0]) => [0, y, z, w * slim, d]),
    )
  trunk(pants, [
    [0.765, 0.137, 0.093],
    [0.844, 0.181, 0.13],
    [0.95, 0.162, 0.107],
  ])
  trunk(shirt, [
    [0.852, 0.185, 0.13],
    [0.89, 0.19, 0.137],
    [0.916, 0.181, 0.131],
    [0.97, 0.184, 0.137],
    [1.07, woman ? 0.148 : 0.17, 0.117],
    [1.19, 0.184, 0.134],
    [1.26, 0.2, 0.144, woman ? 0.016 : 0],
    [1.345, 0.208, 0.121],
    [1.403, 0.206, 0.102],
    [1.448, 0.096, 0.079],
    [1.459, 0.067, 0.066],
  ])
  if (guest) portrait(g, julio, near)
  else
    trunk(skin, [
      [1.412, guest ? 0.077 : 0.069, 0.064],
      [1.492, guest ? 0.073 : 0.061, 0.065, 0.01],
      [1.557, 0.064, 0.068, 0.013],
    ])
  if (!guest)
    trunk(id === 0 || vecino ? 0xeee9dd : 0x262427, [
      [1.439, 0.11, 0.082],
      [1.454, 0.089, 0.077],
      [1.459, 0.071, 0.067],
    ])
  // Head profile and UV projection on the brow, cheekbones, lips and chin
  const rows = [
    [1.503, 0.033, 0.055, 0.049],
    [1.521, 0.059, 0.072, 0.042],
    [1.548, 0.077, 0.084, 0.031],
    [1.573, 0.085, 0.096, 0.018],
    [1.596, 0.091, 0.105, 0.009],
    [1.619, 0.092, 0.099, 0.007],
    [1.647, 0.093, 0.108, 0.004],
    [1.69, 0.092, 0.104, 0.001],
    [1.73, 0.076, 0.084, 0],
    [1.754, 0.022, 0.028, 0],
    [1.76, 0, 0, 0],
  ]
  if (!near) rows.splice(1, 5)
  const N = near ? 24 : 6
  function head(i, j) {
    const a = (i * TAU) / N,
      [y, w, d, z] = rows[j]
    let x = w * Math.sin(a),
      f = Math.cos(a)
    if (vecino) x *= 1.04 + 0.17 * clamp((1.61 - y) * 11)
    return [x, y, z + d * f + Math.max(0, f) ** 48 * [0, 0, 0, 0.024, 0.018, 0.009, 0.002, 0, 0, 0, 0][j]]
  }
  if (!guest)
    for (let j = 1; j < rows.length; j++)
      for (let i = -N / 2; i < N / 2; i++) {
        const p = [head(i, j - 1), head(i + 1, j - 1), head(i + 1, j), head(i, j)]

        const uv = p.flatMap(([x, y]) => [
          ((face % 4) + clamp(0.5 + x / 0.145, 0.013, 0.987)) * 0.25,
          ((face < 4 ? 1 : 0) + clamp((y - 1.511) / 0.151, 0.018, 0.988)) * 0.5,
        ])
        g.face(p, skin, Math.abs(i + 0.5) < N * 0.19 ? 31 : 18, uv)
      }
  if (vecino && near) {
    // A broken, receding hairline, darker at the temples.
    const start = g.v.length
    loft(hair, [
      [0, 1.552, -0.066, 0.083, 0.048],
      [0, 1.631, -0.036, 0.104, 0.076],
      [0, 1.666, -0.022, 0.102, 0.108],
      [0, 1.7, -0.003, 0.102, 0.11],
      [-0.009, 1.721, 0.001, 0.09, 0.109],
      [-0.011, 1.75, -0.004, 0.071, 0.085],
      [0.003, 1.769, -0.008, 0.045, 0.054],
      [0.012, 1.779, -0.009, 0, 0],
    ], 18, 32)
    for (let i = start; i < g.v.length; i += 3) {
      const x = g.v[i], y = g.v[i + 1], z = g.v[i + 2]
      const wave = 0.005 * Math.sin(132*x + y*26) + 0.003 * Math.sin(z*176 - 74*x)
      g.v[i + 1] += wave + x * 0.05 + 0.013 * Math.cos(x*64) * clamp(12*z)
      g.v[i + 2] += wave
    }
  } else if (!guest)
    loft(hair, [
      [0, 1.558, -0.067, 0.081, 0.046],
      [0, 1.631, -0.046, 0.098, 0.073],
      [0, 1.676, -0.022, 0.099, 0.128],
      [0, 1.71, 0.002, 0.099, 0.119],
      [0.006, 1.749, 0.002, 0.076, 0.098],
      [0.008, 1.771, 0.003, 0.037, 0.051],
      [0.008, 1.774, 0, 0, 0],
    ])
  if (vecino && near) {
    const frame = 0x472c24
    g.box(0, 1.625, 0.127, 0.022, 0.006, 0.006, frame, 0, 18)
    for (const side of [-1, 1]) {
      // Rounded tortoiseshell frames follow the curve from the nose to the ear.
      const rim = (i, radius, depth = 0) => {
        const t = i * TAU / 24
        const curve = x => Math.sign(x) * Math.pow(Math.abs(x), 0.76)
        const x = 0.043 + 0.037 * radius * curve(Math.cos(t))
        return [side * x, 1.616 + 0.026 * radius * curve(Math.sin(t)), 0.132 - 0.27 * x + depth]
      }
      for (let i = 0; i < 24; i++) {
        g.face([rim(i, 1), rim(i + 1, 1), rim(i + 1, 0.84), rim(i, 0.84)], frame, 18)
        g.face([rim(i, 1), rim(i, 1, -0.005), rim(i + 1, 1, -0.005), rim(i + 1, 1)], 0x694133, 18)
      }
      g.box(0.089 * side, 1.626, 0.055, 0.006, 0.008, 0.118, frame, -side * 0.21, 18)
      g.box(0.082 * side, 1.626, 0.111, 0.005, 0.003, 0.003, 0xb99a6e, 0, 18)
      loft(0x999087, [
        [0.09 * side, 1.616, 0.019, 0.008, 0.017],
        [0.091 * side, 1.661, 0.01, 0.014, 0.042],
        [0.076 * side, 1.712, 0.006, 0.018, 0.05],
      ])
    }
  }
  if (woman) {
    loft(hair, [
      [0, id % 3 ? 1.327 : 1.453, -0.114, 0.128, 0.038],
      [0, 1.53, -0.077, 0.122, 0.074],
      [0, 1.648, -0.041, 0.109, 0.095],
      [0, 1.707, -0.024, 0.097, 0.093],
    ])
  }
  if(guiso){
    const rings=[
      [1.46,0.133,0.106,-0.017],
      [1.53,0.124,0.139,-0.024],
      [1.63,0.12,0.15,-0.018],
      [1.72,0.114,0.135,-0.012],
      [1.77,0.093,0.118,-0.011],
      [1.792,0.057,0.061,-0.019],
      [1.799,0.006,0.012,-0.019],
    ]
    const steps=near?20:9
    const pt=([y,w,d,z],j,trim=0)=>{
      const a=0.77+(j/steps)*(TAU-1.54)
      return [(w-trim)*Math.sin(a),y,z+(d-trim)*Math.cos(a)]
    }
    for(let i=1;i<rings.length;i++){
      const a=rings[i-1],b=rings[i]
      for(let j=0;j<steps;j++)
        g.face([pt(a,j),pt(a,j+1),pt(b,j+1),pt(b,j)],j<2||j>=steps-2?0x666956:0x4e5143,18)
      for(const k of [0,steps])g.face([pt(a,k),pt(b,k),pt(b,k,0.015),pt(a,k,0.015)],0x373a32,18)
    }
    g.box(0,1.115,0.159,0.014,0.53,0.011,0x696858,0,18)
  }
  if(granate){
    trunk(0xdccdae,[[1.371,0.107,0.092],[1.437,0.085,0.077],[1.471,0.073,0.074]])
    for(const s of [-1,1]){
      g.box(0.061*s,1.267,0.157,0.058,0.29,0.016,0x703044,0,18)
      g.box(0.061*s,1.148,0.169,0.059,0.023,0.012,0xdbccad,0,18)
    }
    g.box(-0.121,1.299,0.147,0.037,0.044,0.01,0xf0d9bf,0,18)
  }
  if (id === 0) g.cyl(0, 1.72, -0.006, 0.122, 0.124, 0xf8f5ee, 24)
  if (!guest && near && id % 4 === 0) {
    trunk(shirt, [
      [1.418, 0.103, 0.087],
      [1.46, 0.091, 0.074],
      [1.471, 0.086, 0.069],
    ])
    for (let i = 0; i < 3; i++)
      g.box(0, 1.315 + i * 0.042, 0.142 - i * 0.014, 0.009, 0.009, 0.006, 0xcecebd, 0, 18)
  }
  if (near && !guest && id % 3 === 2) {
    loft(0x282528, [
      [0, 1.018, -0.15, 0.133, 0.061],
      [0, 1.06, -0.156, 0.161, 0.086],
      [0, 1.317, -0.139, 0.159, 0.088],
      [0, 1.39, -0.125, 0.12, 0.03],
    ])
    g.box(0, 1.14, -0.23, 0.24, 0.121, 0.025, 0x574539)
  }
  for (let s of [-1, 1]) {
    if (near && !guest) {
      loft(
        skin,
        [
          [s * 0.09, 1.558, 0.005, 0.008, 0.008],
          [s * 0.091, 1.59, 0.005, 0.017, 0.018],
          [s * 0.091, 1.621, 0.001, 0.012, 0.012],
        ],
        18,
        6,
      )
      if (!guest && id % 3 === 2) g.box(0.129 * s, 1.318, 0.098, 0.036, 0.204, 0.034, 0x34312d, 0, 18)
      if (!guest && id % 4 === 0 && id) g.box(0.04 * s, 1.619, 0.111, 0.07, 0.035, 0.012, 0x222024, 0, 18)
    }
    const x = s * 0.092,
      leg = s > 0 ? 20 : 21,
      arm = s > 0 ? 22 : 23
    loft(
      pants,
      [
        [x, 0.104, 0, 0.057, 0.064],
        [x, 0.16, 0, 0.069, 0.071],
        [x, 0.197, 0, 0.061, 0.068],
        [x, 0.318, -0.016, 0.074, 0.08],
        [x, 0.444, 0, 0.067, 0.073],
        [x, 0.478, 0.011, 0.073, 0.077],
        [x, 0.51, 0.012, 0.076, 0.083],
        [x, 0.581, 0.006, 0.078, 0.091],
        [x, 0.743, 0, 0.094, 0.113],
        [x * 0.9, 0.847, 0, 0.098, 0.117],
        [x * 0.8, 0.898, 0, 0.092, 0.103],
      ],
      leg,
    )
    loft(
      shoes,
      [
        [x, 0.025, 0.054, 0.061, 0.139],
        [x, 0.066, 0.054, 0.065, 0.142],
        [x, 0.091, 0.051, 0.063, 0.136],
        [x, 0.119, 0.001, 0.061, 0.084],
        [x, 0.154, 0, 0.055, 0.071],
      ],
      leg,
      near ? 10 : 5,
    )
    if (near)
      loft(
        0xbcb8ae,
        [
          [x, 0.007, 0.054, 0.065, 0.141],
          [x, 0.034, 0.054, 0.066, 0.145],
        ],
        leg,
        10,
      )
    const shoulder = slim * 0.199 * s,
      hand = s * (guest || vecino ? 0.295 : woman ? 0.221 : 0.246)
    loft(
      shirt,
      [
        [hand, 1.154, 0.013, 0.058, 0.063],
        [hand, 1.186, 0.01, 0.066, 0.071],
        [shoulder * 1.1, 1.291, 0, 0.068, 0.083],
        [shoulder, 1.36, 0, 0.074, 0.079],
        [shoulder * 0.94, 1.404, 0, 0.061, 0.068],
        [shoulder * 0.88, 1.428, 0, 0.023, 0.035],
      ],
      arm,
    )
    if (guest || [0, 1, 3, 6, 7].includes(style)) {
      loft(
        shirt,
        [
          [hand, 0.954, 0.073, 0.046, 0.055],
          [hand * 1.015, 1.016, 0.055, 0.058, 0.061],
          [hand * 1.035, 1.087, 0.024, 0.059, 0.066],
          [hand, 1.188, 0.014, 0.059, 0.065],
        ],
        arm,
      )
    }
    loft(
      skin,
      [
        [hand, near ? 0.809 : 0.767, 0.092, near ? 0.017 : 0.013, near ? 0.032 : 0.019],
        [hand, 0.827, 0.095, 0.021, 0.039],
        [hand, 0.86, 0.095, 0.025, 0.046],
        [hand, 0.903, 0.083, 0.027, 0.033],
        [hand, 0.951, 0.068, 0.033, 0.036],
        [hand * 1.035, 1.062, 0.031, 0.047, 0.051],
        [hand, 1.119, 0.014, 0.048, 0.052],
        [hand, 1.178, 0.012, 0.055, 0.053],
      ],
      arm,
      near ? 9 : 5,
    )
    if (near) {
      for (let j = 0; j < 4; j++) {
        const y = [0.772, 0.753, 0.747, 0.754][j],
          z = 0.066 + j * 0.019
        loft(
          skin,
          [
            [hand - s * 0.019, y, z, 0.005, 0.006],
            [hand - s * 0.015, y + 0.011, z, 0.009, 0.009],
            [hand - s * 0.004, 0.795, z, 0.011, 0.0095],
            [hand, 0.833, z, 0.011, 0.0097],
          ],
          arm,
          6,
        )
      }
      loft(
        skin,
        [
          [hand * 0.96, 0.82, 0.139, 0.009, 0.01],
          [hand * 0.94, 0.87, 0.118, 0.016, 0.014],
        ],
        arm,
        6,
      )
      if (s > 0 && id % 2)
        loft(
          0x2e2b29,
          [
            [hand, 0.91, 0.081, 0.032, 0.039],
            [hand, 0.934, 0.075, 0.037, 0.043],
          ],
          arm,
          8,
        )
    }
  }
  if (guest) {
    trunk(shirt, [
      [1.32, 0.16, 0.119, -0.029],
      [1.43, 0.127, 0.104, -0.047],
      [1.486, 0.117, 0.09, -0.064],
    ])
  }
  // Small variations in rest pose and fabric folds. Keep joints fixed.
  for (let i = 0; i < g.v.length; i += 3) {
    let x = g.v[i],
      y = g.v[i + 1],
      z = g.v[i + 2],
      k = (i / 3) * 4,
      part = g.c[k + 3]
    if (part === 18 && y < 1.426 && y > 0.82) {
      const bulk = vecino ? 0.078 : guest ? 0.057 : (id % 5) * 0.006
      g.v[i + 2] += bulk * Math.sin((y - 0.82) * 5.1) * clamp((z + 0.05) * 7)
      g.v[i] *= 1 + 0.042 * Math.cos((y - 0.93) * 13)
    }

    if (part >= 22 && part <= 23) {
      g.v[i + 2] += (0.076 * Math.sin(1.3 * id + part) - 0.012) * clamp((1.15 - y) * 3)
    }
    if (y > 1.55 && part === 18 && z < -0.022 && id !== 0 && !guest) {
      g.v[i] += 0.005 * Math.cos(x * 87 + id + y * 141)
    }
    if (part >= 18 && part <= 23 && y < 1.41 && y > 0.13) {
      const f =
        (0.004 * Math.sin(y * 89 + 13 * x) + 0.005 * Math.cos(x * 32 + z * 16 + y * 17)) *
        clamp(5 * (1.41 - y))
      g.v[i + 2] += f
    }
  }
  return g
}
export const joints = `
attribute vec4 gait;
attribute vec3 leftGrip,rightGrip;
// Two-link arm, with local hand targets shared by the actor and the prop.
void reach(inout vec4 p,inout vec3 n,vec3 goal,float side){
 vec3 shoulder=vec3(.211*side,1.371,.002),dir=normalize(goal-shoulder);
 float d=clamp(length(goal-shoulder),.095,.608),l=.5*d-.022/d;
 vec3 axis=normalize(cross(dir,vec3(.39*side,-1.,-.37)));
 vec3 elbow=shoulder+dir*l+cross(axis,dir)*sqrt(max(.0001,.274*.274-l*l));
 float b=smoothstep(1.053,1.18,position.y);
 vec3 spine=mix(mix(elbow,goal,(1.12-position.y)/.292),mix(shoulder,elbow,clamp((1.37-position.y)/.25,0.,1.)),b);
 vec3 down=normalize(mix(normalize(goal-elbow),normalize(elbow-shoulder),b));
 vec3 right=normalize(vec3(1.,0.,0.)-down*down.x),front=cross(down,right);
 float dx=position.x-side*mix(.239,.201,smoothstep(1.17,1.38,position.y));
 float dz=position.z-.085*(1.-smoothstep(.82,1.14,position.y))-.012;
 p.xyz=mix(spine+right*dx+front*dz,p.xyz,smoothstep(1.316,1.414,position.y));
 n=normalize(right*n.x-down*n.y+front*n.z);
}
vec2 turn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.y*c+p.x*s);}
void bend(inout vec4 p, inout vec3 norm, vec2 center, float a){
 p.yz=turn(p.yz-center,a)+center; norm.yz=turn(norm.yz,a);
}
void poseBody(inout vec4 p,inout vec3 norm,float part){
 // Gait amplitudes above one blend into a run without adding instance buffers.
 float phase=gait.x, walk=clamp(gait.y,0.,1.), run=clamp(gait.y-1.,0.,1.);
 float fall=gait.z, sit=clamp(gait.w,0.,1.);
 float rider=step(1.5,gait.w);
 float talk=max(0.,-gait.w);
 if(talk>0.){
   if(part>21.5&&part<22.5){
     if(position.y<1.17)bend(p,norm,vec2(1.124,.01),-talk*(.91+.31*sin(time*7.))*(1.-smoothstep(1.054,1.17,position.y)));
     bend(p,norm,vec2(1.363,0.),-talk*(.5+.24*sin(time*4.)));
   }
   if(position.y>1.43)bend(p,norm,vec2(1.43,0.),.047*talk*sin(time*4.4)*smoothstep(1.43,1.52,position.y));
   if(part>30.5){
     float mouth=smoothstep(1.47,1.525,position.y)*(1.-smoothstep(1.545,1.559,position.y))*smoothstep(.054,.116,position.z);
     p.y-=.007*talk*mouth;
     p.z-=.002*talk*mouth;
   }
 }
 float side=mod(part,2.)<.5?1.:-1., swing=sin(phase)*side*walk;
 if(part>=20.&&part<21.5){
    float knee=.065*walk+.69*walk*pow(max(0.,cos(phase)*side),2.)+sit*1.24+fall*(.45+.23*side);
    knee+=run*(.16+1.02*pow(max(0.,cos(phase-.36)*side),2.));
    if(position.y<.54)bend(p,norm,vec2(.48,.011),knee*(1.-smoothstep(.425,.54,position.y)));
    bend(p,norm,vec2(.84,0.),-(.418+.24*run)*swing-(.19+.18*run)*knee-sit*1.19-fall*(.19+.09*side));
    p.y+=(.23*sit-.175*rider)*(1.-smoothstep(.15,.75,position.y));
 }else if(part>21.5&&part<24.){
    vec3 grip=side>0.?leftGrip:rightGrip;
     if(grip.y>0.&&fall==0.)reach(p,norm,grip,side);
     else {
     if(position.y<1.17)bend(p,norm,vec2(1.124,.01),(-.35*walk-1.01*run-.62*sit-(.17+.048*sin(phase))*rider-.57*fall)*(1.-smoothstep(1.054,1.17,position.y)));
    bend(p,norm,vec2(1.363,0.),(.32+.47*run)*swing+.12*walk+.22*run-.84*sit+.61*rider+fall*(.47*side-.15));
    p.x+=side*fall*(1.38-position.y)*.61;
    p.z=mix(p.z,.02+.06*side,smoothstep(.67,1.,fall));
    p.x-=side*sit*.117*(1.-smoothstep(.82,1.39,position.y));
     }
 }else{
    p.xz=turn(p.xz,.083*sin(phase)*walk*smoothstep(.95,1.36,p.y)+.205*sin(phase)*smoothstep(1.46,1.55,p.y)*(1.-sit)*(1.-walk));
    if(rider>.5&&position.y<1.425)p.z=max(p.z,-.118);
    p.xz=turn(p.xz,rider*.146*sin(time*.66+phase)*smoothstep(1.4,1.53,p.y));
    bend(p,norm,vec2(.87,0.),.05*walk+.14*sin(fall*3.14159)-.08*sit);
 }
 if(run>0.){
    if(part<20.||part>21.5)bend(p,norm,vec2(.846,0.),run*.205);
    if(position.y>1.43)bend(p,norm,vec2(1.45,0.),-.152*run*smoothstep(1.43,1.55,position.y));
    p.y+=run*(.028-.014*cos(phase*2.));
 }
 p.y+=walk*(.016*cos(phase*2.)-.014)-.372*sit;
 p.x+=.021*walk*cos(phase);
 p.xz=turn(p.xz,.058*walk*sin(phase)*smoothstep(.83,1.22,position.y));
 if(walk>0.&&part>=20.&&part<21.5)p.y+=.032*walk*max(0.,side*cos(phase))*(1.-smoothstep(.1,.53,position.y));
 // A negative stride carries the shared grab clock. Brace with one foot,
 // shove with alternating arms, then let the grip break during the fall.
 if(gait.y<0.){
    float t=-gait.y;
    float force=smoothstep(.0,.16,t)*(1.-smoothstep(.0,.42,fall));
    float pull=smoothstep(.35,.6,t), struggle=sin(34.*t+phase);
    float push=sin(29.*t+1.57*side);
    vec4 before=p;
    vec3 originalNorm=norm;
    if(part>=20.&&part<21.5){
      float foot=1.-smoothstep(.12,.85,position.y);
      float knee=sin(17.*t+.9*side);
      p.z+=.145*side*foot+.055*(1.+knee)*sin(3.14159*foot);
      p.x+=.067*side*foot;
      p.y+=.055*max(0.,side*knee)*foot*(1.-pull);
    }else{
      if(part>21.5&&part<24.){
        vec3 target=vec3(side*(.17+.037*push),1.37+.11*push+.045*side,.53-.168*pull+.047*push);
        reach(p,norm,target,side);
      }
      float upper=smoothstep(.85,1.32,position.y);
      float sway=(.094*struggle+.082*pull)*upper;
      p.xy=turn(p.xy-vec2(0.,.87),sway)+vec2(0.,.87);
      norm.xy=turn(norm.xy,sway);
      bend(p,norm,vec2(.87,0.),(-.13+.072*push*side)*(1.-pull)*upper);
      if(position.y>1.43){
        float head=smoothstep(1.43,1.54,position.y);
        bend(p,norm,vec2(1.45,0.),(-.14-.26*pull)*head);
        p.xz=turn(p.xz,(.31*struggle-.38*pull)*head);
      }
    }
    p.y-=.033*smoothstep(.02,.83,position.y)*(.66+.34*struggle);
    p=mix(before,p,force);
    norm=normalize(mix(originalNorm,norm,force));
 }
 if(fall>0.){
    float fold=sin(fall*3.14159);
    if(part>=20.&&part<21.5){
      if(position.y<.54)bend(p,norm,vec2(.48,0.),fold*.85*(1.-smoothstep(.41,.54,position.y)));
      bend(p,norm,vec2(.84,0.),-.4*fold);
    }else{
      bend(p,norm,vec2(.84,0.),.42*fold);
    }
    p.y-=.103*fold;
    bend(p,norm,vec2(.025,0.),-fall*1.556);
    p.y+=.147*fall;
 }
}
`
