import { batch, strip, poly, textures, rect, canvasTex, PI } from './engine.js'
import { centralRoadCount, centralLotCount, lanusMapa as data } from './lanusMapa.js'
import { contornoLanus, nucleoLanus } from './lanusGeografia.js'
import { baseLanus as B, andenOeste, cruces, via, rumbo } from './lanusPlano.js'
import { construirEstacion } from './lanusEstacion.js'
import { construirLocales, lotesLocales } from './lanusLocales.js'
import { construirComerciosLanus, recortarComerciosLanus } from './lanusComercios.js'

const steel = 0x475960,
  silver = 0xb7bfc1,
  navy = 0x173c58,
  blue = 0x157eb6,
  yellow = 0xf7c439
const rot = rumbo - PI / 2
const titles = [
  '↓   Lanús Este     •     9 de Julio',
  '↓   Lanús Oeste     •     Av. Yrigoyen',
  '↗   Puente peatonal',
  'DÁRSENA  1     |     33    45    51    79',
  'DÁRSENA  2     |     37    60    271',
  'Trenes Argentinos    |    Lanús',
  'LANÚS    •    Centro de Transbordo',
  'Línea Roca     →',
]
function atlas() {
  textures.cabeceras = canvasTex(1536, 1536, (g, w, h) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const step = h / titles.length
    titles.forEach((title, i) => {
      const y = i * step
      g.fillStyle = i === 3 || i === 4 ? '#163249' : '#065489'
      g.fillRect(0, y, w, step)
      g.fillStyle = i === 3 || i === 4 ? '#ffca34' : '#52c6e7'
      g.fillRect(0, y + step - 15, w, 15)
      g.font = 'bold 100px Arial'
      g.fillStyle = '#fff'
      g.fillText(title, w / 2, y + step * 0.48, w * 0.93)
    })
  })
}
function cartel(i, x, y, z, a, w = 5, h = 0.7) {
  batch('solid', x, z).box(x, y, z, w + 0.066, h + 0.066, 0.11, navy, a)
  batch('cabeceras', x, z).panel(
    x + 0.062 * Math.sin(a),
    y,
    z + 0.062 * Math.cos(a),
    w,
    h,
    a,
    0xffffff,
    0,
    rect(0.002, 1 - (i + 1) / 8 + 0.001, 0.996, 0.123),
  )
}
function box(d, y, t, w, h, b, color, fx = 0) {
  const [x, z] = via(d, t)
  batch('solid', x, z).box(x, y, z, w, h, b, color, rot, fx)
}
function sign(i, d, y, t, a, w, h) {
  const [x, z] = via(d, t)
  cartel(i, x, y, z, a, w, h)
}
// Rectangular strips of sidewalk leave a real opening for the stairs.
// The two landings meet the same track coordinates used by the walking surface.
function plaza({ barrier }) {
  function pave(a, b, s, t) {
    strip(
      batch('stone', 0, B),
      ...via(a, (s + t) * 0.5),
      ...via(b, (s + t) * 0.5),
      t - s,
      0,
      [1.3, 1.33, 1.36],
      3.8,
    )
  }
  const c = cruces[0],
    lo = c.t - c.width / 2,
    hi = c.t + c.width / 2
  pave(-545, 545, -545, lo)
  pave(-545, 545, hi, 545)
  for (const side of [-1, 1]) {
    pave(side * 545, side * (15 + c.run), lo, hi)
    const d = side * 15
    const openings = [...cruces, { t: 360, width: 0 }]
    if (side < 0) openings.unshift({ t: andenOeste.entrada, width: andenOeste.anchoEscalera })
    let prev = -360
    for (const { t, width } of openings) {
      const end = t - width * 0.5
      barrier(...via(d, prev), ...via(d, end), 0.085)
      for (let k = prev; k < end; k += 3) {
        const n = Math.min(3, end - k),
          m = k + n / 2
        box(d, 0.18, m, 0.18, 0.36, n, 0x737878)
        box(d, 1.06, k, 0.085, 2.12, 0.088, steel)
        for (const y of [0.47, 1.94]) box(d, y, m, 0.07, 0.07, n, steel)
        if (Math.abs(k) < 200)
          for (let j = 0.24; j < n; j += 0.24) box(d, 1.16, k + j, 0.024, 1.55, 0.024, steel)
      }
      prev = t + width * 0.5
    }
  }
  // Keep the platform edge passable only through the train interaction.
  // The public underpass still crosses beneath without a 2D collision.
  const a = andenOeste,
    bypass = cruces[0],
    edge = a.este
  barrier(...via(edge, a.inicio), ...via(edge, bypass.t - bypass.width / 2), 0.045)
  barrier(...via(edge, bypass.t + bypass.width / 2), ...via(edge, a.fin), 0.045)
  for (const t of [a.inicio, a.fin])
    barrier(...via(a.oeste, t), ...via(edge, t), 0.045)
  // The ticket-office wings border the stair, leaving a clear lengthwise
  // path to the boarding door on either side of the ticket readers.
  for (const side of [-1, 1]) {
    const t = a.entrada + side * 12.36
    barrier(...via(-11.56,t-4.11),...via(-11.56,t+4.11),0.055)
    for (const offset of [-4.11,4.11])
      barrier(...via(-15,t+offset),...via(-11.56,t+offset),0.055)
  }
  for (const pass of cruces) crossing(pass, barrier)
}
function crossing({ t, width, rise, run, steps }, barrier) {
  const low = rise < 0,
    edge = width * 0.5,
    lip = run + 15,
    dy = rise / steps,
    dx = run / steps
  const point = (d, y, u) => {
    const [x, z] = via(d, u)
    return [x, y, z]
  }
  const body = batch('solid', ...via(0, t))
  function beam(a, y, b, Y, u, h, w, color) {
    // Long faces follow the grade, including the ramp and railings.
    const o = w / 2
    for (const s of [-o, o])
      body.face(
        [point(a, y, u + s), point(a, y - h, u + s), point(b, Y - h, u + s), point(b, Y, u + s)],
        color,
      )
    body.face(
      [point(a, y, u - o), point(b, Y, u - o), point(b, Y, u + o), point(a, y, u + o)],
      color,
      0,
      rect(),
      [0, 1, 0],
    )
    body.face(
      [point(a, y - h, u - o), point(b, Y - h, u - o), point(b, Y - h, u + o), point(a, y - h, u + o)],
      color,
    )
  }
  box(0, rise - 0.16, t, 30, 0.32, width, 0x999b98)
  if (low) {
    box(0, -0.19, t, 30, 0.38, width, 0xb0b1ac)
    for (let d = -14; d <= 14; d += 3.5) {
      box(d, -0.422, t, 0.2, 0.14, width, 0x606970)
      box(d, -0.514, t, 0.16, 0.052, 2.6, 0xfff5db, 4)
      box(d, rise + 0.009, t, 0.032, 0.014, width, 0x6b706d)
    }
    for (const side of [-1, 1]) {
      const u = t + side * edge
      box(0, rise / 2, u, 30, -rise, 0.17, 0xded8c8)
      for (const y of [-1.86, -3.39]) box(0, y, u - side * 0.094, 30, 0.21, 0.035, blue)
      for (let d = -14; d <= 14; d += 2) box(d, -2, u - side * 0.096, 0.024, 3.12, 0.017, 0x909292)
      for (let d = -12; d <= 12; d += 6) {
        const [x, z] = via(d, u - side * 0.123)
        cartel(side > 0 ? 0 : 1, x, -1.49, z, rot + (side > 0 ? PI : 0), 3.81, 0.56)
      }
      for (const y of [-2.35, -2.63, -2.91, -3.19]) box(0, y, u - side * 0.088, 30, 0.018, 0.02, 0xa09e94)
      for (let d = -15; d <= 15; d += 0.5) box(d, -2.64, u - side * 0.088, 0.015, 1.22, 0.021, 0xaca89d)
      box(0, rise + 0.012, t + side * (edge - 0.68), 30, 0.023, 0.23, yellow)
      sign(side === 1 ? 0 : 1, side * 14.27, -0.91, t, side === 1 ? rumbo + PI : rumbo, 4.42, 0.6)
    }
  } else {
    for (const side of [-1, 1]) {
      box(0, rise - 0.3, t + side * edge, 30, 0.52, 0.18, navy)
      box(0, rise + 0.017, t + side * (edge - 0.19), 30, 0.032, 0.17, yellow)
      for (let i = 0; i < 2; i++) box(0, rise + 1.3 - i * 0.74, t + side * edge, 30, 0.095, 0.09, silver)
      for (let i = -15; i <= 15; i += 0.36) box(i, rise + 0.65, t + side * edge, 0.036, 1.3, 0.044, steel)
    }
  }
  for (const side of [-1, 1]) {
    barrier(...via(-lip, t + side * edge), ...via(lip, t + side * edge), 0.09)
    const a = side * lip,
      b = side * 15,
      portion = low ? width * 0.66 : width,
      mid = t - (width - portion) / 2
    if (!low) {
      for (const f of [0.5, 1]) {
        const d = side * (lip - run * f)
        for (const h of [-1, 1])
          box(d, (rise * f) / 2 - 0.1, t + h * (edge - 0.25), 0.42, rise * f - 0.2, 0.48, 0x717e83)
        box(d, rise * f - 0.32, t, 0.5, 0.48, width, navy)
      }
    }
    for (let i = 0; i < steps; i++) {
      const d = a - side * (i + 0.5) * dx,
        y = (i + 0.5) * dy
      box(d, y - 0.145, mid, dx + 0.006, 0.29, portion, 0xb6b7af)
      box(
        d - side * Math.sign(dy) * (dx / 2 - 0.043),
        y + 0.007,
        mid,
        0.067,
        0.013,
        portion - 0.02,
        i % 5 === 0 || i === steps - 1 ? yellow : 0x66675f,
      )
    }
    const tracks = [t - edge, t + edge]
    if (low) {
      const split = t - edge + portion
      tracks.push(split)
      beam(a, 0, b, rise, (split + t + edge) / 2, 0.18, width - portion, 0x949a96)
      barrier(...via(a, split), ...via(b, split), 0.038)
      for (const h of [-1, 1]) {
        const u = t + h * edge
        box((a + b) / 2, rise / 2, u, run, -rise, 0.185, 0xded8c8)
        box((a + b) / 2, 0.15, u, run, 0.3, 0.23, 0x959796)
        beam(a, 0.97, b, rise + 0.97, u - h * 0.13, 0.063, 0.073, silver)
        for (let j = 0; j <= 6; j++) box(a + ((b - a) * j) / 6, 0.61, u, 0.064, 1.17, 0.064, steel)
        box((a + b) / 2, 1.17, u, run, 0.07, 0.08, navy)
      }
    }
    for (const u of tracks) {
      beam(a, 1.07, b, rise + 1.07, u, 0.076, 0.083, navy)
      beam(a, 0.58, b, rise + 0.58, u, 0.055, 0.055, silver)
      for (let i = 0; i <= steps; i += low ? 2 : 1)
        box(a - side * i * dx, i * dy + 0.47, u, 0.054, 1.17, 0.057, steel)
    }
    for (const h of [-1, 1]) box(a, 1.51, t + h * edge, 0.1, 3.02, 0.1, steel)
    sign(low ? (side < 0 ? 0 : 1) : 2, a, 2.86, t, side === 1 ? rumbo : rumbo + PI, width + 0.08, 0.7)
  }
}
function streets({ segments, lamp, tree, signal }) {
  const start = segments.length
  for (const [index, [name, [x, a], [X, b], w, ped]] of data.roads.entries()) {
    const z = a + B,
      Z = b + B,
      len = Math.hypot(X - x, Z - z),
      ax = (X - x) / len,
      az = (Z - z) / len
    if (len < 0.001) continue
    const extra = index >= centralRoadCount
    segments.push({
      name,
      x,
      z,
      X,
      Z,
      w,
      ped,
      bus: false,
      ax,
      az,
      minX: Math.min(x, X),
      maxX: Math.max(x, X),
      minZ: Math.min(z, Z),
      maxZ: Math.max(z, Z),
      lanusExtra: extra,
    })
    const at = (u, f = 0) => [x + ax * u + az * f, z + az * u - ax * f]
    if (extra) {
      const pave = batch('stone', x, z)
      if (ped) {
        strip(pave, x, z, X, Z, w, 0.025, [1.19, 1.12, 1.03], 3.4, 0, 0.24)
        continue
      }
      for (const side of [-1, 1]) {
        const edge = w * 0.5
        strip(pave, ...at(0, side * (edge + 1.54)), ...at(len, side * (edge + 1.54)), 3.1, 0.025, [1.19, 1.12, 1.03], 3.4, 0, 1.2)
        strip(pave, ...at(0, side * (edge + 0.12)), ...at(len, side * (edge + 0.12)), 0.23, 0.037, [1.41, 1.36, 1.23], 2.6)
      }
    }
    if (ped) continue
    strip(batch('road', x, z), x, z, X, Z, w, 0.033, [0.82, 0.83, 0.87], 9, 0, Math.min(1.6, len * 0.45))
    const paint = batch('mark', x, z, 195)
    for (let i = 0; i < len - 3; i += 8) strip(paint, ...at(i), ...at(i + 3), 0.11, 0.042, 0xe2dcbe)
    if (len > 23) {
      for (let i = -w / 2 + 0.6; i < w / 2 - 0.2; i += 0.83)
        strip(paint, ...at(4, i), ...at(7.2, i), 0.38, 0.045, 0xdbd9cc)
      if (len > 57 && (!extra || w > 9)) signal(...at(5, w / 2 + 0.8), Math.atan2(ax, az), Math.abs(ax) > 0.5)
    }
  }
  let n = 0
  for (let j = start; j < segments.length; j++) {
    const s = segments[j]
    if (s.ped) continue
    const len = Math.hypot(s.X - s.x, s.Z - s.z)
    const spacing = s.lanusExtra ? (s.w > 9 ? 34 : 46) : 16
    for (let i = 11; i < len - 6; i += spacing) {
      const side = ++n % 2 ? -1 : 1
      const x = s.x + s.ax * i + side * s.az * (s.w / 2 + 1.3),
        z = s.z + s.az * i - side * s.ax * (s.w / 2 + 1.3)
      if (x < -88 && x > -124 && (Math.abs(z - B + 157) < 12 || Math.abs(z - B + 48) < 9)) continue
      if ((!s.lanusExtra && (Math.abs(x) > 251 || Math.abs(z - B) > 246)) || (x < -44 && x > -96 && Math.abs(z - B) < 110))
        continue
      if (n % 3) tree(x, z, 7.6 + (n % 4))
      else lamp(x, z, Math.atan2(-side * s.az, side * s.ax))
    }
  }
}
function oeste() {
  const [left, top, right, bottom] = contornoLanus
  const [x, z, X, Z] = nucleoLanus
  const tiles = (a, b, A, BZ) => {
    for (let j = b; j < BZ; j += 96)
      for (let i = a; i < A; i += 96) {
        const Y = Math.min(i + 96, A), K = Math.min(j + 96, BZ)
        const mid = B + (j + K) / 2
        strip(batch('stone', (i + Y) / 2, mid), i, mid, Y, mid, K - j, -0.008, [0.88, 0.87, 0.84], 3.7)
      }
  }
  tiles(left, top, right, z)
  tiles(left, z, x, bottom)
  tiles(X, z, right, bottom)
  tiles(x, Z, X, bottom)
  for (const [, p] of data.parks)
    poly(batch('grass', p[0][0], B + p[0][1]), p.map(([x, z]) => [x, z + B]), 0.006, [0.78, 0.9, 0.69], 0, 5.6)
  for (const [[x, z], [X, Z]] of data.rails) {
    const a = z + B, b = Z + B
    const beds = batch('road', (x + X) * 0.5, (a + b) * 0.5)
    strip(beds, x, a, X, b, 4.0, 0.013, [0.64, 0.61, 0.60], 5.2, 0, 0.2)
    const len = Math.hypot(X - x, Z - z)
    const dx = (Z - z) / len, dz = (x - X) / len
    for (const side of [-0.84, 0.84])
      strip(beds, x + side * dx, a + side * dz, X + side * dx, b + side * dz, 0.086, 0.024, 0x5d5650)
  }
}
function terminal({ barrier, shade, tree, lamp }) {
  const g = batch('solid', -74, B)
  for (let i = 0; i < 2; i++) {
    const x = -74 + i * 10
    strip(batch('road', x, B), x - 5, B - 80, x - 5, B + 85, 5.95, 0.03, [0.91, 0.9, 0.9], 8)
    for (let h of [-1, 1])
      strip(batch('mark', x, B), x - 5 + 2.88 * h, B - 78, x - 5 + 2.88 * h, B + 84, 0.17, 0.047, yellow)
    for (const z of [B - 49, B - 14, B + 21, B + 56]) {
      g.box(x, 3.91, z, 4.75, 0.21, 28, 0xecece6)
      g.box(x, 3.74, z, 4.8, 0.32, 28.04, blue)
      g.box(x, 3.5, z, 4.65, 0.13, 28, 0xd5dbdc)
      shade(x, z, 5, 32)
      for (const j of [-10, -5, 0, 5, 10]) {
        g.box(x, 1.76, z + j, 0.26, 3.52, 0.22, steel)
        g.box(x, 3.36, z + j, 4.4, 0.13, 0.13, silver)
        g.box(x, 3.271, z + j, 3.53, 0.05, 0.086, 0xfff3c9, 4)
        barrier(x, z + j, x, z + j, 0.135)
      }
      for (const j of [-7.5, 2.5]) {
        g.box(x, 0.55, z + j, 0.75, 0.15, 3.8, 0x636c79)
        g.box(x, 0.93, z + j, 0.13, 0.72, 3.8, silver)
        for (const s of [-1.5, 1.5]) g.box(x, 0.24, z + j + s, 0.6, 0.48, 0.15, steel)
        barrier(x, z + j - 1.9, x, z + j + 1.9, 0.36)
      }
      for (const h of [-1, 1]) cartel(3 + i, x, 3.07, z + h * 13.91, h === 1 ? 0 : PI, 4.61, 0.63)
      for (const h of [-1, 1]) cartel(3 + i, x + h * 2.36, 3.59, z, (h * PI) / 2, 6.2, 0.75)
    }
  }
  for (let i = -5; i <= 5; i++) {
    tree(-89, B + i * 13, 8.3 + (i % 3))
    if (i % 2 === 0) lamp(-56, B - 4 + i * 14, -PI / 2)
  }
  for (const t of [-82, -63, -45, 48, 67, 119, 135]) {
    for (const side of [-1, 1]) {
      const [x, z] = via(side * 24, t)
      tree(x, z, 8.5 + Math.abs(t % 4))
      lamp(...via(side * 19, t - 6), side * rumbo)
    }
  }
  for (const h of [-1, 1]) {
    g.box(-55.2, 2.04, B - 16 + h * 4, 0.18, 4.08, 0.18, steel)
    barrier(-55.2, B - 16 + h * 4, -55.2, B - 16 + h * 4, 0.11)
  }
  cartel(6, -55.3, 3.62, B - 16, -PI / 2, 8.35, 1.03)
  cartel(5, -55.12, 3.62, B - 16, PI / 2, 8.35, 1.03)
}
function blocks({ map, barrier }) {
  const edges = new Map()
  const lots = data.lots.flatMap(([p, h], i) => recortarComerciosLanus(p).map(part => [part, h, i]))
  const key = (a, b) => a[0] + ',' + a[1] + ';' + b[0] + ',' + b[1]
  const outline = (p, h, id) => {
    const points = p.map(([x, z]) => [x, z + B])
    map.buildings.push([points, h, 'lanus-' + id])
    for (let i = 0; i < points.length; i++) barrier(...points[i], ...points[(i + 1) % points.length])
  }
  for (const [i, [x, z, X, Z]] of lotesLocales.entries())
    outline(
      [
        [x, z],
        [X, z],
        [X, Z],
        [x, Z],
      ],
      8,
      'local' + i,
    )
  for (const [p, h] of lots)
    for (let i = 0; i < p.length; i++) edges.set(key(p[i], p[(i + 1) % p.length]), h)
  for (const [id, [p, h, original]] of lots.entries()) {
    outline(p, h, id)
    const [cx, cz] = p[0],
      flat = batch('solid', cx, B + cz)
    poly(
      flat,
      p.map(([x, z]) => [x, z + B]),
      h,
      [0x999894, 0xb2aa99, 0x939396][id % 3],
    )
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        b = p[(i + 1) % p.length],
        adj = edges.get(key(b, a)) || 0
      if (adj >= h) continue
      const [x, z0] = a,
        [X, Z0] = b,
        z = z0 + B,
        Z = Z0 + B,
        w = Math.hypot(X - x, Z - z)
      if (w < 0.01) continue
      const r = Math.atan2(z - Z, X - x),
        mx = (x + X) / 2,
        mz = (z + Z) / 2
      const tone = 0.86 + (id % 8) * 0.026
      if (adj || w < 1.55) {
        if (adj && h - adj > 5 && w > 5)
          batch('facade', cx, B + cz).wall(
            X,
            Z,
            x,
            z,
            adj,
            h,
            [tone * 0.86, tone * 0.83, tone * 0.8],
            (id + i + 1) % 3,
            rect(0, 0, Math.max(0.4, w / 15), Math.max(0.33, (h - adj) / 9.3)),
          )
        else flat.wall(X, Z, x, z, adj, h, [tone * 0.71, tone * 0.66, tone * 0.6])
        continue
      }
      if (h > 4.12)
        batch(id % 3 ? 'facade' : 'frentes', cx, B + cz).wall(
          X,
          Z,
          x,
          z,
          4,
          h,
          [tone, tone * 0.98, tone * 0.95],
          (id + i) % 4,
          rect(0, 0, Math.max(0.33, Math.round(w / 6) / 2), Math.max(0.333, Math.round((h - 4) / 3.1) / 3)),
        )
      const n = Math.max(1, Math.round(w / 7.7)),
        near = Math.max(Math.abs(cx), Math.abs(cz)) < 235
      if (original >= centralLotCount && (h <= 4.12 || (original + i) % 3 === 0)) {
        // Many blocks in Lanús Oeste are residential. Keep the concrete base
        // and modest openings instead of lining every wall with storefronts.
        const plaster = [0.84 * tone, 0.78 * tone, 0.73 * tone]
        flat.wall(X, Z, x, z, 0, 0.45, plaster)
        flat.wall(X, Z, x, z, 3.3, Math.min(h, 4), plaster)
        batch('facade', cx, B + cz).wall(
          X, Z, x, z,
          0.45, 3.3, [0.91 * tone, 0.87 * tone, 0.82 * tone], id % 2,
          rect(0, 0.67, Math.max(0.3, w / 12), 0.31),
        )
        continue
      }
      const shop = batch('vidrieras', cx, B + cz)
      for (let j = 0; j < n; j++) {
        const k = (id * 13 + 3 * i + j) % 8,
          d = (j + 1) / n,
          f = j / n
        shop.wall(
          x + (X - x) * d,
          z + (Z - z) * d,
          x + (X - x) * f,
          z + (Z - z) * f,
          0,
          4.04,
          0xffffff,
          0,
          rect((k % 2) * 0.5 + 0.002, 0.752 - 0.25 * Math.floor(k / 2), 0.496, 0.246),
        )
        if (near) flat.box(x + (X - x) * f, 1.99, z + (Z - z) * f, 0.23, 4.02, 0.31, 0x746e69, r)
      }
      if (near) {
        flat.box(mx, 4, mz, w, 0.19, 0.61, 0xb6b0a7, r)
        flat.box(mx, 0.1, mz, w, 0.17, 0.24, steel, r)
        if (h > 6) flat.box(mx, h - 0.12, mz, w, 0.21, 0.41, 0xb6b1ab, r)
      }
    }
  }
}
export function barrioLanus(ctx) {
  atlas()
  plaza(ctx)
  oeste()
  streets(ctx)
  blocks(ctx)
  terminal(ctx)
  construirEstacion()
  construirLocales()
  construirComerciosLanus(ctx)
}
