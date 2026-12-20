import { corredor, enCorredor, nombreCorredor } from './corredorPlano.js'

// Las ocho filas nuevas nacen en las intersecciones de Córdoba, Rivadavia,
// Paraná y Florida. La misma cuadrícula alimenta el dibujo y la circulación.
// Extend the old street indices in both directions, preserving existing addresses.
const firstStreet = -4,
  lastX = 23,
  lastZ = 20
export const LIM_X = 1070 - firstStreet * 116
export const LIM_Z = 1010 - firstStreet * 116
const west = [-563, -568, -571, -573, -578, -586, -589, -591, -593.56]
const east = [612, 606, 598, 592, 589, 585, 581, 578, 574]
const north = [-563, -443, -315, -185, -44, -7, 36, 69, 209, 345, 476.34, 612]
const south = [-593.56, -466, -337, -207, -68, -33, 9, 45, 183.93, 313.93, 442, 574]
const northZ = [-521, -521, -519, -517, -520, -519, -517, -516, -510, -510, -513, -516]
const southZ = [536, 530, 529, 525, 522, 521, 522, 522, 523, 522, 522, 522]
const westZ = [-521, -382, -262, -133, -4, 142, 269, 402, 536]
const eastZ = [-516, -384, -254, -124, -2, 136, 265, 391, 522]
const mix = (a, b, t) => a + (b - a) * t
const point = (i, j) => {
  const u = Math.min(11, Math.max(0, i - 4))
  const v = Math.min(8, Math.max(0, j - 4))
  const x =
    i < 4
      ? -1058 + i * 116
      : i > 15
        ? 1058 - (19 - i) * 116
        : u === 0
          ? west[v]
          : u === 11
            ? east[v]
            : mix(north[u], south[u], v / 8)
  const z =
    j < 4
      ? -998 + j * 116
      : j > 12
        ? 998 - (16 - j) * 116
        : v === 0
          ? northZ[u]
          : v === 8
            ? southZ[u]
            : mix(westZ[v], eastZ[v], u / 11)
  return [x, z]
}

const streets = [
  'Calle del Ombú',
  'Paseo de los Arcos',
  'Av. del Hipódromo',
  'Los Robles',
  'Calle de los Tilos',
  'Estación Norte',
  'Avenida de las Palmeras',
  'Las Acacias',
  'Paseo Córdoba',
  'San Roque',
  'Figueroa',
  'Pasaje Lavalle',
  'Avenida del Centro',
  'Calle del Sol',
  'Manuel A. Ocampo',
  'Mar del Plata',
  'Paseo Rivadavia',
  'Aguaribay',
  'Avenida del Encuentro',
  'Azucena',
  'Los Aromos',
  'Calle del Barrio',
  'Paseo del Tango',
  'Av. de la Estación',
  'Bulevar Sur',
]
const avenues = [
  'Los Alerces',
  'Costanera del Sol',
  'Avenida de las Artes',
  'Calle del Molino',
  'Bulevar Oeste',
  'Victoria',
  'Avenida del Mercado',
  'Reconquista Oeste',
  'Río Paraná',
  'República Oriental',
  'Almirante',
  'De los Andes',
  'Calle de la Plaza',
  'Paseo del Bicentenario',
  'Paseo de la Nación',
  'De las Artes',
  'San Juan',
  'Las Heras',
  'Malvinas',
  'Flor del Aire',
  'Los Álamos',
  'Avenida del Puerto',
  'Caseros',
  'Bulevar del Este',
  'Las Dársenas',
  'Calle de la Ribera',
  'Avenida del Faro',
  'Paseo del Horizonte',
]
const width = (vertical, index) =>
  vertical && (index === 9 || index === 10)
    ? 15.2
    : (vertical ? [-2, 2, 17, 22] : [-2, 2, 4, 8, 14, 19]).includes(index)
      ? 14
      : 10.5

export const extraRoads = []
export const extraAxes = []
function axis(vertical, index, first, last) {
  const at = (k) => (vertical ? point(index, k) : point(k, index))
  const name = (vertical ? avenues : streets)[index - firstStreet]
  const w = width(vertical, index)
  const row = []
  for (let k = first; k < last; k++) {
    const [x, z] = at(k)
    const [X, Z] = at(k + 1)
    const d = Math.hypot(X - x, Z - z)
    const road = {
      name,
      x,
      z,
      X,
      Z,
      w,
      ax: (X - x) / d,
      az: (Z - z) / d,
      minX: Math.min(x, X),
      maxX: Math.max(x, X),
      minZ: Math.min(z, Z),
      maxZ: Math.max(z, Z),
      ped: false,
      bus: false,
    }
    extraRoads.push(road)
    row.push(road)
  }
  extraAxes.push(row)
}
for (let j of [0, 1, 2, 3, 13, 14, 15, 16]) axis(false, j, firstStreet, lastX)
for (let i of [0, 1, 2, 3, 16, 17, 18, 19]) axis(true, i, firstStreet, lastZ)
for (let j = 4; j <= 12; j++) {
  axis(false, j, firstStreet, 4)
  axis(false, j, 15, lastX)
}
for (let i = 4; i <= 15; i++) {
  axis(true, i, firstStreet, 4)
  axis(true, i, 12, lastZ)
}

// The partial axes above are paired with the central traffic routes.
export const outerAxis = extraAxes.length
for (const j of [-4, -3, -2, -1, 17, 18, 19, 20]) axis(false, j, firstStreet, lastX)
for (const i of [-4, -3, -2, -1, 20, 21, 22, 23]) axis(true, i, firstStreet, lastZ)
export const tramoReemplazado = ({x,z,X,Z}) => {
  const u=(x+X)/2
  return u>corredor.west+1&&u<corredor.east-1&&enCorredor(u,(z+Z)/2)
}

export const barrios = [
  ['Parque del Norte', 11, 1, 'Jardines y glorieta'],
  ['Distrito del Río', 17, 7, 'Torre del reloj'],
  ['Feria del Sur', 2, 14, 'Puestos al aire libre'],
  ['Mercado del Oeste', 1, 8, 'Galerías del mercado'],
  ['Parque de los Arcos', 6, -3, 'Galería de ladrillo'],
  ['Paseo del Faro', 21, 10, 'Faro de la ribera'],
  ['Plaza del Tango', 17, 18, 'Anfiteatro al aire libre'],
  ['Jardín del Sol', -3, 5, 'Escultura solar'],
].map(([name, i, j, detail]) => {
  const [x, z] = point(i, j)
  const [X, Z] = point(i + 1, j)
  const [min, , max] = parcel(i, j, 0)
  const contains = (u, v) => u >= min[0] && u <= max[0] && v >= min[1] && v <= max[1]
  return { name, detail, i, j, x: (x + X) / 2, z: (z + Z) / 2 + width(false, j) / 2 + 2.4, a: 0, contains }
})

// Use the real border streets, including their bends. Only trim data that had
// been used as a distant backdrop beyond the previously playable blocks.
function interpolate(value, coords, values) {
  let i = 1
  while (i < coords.length - 1 && value > coords[i]) i++
  return mix(values[i - 1], values[i], (value - coords[i - 1]) / (coords[i] - coords[i - 1]))
}
function inside(x, z, pad = 0) {
  if (Math.abs(x) < 540 && Math.abs(z) < 490) return true
  return (
    x >= interpolate(z, westZ, west) - pad &&
    x <= interpolate(z, eastZ, east) + pad &&
    z >= interpolate(x, north, northZ) - pad &&
    z <= interpolate(x, south, southZ) + pad
  )
}
export function zona(x, z) {
  if (inside(x, z, 5)) return 'SAN NICOLÁS'
  if (enCorredor(x,z)) return nombreCorredor(x,z)
  if (Math.abs(x) / LIM_X > Math.abs(z) / LIM_Z) return x < 0 ? 'SECTOR OESTE' : 'SECTOR ESTE'
  return z < 0 ? 'SECTOR NORTE' : 'SECTOR SUR'
}
function atBorder(a, b, keep) {
  let lo = 0,
    hi = 1,
    p
  for (let k = 0; k < 17; k++) {
    const t = (lo + hi) / 2
    p = [mix(a[0], b[0], t), mix(a[1], b[1], t)]
    if (inside(...p, 5) === keep) lo = t
    else hi = t
  }
  return p
}
export function coreMap(data) {
  const streets = []
  for (const [name, line, type, n] of data.streets) {
    let part = []
    let prev
    for (const p of line) {
      const keep = inside(...p, 5)
      if (prev && Boolean(part.length) !== keep) {
        part.push(atBorder(prev, p, !keep))
        if (!keep) {
          streets.push([name, part, type, n])
          part = []
        }
      }
      if (keep) part.push(p)
      prev = p
    }
    if (part.length > 1) streets.push([name, part, type, n])
  }
  for (const [dir, x] of [
    ['Sur', 24],
    ['Norte', 9],
  ]) {
    const name = 'Metrobús 9 de Julio (' + dir + ')'
    const pts = streets
      .filter(([n]) => n === name)
      .flatMap(([, p]) => p)
      .sort((a, b) => a[1] - b[1])
    if (!pts.length) continue
    streets.push([
      name,
      [pts[0], ...[3, 2, 1, 0, -1, -2, -3, -4].map((j) => [x, point(9, j)[1]]), [x, -LIM_Z - 43]],
      'service',
      1,
    ])
  }
  return {
    ...data,
    streets,
    buildings: data.buildings.filter(([p]) => p.every(([x, z]) => inside(x, z, 0.2))),
    fronts: (data.fronts || []).filter(([x, z, X, Z]) => inside(x, z, 0.2) && inside(X, Z, 0.2)),
    areas: data.areas.filter(([, p]) => p.every(([x, z]) => inside(x, z, 12))),
  }
}

// Keep the scene deterministic without consuming the central city's random
// stream. The renderer receives the same batches and material atlases it uses
// for the city centre.
export function buildExtension(scene) {
  const { map, segments, strip, batch, barrier, lights, trees, shade, crossing, signal } = scene
  function tree(x, z, h) {
    trees.push([x, z])
    barrier(x, z, x, z, 0.23)
    const g = batch('tree', x, z, 245)
    for (let i = 0; i < 3; i++) g.panel(x, h / 2, z, h * 0.93, h, (i * Math.PI) / 3 + x * 0.03, 0xe7e5d1)
    shade(x, z, h * 0.94, h * 0.84)
  }
  function lamp(x, z, dx, dz) {
    const g = batch('detail', x, z, 190)
    const a = Math.atan2(dx, dz)
    g.box(x, 3.97, z, 0.15, 7.94, 0.15, 0x42474e)
    g.box(x + dx * 1.26, 7.89, z + dz * 1.26, 0.15, 0.14, 2.66, 0x4b515b, a)
    const X = x + dx * 2.42,
      Z = z + dz * 2.42
    g.box(X, 7.83, Z, 0.48, 0.18, 1.21, 0x424852, a)
    g.panel(X, 7.73, Z, 0.4, 0.095, a, 0xfff1cb, 4)
    strip(g, X - dx * 0.5, Z - dz * 0.5, X + dx * 0.5, Z + dz * 0.5, 0.4, 7.73, 0xffe8b2, 0, 4)
    lights.push([X, 7.7, Z])
    barrier(x, z, x, z, 0.13)
  }
  segments.push(...extraRoads.filter(s=>!tramoReemplazado(s)))
  for (const row of extraAxes) {
    let part = []
    const append = () => {
      if(!part.length)return
      const {name,x,z,w}=part[0]
      map.streets.push([name,[[x,z],...part.map(({X,Z})=>[X,Z])],w>12?'secondary':'residential',w>12?4:3])
      part=[]
    }
    for(const s of row) {
      if(tramoReemplazado(s))append()
      else part.push(s)
    }
    append()
  }
  for (const [i, { x, z, X, Z, ax, az, w }] of extraRoads.entries()) {
    if(tramoReemplazado({x,z,X,Z}))continue
    const len = Math.hypot(X - x, Z - z)
    const wide = w > 12,
      vertical = az > 0.9
    const pre = (vertical ? z < -LIM_Z + 13 : x < -LIM_X + 13) ? 55 : 0.7
    const post = (vertical ? Z > LIM_Z - 13 : X > LIM_X - 13) ? 55 : 0.7
    const at = (u, v = 0) => [x + u * ax - v * az, z + u * az + v * ax]
    strip(batch('road', x, z), ...at(-pre), ...at(len + post), w, 0.033, [0.83, 0.84, 0.855], 9)
    const g = batch('mark', x, z, 210)
    const line = (u, U, v, size, color) => strip(g, ...at(u, v), ...at(U, v), size, 0.047, color)
    for (const s of [-1, 1]) {
      line(10, len - 10, s * (w / 2 - 0.2), 0.125, 0xe2daca)
      if (wide && w < 15) line(11, len - 11, s * 0.145, 0.108, 0xf6b433)
    }
    for (let u = 12; u < len - 14; u += 9) {
      if (w > 15) for (const side of [-1.5, -0.5, 0.5, 1.5]) line(u, u + 3.2, 3.04 * side, 0.128, 0xe9e3d3)
      else if (wide) for (const side of [-1, 1]) line(u, u + 3.2, 3.48 * side, 0.128, 0xe9e3d3)
      else line(u, u + 3.4, 0, 0.13, 0xf1c360)
    }
    if (len > 55) {
      for (const edge of [9.2, len - 9.2]) crossing(...at(edge), w - 0.6, vertical)
      for (const side of [-1, 1]) {
        const sidewalk = side * (w * 0.5 + 0.85)
        const t = side < 0 ? 0.32 : 0.68
        lamp(...at(t * len, sidewalk), az * side, -ax * side)
        tree(...at((1 - t) * len, sidewalk), 8 + (i % 5))
        if (len > 94) tree(...at((side < 0 ? 0.16 : 0.84) * len, sidewalk), 7 + ((i + side) % 3))
      }
    }
  }
  for (let i = firstStreet + 1; i < lastX; i++)
    for (let j = firstStreet + 1; j < lastZ; j++) {
      if (i >= 4 && i <= 15 && j >= 4 && j <= 12) continue
      if (![-2, 2, 17, 22].includes(i) && ![-2, 2, 14, 19].includes(j)) continue
      const [x, z] = point(i, j)
      if(enCorredor(x,z))continue
      const dx = width(true, i) * 0.5 + 0.8,
        dz = width(false, j) * 0.5 + 0.8
      signal(x + dx, z - dz, 0, false)
      signal(x - dx, z + dz, Math.PI / 2, true)
    }
  for (let i = firstStreet; i < lastX; i++)
    for (let j = firstStreet; j < lastZ; j++) {
      if (i >= 4 && i < 15 && j >= 4 && j < 12) continue
      if (i >= 4 && i < 15 && j >= 12) continue
      const landmark = barrios.find((b) => b.i === i && b.j === j)
      if (landmark) plaza(scene, landmark, tree, lamp)
      else if (i >= 8 && i <= 10) boulevard(scene, i, j, tree)
      else block(scene, i, j)
    }
  perimeter(scene)
}

function blend(a, b, k) {
  return [mix(a[0], b[0], k), mix(a[1], b[1], k)]
}
function length(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}
function parcel(i, j, inset = 4.95) {
  const corner = (u, v) => {
    const [x, z] = point(i + u, j + v)
    return [
      x + (1 - 2 * u) * (inset + width(true, i + u) / 2),
      z + (1 - 2 * v) * (inset + width(false, j + v) / 2),
    ]
  }
  return [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)]
}
const shops = [
  ['PIZZA  AL  MOLDE', '#83291c'],
  ['FARMACIA', '#00644c'],
  ['LIBROS  &  REVISTAS', '#1c3241'],
  ['ALMACÉN  24 H', '#184986'],
  ['GRAN  CINE', '#7b0d19'],
  ['CAFÉ  Y  MEDIALUNAS', '#52301d'],
  ['ESTUDIO  CENTRAL', '#384954'],
  ['INDUMENTARIA', '#242021'],
]
function front(scene, a, b, h, seed, retail, glass) {
  const { batch, rect, label } = scene
  const [x, z] = a,
    [X, Z] = b,
    w = length(a, b)
  const dx = (X - x) / w,
    dz = (Z - z) / w
  const yaw = Math.PI - Math.atan2(dz, dx)
  const px = (x + X) / 2,
    pz = (z + Z) / 2
  const m = (u, y, d) => [px - dx * u + dz * d, y, pz - dz * u - dx * d]
  const detail = batch('detail', px, pz, 156)
  const sky = batch(glass ? 'frentes' : 'facade', px, pz)
  const type = seed % 4
  const tone = 0.83 + (seed % 21) * 0.011
  const tint = [tone, tone * (0.95 + (seed % 8) * 0.011), tone * (0.88 + (seed % 17) * 0.014)]
  sky.wall(
    X,
    Z,
    x,
    z,
    4,
    h,
    tint,
    type,
    rect(
      0,
      0,
      glass ? Math.max(1, Math.round(w / (type === 2 ? 11.8 : 10.2))) : Math.max(0.5, Math.round(w / 7) / 2),
      Math.round((h - 4) / 3.28) / 3,
    ),
  )
  // Keep the lower floor continuous, including the return on each chamfer.
  // Hall doors and shutters alternate with panes of the store atlas.
  const panes = Math.max(1, Math.round(w / (retail ? 7.55 : 4.48)))
  const span = w / panes
  const g = retail ? batch('vidrieras', px, pz) : batch('zocalo', px, pz)
  const shop = [0, 1, 2, 3, 5, 6, 7, 5, 0, 3, 7, 4][seed % 12]
  for (let k = 0; k < panes; k++) {
    const t = (k + 0.5) * span - w / 2
    const id = k === seed % panes ? 4 + (seed % 2) : [6, 7, 3, 1, 6, 0, 7][(seed + k) % 7]
    const uv = retail
      ? rect(0.002 + (shop % 2) * 0.5, 0.752 - Math.floor(shop / 2) * 0.25, 0.496, 0.246)
      : rect(0.002 + (id % 4) * 0.25, id > 3 ? 0.004 : 0.504, 0.246, 0.492)
    g.panel(...m(t, 2, 0), span + 0.006, 4, yaw, retail ? 0xffffff : 0xe0dacf, 0, uv)
    if (retail) {
      detail.panel(...m(t, 1.59, 0.055), 0.091, 3.18, yaw, 0x313131)
      if (k > 0) detail.box(...m(t - span / 2, 1.61, 0.04), 0.23, 3.22, 0.32, 0x494847, yaw)
    }
  }
  if (retail) {
    const [title, color] = shops[shop]
    detail.box(...m(0, 3.59, 0.1), w, 0.82, 0.39, Number('0x' + color.slice(1)), yaw)
    detail.box(...m(0, 3.13, 0.26), w, 0.11, 0.82, 0x464549, yaw)
    const count = Math.max(1, Math.round(w / 15))
    for (let i = 0; i < count; i++) {
      label(
        title,
        ...m(((i + 0.5) * w) / count - w / 2, 3.59, 0.313),
        Math.min(7.2, w / count - 0.2),
        0.76,
        yaw,
        color,
        '#fdf4e4',
        1,
      )
    }
  } else {
    detail.box(...m(0, 4, 0.09), w, 0.28, 0.5, 0xbfb7ac, yaw)
    detail.box(...m(0, 0.15, 0.035), w, 0.3, 0.15, 0x716b65, yaw)
  }
  if (w < 5) return
  detail.box(...m(0, h - 0.1, 0.13), w, 0.23, 0.61, glass ? 0x75777a : 0xc0b8ad, yaw)
  if (type === 1) {
    const level = Math.round((h - 4) / 3.28)
    for (let k = 1; k < level; k++) {
      const y = 4 + k * 3.28
      detail.face([m(-w / 2, y, 0), m(-w / 2, y, 0.66), m(w / 2, y, 0.66), m(w / 2, y, 0)], 0xbfbdb6)
      detail.panel(...m(0, y, 0.66), w, 0.16, yaw, 0xdfd7c9)
    }
  }
}
function block(scene, i, j) {
  const { map, barrier, batch, poly } = scene
  const corners = parcel(i, j)
  const outline = corners.flatMap((p, k) => {
    const prev = corners[(k + 3) % 4],
      next = corners[(k + 1) % 4]
    return [blend(p, prev, 3.25 / length(p, prev)), blend(p, next, 3.25 / length(p, next))]
  })
  const center = blend(corners[0], corners[2], 0.5)
  const flat = batch('solid', ...center)
  const lots = []
  // Rotate the mix of architecture by district, from low shop houses on the
  // west to glazed towers around the eastern and northern avenues.
  const outer = i < 0 || j < 0 || i >= 19 || j >= 16
  const high = i > 15 || j < 3
  const commercial = [1, 2, 16, 17].includes(i) || [1, 2, 7, 8, 13, 14].includes(j)
  let state = (i * 887 + j * 33 + 47) >>> 0
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) >>> 8
  for (let k = 0; k < outline.length; k++) {
    const a = outline[k],
      b = outline[(k + 1) % outline.length]
    barrier(...a, ...b)
    const count = Math.max(1, Math.round(length(a, b) / (outer ? 35 : 26)))
    for (let u = 0; u < count; u++) {
      const seed = rand(),
        corner = k % 2 === 0
      const h = 4 + 3.28 * ((high ? 5 : 2) + (rand() % (high ? 10 : 7)))
      const glass = rand() % 10 < (i > 15 ? 8 : j > 12 ? 3 : 5)
      const retail = rand() % 10 < (commercial ? 7 : 3)
      const start = blend(a, b, u / count),
        end = blend(a, b, (u + 1) / count)
      lots.push({ start, end, h, seed, corner, glass, retail })
    }
  }
  const base = 8
  poly(flat, outline, base, 0x868179)
  for (let k = 0; k < lots.length; k++) {
    const lot = lots[k]
    if (lot.corner) Object.assign(lot, { h: lots[k + 1].h, glass: lots[k + 1].glass, seed: lots[k + 1].seed })
  }
  for (let k = 0; k < lots.length; k++) {
    const { start: a, end: b, h, seed, glass, retail, corner } = lots[k]
    const A = blend(a, center, 0.47),
      B = blend(b, center, 0.47)
    front(scene, a, b, h, seed, retail, glass)
    const prev = lots[(k + lots.length - 1) % lots.length].h
    if (prev !== h) flat.wall(...a, ...A, Math.min(prev, h), Math.max(prev, h), 0xb2a99d)
    flat.wall(...A, ...B, base, h, 0x9c9285)
    flat.face(
      [a, A, B, b].map(([x, z]) => [x, h, z]),
      [0x998e80, 0xaaa79f, 0xa6a39f, 0x75716a][seed % 4],
    )
    if (!corner && seed % 5 === 0) {
      const [x, z] = blend(blend(a, b, 0.5), center, 0.22)
      flat.box(x, h + 1.34, z, 5.5, 2.68, 4.8, 0x948d81)
      flat.box(x, h + 2.77, z, 5.8, 0.18, 5.12, 0x65605b)
    }
  }
  map.buildings.push([outline, Math.max(...lots.map((l) => l.h))])
}

function lawn({ batch, map, poly }, p, name = '') {
  map.areas.push(['park', p, name])
  poly(batch('grass', ...p[0]), p, 0.016, [0.6, 1.02, 0.52], 0, 6)
}
function boulevard(scene, i, j, tree) {
  const [a, b, c] = parcel(i, j, 3.7)
  // The two bus lanes pass through the middle median.
  if (i === 9) {
    const x = j < 4 ? 16.5 : -11.5
    lawn(scene, [
      [x - 3, a[1]],
      [x + 3, a[1]],
      [x + 3, c[1]],
      [x - 3, c[1]],
    ])
    for (let z = a[1] + 9; z < c[1] - 6; z += 19) tree(x, z, 10)
    return
  }
  lawn(scene, parcel(i, j, 3.7))
  const x = (a[0] + b[0]) / 2
  for (let z = a[1] + 7; z < c[1] - 6; z += 13) tree(x + Math.sin(z) * 1.7, z, 11 + 2 * Math.cos(z))
}
function plaza(scene, place, tree, lamp) {
  const { batch, barrier, label, shade } = scene
  const { i, j, name } = place
  const [a, , b] = parcel(i, j, 5.6)
  const [x, z] = blend(a, b, 0.5)
  const g = batch('solid', x, z)
  const q = batch('detail', x, z, 190)
  const market = i === 1 || j === 14
  const accent = i === 1 ? 0x156965 : j === 14 ? 0xb33920 : j === 1 ? 0x457552 : 0x234e6a
  const y0 = a[1] + 9.5,
    signX = x + 10.2
  g.box(signX, 1.71, y0, 5.84, 0.97, 0.18, accent)
  label(name.toUpperCase(), signX, 1.71, y0 - 0.1, 5.58, 0.74, Math.PI, '#203738', '#fff4cf', 1)
  label(name.toUpperCase(), signX, 1.71, y0 + 0.1, 5.58, 0.74, 0, '#203738', '#fff4cf', 1)
  g.box(signX, 2.21, y0, 6.08, 0.072, 0.37, 0xdbc7a0)
  for (const s of [-1, 1]) {
    g.cyl(signX + s * 2.55, 0, y0, 0.07, 1.3, 0x2e3337, 8)
  }
  barrier(signX - 2.92, y0, signX + 2.92, y0, 0.11)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const X = x + sx * (b[0] - x - 2),
        Z = z + sz * (b[1] - z - 2)
      const cx = x + sx * (market ? 29 : 9),
        cz = z + sz * 8
      lawn(
        scene,
        [
          [cx, cz],
          [X, cz],
          [X, Z],
          [cx, Z],
        ],
        name,
      )
      for (const t of [0.12, 0.43, 0.79]) {
        tree(mix(cx, X, t), Z - 4 * sz, 8 + 3 * t)
        tree(X - 4 * sx, mix(cz, Z, t), 11 - 4 * t)
        if (!market) tree(mix(cx, X, t), mix(cz, Z, 0.7 - t / 2), 9)
      }
      lamp(x + sx * 7, z + sz * 12, -sx, 0)
      lamp(x + sx * 24, z + sz * 6, 0, -sz)
      for (const u of [0.25, 0.7]) {
        const hx = mix(cx, X, u),
          hz = z + sz * 7.5
        q.box(hx, 0.47, hz, 2.6, 0.13, 0.56, 0xb98453)
        for (let n = 0; n < 3; n++) q.box(hx, 0.67 + n * 0.137, hz + sz * 0.27, 2.6, 0.103, 0.08, 0xa76d39)
        for (const f of [-1, 1]) q.box(hx + f * 0.94, 0.21, hz, 0.12, 0.42, 0.52, 0x323a3e)
        barrier(hx - 1.24, hz, hx + 1.24, hz, 0.3)
        shade(hx, hz, 3.2, 1.2)
      }
    }
  if (j === -3 || i === 21 || j === 18 || i === -3) {
    outerLandmark(scene, i, j, x, z)
    return
  }
  if (market) {
    const covered = i === 1
    for (const s of [-1, 1]) {
      const X = x + 16 * s
      if (covered) {
        for (const side of [-1, 1]) {
          const h = X + side * 11
          for (let k = -3; k <= 3; k++) {
            g.cyl(h, 0, z + k * 11, 0.21, 5.5, accent, 10)
            barrier(h, z + k * 11, h, z + k * 11, 0.21)
          }
          g.box(h, 5.38, z, 0.53, 0.29, 68.4, accent)
          g.face(
            [
              [h, 5.46, z - 34],
              [h, 5.46, z + 34],
              [X, 8.9, z + 34],
              [X, 8.9, z - 34],
            ],
            0x804c34,
          )
          for (const k of [-34, 34]) {
            g.face(
              [
                [h, 5.46, z + k],
                [X, 8.9, z + k],
                [X, 5.46, z + k],
              ],
              0x254e47,
            )
            g.box(h, 5.25, z + k, 0.09, 0.52, 0.3, 0xffd292, 0, 4)
          }
        }
        g.box(X, 8.92, z, 0.73, 0.29, 68.7, accent)
        label('MERCADO', X, 6.36, z - 34.05, 7, 1.1, Math.PI, '#254e47', '#f8deb3', 1)
      }
      for (let k = -4; k <= 4; k++) {
        if (!k) continue
        const Z = z + k * 7.4
        const color = [0xb8322e, 0xe0972a, 0x257a69, 0x326f92][(k + 4) % 4]
        const width = covered ? 8 : 5
        q.box(X, 0.48, Z, width, 0.96, 2.6, color)
        q.box(X, 1, Z, width + 0.25, 0.09, 2.75, 0xc6aa83)
        for (let n = 0; n < 7; n++) {
          q.box(X + ((n - 3) * width) / 7, 2.98, Z, width / 7, 0.22, 3.8, n % 2 === 0 ? color : 0xf7e5bd)
          q.box(
            X + ((n - 3) * width) / 7,
            1.22,
            Z,
            width / 7 - 0.06,
            0.33,
            1.6,
            [0xca6129, 0xaa3a28, 0xf3bf22, 0x91b22b][(n + 4 + k) % 4],
          )
        }
        for (const t of [-1, 1]) q.box(X + t * (width / 2 - 0.2), 1.92, Z, 0.09, 1.92, 0.09, 0x463630)
        for (const t of [-1, 1]) barrier(X - width / 2, Z + t * 0.68, X + width / 2, Z + t * 0.68, 0.64)
        shade(X, Z, width * 1.5, 5)
      }
    }
  } else if (i === 17) {
    // A four-faced clock tower marks the river district skyline.
    g.box(x, 0.48, z, 8, 0.96, 8, 0x96836b)
    g.box(x, 10.9, z, 6.25, 20, 6.25, 0x985c46)
    for (const t of [1.1, 14.6, 20.5]) g.box(x, t, z, 7.23, 0.62, 7.23, 0xd9c6a5)
    g.cyl(x, 20.96, z, 5.14, 9, 0x41786a, 4, 0, 0.2)
    g.cyl(x, 29.95, z, 0.075, 3, 0x794b34)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        dx = Math.sin(a),
        dz = Math.cos(a)
      const p = (u, d) => [x + dx * d + dz * u, z + dz * d - dx * u]
      const [X, Z] = p(0, 3.16)
      barrier(...p(-4, 4), ...p(4, 4), 0.12)
      for (const side of [-1, 1]) {
        const [u, v] = p(2.9 * side, 3.13)
        g.box(u, 10.7, v, 0.4, 19.5, 0.35, 0xd8bc91, a)
      }
      g.panel(X, 17.55, Z, 4.4, 4.4, a, 0x1c3433)
      const [tx, tz] = p(0, 3.22)
      g.panel(tx, 17.55, tz, 3.91, 3.91, a, 0xffeac1, 4)
      for (let k = 0; k < 12; k++) {
        const b = (k * Math.PI) / 6,
          [u, v] = p(Math.sin(b) * 1.68, 3.26)
        q.panel(u, 17.55 + Math.cos(b) * 1.68, v, 0.17, 0.17, a, 0x302f2d)
      }
      for (const [u, v] of [
        [0.98, 0.75],
        [-1.02, 1.21],
      ]) {
        const [x1, z1] = p(0, 3.29),
          [x2, z2] = p(u, 3.29)
        q.face(
          [
            [x1, 17.46, z1],
            [x1, 17.64, z1],
            [x2, 17.61 + v, z2],
            [x2, 17.49 + v, z2],
          ],
          0x282525,
        )
      }
    }
    shade(x, z, 15, 15)
  } else {
    // Open garden rotunda, with a walkable centre.
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6
      const X = x + Math.cos(a) * 6,
        Z = z + Math.sin(a) * 6
      g.cyl(X, 0, Z, 0.41, 0.55, 0xb6ae99, 12)
      g.cyl(X, 0.55, Z, 0.22, 5.15, 0xdacbab, 12, 0, 0.175)
      g.cyl(X, 5.7, Z, 0.42, 0.42, 0xded3bd, 12)
      barrier(X, Z, X, Z, 0.41)
    }
    g.cyl(x, 6, z, 6.63, 0.63, 0xc7b9a4, 24)
    g.cyl(x, 6.61, z, 6.85, 2.9, 0x457f6b, 24, 0, 1.5)
    g.cyl(x, 9.5, z, 1.63, 1.5, 0xd6cdbd, 12, 0, 0.23)
    shade(x, z, 18, 18)
  }
}
function outerLandmark({ batch, barrier, shade, label, lights }, i, j, x, z) {
  const g = batch('solid', x, z)
  const d = batch('detail', x, z, 210)
  const stone = 0xe2cdaf,
    bronze = 0x65554b,
    red = 0xaf452d,
    gold = 0xffb335
  if (j === -3) {
    // Repeated brick voussoirs and a limestone cornice over a walk-through arcade.
    for (let u = -3; u <= 3; u++) {
      const cx = x + u * 6
      for (let k = 0; k < 16; k++) {
        const wedge = (a, r, y) => [cx + Math.cos(a) * r, 3.8 + Math.sin(a) * r, z + y]
        const a = (k * Math.PI) / 16,
          b = ((k + 1) * Math.PI) / 16
        for (const s of [-1, 1]) {
          const y = 0.87 * s
          g.face(
            [wedge(a, 2.4, y), wedge(b, 2.4, y), wedge(b, 3, y), wedge(a, 3, y)],
            k % 2 ? 0xa3543a : 0x94432d,
          )
          g.face(
            [
              wedge(a, 3, y),
              wedge(b, 3, y),
              [cx + Math.cos(b) * 3, 7, z + y],
              [cx + Math.cos(a) * 3, 7, z + y],
            ],
            0x91472e,
          )
          // The brick arch projects slightly past the spandrel on both sides.
          const edge = y + s * 0.07
          const voussoir = (t, r) => wedge(t, r, edge)
          const a0 = a + 0.004,
            b0 = b - 0.004
          const rim = k === 7 || k === 8 ? stone : k % 2 ? 0xbc6244 : 0xab5034
          d.face([voussoir(a0, 2.4), voussoir(b0, 2.4), voussoir(b0, 2.95), voussoir(a0, 2.95)], rim)
          d.face([voussoir(a0, 2.4), voussoir(b0, 2.4), wedge(b0, 2.4, y), wedge(a0, 2.4, y)], 0x78351e)
        }
        g.face(
          [wedge(a, 2.4, -0.87), wedge(b, 2.4, -0.87), wedge(b, 2.4, 0.87), wedge(a, 2.4, 0.87)],
          0x84402f,
        )
      }
    }
    for (let u = -21; u <= 21; u += 6) {
      g.box(x + u, 1.92, z, 1.2, 3.84, 1.75, 0xa9543a)
      for (const h of [0.24, 3.71]) g.box(x + u, h, z, 1.55, 0.44, 2.04, stone)
      barrier(x + u, z - 0.46, x + u, z + 0.46, 0.72)
    }
    g.box(x, 7.14, z, 43.7, 0.45, 2.2, stone)
    shade(x, z, 48, 4)
  } else if (i === 21) {
    g.cyl(x, 0, z, 5, 1.2, stone, 24)
    for (let k = 0; k < 5; k++)
      g.cyl(x, 1.2 + k * 4.3, z, 4 - 0.38 * k, 4.3, k % 2 ? red : 0xf3eada, 24, 0, 4 - 0.38 * (k + 1))
    g.cyl(x, 22.7, z, 3.45, 0.56, bronze, 24)
    g.cyl(x, 23.26, z, 2.07, 3.15, 0xffdf96, 16, 0, 2.07, 4)
    for (let n = 0; n < 12; n++) {
      const a = (Math.PI * n) / 6
      g.cyl(x + Math.cos(a) * 2.12, 23.26, z + Math.sin(a) * 2.12, 0.078, 3.15, bronze, 6)
    }
    g.cyl(x, 26.4, z, 2.8, 2.52, red, 24, 0, 0.19)
    barrier(x, z, x, z, 4.85)
    shade(x, z, 13, 13)
    lights.push([x, 24, z])
  } else if (j === 18) {
    g.box(x, 0.49, z, 21, 0.98, 9, 0x714332)
    g.box(x, 4.52, z + 4.35, 21, 7.2, 0.42, 0x32202a)
    for (let k = -10; k <= 10; k++) {
      const h = 2.9 + Math.cos(k * 0.79) * 1.58
      d.box(x + k, 0.97 + h / 2, z + 4, 0.78, h, 0.31, k % 2 ? 0xa13629 : 0x76251c)
    }
    label('TANGO', x, 6.64, z + 4, 8, 1.54, Math.PI, '#321922', '#ffc983', 1)
    g.box(x, 8.15, z, 22, 0.45, 10, bronze)
    for (const s of [-1, 1]) g.cyl(x + s * 10, 0.91, z - 4, 0.23, 7.2, bronze, 10)
    barrier(x - 10.5, z - 4.5, x + 10.5, z - 4.5, 0.16)
    barrier(x - 10.5, z + 4.5, x + 10.5, z + 4.5, 0.16)
    for (const s of [-1, 1]) barrier(x + s * 10.5, z - 4.5, x + s * 10.5, z + 4.5, 0.16)
    for (let n = -4; n <= 4; n++) d.box(x + n * 2.1, 7.8, z - 4.7, 0.51, 0.24, 0.34, 0xffcb88, 0, 4)
    shade(x, z, 25, 14)
  } else {
    g.cyl(x, 0, z, 4.5, 1.1, stone, 32)
    g.cyl(x, 1.1, z, 1, 6, bronze, 12)
    for (let n = 0; n < 36; n++) {
      const a = (n * Math.PI) / 18,
        b = ((n + 1) * Math.PI) / 18
      const ray = (ang, r, t) => [x + r * Math.cos(ang), 7 + r * Math.sin(ang), z + t]
      const mid = (a + b) / 2
      for (const s of [-1, 1]) {
        g.face(
          [ray(a, 2.86, 0), ray(mid, n % 2 ? 5.8 : 4.43, 0), ray(b, 2.86, 0), ray(mid, 3.15, 0.55 * s)],
          n % 2 ? gold : 0xd77721,
        )
        g.face(
          [ray(a, 3, 0), ray(b, 3, 0), ray(mid, 1.9, s * 1.15), ray(mid, 0, 1.35 * s)],
          n % 3 ? 0xffc550 : 0xf7a02e,
        )
      }
    }
    barrier(x, z, x, z, 4.5)
    shade(x, z, 13, 13)
  }
}
function perimeter(scene) {
  // Distant façades continue across the boundary, but leave each exit open
  // for the background traffic to finish its route.
  const edge = (i, j, u, v, sx, sz) => {
    const a = point(i, j),
      b = point(u, v)
    const off = (p, d) => [p[0] + sx * d, p[1] + sz * d]
    const lengthAB = length(a, b)
    if (lengthAB < 35) return
    const count = Math.max(1, Math.round((lengthAB - 22) / 29))
    for (let k = 0; k < count; k++) {
      const t = 11 / lengthAB
      const side = (l) => off(blend(a, b, t + ((1 - 2 * t) * l) / count), 13)
      const seed = Math.abs(i * 773 + j * 137 + k * 31) % 701
      const start = side(k),
        end = side(k + 1)
      const h = 4 + 3.28 * (3 + (seed % 11))
      front(scene, start, end, h, seed, seed % 4 > 0, seed % 3 > 0)
      const g = scene.batch('solid', ...start)
      for (const p of [start, end]) g.wall(...p, ...off(p, 26), 0, h, 0xada296)
      g.face(
        [start, end, off(end, 26), off(start, 26)].map(([x, z]) => [x, h, z]),
        0x817b73,
      )
    }
    const c = off(a, 84)
    const d = off(b, 84)
    scene
      .batch('frentes', ...c)
      .wall(
        ...c,
        ...d,
        0,
        31 + ((i + j) % 5) * 3.28,
        0xdededb,
        Math.abs(i + j) % 4,
        scene.rect(0, 0, lengthAB / 11, 4),
      )
  }
  for (let i = firstStreet; i < lastX; i++) {
    edge(i + 1, firstStreet, i, firstStreet, 0, -1)
    const [x] = point(i,lastZ)
    if(x<corredor.west || x>=corredor.east) edge(i, lastZ, i + 1, lastZ, 0, 1)
  }
  for (let j = firstStreet; j < lastZ; j++) {
    edge(firstStreet, j, firstStreet, j + 1, -1, 0)
    edge(lastX, j + 1, lastX, j, 1, 0)
  }
}
