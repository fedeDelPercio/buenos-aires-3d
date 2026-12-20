import { loadPassengers, interior } from './salon.js'
import { configureService, serviceGap } from './viaje.js'
import { paint, tyre, halfWidth, eyeOffset } from './dimensiones.js'
import { body, rim, axle, stance, modelOf, mount, lengthOf } from './autos.js'
import { humanModel } from './personas.js'
import { vehicles, routes, walkers, overlap, local, bodyGap, walkersStep, waitCar } from './mobility.js'
export { vehicles, routes, walkers, models } from './mobility.js'
import {
  T,
  Batch,
  TAU,
  PI,
  mix,
  clamp,
  material,
  scene,
  canvasTex,
  textures,
  u,
  strip,
  camera,
  rect,
} from './engine.js'
import { visitors } from './places.js'
import { map, segments, sueloLibre } from './city.js'
import { emptyCar, extendStreet, vidaExtra } from './vidaExtra.js'
import { vidaLanus } from './lanusVida.js'
import { callesSur, seguirSur } from './corredorCalles.js'
import { bordeRivadavia } from './corredorPlano.js'
import { destruido, siniestros } from './desgaste.js'
const tire = 0x191a1d,
  glass = 0x101b25,
  metal = 0xaaaeb2
const buses = [
  ['9', 0x213e8d, 0xf0f1ef, 'RETIRO', 'POMPEYA'],
  ['10', 0x047369, 0xf1f0de, 'PALERMO', 'WILDE'],
  ['17', 0x00603c, 0xf8eccb, 'FACULTAD', 'WILDE'],
  ['39', 0x773727, 0xfff4de, 'CHACARITA', 'BARRACAS'],
  ['45', 0x127b46, 0xf8edde, 'RETIRO', 'R. DE ESCALADA'],
  ['59', 0x11613e, 0xffefcc, 'LA LUCILA', 'EST. LANÚS'],
  ['67', 0xc8212c, 0xf4f5ee, 'FLORIDA', 'CONSTITUCIÓN'],
  ['70', 0x188553, 0xf7efe5, 'RETIRO', 'V. ALSINA'],
  ['91', 0x15723d, 0xfefdfb, 'CONSTITUCIÓN', 'VILLEGAS'],
  ['98', 0xe6b923, 0xfffacd, 'ONCE', 'QUILMES'],
  ['100', 0xcc1817, 0xfbf9f3, 'RETIRO', 'EST. LANÚS'],
  ['129', 0x018a54, 0xc5cecb, 'RETIRO', 'LA PLATA'],
  ['33', 0x126347, 0xf2f0e5, 'RETIRO', 'EST. LANÚS', 'ALMIRANTE BROWN', 0xc53529],
  ['37', 0x357e36, 0xf2f0e5, 'PLAZA ITALIA', 'EST. LANÚS', 'ALENCO', 0x245c36],
  ['51', 0x164d94, 0xedf1f4, 'CONSTITUCIÓN', 'SAN VICENTE', 'SAN VICENTE', 0x2984ba],
  ['79', 0x1d4f95, 0xf1f1ed, 'CONSTITUCIÓN', 'LONGCHAMPS', 'SAN VICENTE', 0x79bade],
]
const routeRows = buses.length * 3
const busModel = (i) => (i < 12 ? 15 + i : 18 + i)
const busIndex = (id) => (id < 30 ? id - 15 : id - 18)
const busLine = (id) => buses[busIndex(id)][0]
const fleet = [],
  busFront = [],
  human = [],
  decal = [],
  carParts = [],
  pools = [],
  farHuman = [],
  rig = new T.Object3D()
let cabin, busGlass, obscured, blobs, rims, farRims, truckTyres, cleaningCloth
function pool(g, key = 'mobile', n = 120, layer = 1) {
  let o = new T.InstancedMesh(g.geo(), material(key), n)
  o.frustumCulled = false
  o.count = 0
  scene.add(o)
  o.layers.set(layer)
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  pools.push(o)
  if (key === 'person')
    for (const k of ['leftGrip', 'rightGrip'])
      o.geometry.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * 3), 3))
  if (key === 'person')
    o.geometry.setAttribute('gait', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4))
  return o
}
function emit(o, x, y, z, r, s = 1, sx = s, sz = s) {
  if (o.count >= o.instanceMatrix.count) return
  rig.position.set(x, y, z)
  rig.scale.set(sx, s, sz)
  rig.rotation.set(0, r, 0)
  rig.updateMatrix()
  o.setMatrixAt(o.count++, rig.matrix)
}
function bus(id) {
  const g = new Batch(),
    skin = new Batch()
  const [, base, trim, , , , livery] = buses[id]
  const stripe = livery ?? [
    0xc32422,
    trim,
    0xc0c9b4,
    0xe8dac8,
    0xc43f24,
    0x007044,
    0xad1b18,
    0x145736,
    0x1d995d,
    0xb52d26,
    trim,
    0xa5b1af,
  ][id]
  // A swept front cap, recessed destination box, dual windscreen and overhanging brow.
  const nose = (u, v) => {
    const t = u * 2 - 1,
      rounding = clamp((v - 0.89) * 9) ** 2
    return [
      1.254 * t * (1 - 0.035 * v - 0.041 * rounding),
      0.238 + 2.976 * v - 0.083 * rounding * t * t,
      5.94 - 0.202 * t ** 6 - 0.083 * t * t - 0.111 * rounding - 0.047 * v + 0.027 * Math.sin(PI * v),
    ]
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 18; j++) {
      const a = i / 24,
        b = (i + 1) / 24,
        c = j / 18,
        d = (j + 1) / 18
      skin.face(
        [nose(a, c), nose(b, c), nose(b, d), nose(a, d)],
        base,
        id === 10 ? 0 : 1,
        rect(a, c, b - a, d - c),
      )
    }
  busFront[id] = pool(skin, 'colectivo', 24)
  g.box(0, 0.331, -0.04, 2.41, 0.192, 11.43, 0x222328)

  g.box(0, 3.013, -0.11, 2.374, 0.248, 11.16, trim)
  g.box(0, 3.267, -1.82, 1.73, 0.228, 3.58, 0xc7c8c3)
  for (let i = 0; i < 9; i++) g.box(0, 3.372, -2.94 + i * 0.22, 1.25, 0.023, 0.082, 0x737576)
  const profile = [
    [1.249, 0.232, base],
    [1.249, 0.894, trim],
    [1.248, 1.403, 0x13171a],
    [1.24, 2.856, stripe],
    [1.218, 2.945, trim],
    [1.196, 3.083, trim],
    [1.125, 3.182, trim],
    [0.937, 3.213, trim],
    [0, 3.221, trim],
  ]
  for (const s of [-1, 1]) {
    for (let j = 1; j < profile.length; j++) {
      const at = (k, z) => [profile[k][0] * s, profile[k][1], z],
        front = (k) => nose(s === 1 ? 1 : 0, clamp((profile[k][1] - 0.238) / 2.935))
      if (j === 3) continue
      const col = profile[j - 1][2]
      if (s < 0 && j <= 2) continue
      g.face([at(j - 1, -5.716), at(j - 1, 5.39), at(j, 5.39), at(j, -5.716)], col, 7)
      g.face([at(j - 1, 5.39), front(j - 1), front(j), at(j, 5.39)], col, 7)
    }
    if (id === 9 || id === 4 || id === 0)
      g.box(1.255 * s, 0.986, 0, 0.012, 0.104, 11.35, id === 9 ? 0x168442 : stripe)
    if(livery) {
      // The operator colours are repeated on the rocker and below the side glass.
      // Split the driving side into sections to leave all real doors clear.
      const sections=s>0?[[-5.69,5.37]]:[[-4.23,-1.47],[-0.031,4.14]]
      for(const [first,last] of sections){
        const x=1.259*s,length=last-first,z=(first+last)/2
        g.box(x,0.96,z,0.018,0.084,length,stripe)
        if(id>=14){
          const ribbon=(y,Z)=>[x+s*0.002,y,first+Z*length]
          g.face([ribbon(0.59,0.15),ribbon(0.62,0.67),ribbon(0.95,1),ribbon(0.86,0.56)],stripe)
          g.face([ribbon(0.65,0.21),ribbon(0.69,0.68),ribbon(0.95,0.86),ribbon(0.89,0.48)],trim)
        }
      }
    }
    for (let j = 0; j < 8; j++) {
      const z = -4.966 + 1.404 * j,
        door = s < 0 && (j === 7 || j === 3 || j === 0),
        x = 1.253 * s
      if (s < 0 && !door) {
        g.box(-1.225, 0.561, z, 0.052, 0.661, 1.41, base)
        g.box(-1.225, 1.145, z, 0.052, 0.51, 1.41, trim)
      }
      g.box(x, 2.129, z - 0.702, 0.033, 1.407, 0.067, 0x141519)
      if (door) continue
      g.box(x, 2.129, z, 0.033, 1.407, 0.041, 0x141519)
      for (const k of [-1, 1]) {
        let Z = z + k * 0.341
        g.box(x + s * 0.032, 2.355, Z, 0.023, 0.048, 0.655, 0x161719)
        g.box(x + s * 0.032, 2.384, Z, 0.023, 0.011, 0.655, 0x939399)
        g.box(x + s * 0.032, 1.452, z, 0.019, 0.024, 1.369, 0x727679)
      }
    }
    for (let z of [-3.28, 3.243]) {
      for (let j = 0; j < 18; j++) {
        const e = (k, r, x) => [x * s, 0.51 + Math.sin((k * PI) / 18) * r, z + Math.cos((k * PI) / 18) * r]
        g.face([e(j, 0.578, 1.257), e(j + 1, 0.578, 1.257), [1.257 * s, 0.22, z]], 0x18171a)
        g.face(
          [e(j, 0.593, 1.264), e(j + 1, 0.593, 1.264), e(j + 1, 0.564, 1.264), e(j, 0.564, 1.264)],
          0x383737,
        )
      }
    }
    g.box(1.368 * s, 2.741, 5.54, 0.36, 0.041, 0.047, 0x161617)
    g.box(1.48 * s, 2.52, 5.55, 0.171, 0.493, 0.152, 0x15161b)
    g.box(1.48 * s, 2.5, 5.47, 0.143, 0.416, 0.018, 0x626969, 0, 3)
    g.box(1.014 * s, 0.767, -5.773, 0.287, 0.728, 0.085, 0x362426)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 12; i++) {
        const p = (k) => [
          1.014 * s + Math.cos((k * PI) / 6) * 0.099,
          0.54 + 0.222 * j + Math.sin((k * PI) / 6) * 0.094,
          -5.819,
        ]
        g.face([p(i), p(i + 1), [1.014 * s, 0.54 + j * 0.222, -5.83]], j === 1 ? 0xff9208 : 0xf62c1a, 2)
      }
    for (let j = 0; j < 4; j++) g.box(s * 1.259, 0.388, -5.43 + j * 3.14, 0.026, 0.044, 0.118, 0xff9c2c, 0, 2)
  }
  g.box(0, 1.701, -5.708, 2.437, 2.904, 0.074, trim)
  g.box(0, 0.624, -5.754, 2.44, 0.8, 0.027, base)
  g.box(0, 2.218, -5.759, 2.196, 1.182, 0.051, glass, 0, 3)
  for (let j = 0; j < 7; j++) g.box(0, 0.539 + j * 0.078, -5.788, 1.58, 0.035, 0.019, 0x212125)
  g.box(0, 0.344, -5.792, 0.429, 0.151, 0.021, 0x141418)
  for (const row of [id, id + buses.length]) {
    const d = new Batch(),
      uv = rect(0, 1 - (row + 1) / routeRows, 1, 1 / routeRows)
    if (id !== 10)
      for (let j = 0; j < 20; j++) {
        const pt = (i, t) => {
          let p = nose(0.023 + (0.954 * i) / 20, t)
          p[2] += 0.047
          return p
        }
        d.face(
          [pt(j, 0.775), pt(j + 1, 0.775), pt(j + 1, 0.95), pt(j, 0.95)],
          0xffffff,
          1,
          rect(j / 20, 1 - (row + 0.975) / routeRows, 0.05, 0.95 / routeRows),
        )
      }
    d.panel(0, 1.339, -5.797, 2.07, 0.402, PI, 0xffffff, 1, uv)
    for (const s of [-1, 1]) {
      d.panel(s * 1.296, 2.628, 3.5, 1.26, 0.266, (s * PI) / 2, 0xffffff, 1, uv)
      d.panel(
        s * 1.261,
        1.148,
        1.294,
        1.81,
        0.339,
        (s * PI) / 2,
        0xffffff,
        0,
        rect(0, 1 - (id + buses.length * 2 + 1) / routeRows, 1, 1 / routeRows),
      )
    }
    decal[row] = pool(d, 'route', 24)
  }
  return g
}
// Preserve vehicle IDs in existing rooms when reducing the number of trips.
let fleetSlot = 0
function route(p, lane, n, east = false, bus = false, slots = n, service = null) {
  const first = fleetSlot
  fleetSlot += slots
  const random = streetRandom(1936 + routes.length * 1009)
  let len = 0,
    path = []
  for (let i = 1; i < p.length; i++) {
    let [x, z] = p[i - 1],
      [X, Z] = p[i],
      L = Math.hypot(X - x, Z - z)
    if (L < 0.1) continue
    path.push({ x, z, dx: (X - x) / L, dz: (Z - z) / L, a: Math.atan2(X - x, Z - z), start: len })
    len += L
  }
  // With two-kilometre routes most samples now land on a straight. Index the
  // path once and only interpolate the tangent when actually crossing a bend.
  const lookup = []
  for (let t = 0, i = 0; t <= len; t += 16) {
    while (i + 1 < path.length && path[i + 1].start <= t) i++
    lookup.push(i)
  }
  function segment(t) {
    if (t <= 0) return path[0]
    if (t >= len) return path.at(-1)
    let i = lookup[Math.floor(t / 16)]
    while (i + 1 < path.length && path[i + 1].start <= t) i++
    return path[i]
  }
  function at(t) {
    const a = segment(t)
    const x = a.x + a.dx * (t - a.start), z = a.z + a.dz * (t - a.start)
    const b = segment(t - 3.1), c = segment(t + 3.1)
    if (b === c) return [x + lane * a.dz, z - lane * a.dx, a.a]
    const yaw = Math.atan2(
      c.x + c.dx * (t + 3.1 - c.start) - b.x - b.dx * (t - 3.1 - b.start),
      c.z + c.dz * (t + 3.1 - c.start) - b.z - b.dz * (t - 3.1 - b.start),
    )
    return [x + lane * Math.cos(yaw), z - lane * Math.sin(yaw), yaw]
  }
  let stops = []
  let cars = []
  for (let j = 0; j < n; j++) {
    let id = bus ? (service ? service.ids[j % service.ids.length] : 15 + ((j + (p[0][1] < 0 ? 6 : 0)) % 12)) : Math.floor(random() * 15),
      t = ((j + random() * 0.47) * len) / n
    if (!bus && id < 12 && j % 3 === 1) id = 27 + ((id + j) % 3)
    const [x, z, a] = at(t)
    // prepareCrossings staggers every initial queue, including Corrientes.
    // Never omit a random slot: peers need identical fleet and snapshot sizes.
    let o = {
      id,
      netId: first + j,
      finish: id >= 27 ? (Math.floor(j / 3) + routes.length) % 5 : 0,
      driver: 1 + ((j + id) % 15),
      occupied: true,
      t,
      speed: 7,
      south: service ? !!service.south : p[0][1] < 0,
      bus,
      trafficDebt: 0,
      x,
      z,
      a,
      east,
    }
    cars.push(o)
    vehicles.push(o)
  }
  const pad = Math.abs(lane) + 34
  const xs = p.map(q => q[0]), zs = p.map(q => q[1])
  routes.push({
    cars, len, at, stops, east, max: bus ? 10 : 10 + random() * 4,
    minX: Math.min(...xs) - pad, maxX: Math.max(...xs) + pad,
    minZ: Math.min(...zs) - pad, maxZ: Math.max(...zs) + pad,
  })
}
// Traffic IDs and starting positions must not depend on the graphics profile.
export const streetRandom = (seed) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

export function traffic() {
  textures.marcas = canvasTex(192, 7 * 96, (c) => {
    for (const [j, str] of ['FIAT', '♞', 'Ford', '', 'TOYOTA', 'TOYOTA', 'Jeep'].entries()) {
      c.fillStyle = '#10141a'
      c.fillRect(0, 0, 192, 96)
      c.strokeStyle = '#b8bfc8'
      c.lineWidth = 6
      c.fillStyle = '#f5f7f9'
      c.font = j === 2 ? 'italic bold 76px Georgia' : 'bold 70px Arial'
      c.textAlign = 'center'
      if (j === 2 || j === 4 || j === 5) {
        c.beginPath()
        c.ellipse(96, 48, 85, 41, 0, 0, TAU)
        c.stroke()
        if (j === 2) {
          c.fillStyle = '#133676'
          c.fill()
          c.fillStyle = 'white'
          c.fillText(str, 96, 70, 134)
        } else {
          c.beginPath()
          c.ellipse(96, 48, 18, 39, 0, 0, TAU)
          c.stroke()
          c.beginPath()
          c.ellipse(96, 28, 67, 19, 0, 0, TAU)
          c.stroke()
        }
      } else if (j === 1) {
        // Sample the lion emblem from the original front reference.
        const im = textures.bumper.image
        c.drawImage(
          im,
          im.width * 0.723,
          im.height * 0.63,
          im.width * 0.055,
          im.height * 0.108,
          15,
          0,
          162,
          96,
        )
      } else c.fillText(str, 96, 72, 163)
      c.translate(0, 96)
    }
  })
  textures.plates = canvasTex(256, 16 * 84, (c) => {
    c.textAlign = 'center'
    for (let i = 0; i < 16; i++) {
      c.fillStyle = '#18191b'
      c.fillRect(0, 0, 256, 84)
      c.fillStyle = '#e2e4e5'
      c.fillRect(5, 4, 246, 76)
      c.fillStyle = '#1a3b80'
      c.fillRect(5, 4, 246, 17)
      c.font = 'bold 10px Arial'
      c.fillStyle = '#fff'
      c.fillText('REPÚBLICA ARGENTINA', 128, 16)
      c.font = 'bold 51px Arial'
      c.fillStyle = '#171a20'
      const letter = (j) => String.fromCharCode(65 + (j % 26))
      c.fillText(
        'A' +
          letter(1 + (i % 7)) +
          ' ' +
          (104 + ((i * 139) % 891)) +
          ' ' +
          letter(i * 7 + 5) +
          letter(i * 5 + 2),
        128,
        69,
        215,
      )
      c.translate(0, 84)
    }
  })
  const band = 72
  textures.route = canvasTex(512, band * routeRows, (c) => {
    c.fillStyle = '#101216'
    c.fillRect(0, 0, 512, band * routeRows)
    ;[...buses, ...buses].forEach(([line, , , dest], i) => {
      c.fillStyle = '#ffbe3d'
      c.font = '900 64px Arial'
      c.fillText(line, 9, i * band + 58, 157)
      c.font = 'bold 32px Arial'
      c.fillText(i < buses.length ? dest : buses[i - buses.length][4], 178, i * band + 47, 320)
    })
    buses.forEach(([num, base, t, , , operator], i) => {
      const y = (2 * buses.length + i) * band
      c.fillStyle = '#' + t.toString(16).padStart(6, '0')
      c.fillRect(0, y, 512, band)
      c.fillStyle = '#' + base.toString(16).padStart(6, '0')
      c.font = '900 65px Arial'
      c.fillText(num, 24, y + 58, 155)
      c.font = 'italic 900 40px Arial'
      c.fillText(
        i === 10
          ? 'DOTA    4802'
          : operator || [
              'T. GUIDO',
              'LÍNEA 10',
              'LÍNEA 17',
              'STA. FE',
              'LÍNEA 45',
              'M.O. 45',
              'T. DEL TEJAR',
              'LÍNEA 70',
              'DOTA',
              'EXP. QUILMES',
              '',
              'M. BUENOS AIRES',
            ][i],
        220,
        y + 50,
        267,
      )
    })
  })
  let colors = [
    0xf2f1ec, 0x8a9297, 0x243048, 0xa3251d, 0xefefeb, 0xf2f2f0, 0x637382, 0x164d76, 0x505457, 0xf8f7f4,
    0x252631, 0xafa59b, 0x131314, 0x141414, 0x111216,
  ]
  colors[27] = colors[28] = colors[29] = 0xffffff
  colors.forEach((c, i) => {
    const parts = body(i, c)
    fleet[i] = pool(parts.g)
    carParts[i] = {
      trim: parts.trim.v.length
        ? pool(parts.trim, i >= 27 ? 'flota' : i < 12 && i % 3 === 2 ? 'focus' : 'bumper')
        : null,
      detail: pool(parts.detail),
      glass: pool(parts.glass, 'windows'),
      door: parts.door.map((g) => pool(g)),
      panes: parts.panes.map((g) => pool(g, 'windows')),
    }
  })
  rims = [0, 1, 2].map((i) => pool(rim(true, i), 'mobile', 512))
  farRims = pool(rim(false), 'mobile', 2048)
  truckTyres = pool(rim(true, 2), 'mobile', 112)
  buses.forEach((_, i) => (fleet[busModel(i)] = pool(bus(i))))
  const panes = new Batch(),
    dark = new Batch()
  for (let side of [-1, 1]) {
    panes.panel(side * 1.252, 2.129, -0.058, 11.218, 1.447, (side * PI) / 2, 0x192d3b, 3)
    dark.panel(side * 1.214, 2.129, -0.058, 11.218, 1.447, (side * PI) / 2, 0x18242b)
    if (side < 0)
      for (const z of [-4.966, -0.754, 4.862]) dark.box(-1.25, 1.51, z, 0.054, 2.604, 1.391, 0x191c21)
  }
  busGlass = pool(panes, 'windows', 32)
  obscured = pool(dark, 'mobile', 32)
  cabin = interior(pool, emit)
  for (let i = 0; i < 21; i++) {
    human.push(pool(humanModel(i), 'person', 120))
    farHuman.push(pool(humanModel(i, false), 'person', 120))
  }
  let b = new Batch()
  strip(b, -0.5, 0, 0.5, 0, 1, 0.022, 0xffffff)
  blobs = pool(b, 'shade', 750, 2)
  const rag = new Batch()
  const folds=[[-0.077,0.009,0.01],[-0.042,-0.01,0.03],[-0.005,0,0.002],[0.033,-0.013,0.031],[0.064,-0.008,0.009]]
  for(let n=1;n<folds.length;n++){
    const A=folds[n-1],B=folds[n], tail=([x,y,z])=>[x*1.22,y-0.19+Math.abs(x)*0.39,z+0.02]
    const color=[0xe9b341,0xc88a2e,0xffcd59,0xb67525][n-1]
    rag.face([A,B,tail(B),tail(A)],color)
    rag.face([tail(A),tail(B),B,A],color)
  }
  cleaningCloth=pool(rag,'mobile',12)
  populateTraffic()
}

export function populateTraffic() {
  fleetSlot = 0
  const random = streetRandom(1936)
  const axis = (name, idx, dir, side = 0) =>
    map.streets
      .filter(([n, p]) => n === name && (!side || p[0][0] * side > 0))
      .flatMap(([, p]) => p)
      .filter((p) => Math.abs(p[idx]) <= 720 && p[1] < bordeRivadavia(p[0])+6)
      .sort((a, b) => (a[idx] - b[idx]) * dir)
  const extended = (dir, column) => {
    const core = extendStreet(axis('Avenida 9 de Julio',1,1,-dir),false,column)
      .sort((a,b)=>a[1]-b[1]).filter(([x,z])=>z<=bordeRivadavia(x)+1)
    const path=[...core,...seguirSur('Avenida 9 de Julio',dir)]
    return dir<0?path.reverse():path
  }
  const avenue = extended(1,5)
  const north = extended(-1,6)
  for (let j = -2; j <= 2; j++) {
    route(avenue, 3.04 * j, 20, false, false, 33)
    route(north, 3.04 * j, 20, false, false, 33)
  }

  for (let j of [-1, 1])
    route(
      extendStreet([
        [-610, -3.7],
        [-569, -4.22],
        [-466, -6.35],
        [-194, -6.2],
        [-64, -3],
        [-46, -1.4],
        [-27, -8.6],
        [-17, -11.6],
        [-4, -12.8],
        [10, -12.6],
        [27, -9.8],
        [52, -2.3],
        [580, -2],
      ], true, 4),
      j * 1.54,
      24,
      true,
      false,
      38,
    )
  for (let name of ['Metrobús 9 de Julio (Norte)', 'Metrobús 9 de Julio (Sur)']) {
    const dir = name.includes('Norte') ? -1 : 1
    const paths = map.streets
      .filter(([n]) => n === name)
      .flatMap(([, p]) => p)
      .filter(([x,z])=>z<bordeRivadavia(x)+3)
      .sort((a, b) => a[1] - b[1])
    paths.push(...seguirSur(name,dir))
    if(dir<0)paths.reverse()
    route(paths, 0, 12, false, true, 18)
  }
  for (let [name, d, column] of [
    ['Libertad', -1, 3],
    ['Talcahuano', 1, 2],
    ['Uruguay', 1, 1],
    ['Esmeralda', -1, 9],
  ])
    route(extendStreet(axis(name, 1, d), false, column), 0, 20)
  for (let [name, d, row] of [
    ['Sarmiento', -1, 5],
    ['Viamonte', 1, 1],
    ['Tucumán', -1, 2],
    ['Bartolomé Mitre', 1, 7],
    ['Teniente General Juan Domingo Perón', -1, 6],
  ])
    route(extendStreet(axis(name, 0, d), true, row), 0, 21, true)
  for (let [x, z, a, chef] of visitors) {
    const id = chef ? 0 : 1 + Math.floor(random() * 15), scale = 0.94 + random() * 0.12
    walkers.push(chef
      ? { x, z, a, id, chef: true, handoff: 0, scale: 1, platform: 0.044 }
      : { x, z, a, id, scale })
  }
  function foot(x, z, X, Z, n) {
    let len = Math.hypot(x - X, z - Z)
    for (let i = 0; i < n; i++) {
      let offset = random() * 1.45 - 0.725
      walkers.push({
        p: [x + offset, z + offset, X + offset, Z + offset],
        x,
        z,
        len,
        t: random() * len * 2,
        v: 0.96 + random() * 0.69,
        id: 1 + Math.floor(random() * 15),
        scale: 0.88 + random() * 0.21,
      })
    }
  }
  for (let s of [-1, 1]) {
    for (let [a, b] of [
      [-548, -462],
      [-443, -331],
      [-312, -203],
      [-184, -73],
      [85, 185],
      [208, 314],
      [336, 447],
      [469, 535],
    ])
      foot(a, s > 0 ? 8.98 : -10.92, b, s > 0 ? 8.98 : -10.92, 9)
    for (let z of [-465, -330, -203, 216, 353, 473])
      foot((s < 0 ? -61.8 : 69) - 0.024 * z, z - 46, (s < 0 ? -61.8 : 69) - 0.024 * z, z + 44, 8)
  }
  foot(-15, -5.73, 21, -5.73, 8)
  foot(-18, -34, 21, -31, 10)
  foot(-15, 29, 19, 29, 11)
  foot(-12, 21, -7, 81, 9)
  foot(7, 19, 8, 83, 9)
  foot(-13, -46, 21, -45, 12)
  foot(-62, -114, -61, -23, 11)
  foot(69, -110, 68, -20, 9)
  foot(-62, 24, -65, 123, 12)
  for (const [x, z, X, Z] of [
    [-301, -158, -246, -157],
    [-260, -194, -278, -176],
    [-290, -131, -204, -129],
    [-204, -401, -202, -501],
    [-307, -155, -305, -245],
  ])
    foot(x, z, X, Z, 7)
  walkers.push(
    { id: 16, x: -412.05, z: 10.24, a: 2.09, scale: 1.01, voice: 'julio' },
    { id: 17, x: -4.16, z: 175.66, a: 2.34, platform: 0.389, scale: 1.02, voice: 'parada' },
  )
  for (const person of walkers) {
    person.home = [person.x, person.z, person.a]
    person.phase = random() * TAU
  }
  // Short footpaths at the garden viewpoint. Keep these deterministic and
  // independent of traffic RNG, including clients in the light graphics mode.
  for (const [x,z,X,Z,count] of [[-.65,-64.07,12.28,-63.1,4],[-9.15,-86.24,-9.45,-53.3,4],[12.77,-79.6,17.14,-63.5,3]]) {
    const len=Math.hypot(X-x,Z-z)
    for(let i=0;i<count;i++){
      const index=walkers.length
      const offset=((index*71)%13-6)*.077
      const along=(i+.49)*len/count
      walkers.push({p:[x+offset,z+offset,X+offset,Z+offset],x,z,len,t:i%2?2*len-along:along,
        v:1.01+(index*23%13)*.044,id:1+(index*17%15),scale:.91+(index*7%11)*.014,
        phase:(index*11%19)*.32,home:[x,z,0]})
    }
  }
  const outer = vidaExtra(streetRandom(9286))
  walkers.push(...outer.feet)
  const lanus = vidaLanus(segments, sueloLibre, streetRandom(7815))
  if (lanus) walkers.push(...lanus.feet)
  // Append after both districts so existing network ids remain stable.
  const vecino = { id: 18, x: -5.5, z: -43, a: 2.09, scale: 1.005, phase: 0, voice: 'agua' }
  vecino.home = [vecino.x, vecino.z, vecino.a]
  walkers.push(vecino)
  if(lanus)walkers.push(...lanus.trapitos)
  // Give the surveyed corridor its own sidewalk population. Keep it after
  // the existing special cast, so their identifiers are unchanged.
  const visited = new Set()
  for(const [name,path,type,,w] of callesSur) {
    if(!name||name==='Avenida 9 de Julio'||!['primary','secondary','tertiary'].includes(type))continue
    for(let i=1;i<path.length;i++) {
      const [x,z]=path[i-1], [X,Z]=path[i], len=Math.hypot(X-x,Z-z)
      if(z<565||len<33||z>2935)continue
      const cx=(x+X)/2,cz=(z+Z)/2, key=Math.round(cx/48)+512*Math.round(cz/48)
      if(visited.has(key))continue
      const ux=(X-x)/len,uz=(Z-z)/len
      for(const side of [-1,1]){
        const d=side*(w/2+1.25)
        const pt=t=>[x+ux*t-uz*d,z+uz*t+ux*d]
        const a=pt(8),b=pt(len-8)
        if([a,b,pt(len/2)].every(([x,z])=>sueloLibre(x,z,0.38)))foot(...a,...b,cz>2490?3:2)
      }
      visited.add(key)
    }
  }
  walkers.forEach((o, i) => {
    // Keep the two ranges used by authored street scenes out of pedestrian IDs.
    if(!o.chef) {
      const id=i<499?i+1:i+51
      o.civilId=id<1500?id:id+128
    }
  })
  for (const lane of outer.lanes) route(lane.points, -1.12, 6, lane.east)
  for(const [name,dir,count] of [['Lima',1,14],['Bernardo de Irigoyen',-1,16]]) {
    const points=seguirSur(name,dir)
    if(points.length>2)route(dir<0?points.reverse():points,0,count)
  }
  // These are physical vehicles waiting by the kerb. They never respawn on input.
  waitCar(28.38, 149, PI - 0.015, 0)
  for (let i = 0; i < 3; i++) waitCar(27.94 - 0.224 * i, 165 + i * 10.5, PI - 0.021, 27 + i)
  waitCar(-248, 1.72, PI / 2, 4)
  waitCar(-393, 1.48, PI / 2, 12)
  waitCar(-236, -135.1, -PI / 2 - 0.019, 8)
  waitCar(55.4, -72, PI + 0.27, 3)
  let index = 0
  for (const r of routes)
    if (r.cars[0].bus) {
      configureService(r)
      for (const o of r.cars) {
        loadPassengers(o, index++)
        Object.defineProperty(o, 'line', {
          get() {
            return busLine(this.id)
          },
        })
      }
    }
  prepareCrossings()
  // Stable across clients, even after boarding removes a car from its route.
  for (const o of vehicles) if (o.netId == null) o.netId = fleetSlot++
  vehicles.push(...outer.parked)
  if (!lanus) return
  // Append after Capital so its crossings and network slots stay unchanged.
  for (const points of lanus.lanes) {
    route(points, 0, 8)
    const lane = routes.at(-1)
    lane.blocks = []
    lane.max = 9.8
  }
  for (const {x, z, angle, id, bus} of lanus.parked) {
    const o = emptyCar(x, z, angle, id, id % 5, fleetSlot++)
    o.curb = [x, z, angle]
    if (bus) {
      Object.assign(o, { bus:true, occupied:true, line:busLine(id), south:false })
      loadPassengers(o, index++)
    }
    vehicles.push(o)
  }
  for(const points of lanus.addedLanes || []) {
    route(points,0,Math.max(6,Math.floor(points.length/16)))
    const lane=routes.at(-1)
    lane.blocks=[]
    lane.max=9.8
  }
  for(const {name,points,count} of lanus.eastLanes) {
    route(points,0,count,Math.abs(points[0][0]-points.at(-1)[0])>Math.abs(points[0][1]-points.at(-1)[1]))
    const lane=routes.at(-1)
    lane.name=name
    lane.blocks=[]
    lane.max=7.5
  }
  const service=lanus.service
  if(service) {
    route(service.points,0,service.ids.length,false,true,service.ids.length,service)
    const lane=routes.at(-1)
    lane.name='Dársenas de Lanús'
    lane.blocks=[]
    lane.max=4.6
    configureService(lane,service.stops)
    for(const [i,o] of lane.cars.entries()){
      o.t=(lane.stations[0]+i*lane.len/lane.cars.length)%lane.len
      ;[o.x,o.z,o.a]=lane.at(o.t)
      if(i===0)Object.assign(o,{hold:7,open:1,speed:0,lastStop:lane.stations[0]})
      Object.defineProperty(o,'line',{get(){return busLine(this.id)}})
      loadPassengers(o,index++)
    }
    lane.cars.sort((a,b)=>a.t-b.t)
  }
}

const returning = new Set()
const claimed = (o) => o.driven || o.busy || o.remote || o.reserved
// Empty getaway cars on either side of the garden entrance. The two net IDs
// survive a retry even if one client is still finishing a driving transition.
export function autosDelBrote(enabled) {
  returning.clear()
  for (const car of [
    emptyCar(2.85, -73.4, -0.42, 29, 2, 9700),
    emptyCar(16.7, -74, -0.04, 27, 1, 9701),
  ]) {
    const index = vehicles.findIndex((v) => v.netId === car.netId)
    const old = vehicles[index]
    if (old && claimed(old)) {
      if (!enabled) returning.add(old)
      continue
    }
    if (old) vehicles.splice(index, 1)
    if (enabled && !vehicles.some((v) => overlap(v, car) > 0)) vehicles.push(car)
  }
}
// Locate the actual line intersections in metres along each lane, including curved busways.
// Routes can approach the same junction at quite different distances from the Obelisco.
function prepareCrossings() {
  const locate = (lane, value) => {
    const axis = lane.east ? 0 : 1
    let lo = 0,
      hi = lane.len,
      forward = lane.at(hi)[axis] > lane.at(0)[axis]
    for (let i = 0; i < 19; i++) {
      const t = (lo + hi) * 0.5
      if (lane.at(t)[axis] < value === forward) lo = t
      else hi = t
    }
    return (hi + lo) * 0.5
  }
  for (const r of routes) r.blocks = []
  for (const e of routes.filter((r) => r.east))
    for (const n of routes.filter((r) => !r.east)) {
      let x = n.at(n.len * 0.5)[0],
        z,
        et,
        nt
      for (let k = 0; k < 4; k++) {
        et = locate(e, x)
        z = e.at(et)[1]
        nt = locate(n, z)
        x = n.at(nt)[0]
      }
      if (Math.min(et, nt, e.len - et, n.len - nt) < 8) continue
      for (const [r, t, other, cross] of [
        [e, et, n, nt],
        [n, nt, e, et],
      ]) {
        const half = r.cars[0].bus ? 6 : 2.32,
          otherHalf = other.cars[0].bus ? 6 : 2.32
        const wide = r.east && Math.abs(x) < 93
        const inLane = t - half - 4.15
        const out = t + half + 3.35
        let block = r.blocks.find((g) => (wide && g.wide) || (g.stop < out && inLane < g.end))
        if (!block) r.blocks.push((block = { stop: inLane, end: out, wide, cross: [] }))
        block.stop = Math.min(block.stop, inLane)
        block.end = Math.max(block.end, out)
        block.cross.push({ lane: other, start: cross - otherHalf - 2.86, end: cross + otherHalf + 2.93 })
      }
    }
  for (const r of routes) {
    r.blocks.sort((a, b) => a.stop - b.stop)
    r.stops = r.blocks.map((b) => b.stop)
    // Corrientes curves across all avenues. A car already committed on the far
    // side owns the remaining intersections until its rear clears each one.
    if (!r.east)
      for (const block of r.blocks)
        for (const arm of block.cross) {
          const entry = arm.lane.blocks.find((b) => b.stop <= arm.start && b.end >= arm.end)
          if (entry) arm.start = entry.stop + 0.00001
        }
  }
  // Stagger the initial queues outside the crossing envelope.
  for (const r of routes) {
    let last = r.len - 1
    for (let i = r.cars.length - 1; i >= 0; i--) {
      let car = r.cars[i],
        t = Math.min(car.t, last)
      if (r.east) for (const b of r.blocks) if (t > b.stop && t < b.end) t = b.stop
      if (t < 0) t = r.len + t
      car.t = t
      ;[car.x, car.z, car.a] = r.at(t)
      last = t - (car.bus ? 15 : 6.8)
    }
  }
}
// A green signal only releases a lane when the previous phase has cleared and the queue beyond
// the box leaves enough room. Once committed, finish the crossing even through a phase change.
function boxLimit(r, o, next, green, gap) {
  for (const block of r.blocks) {
    let d = block.stop - o.t
    if (d < -0.00001) continue
    if (d > 32 || d > gap) break
    if (!green) return Math.min(gap, d)
    if (next !== o && next.t > o.t && next.t < block.end + (o.bus ? 15 : 7) && next.speed < 2.2)
      return Math.min(gap, d)
    for (const arm of block.cross) {
      for (const b of arm.lane.cars) {
        if (b.t > arm.start && b.t < arm.end) return Math.min(gap, d)
      }
    }
    break
  }
  return gap
}

export const crossingPeople = new Set()
const bins = new Map()
const activeBins = []
let binCount = 0
const bin = (x, z) => Math.floor(x / 15) * 500 + Math.floor(z / 15)
function put(o) {
  const key = bin(o.x, o.z)
  let cell = bins.get(key)
  if (cell) cell.push(o)
  else {
    cell = activeBins[binCount] || (activeBins[binCount] = [])
    binCount++
    cell[0] = o
    cell.length = 1
    bins.set(key, cell)
  }
}
function clearRoute(next, o, player) {
  const base = bin(next.x, next.z)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      let list = bins.get(base + i * 500 + j)
      if (!list) continue
      for (const b of list) {
        if (b === o || b.proxy === o || Math.abs(b.x - next.x) > 12.5 || Math.abs(b.z - next.z) > 12.5)
          continue
        const d = overlap(next, b)
        if (d > 0 && d >= overlap(o, b) - 0.00001) return false
        if (b.busy && bodyGap(next, b.x, b.z) < 2.84 && bodyGap(next, b.x, b.z) < bodyGap(o, b.x, b.z))
          return false
      }
    }
  if (
    !player.transit &&
    !player.drive &&
    !player.ride &&
    Math.abs(next.x - player.x) < 8 &&
    Math.abs(next.z - player.z) < 8
  ) {
    let d = bodyGap(next, player.x, player.z)
    if (d < 0.56 && d < bodyGap(o, player.x, player.z)) return false
  }
  return true
}

// Project stationary vehicles onto neighbouring paths only when the obstruction changes.
// Use the same offset for the whole lane, including the tails of long buses.
let detourKey = ''
function planDiversions(parked, player, dt) {
  const obstacles = parked.filter((v) => !v.busy && v.occupied === false)
  if (player.drive && Math.abs(player.speed) < 0.06) {
    player.rested = (player.rested || 0) + dt
    if (player.rested > 2.2) obstacles.push(player.car)
  } else player.rested = 0
  const key = obstacles.map((b) => [b.x, b.z, b.a].join()).join('|')
  if (key === detourKey) return
  detourKey = key
  for (const r of routes) {
    r.bends = []
    const bus = r.cars[0]?.bus
    for (const b of obstacles) {
      if (b.x < r.minX || b.x > r.maxX || b.z < r.minZ || b.z > r.maxZ) continue
      let lo = 0,
        hi = r.len,
        axis = r.east ? 0 : 1,
        up = r.at(hi)[axis] > r.at(0)[axis]
      for (let j = 0; j < 16; j++) {
        const t = (lo + hi) / 2
        if (r.at(t)[axis] < (r.east ? b.x : b.z) === up) lo = t
        else hi = t
      }
      let t = (lo + hi) / 2,
        [x, z, a] = r.at(t)
      const [lat, long] = local({ x, z, a }, b.x, b.z)
      const bound =
        Math.abs(Math.cos(a - b.a)) * halfWidth(b) +
        Math.abs(Math.sin(a - b.a)) * lengthOf(b) +
        (bus ? 1.32 : 0.95) +
        0.42
      if (Math.abs(lat) >= bound || Math.abs(long) > 9) continue
      let side = lat > 0 ? -1 : 1
      if (bus && Math.abs(lat) < 1.95) side = 1
      const offset = lat + side * bound
      r.bends.push({ b, offset, t: t + long, bus })
    }
  }
}
function diverted(r, t) {
  let shift = 0,
    angle = 0
  if (r.bends)
    for (const d of r.bends) {
      const radius = d.bus ? 11.4 : 6.5,
        span = d.bus ? 17 : 12
      const delta = t - d.t,
        u = clamp((Math.abs(delta) - radius) / span)
      if (u >= 1) continue
      const offset = d.offset * (1 - u * u * (3 - 2 * u))
      if (Math.abs(offset) > Math.abs(shift)) {
        shift = offset
        angle = Math.atan((-Math.sign(delta) * d.offset * 6 * u * (1 - u)) / span)
      }
    }
  return [shift, angle]
}

// Keep the same object in vehicles and in the shared fleet snapshot. Removing
// it only from its moving queue lets its neighbours steer around the wreck.
const disabledFleet = new WeakMap()
const routeObstacles = []
const occupiedRoofs = new Set()
function disableTraffic(o) {
  o.speed = o.open = o.trafficDebt = 0
  if (o.parked || claimed(o)) return
  const lane = routes.find(r => r.cars.includes(o))
  if (!lane) return
  lane.cars.splice(lane.cars.indexOf(o), 1)
  disabledFleet.set(o, {lane, x:o.x, z:o.z, occupied:o.occupied})
  o.parked = true
  o.occupied = false
}
function restoreTraffic(o) {
  const old = disabledFleet.get(o)
  if (!old || claimed(o)) return
  disabledFleet.delete(o)
  // A player may have moved the disabled vehicle off its original route.
  // Leave that one parked rather than snapping it back into moving traffic.
  if (o.x !== old.x || o.z !== old.z || o.shift ||
      vehicles.some(other => other !== o && overlap(o, other) > -.15)) return
  o.parked = false
  o.occupied = old.occupied
  old.lane.cars.push(o)
  old.lane.cars.sort((a,b) => a.t - b.t)
}

let trafficTick = 0
export function moveTraffic(dt, cycle, player) {
  // Keep all seats and peers at full precision, even if they are on the
  // other map. Stagger background updates instead of freezing a whole area.
  const peers = player.mapFriends || player.friends
  occupiedRoofs.clear()
  if (peers) for (const q of peers) if(q.roofId>=0) occupiedRoofs.add(q.roofId)
  function observed(o, reach) {
    if (Math.abs(o.x - player.x) < reach && Math.abs(o.z - player.z) < reach) return true
    if (peers) for (let i = 0; i < peers.length; i++) {
      const p = peers[i]
      if (Math.abs(o.x - p.x) < reach && Math.abs(o.z - p.z) < reach) return true
    }
    return false
  }
  const tick = ++trafficTick, elapsed = dt
  // A mission can end before parkCurrent or the last passenger has left.
  for (const car of returning) {
    if (claimed(car)) continue
    const i = vehicles.indexOf(car)
    if (i >= 0) vehicles.splice(i, 1)
    returning.delete(car)
  }
  let ambulance
  const parked = []
  const temporary=[]
  for(const w of walkers)if(w.alarmed&&!w.absent&&!crossingPeople.has(w)){
    crossingPeople.add(w)
    temporary.push(w)
  }
  bins.clear()
  binCount = 0
  const damage = siniestros() > 0
  for (const o of vehicles) {
    put(o)
    if (o.destruido || (damage && destruido(o))) {
      disableTraffic(o)
      if (!o.driven) parked.push(o)
      continue
    }
    if (o.parked) restoreTraffic(o)
    if (o.special === 'same') ambulance = o
    // An untouched kerb space is already clear of its lane. Keep the car
    // in the collision grid but out of the citywide diversion search.
    if (o.parked && !o.driven &&
        (!o.curb || o.busy || o.x !== o.curb[0] || o.z !== o.curb[1] || o.a !== o.curb[2]))
      parked.push(o)
    if (o.bus) {
      const rider = player.transit
      const open =
        Math.abs(o.speed) < 0.12 &&
        (o.hold > 1.1 ||
          (o.parked && !o.driven) ||
          (rider?.o === o && rider.stop != null) ||
          (!rider && !player.drive && bodyGap(o, player.x, player.z) < 1.71))
      o.open = clamp((o.open || 0) + dt * (open ? 2.3 : -3.5))
    }
  }
  planDiversions(parked, player, dt)
  for (let r of routes) {
    let { cars, len, at, stops, east, max } = r
    routeObstacles.length = 0
    for (const b of parked) {
      if (b.x >= r.minX && b.x <= r.maxX && b.z >= r.minZ && b.z <= r.maxZ) routeObstacles.push(b)
    }
    const green = (cycle + (east ? 12 : 0)) % 24 < 9.6
    for (let j = 0; j < cars.length; j++) {
      const o = cars[j]
      if (player.roof === o || (occupiedRoofs.size && occupiedRoofs.has(o.netId)) || o.destruido || (damage && destruido(o))) {
        o.speed = 0
        o.trafficDebt = 0
        continue
      }
      const dt = elapsed + (o.trafficDebt || 0)
      if (((tick + o.netId) & 3) && dt < .077 && !o.special && !o.bus && !observed(o, 240)) {
        o.trafficDebt = dt
        continue
      }
      o.trafficDebt = 0
      const next = cars[(j + 1) % cars.length]
      let gap = cars.length === 1 ? len : ((next.t - o.t + len) % len) - (o.bus ? 14.5 : 6.55)
      gap = boxLimit(r, o, next, green || o.priority, gap)
      if (o.special === 'same' || next.special === 'same')
        gap = Math.min(gap, ((next.t - o.t + len) % len) - lengthOf(o) - lengthOf(next) - 1.23)
      for (const w of crossingPeople) {
        if(w.absent)continue
        if (Math.abs(o.x - w.x) > 23 || Math.abs(o.z - w.z) > 23) continue
        const [side, front] = local(o, w.x, w.z)
        if (front > 0 && Math.abs(side) < halfWidth(o) + 0.59) gap = Math.min(gap, front - lengthOf(o) - 0.99)
      }
      if (o.bus) gap = serviceGap(o, r, dt, gap, player.transit?.o === o ? player.transit : null)
      const bends = r.bends?.length > 0
      function avoid(b, foot) {
        if (Math.abs(b.x - o.x) > 31 || Math.abs(b.z - o.z) > 31) return
        if (bends && !foot && r.bends.some((d) => d.b === b || (b === player && player.car === d.b))) return
        const [u, z] = local(o, b.x, b.z),
          side = Math.abs(u),
          L = lengthOf(o)
        if (foot) {
          // Yield to the player in front and stay stopped while they approach either door.
          if (o.bus && u < -1.2 && side < 3.58 && z > 2.85 && z < 7.97) gap = 0
          if (z > 0 && side < (o.bus ? 2.35 : 2.05)) gap = Math.min(gap, z - L - 1.03)
          if (Math.abs(z) < L + 1.8 && side < 2.86 && !o.bus) gap = 0
        } else {
          let a = Math.abs(Math.sin(o.a - b.a)),
            c = Math.abs(Math.cos(o.a - b.a))
          if (z > 0 && side < halfWidth(o) + a * lengthOf(b) + c * halfWidth(b) + 0.21)
            gap = Math.min(gap, z - L - lengthOf(b) * c - a - 0.82)
        }
      }
      if (!player.transit && !player.ride && !player.change) avoid(player, !player.drive)
      for (const b of routeObstacles) avoid(b, false)
      let yieldBy=0
      if(ambulance && o!==ambulance && Math.abs(ambulance.x-o.x)<45 && Math.abs(ambulance.z-o.z)<45){
        const [offset,ahead]=local(ambulance,o.x,o.z)
        const alignment=Math.cos(o.a-ambulance.a)
        if(!bends && !o.bus && alignment>.96 && Math.abs(offset)>2.3 && Math.abs(offset)<4.17){
          // Cars on the neighbouring lane make room and ease back in.
          yieldBy=Math.sign(offset)*.54*clamp((ahead+9)/9)*clamp((39-ahead)/16)
        }else if(Math.abs(alignment)<.4 && ahead>0 && ahead<Math.max(9,3.1*ambulance.speed)){
          const [side,front]=local(o,ambulance.x,ambulance.z)
          if(front>lengthOf(o)+3 && Math.abs(side)<34)gap=Math.min(gap,front-lengthOf(o)-2.8)
        }
      }
      let target = clamp(Math.min(gap * 1.72, Math.sqrt(12 * Math.max(0, gap))), 0, o.priority?Math.max(max,15):max)
      // Timing correction only affects cruise speed. Always honour the local stopping distance.
      if(o.pace&&o.pace!==1)target=Math.min(target*o.pace,Math.sqrt(12*Math.max(0,gap)))
      o.speed = clamp(target, o.speed - dt * 10, o.speed + dt * 3.2)
      const delta = Math.max(0, Math.min(gap, o.speed * dt))
      if (delta < 0.0001) {
        o.speed = 0
        continue
      }
      let t = (o.t + delta) % len
      let [x, z, a] = at(t)
      if (bends || o.shift || yieldBy) {
        const [base, curve] = diverted(r, t)
        const target=base+yieldBy
        const step = dt * 1.46
        const lateral = clamp(target, (o.shift || 0) - step, (o.shift || 0) + step)
        if (Math.abs(lateral - target) > 0.48 && Math.abs(target) > 0.85) {
          // An obstruction appeared after we entered the box. Make space
          // gradually at walking speed and keep testing both swept footprints.
          t = o.t
          ;[x, z, a] = at(t)
        }
        x += Math.cos(a) * lateral
        z -= Math.sin(a) * lateral
        a += curve + (bends ? 0 : clamp((lateral - (o.shift || 0)) / Math.max(delta, .001), -.068, .068))
        o.pendingShift = lateral
      }
      if (!clearRoute({ x, z, a, id: o.id, bus: o.bus, special: o.special }, o, player)) {
        o.speed = 0
        continue
      }
      if (bin(x, z) !== bin(o.x, o.z)) put({ x, z, a, id: o.id, bus: o.bus, proxy: o })
      o.steer = clamp((Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a)) * 2.55) / delta, -0.48, 0.48)
      o.shift = o.pendingShift || 0
      o.t = t
      o.x = x
      o.z = z
      o.a = a
      o.spin = ((o.spin || 0) + delta / (o.bus ? 0.49 : tyre(o.id))) % TAU
    }
  }
  for(const w of temporary)crossingPeople.delete(w)
  walkersStep(dt, bins, bin, player, observed, tick)
}
function pose(o, m, dist) {
  const n = m.count
  if (n < m.instanceMatrix.count) {
    const attr = m.geometry.attributes
    if (o.left && !o.alarmed) attr.leftGrip.setXYZ(n, ...o.left)
    else attr.leftGrip.setXYZ(n, 0, 0, 0)
    if (o.right && !o.alarmed) attr.rightGrip.setXYZ(n, ...o.right)
    else attr.rightGrip.setXYZ(n, 0, 0, 0)
  }
  emit(m, o.x, 0.049 + (o.platform || 0), o.z, o.a, o.scale)
  if (n !== m.count) {
    const struggle = o.grab?.phase || (o.fall < 0.5 && o.down?.struggle)
    const gait = struggle ? -struggle : (o.walk || 0) + (o.run || 0)
    m.geometry.attributes.gait.setXYZW(n, o.phase || 0, gait, o.fall || 0, o.seat || -(o.talk || 0))
  }
  if (!o.seat && !o.noBlob) {
    const k = o.fall || 0
    emit(
      blobs,
      o.x + (o.dx || 0) * 0.79 * k,
      0.05,
      o.z + (o.dz || 0) * 0.79 * k,
      o.a,
      1,
      1.02,
      0.89 + 1.58 * k,
    )
  }
}
const paintColor = new T.Color()
const cameraHeading = new T.Vector3()
const noRider = () => {}
const visibleWrecks = []
function painted(m, o) {
  if (o.id < 27 || o.bus || m.count >= m.instanceMatrix.count) return
  const color = paint(o.id, o.finish)
  paintColor.setRGB((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255)
  m.setColorAt(m.count, paintColor)
}
function roll(m, x, y, z, a, s, spin, size = 1) {
  if (m.count >= m.instanceMatrix.count) return
  rig.position.set(x, y, z)
  if (m === truckTyres) rig.scale.set(1.4 * s, 1.53, 1.53)
  else rig.scale.set(s, size, size)
  rig.rotation.set(spin || 0, a, 0, 'YXZ')
  rig.updateMatrix()
  m.setMatrixAt(m.count++, rig.matrix)
}
// Pools reserve space for peak traffic. Only the populated prefix changes.
// A mirror or a culled pass can skip an upload, so replace stale ranges.
function uploadActive(attr, count) {
  attr.clearUpdateRanges()
  attr.addUpdateRange(0, count * attr.itemSize)
  attr.needsUpdate = true
}
export function drawTraffic(player, first) {
  for (let m of pools) m.count = 0
  const pos = camera.position
  const heading = camera.getWorldDirection(cameraHeading)
  const fov = Math.cos(Math.atan(Math.tan((camera.fov * PI) / 360) * camera.aspect) + 0.17)
  const driver = first && player.bus
  const throughWindshield = (o,d,r) =>
    heading.x * (o.x - pos.x) + heading.z * (o.z - pos.z) - heading.y * (pos.y - 1.2) + r > d * fov
  const inView = (o, d, r) => {
    if (throughWindshield(o,d,r)) return true
    if ((!first && !player.shared?.car) || d >= 105) return false
    const dx = o.x-pos.x, dz = o.z-pos.z
    const rear = -dx*Math.sin(player.a) - dz*Math.cos(player.a)
    if (!driver) return rear > d*.48 - r
    // The tall 100 x 240 mirrors see two narrow strips outside the bus.
    // Riders sitting behind the driver are visible when turning around.
    const side = Math.abs(dx*Math.cos(player.a)-dz*Math.sin(player.a)+.654)
    return rear > -r && side < 1.91 + r + Math.max(0,rear)*.38
  }
  const person = (o) => {
    if (o.absent||o.invisible) return
    const dx = o.x - pos.x, dz = o.z - pos.z, d2 = dx * dx + dz * dz
    if (d2 >= 95 * 95) return
    const dist = Math.sqrt(d2)
    const direct = throughWindshield(o, dist, o.seat ? 1.12 : 2)
    if (!direct && (o.inCabin || !inView(o,dist,2))) return
    if(o.trapito&&o.fallTime==null&&!o.down&&!o.flee&&!o.alarmed){
      const wave=Math.sin(u.time.value*5.9+o.phase)
      const raise=clamp(Math.sin(u.time.value*0.9+o.phase)*3.6-1.25)
      const right=o.right??=[0,0,0]
      right[0]=-0.301-raise*(0.075+wave*0.044)
      right[1]=0.995+0.432*raise
      right[2]=0.143+raise*(0.158+wave*0.036)
      const [x,z]=mount(o,right[0]-0.025,right[2]+0.022)
      if(dist<32)emit(cleaningCloth,x,0.049+right[1],z,o.a+wave*raise*0.31)
    }else if(o.trapito)o.right=null
    pose(o, (dist < 16 && direct ? human : farHuman)[o.id], dist)
  }
  const shared = player.shared?.car
  const inside = player.transit?.o || (player.bus && first ? player.car : shared?.bus ? shared : null)
  visibleWrecks.length = 0
  cabin.wheel(inside)
  cabin.gauges(inside, u.rain.value, u.time.value)
  for (let o of vehicles) {
    if (o === inside) {
      const wreck = o.destruido || destruido(o)
      if (wreck) visibleWrecks.push(o)
      cabin.draw(o, true, wreck ? noRider : person, 0, player)
      continue
    }
    if (o === shared) {
      if (o.destruido || destruido(o)) {
        visibleWrecks.push(o)
        continue
      }
      // The interior view replaces the exterior shell, but keep the driver's body.
      const [x,z] = mount(o,.38,.09)
      person({ x,z,id:o.driver,a:o.a,seat:1,platform:eyeOffset(o.id),scale:.98,
        left:[.073,1.295,.332],right:[-.212,1.295,.332] })
      continue
    }
    if (o.driven && first) {
      if (o.destruido || destruido(o)) visibleWrecks.push(o)
      continue
    }
    const dx = o.x - pos.x, dz = o.z - pos.z, d2 = dx * dx + dz * dz
    if (d2 > 211 * 211) continue
    const dist = Math.sqrt(d2)
    if (!inView(o, dist, o.bus ? 9 : 4)) continue
    const wreck = o.destruido || destruido(o)
    if (wreck) visibleWrecks.push(o)
    const mirrorOnly = (first || shared) && !throughWindshield(o,dist,o.bus ? 9 : 4)
    const draw = (m) => emit(m, o.x, 0.048, o.z, o.a)
    if (o.special) {
      const van = o.special === 'same'
      if (!wreck && dist < 30) {
        const [x,z] = mount(o, van ? .457 : .351, van ? 1.071 : .037)
        person({ x,z, id: van ? 14 : 6, a:o.a, seat:1, platform:van ? .608 : -.027, scale:van ? 1.012 : .923 })
      }
      emit(blobs, o.x, 0.05, o.z, o.a, 1, van ? 3.4 : 2.6, van ? 7.4 : 4.9)
      continue
    }
    painted(fleet[o.id], o)
    draw(fleet[o.id])
    if (o.bus) {
      if (dist < 40 && !mirrorOnly) cabin.draw(o, false, wreck ? noRider : person, dist, player)
      else draw(obscured)
      draw(busGlass)
      const line=busIndex(o.id)
      draw(busFront[line])
      draw(decal[line + (o.south ? buses.length : 0)])
      for (let side of [-1, 1])
        for (let q of [-3.28, 3.243]) {
          const [x, z] = mount(o, 1.273 * side, q)
          roll(truckTyres, x, 0.544, z, o.a + (q > 0 ? o.steer || 0 : 0), side, o.spin)
        }
    } else {
      const parts = carParts[o.id]
      if (parts.trim) {
        painted(parts.trim, o)
        draw(parts.trim)
      }
      if (dist < 32 && !mirrorOnly) draw(parts.detail)
      draw(parts.glass)
      for (let s of [-1, 1]) {
        const side = s > 0 ? 1 : 0
        const open = o.door * s > 0 ? -o.door * 1.14 : 0
        const [x, z] = mount(o, 0.85 * s, 0.9)
        const [X, Z] = mount({ x, z, a: o.a + open }, -0.85 * s, -0.9)
        painted(parts.door[side], o)
        for (let m of [parts.door[side], parts.panes[side]]) emit(m, X, 0.048, Z, o.a + open)
        for (let f of [true, false]) {
          const [x, z] = mount(o, stance(o.id) * s, axle(o, f))
          roll(
            dist < 23 && !mirrorOnly ? rims[modelOf(o.id) % 3] : farRims,
            x,
            0.048 + tyre(o.id),
            z,
            o.a + (f ? o.steer || 0 : 0),
            s,
            o.spin,
            tyre(o.id) / 0.319,
          )
        }
      }
      // During a door animation the exchange owns both visible bodies.
      if (!wreck && !o.busy && (o.driven || (dist < 21 && !o.noDriver && o.occupied !== false))) {
        let [x, z] = mount(o, 0.38, 0.09)
        person({
          x,
          z,
          id: o.driven ? 8 : o.driver,
          a: o.a,
          seat: 1,
          platform: eyeOffset(o.id),
          scale: 0.98,
        })
      }
    }
    emit(
      blobs,
      o.x,
      0.05 + (o.platform || 0),
      o.z,
      o.a,
      1,
      o.bus ? 4.6 : 3.1,
      o.bus ? 16 : lengthOf(o) * 2.73,
    )
  }
  for (let o of walkers) person(o)
  // Shared seats and taxi customers are drawn separately from the vehicle.
  function guest(o) {
    if (o.seat && visibleWrecks.some(v =>
      Math.abs(v.x - o.x) < 7 && Math.abs(v.z - o.z) < 7 && bodyGap(v, o.x, o.z) < .05)) return
    person(o)
  }
  if (player.guests) for (const o of player.guests) guest(o)
  // A taxi customer is not a street obstacle while entering or seated.
  if (player.taxiRider) guest(player.taxiRider)
  if (player.change) {
    const {driver,avatar,exit,duration,t}=player.change
    if(driver)person(driver)
    // The camera comes to rest at eye level. Do not look through our own head.
    if(avatar&&(!exit||duration-t>.267))person(avatar)
  }
  for (let m of pools) {
    m.visible = !!m.count
    if (!m.visible) continue
    uploadActive(m.instanceMatrix, m.count)
    if (m.instanceColor) uploadActive(m.instanceColor, m.count)
    if (m.geometry.attributes.gait)
      for (const k of ['gait', 'leftGrip', 'rightGrip']) uploadActive(m.geometry.attributes[k], m.count)
  }
}
