import { enLanus, limitesLanus, viaCerrada, lateral, tramo, cruces, via, andenOeste } from './lanusPlano.js'
import { barrioLanus } from './lanus.js'
import { storefronts, relief } from './frentes.js'
import { buildSkins, plinth } from './zocalos.js'
import { buildExtension, coreMap, LIM_X, LIM_Z } from './extension.js'
import { corredor } from './corredorPlano.js'
import { callesSur, jardinesSur } from './corredorCalles.js'
import { decorarCorredor, pisoCorredor } from './corredor.js'
import park from './lavalle.json'
import {
  T,
  PI,
  TAU,
  clamp,
  mix,
  random,
  pick,
  canvasTex,
  batch,
  strip,
  poly,
  textures,
  u,
  rect,
  scene,
} from './engine.js'
export let map,
  segments = [],
  walls = [],
  trees = [],
  signs = [],
  lights = []
const cells = new Map(), buildingsByCell = new Map()
function addCell(x, z, X, Z, ob, index = cells) {
  for (let i = Math.floor(Math.min(x, X) / 20); i <= Math.max(x, X) / 20; i++)
    for (let j = Math.floor(Math.min(z, Z) / 20); j <= Math.max(z, Z) / 20; j++) {
      const k = i * 1000 + j
      if (!index.has(k)) index.set(k, [])
      index.get(k).push(ob)
    }
}
export function barrier(x, z, X, Z, r = 0) {
  addCell(Math.min(x, X) - 2 - r, Math.min(z, Z) - 2 - r, Math.max(x, X) + 2 + r, Math.max(z, Z) + 2 + r, [
    x,
    z,
    X,
    Z,
    r,
  ])
}
export function near(x, z, x1, z1, x2, z2) {
  let a = x2 - x1,
    b = z2 - z1,
    t = clamp(((x - x1) * a + (z - z1) * b) / (a * a + b * b || 1))
  return [x1 + a * t, z1 + b * t]
}
export function collide(x, z, r) {
  let barriers = cells.get(Math.floor(x / 20) * 1000 + Math.floor(z / 20)) || []
  for (let [a, b, c, d, k] of barriers) {
    let [u, v] = near(x, z, a, b, c, d),
      len = Math.hypot(x - u, z - v)
    if (len < r + k && len > 0) {
      x = u + ((x - u) * (r + k)) / len
      z = v + ((z - v) * (r + k)) / len
    }
  }
  if (enLanus(z)) {
    // Station crossings are for pedestrians. Stop the vehicle footprint
    // before the first stair even at maximum speed.
    if (r>.55) {
      const d = lateral(x,z), t = tramo(x,z)
      for(const c of cruces) if(Math.abs(t-c.t) < c.width/2+r && Math.abs(d)<15+c.run+r) {
        ;[x,z] = via(Math.sign(d)*(15+c.run+r),t)
      }
      const a=andenOeste
      if(Math.abs(t-a.entrada)<a.anchoEscalera/2+r && d>-21 && d<a.este) {
        ;[x,z]=via(a.pie-r,t)
      }
    }
    const { minX, maxX, minZ, maxZ } = limitesLanus
    return [clamp(x, minX, maxX), clamp(z, minZ, maxZ)]
  }
  // Keep the old lateral districts open. Beyond their old southern boundary
  // the city follows the surveyed corridor instead of exposing empty terrain.
  const side = z > LIM_Z + 0.015 && x >= corredor.west - 3 && x <= corredor.east + 3
  return [
    clamp(x, side ? corredor.west : -LIM_X, side ? corredor.east : LIM_X),
    clamp(z,-LIM_Z, side ? corredor.south : LIM_Z),
  ]
}
function indexBlocks() {
  buildingsByCell.clear()
  for (const [p] of map.buildings) {
    let x=Infinity, z=Infinity, X=-Infinity, Z=-Infinity
    for (const [u,v] of p) {
      x = Math.min(x,u)
      z = Math.min(z,v)
      X = Math.max(X,u)
      Z = Math.max(Z,v)
    }
    addCell(x,z,X,Z,p,buildingsByCell)
  }
}
// Navigation and spawning need to reject points deep inside a footprint as
// well as the street furniture and the thin façades used by normal collisions.
export function sueloLibre(x,z,r=0.33) {
  if (enLanus(z)) {
    const { minX, maxX, minZ, maxZ } = limitesLanus
    if (x < minX+r || x > maxX-r || z < minZ+r || z > maxZ-r || viaCerrada(x,z,r)) return false
  } else if (
    !(Math.abs(x) <= LIM_X-r && z >= -LIM_Z+r && z <= LIM_Z-r) &&
    !(x >= corredor.west+r && x <= corredor.east-r && z > LIM_Z-r && z <= corredor.south-r)
  ) return false
  if (Math.max(Math.abs(x),Math.abs(z))<3.5+r) return false
  const k = Math.floor(x/20)*1000 + Math.floor(z/20)
  const shapes=buildingsByCell.get(k)
  if(shapes) for (const p of shapes) {
    let inside=false
    for(let i=0,j=p.length-1;i<p.length;j=i++) {
      const a=p[i],b=p[j]
      if((a[1]>z)!==(b[1]>z) && x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])) inside=!inside
    }
    if(inside) return false
  }
  const obstacles=cells.get(k)
  if(obstacles) for(const [a,b,c,d,width] of obstacles) {
    const dx=c-a, dz=d-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1))
    if((x-a-t*dx)**2+(z-b-t*dz)**2<=(r+width)**2) return false
  }
  return true
}
export function closest(x, z, drivable = false) {
  let best = Infinity,
    road = null,
    point
  for (let s of segments) {
    if (drivable && (s.bus || s.ped || s.w < 4)) continue
    if (x < s.minX - best || x > s.maxX + best || z < s.minZ - best || z > s.maxZ + best) continue
    let [a, b] = near(x, z, s.x, s.z, s.X, s.Z),
      d = Math.hypot(x - a, z - b)
    if (d < best) {
      best = d
      road = s
      point = [a, b]
    }
  }
  return { road, point, d: best }
}
let atlas, adCanvas
export function label(
  str,
  x,
  y,
  z,
  w,
  h,
  r = 0,
  bg = '#151922',
  fg = 'white',
  fx = 1,
  font = 'bold',
  style = 'sign',
) {
  const key = [str, bg, fg, font].join('|')
  let id = signs.indexOf(key)
  if (id < 0) {
    id = signs.push(key) - 1
    if (id >= 512) return
    const i = (id % 8) * 512,
      j = Math.floor(id / 8) * 64
    const c = atlas
    c.save()
    c.translate(i, j)
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 64)
    c.font = font + ' 48px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = fg
    c.translate(256, 34)
    c.scale(Math.min(476 / Math.max(c.measureText(str).width, 1), (h / w) * 8.5), 1)
    c.fillText(str, 0, 0)
    c.restore()
  }
  if (id >= 512) return
  batch(style, x, z, 260).panel(
    x,
    y,
    z,
    w,
    h,
    r,
    0xffffff,
    fx,
    rect(((id % 8) * 512 + 1) / 4096, 1 - (Math.floor(id / 8) * 64 + 63) / 4096, 510 / 4096, 62 / 4096),
  )
}
function plazaLavalle() {
  const paths = []
  for (const line of park.walks) {
    for (let i = 1; i < line.length; i++) {
      let [x, z] = line[i - 1],
        [X, Z] = line[i]
      paths.push([x, z, X, Z])
      strip(batch('stone', x, z), x, z, X, Z, 4.35, 0.027, [1.64, 1.5, 1.34], 3, 0, 0.62)
    }
  }
  for (const lawn of park.lawns) {
    for (let i = 1; i < lawn.length; i++) {
      let [x, z] = lawn[i - 1],
        [X, Z] = lawn[i]
      strip(batch('stone', x, z), x, z, X, Z, 2.35, 0.024, [1.62, 1.56, 1.48], 3, 0, 0.39)
    }
  }
  for (const [x, z] of park.trees) tree(x, z, 11 + random() * 9)
  for (let i = 0; i < 350; i++) {
    const x = -303 + random() * 97,
      z = -499 + random() * 349
    if (Math.abs(z + 260) < 16 || Math.abs(z + 380) < 13) continue
    if (
      paths.some((v) => {
        let [X, Z] = near(x, z, ...v)
        return (X - x) ** 2 + (Z - z) ** 2 < 15
      })
    )
      continue
    const h = 7 + random() * 14
    if (!trees.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < (h * 0.43) ** 2)) tree(x, z, h)
  }
  // Stone column at Tucumán. The reliefs are represented by darker bands.
  let x = -256.17,
    z = -263.51,
    g = batch('solid', x, z)
  for (let [y, w, h, t, c] of [
    [0, 5, 0.37, 4.9, 0x918982],
    [0.37, 4.45, 0.4, 4.45, 0xb5a899],
    [0.77, 3.65, 0.4, 3.3, 0x8d847a],
    [1.17, 2.7, 3, 2.45, 0xaea295],
    [4.17, 2.9, 0.49, 2.9, 0xd0bda2],
    [4.66, 1.95, 1, 1.45, 0x8d7d71],
    [5.66, 1.3, 11.5, 1, 0xb39f8c],
    [17.16, 1.05, 0.71, 1.54, 0xa29482],
    [17.87, 1.7, 0.29, 1.7, 0x968773],
    [18.16, 0.83, 2.8, 0.51, 0x4e5348],
    [20.96, 0.33, 0.58, 0.26, 0x414940],
  ])
    g.cyl(x, y, z, w, h, c, 20, 0, t)
  for (let y of [6.1, 7.4, 15.9, 16.9]) g.cyl(x, y, z, 1.4 - (y - 6) * 0.027, 0.17, 0x817465, 24)
  shade(x, z, 16, 14)
  barrier(x, z, x, z, 4.9)
  label('L A V A L L E', x, 2.72, z + 2.67, 2.45, 0.5, 0, '#4d473c', '#d6ba82', 0)
  for (let side of [-1, 1])
    for (let j = 0; j < 3; j++) {
      let z = -148 - 121 * j,
        x = side < 0 ? -306 + j * 1.6 : -201 + j * 1.5
      for (let i = 0; i < 4; i++) {
        const X = x + i * 0.54,
          Z = z - i * 28
        let d = batch('detail', X, Z, 165)
        d.cyl(X, 0, Z, 0.08, 4.08, 0x2b3432)
        d.cyl(X, 0, Z, 0.21, 0.59, 0x303b39, 8, 0, 0.127)
        d.cyl(X, 4.08, Z, 0.22, 0.43, 0xffe4be, 8, 4, 0.31)
        d.cyl(X, 4.51, Z, 0.39, 0.28, 0x232c2a, 8, 0, 0.03)
        lights.push([X, 4.24, Z])
        barrier(X, Z, X, Z, 0.1)
        const bx = X + side * 0.5,
          bz = Z - 5
        for (let k = 0; k < 6; k++)
          d.box(
            bx + (k < 4 ? k * 0.09 : 0.3) * side,
            k < 4 ? 0.48 : 0.68 + (k - 4) * 0.147,
            bz,
            0.08,
            k < 4 ? 0.05 : 0.132,
            2.12,
            0x946346,
          )
        for (let k of [-1, 1]) d.box(bx + 0.15 * side, 0.23, bz + k * 0.82, 0.39, 0.46, 0.12, 0x373d3a)
        barrier(bx, bz - 0.97, bx, bz + 0.97, 0.32)
        shade(bx, bz, 1.7, 3.5)
      }
    }
  for (let x of [-212, -261, -302]) lamp(x, -143.3 + (x + 210) * 0.031)
  label('Plaza Lavalle', -204, 1.63, -145.1, 3.66, 0.68, 0, '#225343', '#f1f0ee', 0)
  g.box(-204, 1.63, -145.17, 3.71, 0.74, 0.105, 0x27352e)
  for (let dx of [-1.32, 1.32]) g.box(-204 + dx, 0.68, -145.17, 0.084, 1.36, 0.084, 0x27352e)
}
function roads() {
  let pavement = batch('stone')
  strip(pavement, -1770, 0, 1770, 0, 3540, 0, [1.38, 1.39, 1.48], 3.8)
  // Shoulder alongside the southern crossing
  strip(batch('road', 28, 154), 27.86, 146, 26.91, 191, 3.66, 0.034, [0.83, 0.84, 0.855], 9)
  strip(batch('mark', 28, 154), 29.64, 146, 28.69, 191, 0.11, 0.047, 0xe7e3d4)
  for (let [t, p] of map.areas)
    if (/garden|park|grass|common/.test(t)) poly(batch('grass', ...p[0]), p, 0.012, [0.6, 1.02, 0.52], 0, 6)
  for (let [name, p, t, l, surveyWidth] of map.streets) {
    const bus = name.startsWith('Metrobús'),
      ped = t === 'pedestrian'
    let w = bus
      ? l > 1
        ? 6.7
        : 4.5
      : ped
        ? 5
        : t === 'living_street'
          ? 4.5
          : t === 'residential'
            ? Math.max(6.5, l * 3.05)
            : Math.max(6.6, l * 3.22)
    if (surveyWidth) w = surveyWidth
    if (name === 'Av. Corrientes') w = 7.3
    if (
      name === 'Avenida Corrientes' &&
      t === 'secondary' &&
      Math.abs(p[0][0]) < 46.1 &&
      Math.abs(p.at(-1)[0]) < 52
    )
      w = 9
    for (let i = 1; i < p.length; i++) {
      let [x, z] = p[i - 1],
        [X, Z] = p[i],
        d = Math.hypot(X - x, Z - z)
      if (d < 0.05) continue
      let ax = (X - x) / d,
        az = (Z - z) / d
      segments.push({
        name,
        x,
        z,
        X,
        Z,
        w,
        ped,
        bus,
        ax,
        az,
        minX: Math.min(x, X),
        maxX: Math.max(x, X),
        minZ: Math.min(z, Z),
        maxZ: Math.max(z, Z),
      })
      if (ped) continue
      let g = batch('road', x, z),
        paint = batch('mark', x, z, 210)
      strip(
        g,
        x,
        z,
        X,
        Z,
        w,
        0.033,
        bus ? [0.89, 0.78, 0.73] : [0.83, 0.84, 0.855],
        9,
        0,
        Math.min(1.4, d * 0.35),
      )
      if (bus || t === 'trunk' || name.includes('Corrientes') || t === 'tertiary') {
        for (let s of [-1, 1]) {
          let a = s * az * (w * 0.5 - 0.16),
            b = -s * ax * (w * 0.5 - 0.16)
          strip(paint, x + a, z + b, X + a, Z + b, 0.112, 0.044, bus ? 0xe9ae24 : 0xc8c7bd)
        }
        for (let j = 1; j < l; j++) {
          let off = (j / l - 0.5) * w
          for (let k = 1; k < d - 0.7; k += 6) {
            let A = x + ax * k + az * off,
              B = z + az * k - ax * off,
              m = Math.min(2.7, d - k)
            strip(paint, A, B, A + ax * m, B + az * m, 0.135, 0.046, 0xe7e3d4)
          }
        }
      }
    }
  }
}
function buildings() {
  buildSkins()
  // Side walls at setbacks are clipped to the true extent of the parcel next door.
  for (const [x, z, X, Z, base, h] of map.fronts || []) {
    if (!base) barrier(x, z, X, Z)
    const w = Math.hypot(X - x, Z - z)
    if (w < 0.01 || h - base < 0.22) continue
    const wall = batch('solid', x, z, 225)
    const ht = base || Math.min(4.05, h)
    if (!base) plinth(x, z, X, Z, w, ht, Math.floor(Math.abs(17 * x + z)), true)
    if (ht < h) wall.wall(x, z, X, Z, ht, h, 0xb8ac9e)
  }
  const candidates = []
  for (let [p, h, s, edges, roof] of map.buildings) {
    let [cx, cz] = p[0],
      v = 0
    for (let c of s) v = (v * 37 + c.charCodeAt(0)) % 7919
    let type = [0, 0, 1, 1, 1, 2, 2, 3, 3][v % 9],
      tone = 0.83 + (v % 19) * 0.014
    if (s === '05-053-029A') type = 1
    const modern = s === '05-038-005A' || s === '05-054A-020A' || (v % 11 < 5 && s !== '05-053-029A')
    if (modern) type = s === '05-038-005A' ? 3 : s === '05-054A-020A' ? 0 : Math.floor(v / 13) % 4
    const side = batch(modern ? 'frentes' : 'facade', cx, cz),
      flat = batch('solid', cx, cz),
      tint = [tone, tone * (0.96 + (v % 8) * 0.009), tone * (0.92 + (v % 13) * 0.01)]
    poly(flat, p, h, pick([0xaaa199, 0x868380, 0xaaa89e, 0x908d85, 0xc9c1af]), 0, 1, roof)
    for (let i = 0; i < p.length; i++) {
      let [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length],
        base = edges[i],
        w = Math.hypot(X - x, Z - z)
      if (base >= h || w < 0.01) continue
      let centerX = (x + X) * 0.5,
        centerZ = (z + Z) * 0.5,
        dx = (X - x) / w,
        dz = (Z - z) / w
      let street =
        base < 1 && w > 1.5 && Math.max(Math.abs(cx), Math.abs(cz)) < 600 ? closest(centerX, centerZ) : null
      let storefront = street && street.d < street.road.w * 0.5 + 10 && h >= 2.75
      if (base < 1) barrier(x, z, X, Z)
      if (s === '05-056A-0000' && base === 0) {
        batch('colon', cx, cz).wall(
          X,
          Z,
          x,
          z,
          0,
          h,
          0xffffff,
          0,
          rect(0, 0, Math.max(0.09, Math.round(w / 6.7) / 7), 1),
        )
        let r = -Math.atan2(dz, dx)
        for (let y of [h - 0.25, h * 0.366]) flat.box(centerX, y, centerZ, w, 0.43, 1.32, 0xc3b693, r)
        for (let j = 0; j < Math.floor(w / 7); j++) {
          let k = (j + 0.5) / Math.floor(w / 7)
          flat.cyl(
            mix(x, X, k) + dz * 0.24,
            h * 0.39,
            mix(z, Z, k) - dx * 0.24,
            0.32,
            h * 0.56,
            0xd2c0a6,
            8,
            0,
            0.26,
          )
        }
        continue
      }
      if (storefront) {
        let ht = Math.min(h, 4.05)
        const face = { x, z, X, Z, w, h, dx, dz, s, ht, type, v, modern }
        candidates.push(face)
        relief(face)
        base = ht
      }
      if (base >= h) continue
      const blank = w < 1.7 || h - base < 1.9 || (base > 0 && !storefront && w < 5)
      const coat = blank && w >= 0.05 ? pick([0xb6af9f, 0xa59c8f, 0xc6beb1, 0x94969b, 0x918c82]) : 0xa59c8f
      if (!base) {
        // The upper atlas starts with balconies. Residential returns and courtyards
        // need their own complete ground floor just like the retail façades.
        base = Math.min(h, 4.05)
        plinth(x, z, X, Z, w, base, v)
        if (base >= h) continue
      }
      if (blank || h - base < 2.25)
        flat.wall(x, z, X, Z, base, h, coat)
      else
        side.wall(
          x,
          z,
          X,
          Z,
          base,
          h,
          tint,
          type,
          rect(
            0,
            0,
            modern
              ? Math.max(1, Math.round(w / (type === 2 ? 11.8 : 10.2)))
              : Math.max(0.5, Math.round(w / 7) / 2),
            Math.max(0.33, Math.round((h - base) / 3.28) / 3),
          ),
        )
    }
  }
  label('T E A T R O   C O L Ó N', -60.55, 8.56, -298, 16, 1.17, PI / 2, '#c6b79d', '#312723', 0, 'bold')
  storefronts(candidates, map.poi, label)
}
export function adUpdate(t, broadcast=null) {
  // One upload for the regular deck. The shader selects and animates its
  // eight tiles. Live football broadcasts still own the entire atlas.
  u.broadcast.value = broadcast ? 1 : 0
  let c = adCanvas
  const decks = [
    ['Coca-Cola', '#cf0514', 'Destapá la felicidad'],
    ['BA', '#ffd100', 'BUENOS AIRES CIUDAD'],
    ['Personal', '#012c88', 'Fibra  +  5G'],
    ['YPF', '#036fd2', 'ENERGÍA ARGENTINA'],
    ['QUILMES', '#074eaa', 'HECHA EN ARGENTINA'],
    ['flow', '#091c24', 'TODO EL FÚTBOL'],
    ['Havanna', '#d79a26', 'MAR DEL PLATA  ·  1947'],
    ['Claro', '#f22216', 'Conectados'],
  ]
  for (let i = 0; i < 8; i++) {
    const [str, bg, line] = decks[i]
    c.save()
    c.translate((i % 2) * 768, Math.floor(i / 2) * 384)
    c.beginPath()
    c.rect(0, 0, 768, 384)
    c.clip()
    if(broadcast){broadcast(c,i);c.restore();continue}
    c.fillStyle = bg
    c.fillRect(0, 0, 768, 384)
    c.textAlign = 'center'
    c.fillStyle = str === 'BA' ? '#141e20' : 'white'
    c.font = str === 'Coca-Cola' || str === 'Havanna' ? 'italic bold 145px Georgia' : '900 164px Arial'
    c.fillText(str, 384, 231, 680)
    c.font = 'bold 32px Arial'
    c.fillText(line, 384, 316, 700)
    c.restore()
  }
  textures.ads.needsUpdate = true
}
function ads() {
  textures.ads = canvasTex(1536, 1536, (c) => {
    adCanvas = c
  })
  adUpdate(0)
  const screen = (x, y, z, w, h, a, i) => {
    const frame = batch('solid', x, z),
      dx = Math.sin(a),
      dz = Math.cos(a)
    frame.box(x, y, z, w + 0.42, h + 0.42, 0.48, 0x17171b, a)
    // Tie all three arms together at the facade. The two large panels at
    // Corrientes share a steel frame spanning the recessed shop entrance.
    for (const k of [-1, 1])
      frame.box(x - 7.06 * dx, y + k * h * 0.42, z - 7.06 * dz, w * 0.899, 0.36, 0.37, 0x303036, a)
    if (x < 0 && z === 28) {
      for (const k of [-1, 1]) {
        const X = x - 2.83 * dx + k * w * 0.407 * dz,
          Z = z - 2.83 * dz - k * w * 0.407 * dx
        frame.box(X, (y + h / 2) * 0.5, Z, 0.342, y + h / 2, 0.388, 0x303134, a)
        frame.box(X, 0.4, Z, 0.51, 0.8, 0.56, 0x66686c, a)
        if (y < 14) barrier(X, Z, X, Z, 0.31)
      }
      for (const k of [-1, 1])
        frame.box(x - 2.83 * dx, y + k * h * 0.42, z - 2.83 * dz, w * 0.902, 0.33, 0.36, 0x2a2b2f, a)
    }
    for (let j of [-1, 0, 1]) {
      let X = x + 0.44 * j * w * dz,
        Z = z - 0.44 * j * w * dx
      frame.box(X - 0.42 * dx, y, Z - 0.42 * dz, 0.29, h, 0.28, 0x232529, a)
      for (let k of [-1, 1])
        frame.box(X - 3.7 * dx, y + k * h * 0.42, Z - 3.7 * dz, 0.24, 0.28, 7, 0x303030, a)
    }
    batch('ads', x, z).panel(
      x + Math.sin(a) * 0.315,
      y,
      z + Math.cos(a) * 0.315,
      w,
      h,
      a,
      0xffffff,
      1,
      rect((i % 2) * 0.5 + 0.001, 0.75 - Math.floor(i / 2) * 0.25 + 0.002, 0.498, 0.246),
    )
  }
  screen(-63.85, 21, 28, 20, 12, PI / 2, 0)
  screen(-63.85, 10, 28, 20, 9, PI / 2, 2)
  screen(-63.85, 14, -29, 21, 15, PI / 2, 4)
  screen(-63.85, 26, -29, 21, 8, PI / 2, 3)
  screen(72, 16, -29, 20, 13, -PI / 2, 1)
  screen(72, 7, -29, 20, 4, -PI / 2, 5)
  screen(71.94, 17.8, 25, 13, 11, -PI / 2, 7)
  screen(70.38, 20, 85.5, 11.8, 7, -PI / 2, 0)
  screen(-63.4, 15.5, -79.5, 21, 13, PI / 2, 6)
  screen(-79, 12, -12, 17, 9, 0, 3)
  screen(90, 15, 11.84, 18, 10, PI, 2)
  screen(-78, 10, 11.8, 16, 9, PI, 1)
  screen(90, 19, -11.9, 20, 10, 0, 0)
  screen(-95, 14, 12.2, 14, 10, PI, 4)
}
export function tree(x, z, h = 10) {
  if (
    segments.some(
      (s) =>
        !s.ped &&
        Math.hypot(...near(x, z, s.x, s.z, s.X, s.Z).map((v, i) => v - (i ? z : x))) < s.w * 0.5 + 0.56,
    )
  )
    return
  if (trees.some(([a, b]) => Math.hypot(x - a, z - b) < 4)) return
  trees.push([x, z])
  barrier(x, z, x, z, 0.2)
  let g = batch('tree', x, z, 245)
  for (let i = 0; i < 3; i++) g.panel(x, h / 2, z, h * 0.93, h, (i * PI) / 3 + x * 0.03, 0xe7e5d1)
  shade(x, z, h * 0.94, h * 0.84)
}
export function shade(x, z, w, d, y = 0.062) {
  strip(batch('shade', x, z, 140), x - w / 2, z, x + w / 2, z, d, y, 0x161314)
}
export function lamp(x, z, a = 0) {
  let g = batch('detail', x, z, 190)
  let vx = Math.sin(a),
    vz = Math.cos(a)
  g.cyl(x, 0, z, 0.157, 8.8, 0x454b53, 7, 0, 0.083)
  g.cyl(x, 0, z, 0.21, 0.46, 0x383a40)
  g.box(x + vx * 1.24, 8.8, z + vz * 1.24, 0.12, 0.14, 2.55, 0x555761, a)
  g.box(x + vx * 2.55, 8.73, z + vz * 2.55, 0.5, 0.17, 1.24, 0x484953, a)
  g.box(x + vx * 2.55, 8.63, z + vz * 2.55, 0.43, 0.05, 1.1, 0xffedc6, a, 4)
  lights.push([x + vx * 2.55, 8.54, z + vz * 2.55])
  barrier(x, z, x, z, 0.13)
}
function signal(x, z, a, east) {
  let g = batch('detail', x, z, 180)
  g.cyl(x, 0, z, 0.088, 4.4, 0x363738)
  g.box(x, 3.95, z, 0.48, 1.28, 0.36, 0xfbb112, a)
  g.box(x + Math.sin(a) * 0.16, 3.95, z + Math.cos(a) * 0.16, 0.43, 1.2, 0.22, 0x201f22, a)
  for (let j = 0; j < 3; j++) {
    let X = x + Math.sin(a) * 0.275,
      Z = z + Math.cos(a) * 0.275,
      y = 4.33 - j * 0.38
    const pts = []
    for (let k = 0; k < 12; k++)
      pts.push([
        X + Math.cos(a) * Math.cos((k * TAU) / 12) * 0.145,
        y + Math.sin((k * TAU) / 12) * 0.145,
        Z - Math.sin(a) * Math.cos((k * TAU) / 12) * 0.145,
      ])
    for (let k = 1; k < 11; k++)
      g.face([pts[0], pts[k], pts[k + 1]], [0xff2112, 0xffbb0a, 0x13fa81][j], (east ? 13 : 10) + j)
    g.box(X, y + 0.16, Z, 0.38, 0.055, 0.4, 0x212122, a)
  }
  barrier(x, z, x, z, 0.1)
}
function crossing(x, z, w, axis) {
  let g = batch('mark', x, z, 185)
  for (let i = -w / 2 + 0.48; i < w / 2; i += 0.92) {
    if (axis) strip(g, x + i, z - 1.8, x + i, z + 1.8, 0.52, 0.053, 0xeee9d9)
    else strip(g, x - 1.8, z + i, x + 1.8, z + i, 0.52, 0.053, 0xeee9d9)
  }
}
function furniture() {
  for (let z = -500; z <= 500; z += 5) {
    for (let side of [-1, 1]) {
      if (Math.abs(z) < 110) continue
      let x = -0.024 * z + (side < 0 ? -37 : 40)
      if (closest(x, z).d < 9) continue
      if (random() < 0.78) tree(x + random() * 4, z, 9 + random() * 10)
    }
  }
  for (let s of [-1, 1]) {
    for (let z = -500; z < 520; z += 31) {
      let x = (s < 0 ? -62 : 68) - 0.024 * z
      if (closest(x, z).d < 4.7 || Math.abs(z) < 20 || (Math.abs(z - 45) < 15 && s > 0)) continue
      lamp(x, z, (-s * PI) / 2)
      if (Math.abs(z) > 80) tree(x, z + 4, 10 + random() * 5)
    }
    for (let z = -490; z < 510; z += 38)
      if (Math.abs(z) > 122) lamp((s < 0 ? -31 : 33) - 0.025 * z, z, (-s * PI) / 2)
    for (let x = -550; x < 545; x += 17) {
      if (
        Math.abs(x) < 74 ||
        Math.abs(x + 402) < 19 ||
        Math.min(...[-451, -322, -193, 194, 328, 460].map((i) => Math.abs(x - i))) < 7
      )
        continue
      const z = s > 0 ? 7.15 : -10.3
      if ((x + 550) % 34 === 0) lamp(x, z, s > 0 ? PI : 0)
      else tree(x, z, 6.5 + random() * 3.4)
    }
  }
  for (let [x, z] of [
    [-42, 72],
    [-39, 91],
    [42, 87],
    [42, 99],
    [48, -92],
    [-34, -86],
    [-34, -105],
    [18, -70],
    [-14, -75],
  ])
    tree(x, z, 8 + random() * 5)
  for (let [x, z, a] of [
    [-21, -23, PI / 2],
    [25, -29, -PI / 2],
    [-20, 39, PI / 2],
    [22, 42, -PI / 2],
    [-20, -56, PI / 2],
    [23, -57, -PI / 2],
    [-27, 73, PI / 2],
    [14, 76, -PI / 2],
  ])
    lamp(x, z, a)
  for (const x of [-451, -322, -193, -56, 61, 197, 332, 464]) {
    let side = x < 0 ? -1 : 1
    for (let s of [-1, 1]) {
      let X = x + s * (Math.abs(x) < 70 ? 9 : 6)
      crossing(X, -2, 14, false)
      signal(X, 6, -PI / 2, true)
      signal(X, -10, side < 0 ? PI : 0, false)
    }
  }
  for (let z of [-383, -260, -130, 139, 267, 397]) {
    for (let s of [-1, 1]) {
      let x = (s < 0 ? -21 : 22) - 0.025 * z
      crossing(x, z + s * 6, 17, true)
      signal(x - s * 9.6, z + s * 6, s < 0 ? PI : 0, false)
      signal(x + s * 9.8, z - 6, -PI / 2, true)
    }
  }
  for (let x of [-432, -386, -354, -265, -247, -218, -174, -136, 134, 156, 222, 241, 296, 387]) {
    const z = x < 0 ? 6.22 : 6.62,
      g = batch('detail', x, z, 125)
    for (let i = 0; i < 3; i++) {
      g.box(x, 0.51, z + 0.144 * i, 1.82, 0.075, 0.12, 0x89583a)
      g.box(x, 0.73 + 0.15 * i, z + 0.41, 1.82, 0.107, 0.042, 0x94644b)
    }
    for (let s of [-1, 1]) {
      g.box(x + s * 0.724, 0.26, z + 0.18, 0.08, 0.52, 0.434, 0x28292a)
      g.box(x + s * 0.724, 0.73, z + 0.433, 0.06, 0.76, 0.071, 0x38393a)
    }
    barrier(x - 0.93, z + 0.2, x + 0.93, z + 0.2, 0.22)
    g.cyl(x + 1.52, 0.05, z, 0.24, 0.72, 0x35383a, 12)
    g.cyl(x + 1.52, 0.78, z, 0.25, 0.038, 0xf4ba1b, 12)
    shade(x, z, 2.7, 1.48)
  }
  for (let [x, z, s] of [
    [-45, -25, -1],
    [51, 22, 1],
    [-26, -22, -1],
    [33, 20, 1],
  ]) {
    crossing(x, z, Math.abs(x) > 40 ? 16 : 7, true)
    signal(x + s * 9, z, s > 0 ? 0 : PI, false)
  }
  for (let z of [186, 224, -183, -216]) {
    let x = -0.026 * z,
      g = batch('detail', x, z, 280)
    g.box(x, 0.22, z, 6, 0.44, 31, 0x9b9a95)
    for (let a of [-1, 1])
      for (let k = -13; k <= 13; k += 6.5) g.box(x + a * 1.8, 2, z + k, 0.11, 3.8, 0.18, 0x94979c)
    g.box(x, 4, z, 7.2, 0.3, 31, 0xdedcce)
    for (const a of [-1, 1])
      for (let t = -12; t <= 12; t += 4) {
        g.box(x + 1.25 * a, 3.592, z + t, 0.24, 0.081, 3.57, 0x464642)
        g.box(x + 1.25 * a, 3.537, z + t, 0.158, 0.034, 3.46, 0xfff4df, 0, 1)
      }
    for (let t of [-6, 6]) {
      g.box(x, 0.87, z + t, 0.69, 0.13, 3.37, 0x727a7f)
      g.box(x, 1.21, z + t, 0.115, 0.57, 3.37, 0x5e686a)
      for (const s of [-1, 1]) g.box(x, 0.646, z + t + 1.04 * s, 0.28, 0.47, 0.17, 0x3a3c3d)
      barrier(x, z + t - 1.65, x, z + t + 1.65, 0.31)
    }
    g.box(x, 3.8, z, 7.3, 0.28, 31.15, 0xffc700)
    for (let a of [-1, 1]) {
      // The fascia has a solid back. Its outward lettering stays hidden from the island.
      g.box(x + a * 3.586, 3.69, z, 0.15, 0.679, 8.032, 0xf3bc16)
      label(
        'Metrobús    Obelisco ' + (z < 0 ? 'Norte' : 'Sur'),
        x + a * 3.683,
        3.69,
        z,
        8,
        0.65,
        (a * PI) / 2,
        '#ffcf02',
        '#211f16',
      )
    }
  }
  for (let [x, z] of [
    [-92, 7.45],
    [109, -9.5],
    [-153, -10.35],
  ]) {
    let g = batch('detail', x, z, 150)
    for (let i of [-1, 1]) g.box(x + i * 2.4, 1.65, z, 0.12, 3.3, 0.12, 0x282828)
    g.box(x, 3.32, z, 5.15, 0.16, 2, 0x33353a)
    g.box(x, 0.055, z, 4.6, 0.11, 1.61, 0x141412)
    for (let s of [-1, 1]) {
      g.box(x, 0.98, z + 0.84 * s, 4.86, 0.07, 0.082, 0x292929)
      for (let k = -2.25; k < 2.37; k += 0.252)
        g.box(x + k, 0.49, z + 0.84 * s, 0.026, 0.96, 0.029, 0x343438)
    }
    barrier(x - 2.4, z, x + 2.4, z, 0.8)
    for (let j = 1; j < 6; j++) g.box(x - 2.22 + j * 0.255, 0.12 - j * 0.019, z, 0.23, 0.04, 1.5, 0x7b7874)
    g.cyl(x - 2.35, 3.36, z, 0.042, 1.24, 0x35383f)
    label('B', x - 2.35, 4.32, z, 0.81, 0.81, -PI / 2, '#df1026', 'white', 1, 'bold')
    label('B', x - 2.35, 4.32, z, 0.81, 0.81, PI / 2, '#df1026', 'white', 1, 'bold')
    label('Subte   B   Carlos Pellegrini', x, 3, z + 1, 5, 0.62, 0, '#17171a')
    label('Subte   B   Carlos Pellegrini', x, 3, z - 1, 5, 0.62, PI, '#17171a')
  }
}
export function city(data) {
  map = coreMap(data)
  map.streets.push(...callesSur)
  map.areas.push(...jardinesSur)
  textures.sign = canvasTex(4096, 4096, (c) => {
    atlas = c
  })
  textures.shade = canvasTex(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    g.addColorStop(0, '#ffffffa0')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  for (const p of park.lawns) map.areas.push(['park', p, 'Plaza Lavalle'])
  map.walks = park.walks
  roads()
  pisoCorredor({batch,strip})
  buildings()
  ads()
  furniture()
  plazaLavalle()
  buildExtension({map,segments,batch,poly,strip,barrier,rect,trees,lights,label,shade,signal,crossing})
  decorarCorredor({map,segments,batch,poly,strip,barrier,rect,trees,lights,label,shade,signal,crossing,tree,lamp,closest})
  barrioLanus({map,segments,barrier,tree,lamp,shade,signal,label})
  indexBlocks()
}
