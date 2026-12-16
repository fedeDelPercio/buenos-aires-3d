import { batch, PI, rect, clamp } from './engine.js'

// Resolve playable doors from the same cadastral bays as their signs.
export const accesosComerciales = []

// Coordinates are metres across the façade, above pavement and out towards the street.
function local(e) {
  const { dx, dz, x, z, X, Z } = e,
    a = (x + X) / 2,
    b = (z + Z) / 2,
    r = PI - Math.atan2(dz, dx)
  const point = (u, y, d) => [a - dx * u + dz * d, y, b - dz * u - dx * d]
  const box = (g, u, y, d, w, h, t, c, fx = 0) => g.box(...point(u, y, d), w, h, t, c, r, fx)
  return { a, b, r, point, box }
}
export function relief(e) {
  const { h, w, ht, type, modern, v } = e,
    { a, b, box } = local(e)
  if (w < 2.3 || h < ht + 0.7) return
  const g = batch('detail', a, b, 156)
  box(g, 0, h - 0.14, 0.09, w, 0.28, 0.51, 0xaaa59d)
  const count = Math.max(1, Math.round((h - ht) / 3.28)),
    floor = (h - ht) / count
  const main = Math.abs(b) < 20 || Math.abs(a) < 83
  if (!main && w < 6) return
  if (type === 1 || (modern && type === 3)) {
    const balcony = type === 1
    for (let j = 1; j < count; j++) {
      const y = ht + j * floor
      box(g, 0, y, 0.16, w, balcony ? 0.16 : 0.095, balcony ? 0.81 : 0.42, balcony ? 0xcfc7b9 : 0x414950)
      if (balcony && main && j < 9) {
        box(g, 0, y + 0.96, 0.53, w, 0.047, 0.06, 0x383533)
        for (const sign of [-1, 1]) box(g, sign * (w / 2 - 0.06), y + 0.48, 0.53, 0.06, 1, 0.06, 0x373536)
      }
    }
  } else if (type === 0) {
    const n = Math.max(1, Math.round(w / 10.2)) * 3
    for (let k = 0; k <= n; k++) {
      const t = w * (k / n - 0.5)
      box(g, t, (ht + h) / 2, 0.048, 0.21, h - ht, 0.2, 0xcabfaf)
      box(g, t, h - 0.51, 0.14, 0.34, 0.47, 0.28, 0xb8ac99)
    }
    box(g, 0, h - 0.82, 0.17, w, 0.16, 0.48, 0xd2c7ba)
  }
  if (w > 5 && v % 3 === 1) {
    for (let j = 1; j < Math.min(7, count); j += 2) {
      const u = (v % 2 ? 1 : -1) * (w / 2 - 0.82),
        y = ht + (j + 0.27) * floor
      box(g, u, y, 0.24, 0.83, 0.52, 0.47, 0xbdbbb5)
      box(g, u - 0.13, y, 0.486, 0.43, 0.38, 0.025, 0x656361)
      box(g, u, y - 0.28, 0.22, 0.91, 0.05, 0.57, 0x393937)
    }
  }
}
const departments = {
  restaurant: 0,
  fast_food: 0,
  pharmacy: 1,
  books: 2,
  kiosk: 3,
  convenience: 3,
  supermarket: 3,
  confectionery: 3,
  theatre: 4,
  cinema: 4,
  bar: 5,
  cafe: 5,
  bakery: 5,
  pastry: 5,
  ice_cream: 5,
  bank: 6,
  hotel: 6,
  clothes: 7,
  shoes: 7,
}
const neutral = [
  ['#60231c', '#ffe4b7'],
  ['#006550', '#ffffff'],
  ['#1b3136', '#f6eaca'],
  ['#17357a', '#ffde5d'],
  ['#2a1018', '#ffdf95'],
  ['#372720', '#f7e4c6'],
  ['#25323d', '#e9e2d4'],
  ['#212020', '#ffffff'],
]
const special = {
  Banchero: ['#173783', '#fff8d3', 'LA VERDADERA PIZZA'],
  'Los Inmortales': ['#15553c', '#ffe9af', 'CAFÉ   •   PIZZA   •   RESTAURANT'],
  'La Americana': ['#a0171b', '#fffbe0', 'PIZZERÍA   •   EMPANADAS'],
  'Multiteatro Comafi': ['#0c663d', '#f9fff5', 'MULTITEATRO'],
  'Teatro Broadway': ['#16151b', '#ffeeac', 'BROADWAY'],
  'El Nacional': ['#101b46', '#eefaff', 'EL NACIONAL'],
  Apolo: ['#141315', '#ffefe2', 'APOLO'],
  Kentucky: ['#a31221', '#fff0d2', 'PIZZERÍA'],
  Farmacity: ['#f77622', '#ffffff'],
  Havanna: ['#f2b11b', '#52251b'],
  Santander: ['#cc151d', 'white'],
  BBVA: ['#063471', 'white'],
  'Novotel Buenos Aires': ['#132640', 'white'],
  "McDonald's": ['#212021', '#ffd034'],
}
const alt = ['PIZZA AL MOLDE', 'FARMACIA', 'LIBRERÍA', 'KIOSCO 24 HS', 'TEATRO', 'CAFÉ BAR', '', '']
function shop(e, label) {
  const { w, ht, v, name } = e,
    { a, b, r, point, box } = local(e)
  const busy = Math.abs(b) < 20 || Math.abs(a) < 87
  const id = name ? (departments[e.kind] ?? 7) : w < 3 ? 6 : [6, 3, 5, 7, 6, 7, 2, 0, 6, 5, 6, 7, 3][v % 13]
  const theatre = id === 4,
    brand = special[name]
  const [bg, fg, subtitle] = brand || neutral[id]
  const h = ht - (ht < 3.25 ? 0.55 : theatre ? 1.16 : 0.88)
  const finish = id === 5 || id === 2 ? 0x4c3327 : id === 1 ? 0xd0cfca : 0x27292c
  const far = batch('detail', a, b, 230),
    g = batch('relief', a, b, 80)
  const depth = theatre ? 0.67 : 0.27
  // A continuous return behind glazed recesses also keeps distant blocks
  // closed after the shop display and awning batches are culled.
  batch('solid', a, b).panel(...point(0, ht / 2, -depth - 0.06), w, ht, r, 0x383536)
  const store = batch('vidrieras', a, b, 245)
  // Split the wide bays into individual panes with recessed rooms, reveals and a threshold.
  const sections = Math.max(1, Math.round(w / 7.8))
  for (let i = 0; i < sections; i++) {
    const size = w / sections,
      u = (i + 0.5) * size - w / 2
    const span = Math.min(0.496, (0.5 * size) / 5.8)
    store.panel(
      ...point(u, h / 2, -depth),
      size,
      h,
      r,
      0xffffff,
      0,
      rect(0.25 + 0.5 * (id % 2) - span / 2, 0.752 - 0.25 * Math.floor(id / 2), span, 0.246),
    )
  }
  box(far, 0, 0.085, -depth / 2, w, 0.15, depth + 0.28, finish)
  box(far, 0, h + 0.025, -depth / 2, w, 0.09, depth + 0.42, finish)
  for (let s of [-1, 1]) box(far, s * (w / 2 - 0.08), h / 2, -depth / 2, 0.17, h, depth + 0.29, finish)
  const count = Math.max(2, Math.round(w / 1.64))
  for (let i = 1; i < count; i++) box(g, w * (i / count - 0.5), h / 2, 0.039, 0.048, h, 0.075, finish)
  if (busy || name) {
    const door = w * (Math.floor((count - 1) / 2) / count - 0.5)
    if (name && (e.kind === 'theatre' || e.kind === 'kiosk' || name === 'Open 25 hs')) {
      const [x, , z] = point(door + w / count / 2, 0, 0.13)
      accesosComerciales.push({ x, z, r, name, type: theatre ? 'teatro' : 'kiosco' })
    }
    box(g, door + w / count / 2, 2.28, 0.05, w / count, 0.072, 0.066, finish)
    box(g, door + 0.175, 1.16, 0.114, 0.035, 0.68, 0.044, 0xd1bea2)
    box(g, 0, 0.28, 0.043, w, 0.077, 0.076, finish)
  }
  const d = theatre ? 1.73 : brand && id === 0 ? 0.73 : 0.245
  box(far, 0, (h + ht) / 2, d / 2, w, ht - h, d + 0.035, finish)
  box(far, 0, ht + 0.032, d * 0.48, w, 0.135, d + 0.39, 0x928d86)
  const title = name || alt[id]
  const sign = (s, y, height, out, width = w - 0.078, base = bg, tint = fg, font = 'bold') => {
    label(s, ...point(0, y, out), width, height, r, base, tint, 1, font)
  }
  if (title) {
    const tall = ht - h - 0.072,
      top = subtitle && !theatre && ht > 3 ? 0.24 : 0
    const display = theatre && subtitle ? subtitle : name === 'Novotel Buenos Aires' ? 'NOVOTEL' : title
    sign(
      brand && !theatre ? display : display.toUpperCase(),
      (h + ht + top) * 0.5,
      tall - top,
      d + 0.032,
      w - 0.07,
      bg,
      fg,
      id === 0 ? 'italic bold' : 'bold',
    )
    if (top) sign(subtitle, h + 0.14, 0.234, d + 0.035)
  }
  if (brand || theatre) {
    box(g, 0, h + 0.018, d + 0.055, w, 0.046, 0.065, 0xffdfac, 4)
    if (theatre) {
      const color = name === 'El Nacional' ? 0x447fff : name === 'Multiteatro Comafi' ? 0x72ffa2 : 0xffb557
      box(far, 0, ht + 1.15, 0.193, w, 2.35, 0.5, 0x15171a)
      sign(
        name === 'Multiteatro Comafi' ? 'C O M A F I' : 'T  E  A  T  R  O',
        ht + 1.36,
        1.35,
        0.456,
        w - 0.26,
        '#101114',
        fg,
      )
      for (const y of [ht + 0.21, ht + 2.19]) box(g, 0, y, 0.47, w - 0.22, 0.04, 0.076, color, 4)
      for (let j = 0.16; j < w; j += 0.27)
        box(g, j - w / 2, h + 0.086, d + 0.071, 0.062, 0.062, 0.06, 0xffdd93, 4)
      for (let j = 0; j < 3; j++) box(g, 0, h - 0.048, 0.31 + 0.49 * j, w - 0.28, 0.037, 0.044, 0xffe5bc, 4)
      for (let s of [-1, 1]) {
        box(g, s * (w / 2 - 0.32), h / 2, 0.14, 0.46, h, 0.34, 0x19191b)
        box(g, s * (w / 2 - 0.32), h / 2, 0.321, 0.062, h, 0.028, color, 4)
      }
    }
  }
}
// Match one mapped shop to one bay. Keep both sides of Corrientes independent,
// including low single-storey premises and adjacent cadastral fragments.
export function storefronts(faces, poi, label) {
  accesosComerciales.length = 0
  const bays = []
  const sorted = faces.sort((a, b) => a.s.localeCompare(b.s) || a.x - b.x)
  for (const face of sorted) {
    const { x, z, X, Z, s, w, v, ht, dx, dz } = face
    const last = bays.at(-1)
    if (
      s === '05-046-009A' &&
      Math.abs(z - 13) < 0.2 &&
      dx > 0.99 &&
      last?.s === s &&
      Math.abs(last.X - x) < 0.1
    ) {
      last.X = X
      last.Z = Z
      last.w += w
      continue
    }
    const n = Math.max(1, Math.round(w / 9.7))
    for (let i = 0; i < n; i++) {
      const a = (w * i) / n,
        b = (w * (i + 1)) / n
      bays.push({
        ...face,
        x: x + dx * a,
        z: z + dz * a,
        X: x + dx * b,
        Z: z + dz * b,
        w: w / n,
        v: (v + 7 * i + Math.abs(Math.round(x + z))) % 7919,
      })
    }
  }
  const ordered = poi
    .map(([name, x, z, kind]) => {
      if (name === 'brodway teatre') {
        name = 'Teatro Broadway'
        kind = 'theatre'
      }
      if (name === 'el Nacional') name = 'El Nacional'
      if (name === 'Los Inmortales - Corrientes') name = 'Los Inmortales'
      return { name, x, z, kind, rank: (kind === 'theatre' ? -100 : special[name] ? -50 : 0) + Math.abs(z) }
    })
    .sort((a, b) => a.rank - b.rank)
  for (const { name, x, z, kind } of ordered) {
    if (name === 'Güerrín' || (name === "McDonald's" && x > 0 && z > 0 && z < 24)) continue
    let score = 11,
      best
    for (const e of bays) {
      if (e.name || e.w < 2.74 || Math.abs(x - e.x) > 22 || Math.abs(z - e.z) > 22) continue
      if (Math.abs(z) < 20 && Math.sign(e.z) !== Math.sign(z)) continue
      const d = (x - e.x) * e.dx + (z - e.z) * e.dz
      const across = Math.abs((x - e.x) * e.dz - (z - e.z) * e.dx)
      const rating =
        Math.hypot(across, d - clamp(d, 0, e.w)) +
        0.18 * Math.abs(d - e.w / 2) +
        (kind === 'theatre' ? Math.max(0, 8 - e.w) : 0)
      if (rating < score) {
        score = rating
        best = e
      }
    }
    if (best) Object.assign(best, { name, kind })
  }
  for (const bay of bays) {
    const x = (bay.x + bay.X) / 2,
      z = (bay.z + bay.Z) / 2
    if ((x > 71 && x < 98 && z > 10 && z < 35) ||
        (x > -406.45 && x < -397.5 && z > 12 && z < 31.5)) {
      // The special front panels cover these parcels. The solid material
      // cuts out the walkable interior of Güerrín at fragment precision.
      batch('solid', x, z).wall(bay.x, bay.z, bay.X, bay.Z, 0, bay.ht, 0x49443d)
      continue
    }
    shop(bay, label)
  }
}
