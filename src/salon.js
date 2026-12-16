import { Batch, T, scene, camera, PI, TAU, canvasTex, textures, rect } from './engine.js'
import { busFloor, doors } from './viaje.js'
import { mount } from './autos.js'

const yellow = 0xf7bb13,
  black = 0x1b2027,
  wall = 0xe3e3de,
  metal = 0x787f82
const seats = []
for (const z of [2.76, 1.85, 0.96, 0.07, -0.82, -1.71, -2.63, -3.53, -4.43, -5.27]) {
  const floor = z < -2 ? 0.751 : 0.415
  const both = z < -1.8
  const raised = Math.abs(Math.abs(z) - 3.25) < 0.75
  for (const s of [-1, 1]) {
    if (s < 0 && ((z < 0.2 && z > -1.8) || z < -4)) continue
    const height = floor + (raised ? (z > 0 ? 0.26 : 0.08) : 0)
    seats.push({ x: s * (both ? 0.925 : 0.813), z, y: height })
    if (both) seats.push({ x: s * 0.493, z, y: height })
  }
}
export function loadPassengers(o, j) {
  const count = 4 + ((j * 7 + 5) % 16)
  const order = seats.map((_, n) => n)
  let seed = 17 + j * 123
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  o.people = []
  for (let i = 0; i < count; i++) {
    const seat = seats[order.splice(Math.floor(random() * order.length), 1)[0]]
    // Exhaust distinct passenger models first. In a full bus, reuse them only at a distance.
    const first = 1 + Math.floor(random() * 15)
    let id = first,
      best = -1
    for (let k = 0; k < 15; k++) {
      const candidate = 1 + ((first - 1 + k) % 15)
      const used = o.people.filter((person) => person.id === candidate)
      const distance = used.length ? Math.min(...used.map((person) => Math.abs(seat.z - person.z))) : 20
      const score = distance - (o.driver === candidate ? 3 : 0)
      if (score > best) {
        best = score
        id = candidate
      }
      if (score === 20) break
    }
    o.people.push({
      ...seat,
      id,
      scale: 0.9 + random() * 0.107,
      yaw: (random() - 0.5) * 0.26,
    })
  }
}
function atlas() {
  textures.salon = canvasTex(1024, 1024, (c) => {
    const label = (row, words, bg, fg, size = 74) => {
      const y = row * 128
      c.fillStyle = bg
      c.fillRect(0, y, 1024, 128)
      c.fillStyle = fg
      c.font = 'bold ' + size + 'px Arial'
      c.textAlign = 'center'
      c.fillText(words, 512, y + 64 + size * 0.35, 965)
    }
    label(0, 'SALIDA DE EMERGENCIA', '#24805a', 'white', 67)
    label(1, 'ASIENTOS RESERVADOS', '#174c88', 'white', 69)
    label(2, 'PARADA SOLICITADA', '#281918', '#ff563a', 73)
    label(3, '•   METROBÚS   9 DE JULIO   •', '#11181c', '#ffb631', 70)
    label(4, 'DESCENSO   ↓', '#f4db4b', '#1a1d23', 84)
    label(5, 'NO FUMAR     •     Prohibido viajar en el estribo', '#e6e3d8', '#292e39', 61)
    c.fillStyle = '#0787be'
    c.fillRect(0, 768, 308, 256)
    c.fillStyle = '#ffffff'
    c.font = 'bold italic 78px Arial'
    c.fillText('SUBE', 154, 951)
    c.fillStyle = '#d0ee95'
    c.fillRect(20, 790, 268, 65)
    c.fillStyle = '#141f2b'
    c.font = 'bold 27px monospace'
    c.fillText('APOYE TARJETA', 154, 834)
    c.fillStyle = '#172432'
    c.fillRect(308, 768, 716, 256)
    for (const x of [445, 890]) {
      c.fillStyle = '#0d1118'
      c.strokeStyle = '#859499'
      c.lineWidth = 8
      c.beginPath()
      c.arc(x, 898, 112, 0, TAU)
      c.fill()
      c.stroke()
      c.lineWidth = 3
      c.strokeStyle = '#f2f3ee'
      c.fillStyle = '#f2f3ee'
      c.font = 'bold 17px Arial'
      for (let i = 0; i <= 40; i++) {
        const a = (0.77 + i * 0.0365) * PI,
          dx = Math.cos(a),
          dy = Math.sin(a)
        c.beginPath()
        c.moveTo(x + dx * 102, 898 + dy * 102)
        c.lineTo(x + dx * (i % 5 ? 97 : 86), 898 + dy * (i % 5 ? 97 : 86))
        c.stroke()
        if (i % 5 === 0) c.fillText('' + (x === 445 ? i / 10 : i * 3), x + dx * 71, 903 + dy * 71)
      }
    }
    c.fillStyle = '#7fe6ba'
    c.font = 'bold 28px monospace'
    c.fillText('AGRALE', 664, 857)
    c.fillStyle = '#eeeeda'
    c.font = 'bold 22px Arial'
    c.fillText('km/h', 890, 955)
  })
}
function buildSeats(g) {
  for (const { x, y, z } of seats) {
    const color = z > 1.6 ? 0x245791 : 0x254353
    const w = 0.209
    g.box(x, y + 0.207, z + 0.08, 0.068, 0.414, 0.073, metal)
    g.box(x, y + 0.385, z + 0.09, 0.374, 0.069, 0.353, 0x242f39)
    g.box(x, y + 0.45, z + 0.095, 0.415, 0.089, 0.435, black)
    g.box(x, y + 0.491, z + 0.101, 0.397, 0.041, 0.405, color, 0, 7)
    // Tapered moulded seat shell with a curved shoulder and a contrasting moquette insert.
    const section = (v, t) => [
      x + w * (1 - 0.123 * v) * t,
      y + 0.418 + 0.622 * v - 0.041 * t * t * v,
      z - 0.081 - 0.105 * v + 0.045 * t * t + 0.041 * Math.sin(v * PI),
    ]
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 6; i++) {
        const a = i / 3 - 1,
          b = (i + 1) / 3 - 1,
          c = k / 4,
          d = (k + 1) / 4
        const face = [section(c, a), section(c, b), section(d, b), section(d, a)]
        g.face(face, color, 7, rect(i / 6, c, 1 / 6, 0.25))
        const back = face.map(([x, y, z]) => [x, y, z - 0.043])
        g.face(back, 0x555f6b)
        for (const n of [0, 1, 2, 3]) {
          if ([k === 0, i === 5, k === 3, i === 0][n])
            g.face([face[n], face[(n + 1) % 4], back[(n + 1) % 4], back[n]], black)
        }
      }
    for (const s of [-1, 1]) {
      g.cyl(x + 0.139 * s, y + 0.998, z - 0.186, 0.017, 0.117, yellow, 7)
      g.box(x + s * 0.186, y + 0.53, z + 0.044, 0.03, 0.142, 0.232, 0x3f474c)
    }
    g.box(x, y + 1.112, z - 0.186, 0.301, 0.031, 0.033, yellow)
  }
}
function fittings(g) {
  // Raised platform over the rear axle and low-floor entrance.
  g.box(0, 0.35, 0, 2.46, 0.13, 11.47, 0x656875, 0, 8)
  for (const [z, h] of [
    [-1.745, 0.583],
    [-2.132, 0.751],
  ]) {
    g.box(0, h - 0.167, (z - 5.7) * 0.5, 2.429, 0.334, 5.7 + z, 0x626570, 0, 8)
    g.box(0, h - 0.016, z, 2.405, 0.045, 0.066, yellow)
    g.box(0, h - 0.078, z + 0.011, 2.395, 0.055, 0.015, 0x313a3d)
  }
  g.box(0, 2.902, 0, 2.468, 0.076, 11.43, wall)
  for (const s of [-1, 1]) {
    const x = s * 1.192
    for (let j = 0; j < 8; j++) {
      const z = -4.966 + j * 1.404,
        door = s < 0 && doors.some((d) => Math.abs(d - z) < 0.005)
      g.box(x, 2.734, z, 0.158, 0.27, 1.405, 0xc3c8c8)
      g.box(x, 2.587, z, 0.127, 0.041, 1.405, black)
      g.box(x, 2.821, z, 0.174, 0.039, 1.405, metal)
      g.box(x, 1.551, z - 0.702, 0.113, 2.414, 0.057, black)
      if (door) {
        g.box(x, 1.487, z + 0.675, 0.091, 2.31, 0.063, black)
        g.box(x, 1.487, z - 0.675, 0.091, 2.31, 0.063, black)
        g.box(x, busFloor(z) + 0.01, z, 0.153, 0.04, 1.345, yellow)
        g.panel(
          x + 0.089,
          2.697,
          z,
          0.71,
          0.125,
          PI / 2,
          0xffffff,
          1,
          rect(0, 1 - (j === 7 ? 6 : 5) / 8, 1, 0.125),
        )
        continue
      }
      g.box(x, 0.914, z, 0.081, 1.026, 1.407, 0xadb4b6)
      g.box(x, 1.422, z, 0.109, 0.061, 1.402, black)
      g.box(x, 1.347, z, 0.129, 0.113, 1.402, 0xcaced2)
      g.box(x, 2.161, z, 0.038, 1.428, 0.036, black)
      g.box(x, 2.304, z, 0.078, 0.04, 1.393, black)
      g.box(x, 2.342, z, 0.073, 0.019, 1.398, metal)
      g.box(x - 0.071 * s, 2.144, z, 0.036, 0.151, 0.066, 0x2c3037)
      if (j % 3 === 1 || j === 5)
        g.panel(
          x - 0.086 * s,
          2.712,
          z,
          0.779,
          0.127,
          (-s * PI) / 2,
          0xffffff,
          1,
          rect(0, j === 5 ? 0.75 : 0.875, 1, 0.125),
        )
    }
    for (const z of [3.17, -3.23]) {
      const h = z > 0 ? 0.675 : 0.831
      g.box(s * 0.856, h - 0.14, z, 0.606, 0.28, 1.326, 0x596069, 0, 8)
      g.box(s * 0.548, h - 0.017, z, 0.019, 0.035, 1.32, yellow)
    }
    // HVAC ducts, fluorescent diffusers and parallel ceiling rails.
    g.box(s * 0.884, 2.806, 0, 0.47, 0.114, 11.33, 0xbbbdb9)
    g.box(s * 0.656, 2.813, 0, 0.039, 0.119, 11.33, metal)
    g.box(s * 0.511, 2.791, 0, 0.227, 0.124, 11.26, 0x919699)
    for (let i = 0; i < 7; i++) {
      const z = 4.73 - i * 1.568
      g.box(s * 0.511, 2.716, z, 0.164, 0.049, 1.456, 0xffffed, 0, 2)
      for (let j = 0; j < 5; j++) g.box((0.742 + 0.043 * j) * s, 2.743, z, 0.021, 0.015, 1.387, 0x46494d)
    }
    g.box(s * 0.389, 2.493, -0.81, 0.039, 0.042, 9.17, yellow)
    for (let z of [-4.94, -3.18, -1.562, 0.04, 1.87, 3.96]) {
      if (s > 0 && z === 3.96) continue
      let x = s * (z < -2 ? 0.289 : 0.449)
      g.cyl(x, busFloor(z), z, 0.022, 2.839 - busFloor(z), yellow, 8)
      g.cyl(x, busFloor(z), z, 0.042, 0.086, black, 8)
      g.box(x, 2.486, z, 0.256, 0.039, 0.041, yellow)
      for (const y of [2.489, 2.793]) g.cyl(x, y - 0.04, z, 0.031, 0.084, black, 8)
      if (s < 0 || z < -2) {
        g.box(x, 1.56, z, 0.063, 0.164, 0.082, 0xf0c533)
        g.box(x - s * 0.038, 1.56, z, 0.018, 0.076, 0.056, 0xba2519)
      }
    }
    for (let i = 0; i < 6; i++) {
      let z = 3.53 - i * 0.834
      g.box(0.389 * s, 2.426, z, 0.027, 0.154, 0.049, 0x282a2a)
      for (let j = 0; j < 13; j++) {
        const a = (TAU * j) / 13
        g.box(s * 0.389, 2.293 + 0.066 * Math.sin(a), z + 0.062 * Math.cos(a), 0.023, 0.033, 0.029, yellow)
      }
    }
  }
  for (const z of [-3.29, 2.17]) {
    g.box(0, 2.837, z, 0.64, 0.088, 0.706, metal)
    g.box(0, 2.791, z, 0.56, 0.023, 0.649, 0xd2d3ce)
    g.box(0, 2.767, z, 0.164, 0.033, 0.035, 0xac3332)
  }
  g.box(0, 1.596, -5.65, 2.457, 2.596, 0.094, 0xbabdbb)
  g.box(0, 2.158, -5.595, 2.214, 1.262, 0.03, 0x3e4a59)

  for (let j = 0; j < 15; j++) g.box(0, 1.671 + j * 0.057, -5.569, 2.169, 0.01, 0.011, 0x545862)
  g.panel(0, 2.638, -5.548, 0.941, 0.107, 0, 0xffffff, 1, rect(0, 0.875, 1, 0.125))
  g.box(0, 1.009, -5.497, 2.322, 0.514, 0.245, 0x51575f)
}
function cab(g) {
  g.box(0, 0.724, 5.65, 2.41, 0.686, 0.116, 0x525b5c)
  g.box(0, 1.076, 5.612, 2.408, 0.079, 0.228, black)
  g.box(0, 1.833, 5.718, 0.034, 1.55, 0.039, black)
  g.box(0, 2.635, 5.552, 2.455, 0.438, 0.364, 0x363d40)
  g.box(0, 2.422, 5.533, 2.428, 0.035, 0.405, black)
  g.panel(-0.3, 2.653, 5.36, 0.802, 0.122, PI, 0xffffff, 1, rect(0, 0.25, 1, 0.125))
  for (const s of [-1, 1]) {
    g.box(s * 1.191, 1.495, 5.619, 0.126, 2.496, 0.18, black)
    g.box(s * 1.323, 2.48, 5.638, 0.32, 0.044, 0.046, black)
    g.box(s * 1.457, 2.09, 5.647, 0.226, 0.586, 0.119, black)
    g.box(s * 1.457, 2.09, 5.583, 0.191, 0.541, 0.012, 0x6a7c87, 0, 3)
  }
  // The driver sits above the front door well, with the validator facing boarding passengers.
  g.box(0.733, 0.543, 4.774, 1.04, 0.272, 1.681, 0x5a6166)
  g.box(0.733, 0.664, 3.933, 1.053, 0.047, 0.043, yellow)
  g.box(0.664, 0.853, 4.391, 0.117, 0.418, 0.108, black)
  g.box(0.664, 1.074, 4.391, 0.525, 0.132, 0.509, 0x253246)
  // Low, upholstered backrest. The aisle behind the driver stays open.
  const back = (u, t, depth = 0) => [
    0.664 + u * (0.252 - 0.026 * t - 0.028 * t ** 6),
    1.053 + 0.647 * t - 0.052 * u ** 4 * t ** 5,
    4.153 - 0.104 * t + 0.045 * u * u - depth,
  ]
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 5; j++) {
      const a = i / 6 - 1,
        b = (i + 1) / 6 - 1,
        c = j / 5,
        d = (j + 1) / 5
      const front = [back(a, c), back(b, c), back(b, d), back(a, d)]
      const rear = [back(a, c, 0.083), back(b, c, 0.083), back(b, d, 0.083), back(a, d, 0.083)]
      g.face(front, 0x263445, 7, rect(i / 12, c, 1 / 12, 0.2))
      g.face(rear, 0x353c41)
      for (const k of [0, 1, 2, 3])
        if ([!j, i === 11, j === 4, !i][k]) {
          const n = (k + 1) % 4
          g.face([front[k], front[n], rear[n], rear[k]], black)
        }
    }
  for (const x of [0.5, 0.828]) g.box(x, 1.514, 3.946, 0.035, 0.04, 0.122, black)
  g.box(0.664, 1.514, 3.893, 0.349, 0.035, 0.036, 0x606972)
  g.box(0.71, 0.997, 5.348, 1.123, 0.61, 0.594, 0x282f37)
  g.box(0.71, 1.336, 5.267, 1.14, 0.132, 0.687, 0x3b434c)
  g.box(0.661, 1.473, 5.151, 0.694, 0.209, 0.231, 0x212831)
  g.box(0.661, 1.609, 5.109, 0.718, 0.026, 0.189, 0x2c343e)
  g.panel(0.661, 1.475, 5.028, 0.623, 0.193, PI, 0xffffff, 1, rect(308 / 1024, 0, 716 / 1024, 0.25))
  for (let k = 0; k < 6; k++)
    for (let j = 0; j < 2; j++) {
      g.box(1.073 + k * 0.024, 1.491 - j * 0.061, 5.016, 0.021, 0.053, 0.054, black)
      g.box(
        1.073 + k * 0.024,
        1.495 - j * 0.061,
        4.984,
        0.012,
        0.014,
        0.011,
        [0x6de599, 0xc2cdcb, 0xf76424][k % 3],
        0,
        1,
      )
    }
  g.box(0.175, 1.486, 5.129, 0.24, 0.249, 0.219, black)
  for (let j = 0; j < 3; j++)
    g.box(0.11 + j * 0.067, 1.479, 5.012, 0.054, 0.088, 0.044, [0xb74026, 0xe7bd20, 0x339b6d][j])
  g.cyl(0.654, 1.086, 4.78, 0.067, 0.314, black)
  g.cyl(0.088, 0.416, 4.88, 0.023, 2.374, yellow)
  g.box(0.087, 1.517, 4.882, 0.183, 0.268, 0.185, black)
  g.panel(-0.01, 1.516, 4.88, 0.175, 0.217, -PI / 2, 0xffffff, 1, rect(0, 0, 308 / 1024, 0.25))
  g.box(0.086, 1.532, 4.772, 0.126, 0.088, 0.024, 0x38555f)
  g.panel(0.087, 1.531, 4.756, 0.109, 0.072, PI, 0xffffff, 1, rect(0, 0, 308 / 1024, 0.25))
  // A compact fare console at the validator, clear of the driver's right shoulder.
  g.box(0.104, 1.127, 4.966, 0.16, 0.088, 0.271, black)
  g.box(0.104, 1.172, 4.964, 0.139, 0.009, 0.226, 0x515961)
  g.box(0.395, 2.499, 3.812, 1.442, 0.203, 0.132, black)
  g.panel(0.395, 2.499, 3.731, 1.376, 0.147, PI, 0xffffff, 1, rect(0, 0.5, 1, 0.125))
  // The entrance rail is open below the grip, with the priority sign above the first seats.
  g.box(-0.811, 1.37, 3.96, 0.73, 0.036, 0.036, yellow)
  g.box(-0.811, 1.116, 3.96, 0.73, 0.026, 0.026, metal)
  for (const x of [-1.148, -0.477]) g.box(x, 1.37, 3.96, 0.054, 0.061, 0.051, black)
}
export let busWheel
function winding() {
  const wheel = new T.Group()
  const steering = new Batch()
  for (let j = 0; j < 36; j++) {
    let a = (j * TAU) / 36
    steering.box(0.231 * Math.sin(a), 0, 0.231 * Math.cos(a), 0.047, 0.034, 0.036, 0x191c21, a)
  }
  steering.cyl(0, -0.053, 0, 0.08, 0.074, 0x343941, 14)
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3
    steering.box(0.141 * Math.sin(a), 0, 0.141 * Math.cos(a), 0.058, 0.029, 0.181, 0x252a30, a)
  }
  steering.cyl(0, 0.022, 0, 0.038, 0.008, metal, 7)
  const rim = steering.mesh('interior', wheel, 1)
  busWheel = rim
  scene.add(wheel)
  return (o) => {
    wheel.visible = !!o
    if (o) {
      wheel.position.set(...position(o, 0.654, 1.397, 4.791))
      wheel.rotation.set(-0.409, o.a, 0, 'YXZ')
      rim.rotation.y = o.steer * 6 || 0
    }
  }
}
function position(o, l, h, t) {
  const [x, z] = mount(o, l, t)
  return [x, h, z]
}

// Mirrors use a separate pass so the dashboard never samples its own render target.
const sideMirrors = new T.Group()
const busTargets = []
let mirrorIndex = 0,
  lastReflection = -1
const mirrorCenter = new T.Vector3()
export function reflectBus(renderer, vehicle, time) {
  if (!vehicle) {
    lastReflection = -1
    return
  }
  if (time - lastReflection < 0.051 && lastReflection >= 0) return
  camera.updateMatrixWorld()
  sideMirrors.visible = false
  let drawn = 0
  for (let j = 0; j < 2; j++) {
    const { eye, target, s } = busTargets[mirrorIndex++ % 2]
    mirrorCenter.set(...position(vehicle, 1.457*s, 2.141, 5.574)).project(camera)
    if (mirrorCenter.z > 1 || mirrorCenter.z < -1 ||
        Math.abs(mirrorCenter.x)>1.21 || Math.abs(mirrorCenter.y)>1.49) continue
    eye.position.set(...position(vehicle, 1.505 * s, 2.148, 5.54))
    eye.rotation.set(-0.114, vehicle.a - s * 0.113, 0, 'YXZ')
    renderer.setRenderTarget(target)
    renderer.render(scene, eye)
    drawn++
    if(lastReflection >= 0) break
  }
  if (drawn) renderer.setRenderTarget(null)
  sideMirrors.visible = true
  lastReflection = drawn ? time : -1
}
function dashboard() {
  const panel = new T.Group(),
    needles = [],
    arms = []
  scene.add(panel, sideMirrors)
  for (const s of [-1, 1]) {
    const target = new T.WebGLRenderTarget(100, 240),
      eye = new T.PerspectiveCamera(57, 100 / 240, 0.115, 280)
    eye.layers.enable(1)
    eye.layers.enable(2)
    busTargets.push({ eye, target, s })
    const mirror = new T.Mesh(
      new T.PlaneGeometry(0.193, 0.527),
      new T.MeshBasicMaterial({ map: target.texture, side: T.DoubleSide }),
    )
    mirror.position.set(1.457 * s, 2.141, 5.574)
    mirror.layers.set(1)
    sideMirrors.add(mirror)
    const needle = new Batch()
    needle.box(0.034, 0, 0, 0.068, 0.004, 0.004, 0xf44231, 0, 1)
    needle.box(0, 0, 0, 0.015, 0.015, 0.006, 0x969898)
    const obj = needle.mesh('interior', panel, 1)
    obj.position.set(0.661 + s * 0.193, 1.521, 5.014)
    needles.push(obj)
    const blade = new Batch()
    blade.box(0.365, 0.021, 0, 0.734, 0.016, 0.022, 0x22232a)
    blade.box(0.702, 0, 0, 0.806, 0.028, 0.017, 0x111318)
    const arm = blade.mesh('interior', panel, 1)
    arm.position.set(0.039 + s * 0.572 - 0.493, 1.18, 5.549)
    arms.push(arm)
  }
  return (o, rain, time) => {
    sideMirrors.visible = panel.visible = !!o
    if (!o) return
    panel.position.set(o.x, 0, o.z)
    panel.rotation.y = o.a
    sideMirrors.position.copy(panel.position)
    sideMirrors.rotation.y = o.a
    const v = Math.abs(o.speed)
    // Facing +Z puts positive local X on the driver’s left. Both scales run clockwise.
    needles[0].rotation.z = PI * (-0.23 + (1.46 * v * 3.6) / 120)
    needles[1].rotation.z = PI * (-0.23 + (1.46 * (0.72 + v * 0.133)) / 4)
    for (const blade of arms)
      blade.rotation.z = 0.025 + (rain > 0.1 ? 0.734 * (1 - Math.cos(time * 4.47)) : 0)
  }
}
export function interior(pool, emit) {
  atlas()
  const g = new Batch(),
    labels = new Batch(),
    door = new Batch()
  fittings(g)
  cab(g)
  buildSeats(g)
  labels.panel(0.395, 2.499, 3.72, 1.376, 0.147, PI, 0xffffff, 1, rect(0, 0.625, 1, 0.125))
  for (const s of [-1, 1]) door.box(0, 1.52, s * 0.31, 0.054, 2.24, 0.046, black)
  for (let h of [0.433, 1.296, 2.565]) door.box(0, h, 0, 0.064, 0.102, 0.64, black)
  door.box(0.055, 1.46, 0, 0.033, 0.042, 0.55, yellow)
  const salon = pool(g, 'salon', 16),
    stop = pool(labels, 'salon', 1),
    panes = pool(door, 'interior', 80),
    wheel = winding()
  return {
    wheel,
    gauges: dashboard(),
    draw(o, active, person, dist, p) {
      emit(salon, o.x, 0.048, o.z, o.a)
      if (p.transit?.o === o && p.transit.stop != null) emit(stop, o.x, 0.048, o.z, o.a)
      for (const z of doors)
        for (const sign of [-1, 1]) {
          const opening = o.open || 0
          const [x, Z] = mount(o, -1.221 + 0.217 * opening, z + sign * (0.323 + 0.226 * opening))
          emit(panes, x, 0.048, Z, o.a + sign * opening * 1.236)
        }
      if (!active && dist > 26) return
      function rider(x, y, z, id, scale, yaw = 0) {
        const [X, Z] = mount(o, x, z)
        person({ id, inCabin: active, x: X, z: Z, platform: y, a: o.a + yaw, seat: z < 4 ? 2 : 1, phase: z * 5 + id, scale })
      }
      for (const v of o.people) rider(v.x, v.y, v.z + 0.075, v.id, v.scale, v.yaw)
      if (!active || !o.driven) {
        if (o.occupied || o.driven) rider(0.654, 0.704, 4.313, o.driven ? 8 : o.driver, 0.98)
      }
    },
  }
}
