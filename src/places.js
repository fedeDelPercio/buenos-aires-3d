import {
  T,
  material,
  PI,
  TAU,
  batch,
  scene,
  rect,
  canvasTex,
  textures,
  random,
  pick,
  strip,
} from './engine.js'
import { label, barrier, shade, lights } from './city.js'
import { mostrador } from './porciones.js'
import { Font } from 'three/addons/loaders/FontLoader.js'
import bold from 'three/examples/fonts/helvetiker_bold.typeface.json'
export const GX = -402
export const visitors = []
let flag
export function wave(t) {
  // Follow an inextensible strip from the hoist, integrating the tangent of each fold.
  const geo = flag.geometry,
    p = geo.attributes.position,
    gust = 0.5 + 0.29 * Math.sin(t * 1.43) + 0.2 * Math.sin(t * 0.64)
  for (let j = 0; j <= 22; j++) {
    const v = j / 22
    let x = 0,
      z = 0
    for (let i = 0; i <= 52; i++) {
      const a = i / 52,
        travel = 9 * a - t * 3.75 + v * 1.4
      const angle =
        0.23 * Math.sin(t * 0.86) +
        (0.32 + 0.38 * a) * Math.sin(travel) +
        0.27 * Math.sin(2.08 * travel + v * 2.9) +
        0.14 * a * Math.sin(34 * a - t * 8 - v * 6)
      if (i) {
        x += 0.10192 * Math.cos(angle)
        z += 0.10192 * Math.sin(angle)
      }
      const sag = a * (1.14 - 0.73 * gust) + 0.26 * Math.sin(PI * a)
      p.setXYZ(
        j * 53 + i,
        x,
        (0.5 - v) * 3.31 - sag + 0.105 * a * Math.sin(travel * 1.8) + a * a * 0.15 * Math.sin(t * 3 - v * 2),
        z,
      )
    }
  }
  p.needsUpdate = true
  geo.computeVertexNormals()
}
function argentina() {
  let g = batch(),
    x = 2.36,
    z = 50.03
  g.cyl(x, 0, z, 0.17, 23, 0xb0b2b6, 12, 0, 0.07)
  g.cyl(x, 0, z, 0.69, 0.42, 0xb9b2a9, 12)
  barrier(x, z, x, z, 0.5)
  g.cyl(x, 22.97, z, 0.13, 0.18, 0xe8c774, 12, 0, 0.04)
  g.cyl(x + 0.112, 0.7, z, 0.014, 21.97, 0xdedcd7, 5)
  const fabric = new T.PlaneGeometry(5.3, 3.31, 52, 22)
  const tint = new Float32Array(fabric.attributes.position.count * 4).fill(1)
  fabric.setAttribute('tint', new T.BufferAttribute(tint, 4))
  flag = new T.Mesh(fabric, material('flag'))
  flag.position.set(x + 0.07, 21, z)
  flag.layers.set(1)
  scene.add(flag)
  const font = new Font(bold),
    geo = new T.ExtrudeGeometry(font.generateShapes('BA', 3.8), {
      depth: 0.77,
      bevelSegments: 2,
      bevelSize: 0.09,
      bevelThickness: 0.06,
    })
  geo.center()
  let p = geo.attributes.position,
    grass = batch('grass', 2, -48)
  for (let i = 0; i < p.count; i += 3) {
    const tri = [],
      uv = []
    for (let j = i; j < i + 3; j++) {
      let u = p.getX(j),
        v = p.getY(j),
        w = p.getZ(j)
      tri.push([3 - u * 1.23, 2.25 + v, -49 - w])
      uv.push((u + w) / 1.7, v / 1.7)
    }
    grass.face(tri, [0.34, 0.91, 0.285], 0, uv)
  }
  g.box(3, 0.17, -49, 11, 0.32, 1.55, 0x8f9281)
  barrier(-2, -49, 8, -49, 0.55)
}
function monument() {
  const shell = batch('plaster'),
    g = batch(),
    r = (y) => 3.4 - (y * 1.65) / 63
  const words = [
    ['SEGUNDA FUNDACIÓN', 'POR JUAN DE GARAY', 'XI DE JUNIO DE MDLXXX'],
    ['BUENOS AIRES', 'A LA REPÚBLICA', 'EN EL IV CENTENARIO', 'DE LA FUNDACIÓN', 'DE LA CIUDAD'],
    [
      'EN ESTE SITIO',
      'EN LA TORRE DE SAN NICOLÁS',
      'FUE IZADA POR PRIMERA VEZ',
      'EN LA CIUDAD',
      'LA BANDERA NACIONAL',
    ],
    ['CAPITAL FEDERAL', 'LEY DICTADA POR EL', 'CONGRESO NACIONAL', 'EL XX DE SETIEMBRE', 'DE MDCCCLXXX'],
  ]
  for (let i = 0; i < 4; i++) {
    let a = (i * PI) / 2,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const v = (u, y, d = r(y)) => [dx * d + dz * u, y, dz * d - dx * u]
    function section(y, Y, l = -1, k = 1) {
      let A = l === -1 ? -r(y) : l,
        B = k === 1 ? r(y) : k,
        D = l === -1 ? -r(Y) : l,
        E = k === 1 ? r(Y) : k
      shell.face([v(A, y), v(B, y), v(E, Y), v(D, Y)], [1.57, 1.58, 1.66], 6, rect(0, y / 7, 1, (Y - y) / 7))
    }
    if (i === 3) {
      section(0, 3.35, -1, -0.94)
      section(0, 3.35, 0.94, 1)
      section(3.35, 60.65)
      g.box(-3.43, 3.42, 0, 0.18, 0.16, 2.13, 0x71665b)
      for (let s of [-1, 1]) g.box(-3.41, 1.63, s * 0.98, 0.15, 3.29, 0.13, 0x3a3734)
      label('MIRADOR  OBELISCO', -3.55, 3.65, 0, 2.3, 0.31, -PI / 2, '#242426', '#f1d494')
    } else section(0, 60.65)
    section(60.65, 62.5, -1, -0.68)
    section(60.65, 62.5, 0.68, 1)
    section(62.5, 63)
    shell.face([v(-1.75, 63), v(1.75, 63), v(0.2, 67.5, 0.2), v(-0.2, 67.5, 0.2)], [1.54, 1.55, 1.62], 6)
    for (let s of [-1, 1]) {
      const [x, y, z] = v(s * 0.699, 61.575, 1.757)
      g.box(x, y, z, 0.072, 1.91, 0.2, 0x242527, a)
    }
    for (let y of [60.65, 62.5]) {
      const [x, , z] = v(0, y, 1.76)
      g.box(x, y, z, 1.49, 0.09, 0.26, 0x292929, a)
    }
    const [x, , z] = v(0, 60.61, 1.57)
    g.box(x, 60.61, z, 1.59, 0.1, 0.59, 0x9a8974, a, 5)
    // Lined window reveal, sill trim, glazing gaskets and recessed latches.
    for (const side of [-1, 1]) {
      const [jx, , jz] = v(side * 0.707, 0, 1.675)
      g.box(jx, 61.575, jz, 0.113, 1.95, 0.176, 0x605750, a, 5)
      const [sx, , sz] = v(side * 0.659, 0, 1.573)
      g.box(sx, 61.575, sz, 0.037, 1.93, 0.049, 0x252528, a, 5)
      const [hx, , hz] = v(side * 0.708, 0, 1.566)
      for (const yy of [60.91, 62.2]) {
        g.cyl(hx, yy, hz, 0.019, 0.094, 0x998670, 12, 5)
        for (const off of [0.01, 0.078]) g.cyl(hx, yy + off, hz, 0.021, 0.008, 0x322c26, 12, 5)
      }
    }
    for (const yy of [60.68, 62.46]) {
      const [xx, , zz] = v(0, 0, 1.63)
      g.box(xx, yy, zz, 1.42, 0.049, 0.115, 0x262425, a, 5)
    }
    const [lx, , lz] = v(0, 0, 1.267)
    g.box(lx, 60.623, lz, 1.589, 0.017, 0.026, 0xc2a376, a, 5)
    const [bx, , bz] = v(0, 0, 1.752)
    g.box(bx, 60.246, bz, 3.51, 0.115, 0.065, 0x716558, a, 5)
    words[i].forEach((s, j) => {
      let y = 9 - j * 0.41,
        [x, , z] = v(0, y, r(y) + 0.017)
      label(s, x, y, z, 4.35, 0.32, a, 'rgba(0,0,0,0)', '#776f5e', 0, 'bold')
    })
    const [X, , Z] = v(-3.4, 0),
      [U, , W] = v(3.4, 0)
    if (i !== 3) barrier(X, Z, U, W)
    else
      for (const sign of [-1, 1]) {
        barrier(-3.4, sign * 0.89, -3.4, sign * 3.4)
        barrier(-3.4, sign * 0.89, 0.1, sign * 0.89)
      }
  }
  g.cyl(0, 67.5, 0, 0.03, 0.67, 0x6a6868)
  for (let i = 0; i < 8; i++)
    g.box(-3.28 + i * 0.28, 0.09375 * (i + 1), 0, 0.282, 0.1875 * (i + 1), 1.77, 0xaca8a2, 0, 5)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 9; i++) g.cyl(-3.4 + i * 0.28, i * 0.1875, s * 0.8, 0.023, 0.95, 0xaca293, 6, 5)
    for (const x of [0.04, 1.63]) g.box(x, 27.6, s * 0.93, 0.087, 55.2, 0.064, 0x46494c, 0, 5)
    g.box(-0.03, 2.61, s * 0.8, 0.18, 2.27, 0.34, 0x363942, 0, 5)
    g.box(-0.136, 2.62, s * 0.745, 0.023, 2.28, 0.027, 0xffe2a4, 0, 1)
    for (let j = 0; j < 8; j++)
      g.box(-3.28 + j * 0.28, (j + 1) * 0.1875 + 0.006, 0, 0.038, 0.012, 1.67, 0x574c41, 0, 5)
  }
  g.box(-0.56, 1.42, 0, 1.24, 0.16, 1.94, 0x777470, 0, 5)
  g.box(0, 3.84, 0, 0.28, 0.33, 1.98, 0x292627, 0, 5)
  label('↑   ASCENSOR    •    55 m', -0.154, 3.84, 0, 1.7, 0.233, -PI / 2, '#191916', '#ffde8f')
  for (let y = 2; y < 55; y += 3.25) {
    for (const s of [-1, 1]) g.box(0.83, y, s * 0.94, 1.68, 0.078, 0.073, 0x50515b, 0, 5)
    g.box(1.72, y, 0, 0.068, 0.12, 1.95, 0x404244, 0, 5)
    g.box(1.691, y + 0.1, 0, 0.045, 0.036, 1.78, 0xffdfa6, 0, 4)
  }
  g.box(-0.94, 54.92, 0, 2.03, 0.16, 3.88, 0x736f66, 0, 5)
  for (const s of [-1, 1]) g.box(1, 54.92, s * 1.4, 1.98, 0.16, 0.96, 0x746b63, 0, 5)
  const cx = -0.862
  g.cyl(cx, 55, 0, 0.073, 5.28, 0x554e45, 16, 5)
  const point = (a, r, y) => [cx + r * Math.cos(a), y, r * Math.sin(a)]
  for (let j = 0; j < 35; j++) {
    const a = 1.22 + (j * TAU) / 18,
      b = a + TAU / 18,
      y = 55 + ((j + 1) * 5.2) / 35
    const ring = (r, Y) => point(a, r, Y),
      end = (r, Y) => point(b, r, Y)
    g.face([ring(0.071, y), ring(0.87, y), end(0.87, y), end(0.071, y)], 0xb99470, 5)
    g.face([ring(0.071, y - 0.149), ring(0.87, y - 0.149), ring(0.87, y), ring(0.071, y)], 0x685342, 5)
    g.face(
      [
        ring(0.071, y + 0.004),
        ring(0.87, y + 0.004),
        point(a + 0.025, 0.87, y + 0.004),
        point(a + 0.025, 0.071, y + 0.004),
      ],
      0xefd5a3,
      5,
    )
    g.face([ring(0.87, y - 0.149), end(0.87, y - 0.149), end(0.87, y), ring(0.87, y)], 0x4b4640, 5)
    const [x, , z] = ring(0.86, y)
    if (j < 34) {
      g.cyl(x, y - 0.08, z, 0.013, 1, 0x443f39, 7, 5)
      for (let k = 0; k < 4; k++) {
        const rail = (t, r, h) => point(a + (t * TAU) / 18, r, y + 0.911 + (t * 5.2) / 35 + h)
        const u = k / 4,
          v = (k + 1) / 4
        for (let r of [0.837, 0.883])
          g.face([rail(u, r, 0), rail(v, r, 0), rail(v, r, 0.044), rail(u, r, 0.044)], 0x916037, 5)
        g.face(
          [rail(u, 0.837, 0.044), rail(v, 0.837, 0.044), rail(v, 0.883, 0.044), rail(u, 0.883, 0.044)],
          0xc59c71,
          5,
        )
      }
    }
    if (j % 5 === 1) g.box(x, y + 0.116, z, 0.031, 0.039, 0.09, 0xffebc2, -a, 1)
  }
  // An open stairwell through the observation deck, with a lip and a guard rail.
  g.box(0.91, 60.11, 0, 1.799, 0.18, 3.55, 0x605852, 0, 5)
  for (const s of [-1, 1]) g.box(-0.89, 60.11, s * 1.336, 1.82, 0.18, 0.91, 0x605852, 0, 5)
  for (let i = 0; i < 48; i++) {
    let a = (i * TAU) / 48,
      b = a + TAU / 48
    const edge = (m) => point(m, 0.891 / Math.max(Math.abs(Math.cos(m)), Math.abs(Math.sin(m))), 60.2)
    g.face([point(a, 0.864, 60.2), point(b, 0.864, 60.2), edge(b), edge(a)], 0x605852, 5)
    if (i > 7 && i < 40) {
      const [x, , z] = point(a, 0.875, 60.2)
      if (i % 2 === 0) g.cyl(x, 60.2, z, 0.017, 0.91, 0x55493d, 6, 5)
      g.box(x, 61.11, z, 0.045, 0.055, 0.125, 0xa4865f, -a, 5)
    }
  }
  g.box(0, 62.8, 0, 3.52, 0.12, 3.52, 0x776e62, 0, 5)
  for (let s of [-1, 1]) for (let k of [-1, 1]) g.cyl(s, 62.703, k, 0.16, 0.03, 0xffdfaa, 10, 4)
  for (let s of [-1, 1])
    for (let i = -4; i <= 4; i += 2) {
      g.cyl(i, 0.02, s * 5, 0.081, 0.44, 0x373d40)
      g.cyl(i, 0.4, s * 5, 0.086, 0.06, 0xffdfbd, 8, 4)
    }
}
function pizzeria() {
  const x = GX,
    g = batch('detail', x, 20, 135),
    pics = batch('pizza', x, 20, 165),
    red = 0xad1015,
    wood = 0x57241b,
    white = 0xf0e0be,
    steel = 0xaba196
  g.box(x, 7.59, 22, 9.06, 7.22, 18.98, 0x97332a, 0, 5)
  batch('facade', x, 20).panel(x, 8, 12.49, 9.06, 6.35, PI, 0xf3d5b2, 0, rect(0, 0, 0.8, 0.68))
  g.box(x, 4.08, 11.48, 9.28, 2.21, 2.25, red, 0, 5)
  pics.panel(x, 4.08, 10.34, 9.26, 2.22, PI, 0xffffff, 1, rect(0.002, 0.503, 0.996, 0.496))
  for (let s of [-1, 1]) {
    let a = x + s * 4.45
    g.box(a, 1.98, 22, 0.18, 3.96, 19.3, 0xe8cc9d, 0, 5)
    barrier(a, 12.4, a, 31.65)
    g.box(a, 1.45, 12.24, 0.26, 3, 0.45, red, 0, 5)
    g.box(a - s * 0.11, 0.55, 21, 0.07, 1.1, 17, wood, 0, 5)
    g.box(a - s * 0.14, 1.23, 21, 0.12, 0.15, 17, red, 0, 5)
    for (let j = 0; j < 7; j++) g.box(a - s * 0.16, 1.04, 14 + j * 2.35, 0.14, 2.1, 0.11, wood, 0, 5)
    g.box(x + s * 2.97, 0.36, 12.48, 2.72, 0.68, 0.21, red, 0, 5)
    barrier(x + s * 1.54, 12.48, x + s * 4.54, 12.48)
    for (let i = 0; i < 3; i++) g.box(x + s * (1.55 + i * 1.43), 1.5, 12.48, 0.076, 3, 0.12, 0x502f26, 0, 5)
    g.box(x + s * 2.96, 2.86, 12.48, 2.82, 0.12, 0.21, wood, 0, 5)
  }
  for (let i = 0; i < 19; i++) g.cyl(x - 4.25 + i * 0.47, 2.9, 10.53, 0.065, 0.1, 0xffdb80, 8, 4)
  label('1368', x, 2.78, 12.39, 0.72, 0.26, PI, wood, '#ffdb98')
  g.box(x, 1.93, 31.48, 9, 4, 0.12, 0xa24325, 0, 5)
  barrier(x - 4.5, 31.36, x + 4.5, 31.36)
  pics.panel(x, 2, 31.38, 8.84, 3.95, PI, 0xffedda, 1, rect(0.001, 0.001, 0.998, 0.497))
  pics.panel(x + 4.31, 2.28, 17.78, 9.72, 3.26, -PI / 2, 0xffefdd, 5, rect(0, 0, 1, 0.5))
  label(
    'Güerrin    •    Desde 1932',
    x - 4.24,
    2.64,
    17.76,
    7,
    0.95,
    PI / 2,
    '#a4060b',
    '#ffe5b0',
    1,
    'italic bold',
  )
  label(
    'PIZZA AL MOLDE     ·     FAINÁ     ·     EMPANADAS',
    x,
    3.27,
    22.54,
    7.7,
    0.72,
    PI,
    '#801119',
    '#ffdfac',
  )
  g.box(x, 3.91, 21.9, 8.9, 0.17, 19.1, 0x9c6643, 0, 5)
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 23; j++) {
      let c = (i + j) % 2 ? 0xb98c6f : 0xe2c9ac
      g.box(x - 4 + i * 0.8, 0.033, 12.97 + j * 0.8, 0.79, 0.12, 0.79, c, 0, 5)
    }
  for (let j = 0; j < 6; j++) {
    let z = 13.7 + j * 3
    g.box(x, 3.75, z, 9, 0.22, 0.17, wood, 0, 5)
    for (let s of [-1, 1]) {
      g.cyl(x + s * 1.8, 3.12, z, 0.017, 0.63, 0x281815)
      g.cyl(x + s * 1.8, 2.96, z, 0.33, 0.21, red, 14, 5, 0.09)
      g.cyl(x + s * 1.8, 2.94, z, 0.31, 0.04, 0xffe5ac, 14, 4)
      lights.push([x + s * 1.8, 2.92, z])
    }
  }
  g.box(x + 2.01, 0.58, 17.8, 1.02, 1.08, 8.95, red, 0, 5)
  g.box(x + 2.01, 1.13, 17.8, 1.2, 0.09, 9.11, white, 0, 5)
  g.box(x + 2.03, 0.22, 17.8, 1.08, 0.12, 9, steel, 0, 5)
  barrier(x + 1.45, 13.26, x + 1.45, 22.32, 0.12)
  barrier(x + 1.45, 22.32, x + 4.42, 22.32)
  // Keep the strip directly in front of each server clear for hand-offs.
  mostrador(scene, x + 1.98, 1.175, [13.53, 14.57, 15.45, 16.28, 17.9, 19.48, 20.5, 22.01])
  for (const z of [14.23, 17.2, 19.04, 21.55]) visitors.push([x + 2.84, z, -PI / 2, 1])
  for (let j = 0; j < 11; j++) visitors.push([x + 1.82 + j * 0.84, 11.45 - random() * 0.64, -PI / 2])
  // Keep one unobstructed pickup point opposite each server's right hand.
  for (const z of [15.04, 16.05, 17.92, 19.72, 20.45]) visitors.push([x + 0.83, z, PI / 2])
  for (let j = 0; j < 7; j++)
    for (let s of j < 4 ? [-1] : [-1, 1]) {
      let a = x + s * 2.75,
        b = 14.75 + 2.28 * j
      g.cyl(a, 0.07, b, 0.076, 0.74, steel, 8, 5)
      g.box(a, 0.85, b, 1.66, 0.08, 0.88, white, 0, 5)
      g.box(a, 0.97, b, 0.19, 0.2, 0.17, red, 0, 5)
      barrier(a - 0.78, b, a + 0.78, b, 0.43)
      for (let k of [-1, 1]) {
        g.box(a, 0.48, b + k * 0.73, 0.47, 0.1, 0.42, wood, 0, 5)
        g.box(a, 0.74, b + k * 0.91, 0.47, 0.57, 0.066, wood, 0, 5)
        for (let l of [-1, 1]) g.box(a + l * 0.18, 0.27, b + k * 0.77, 0.055, 0.47, 0.14, wood, 0, 5)
      }
    }
  for (let j = 0; j < 2; j++) {
    let a = x - 2.5 - j * 3.2
    g.cyl(a, 0.08, 8.6, 0.046, 2.24, steel)
    g.cyl(a, 2.17, 8.6, 1.43, 0.55, red, 12, 5, 0.07)
    g.cyl(a, 0.88, 8.6, 0.7, 0.075, 0xb3211b, 16, 5)
    barrier(a, 8.6, a, 8.6, 0.7)
  }
}
function esquina() {
  const g = batch('detail', 75, 20, 200),
    shop = batch('corner', 75, 20)
  for (let [x, z, w, r] of [
    [88.58, 12.48, 18.7, PI],
    [72.01, 27.23, 15.1, -PI / 2],
    [75.67, 16.1, 10.37, (-3 * PI) / 4],
  ]) {
    const a = Math.sin(r),
      b = Math.cos(r)
    g.box(x, 2.47, z, w, 4.94, 0.57, 0x222123, r)
    shop.panel(x + a * 0.34, 2.48, z + b * 0.34, w, 4.86, r, 0xffffff)
    for (let j = -1; j <= 1; j++)
      g.box(
        x + j * b * w * 0.489 + a * 0.36,
        1.9,
        z - j * a * w * 0.489 + b * 0.36,
        0.09,
        3.8,
        0.13,
        0x222222,
        r,
      )
    g.box(x + a * 0.4, 3.7, z + b * 0.4, w, 0.15, 0.57, 0x171719, r)
    g.box(x, 5, z, w, 0.28, 0.96, 0xb4aa98, r)
  }
  const a = -PI * 0.75
  for (let j of [-1, 1])
    for (let i = 0; i < 22; i++) {
      const u = j * 0.895 + 0.894 * Math.cos((PI * i) / 21),
        y = 5.6 + 2.71 * Math.sin((PI * i) / 21)
      g.box(75.36 + u * Math.cos(a), y, 15.86 - u * Math.sin(a), 0.32, 0.47, 0.34, 0xffc400, a, 4)
    }
}
export function places() {
  monument()
  argentina()
  pizzeria()
  esquina()
}
