import { PI, TAU, clamp, mix } from './engine.js'

// A single surface from the collar to the crown. Each row describes the
// half-width, front and rear silhouettes, and the corresponding portrait scanline.
export function portrait(g, julio, near) {
  const cx = julio ? 390 : 1149,
    skin = julio ? 0xb67754 : 0xc8856b
  const crown = julio ? 1.762 : 1.78
  const rows = [
    [1.404, 0.092, 0.078, -0.081, 390, 62],
    [1.433, 0.079, 0.074, -0.076, 377, 70],
    [1.461, 0.071, 0.073, -0.073, 363, 74],
    [1.479, 0.071, 0.078, -0.077, 353, 79],
    [1.491, 0.072, 0.088, -0.082, 342, 81],
    [1.499, 0.076, 0.105, -0.088, 327, 85],
    [1.508, 0.081, 0.119, -0.094, 313, 91],
    [1.521, 0.085, 0.124, -0.099, 294, 95],
    [1.537, 0.088, 0.121, -0.103, 273, 99],
    [1.548, 0.09, 0.119, -0.106, 258, 101],
    [1.556, 0.092, 0.12, -0.109, 246, 103],
    [1.567, 0.094, 0.119, -0.111, 230, 104],
    [1.577, 0.096, 0.12, -0.113, 218, 104],
    [1.587, 0.097, 0.119, -0.115, 204, 104],
    [1.6, 0.098, 0.114, -0.116, 187, 104],
    [1.617, 0.097, 0.109, -0.117, 164, 105],
    [1.631, 0.096, 0.115, -0.116, 147, 106],
    [1.645, 0.095, 0.117, -0.115, 128, 107],
    [1.66, 0.095, 0.115, -0.112, 111, 106],
    [1.674, 0.094, 0.113, -0.109, 95, 101],
    [1.689, 0.093, 0.108, -0.105, 79, 97],
    [1.704, 0.089, 0.099, -0.101, 64, 89],
    [1.719, 0.082, 0.087, -0.094, 50, 78],
    [1.732, 0.072, 0.074, -0.084, 39, 65],
    [1.744, 0.057, 0.058, -0.071, 29, 49],
    [1.755, 0.036, 0.034, -0.048, 22, 27],
    [1.76, 0.017, 0.014, -0.024, 20, 11],
    [1.762, 0, -0.005, -0.005, 19, 0],
  ]
  const height = rows.map(([y]) => y + (crown - 1.762) * clamp((y - 1.645) / 0.117))
  const count = near ? 48 : 16
  const pt = (i, j) => {
    const [y, w, front, back] = rows[j],
      a = (i * TAU) / count,
      s = Math.sin(a),
      f = Math.cos(a)
    const x = s * w,
      h = height[j]
    const lobe = (px, py, rx, ry) => Math.exp(-(((Math.abs(x) - px) / rx) ** 2 + ((y - py) / ry) ** 2))
    const nose =
      0.027 * lobe(0, 1.587, 0.015, 0.017) +
      0.011 * lobe(0, 1.606, 0.011, 0.03) +
      0.008 * lobe(0.014, 1.582, 0.009, 0.009)
    const cheek = 0.008 * lobe(0.048, 1.595, 0.025, 0.021) - 0.005 * lobe(0.036, 1.619, 0.019, 0.011)
    const jaw = 0.003 * lobe(0, 1.549, 0.033, 0.008) + 0.006 * lobe(0.031, 1.524, 0.045, 0.03)
    const wave = julio
      ? 0
      : 0.012 * Math.sin(3 * a + 0.8) * clamp((y - 1.67) * 15) * clamp((1.762 - y) * 25)
    const r = f > 0 ? f ** (y > 1.49 && y < 1.69 ? 0.77 : 0.93) : f
    return [
      x + wave,
      h,
      (front + back) * 0.5 + (front - back) * 0.5 * r + clamp(f * 2) * (nose + cheek + jaw),
    ]
  }
  const uv = (i, j) => {
    const [y, , , , v, w] = rows[j],
      a = (i * TAU) / count,
      f = Math.cos(a)
    const side = Math.sign(i),
      turn = Math.abs(a)
    const edge = clamp((turn - 1.38) / 1.76)
    let x = (w - 15 * (1 - clamp((y - 1.49) / 0.072))) * Math.sin(Math.min(PI / 2, turn)) * side
    let py = v
    // As the head turns, sample the neck and temple on the hidden hemisphere,
    // keeping the gray studio background and the other half of the face out.
    if (turn > PI / 2 + 0.0001) {
      const hair = y > 1.565 - 0.011 * edge ? 1 : 0
      const neck = 345 + clamp((1.525 - y) * 178, -10, 18)
      const scalp = julio ? 133 : 57
      x = side * mix(Math.min(w, 54) * (1 - edge), julio ? 97 : 62 * (1 - edge), hair)
      py = mix(neck, scalp + 8 * Math.sin(a * 8 + y * 143), hair)
      if (julio && y > 1.675) {
        x = side * 48 * (1 - edge)
        py = 66 - 32 * clamp((y - 1.675) / 0.09)
      }
    }
    if (f >= 0 && julio && y > 1.708) py += 5
    return [4 + (cx + x) / 1536, 1 - py / 1024]
  }
  const normal = (i, j) => {
    const left = pt(i - 0.5, j),
      right = pt(i + 0.5, j),
      lo = pt(i, Math.max(0, j - 1)),
      hi = pt(i, Math.min(rows.length - 1, j + 1))
    const a = right[0] - left[0],
      b = right[2] - left[2],
      d = hi[0] - lo[0],
      e = hi[1] - lo[1],
      f = hi[2] - lo[2]
    const v = [-b * e, b * d - a * f, a * e],
      l = Math.hypot(...v)
    return l > 1e-9 ? v.map((k) => k / l) : [0, 1, 0]
  }
  const stride = near ? 1 : 2
  for (let i = -count / 2; i < count / 2; i++)
    for (let j = 0; j < rows.length - 1; j += stride) {
      const hi = Math.min(rows.length - 1, j + stride),
        coords = [
          [i, j],
          [i + 1, j],
          [i + 1, hi],
          [i, hi],
        ]
      const offset = g.n.length
      g.face(
        coords.map((c) => pt(...c)),
        skin,
        32,
        coords.flatMap((c) => uv(...c)),
      )
      coords.forEach((c, k) => {
        const n = normal(...c)
        for (let m = 0; m < 3; m++) g.n[offset + 3 * k + m] = n[m]
      })
    }
  if (!near) return
  // Rounded pinna, recessed concha and lobe, using skin from the same portrait.
  for (const side of [-1, 1]) {
    const ear = (a, t) => [
      side * (0.094 + 0.014 * Math.sin(t * PI * 0.8) + 0.004 * Math.cos(a)),
      1.589 + 0.032 * t * Math.sin(a),
      -0.006 + 0.017 * t * Math.cos(a) - 0.005 * t * Math.sin(a),
    ]
    for (let j = 0; j < 16; j++)
      for (const [t, u] of [
        [0.01, 0.56],
        [0.56, 0.79],
        [0.79, 1.12],
      ]) {
        const a = (j * TAU) / 16,
          b = ((j + 1) * TAU) / 16
        const vs = [ear(a, t), ear(b, t), ear(b, u), ear(a, u)]
        g.face(
          vs,
          skin,
          32,
          vs.flatMap(([x, y, z]) => [
            4 + (cx + side * (88 + z * 380)) / 1536,
            1 - (215 - (y - 1.59) * 610) / 1024,
          ]),
        )
      }
  }
}
