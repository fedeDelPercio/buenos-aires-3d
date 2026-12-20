import { LIM_X, LIM_Z } from './extension.js'
import { limitesLanus, enLanus } from './lanusPlano.js'
import { corredor } from './corredorPlano.js'

// The 3D interiors live outside the playable streets. Project each visitor
// onto their actual entrance before calculating zoom, distance or direction.
const doors = new Map(),
  stations = new Map()
let session
export function prepararEquipo(state, shops, metro) {
  session = state
  for (const d of shops) doors.set(d.name, d)
  for (const d of metro) stations.set(d.name.split(' ').at(-1).toLowerCase(), d)
}

export function position(q, space, train) {
  if (space?.startsWith('local-')) {
    const place = doors.get(space.slice(6, space.lastIndexOf('-')))
    if (place) return { x: place.x, z: place.z, where: place.name }
  }
  if (space?.startsWith('metro-')) {
    const [, from, to] = space.split('-')
    const a = stations.get(from),
      b = stations.get(to)
    if (a && b) {
      // Match the acceleration and 12 second journey in subte.js.
      const t = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, (train?.leg || 0) / 12))
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, where: b.name.replace(' · ', ' → ') }
    }
    if (a) return { x: a.x, z: a.z, where: a.name }
  }
  return q
}

export function equipoEnMapa(p) {
  const me = position(p, session?.space, session?.train)
  const south = enLanus(me.z)
  const members = []
  const rides = p.shared?.uid || (p.drive && session?.uid)
  const peers = p.mapFriends || p.friends || []
  for (const q of peers) {
    if (q.uid && q.uid === session?.uid) continue
    const driver = q.rideId && peers.find((o) => o.uid === q.rideId)
    const point = position(driver || q, q.space, q.train)
    if (south !== enLanus(point.z)) continue
    if (south) {
      const {minX,maxX,minZ,maxZ}=limitesLanus
      if(point.x<minX-40||point.x>maxX+40||point.z<minZ-40||point.z>maxZ+40)continue
    } else if (
      !(Math.abs(point.x)<=LIM_X+40&&Math.abs(point.z)<=LIM_Z+40)&&
      !(point.x>=corredor.west-40&&point.x<=corredor.east+40&&point.z>0&&point.z<=corredor.south+40)
    )continue
    const together = rides && (q.rideId === rides || q.uid === rides)
    const x = together ? me.x : point.x,
      z = together ? me.z : point.z
    const where = q.pulse?.out
      ? 'Necesita ayuda'
      : together
        ? p.bus || p.shared?.bus
          ? 'En tu colectivo'
          : 'En tu auto'
        : point.where ||
          (q.bus || q.transit || driver?.bus
            ? 'En colectivo'
            : q.drive || q.rideId
              ? 'En auto'
              : q.y > 8 && Math.hypot(x, z) < 6
                ? 'Mirador Obelisco'
                : '')
    members.push({
      name: q.name || 'Visitante',
      color: q.pulse?.out ? '#ff7065' : q.color || '#79ffdf',
      x,
      z,
      where,
      distance: Math.round(Math.hypot(x - me.x, z - me.z)),
    })
  }
  return { me, members }
}

// Leave room on each side for a label when two players occupy the same car.
export function encuadreEquipo(me, members, w, h) {
  let minX = me.x,
    maxX = me.x,
    minZ = me.z,
    maxZ = me.z
  for (const q of members) {
    minX = Math.min(minX, q.x)
    maxX = Math.max(maxX, q.x)
    minZ = Math.min(minZ, q.z)
    maxZ = Math.max(maxZ, q.z)
  }
  return {
    x: (minX + maxX) / 2,
    z: (minZ + maxZ) / 2,
    s: Math.min(3.25, (w - 126) / (maxX - minX + 30), (h - 112) / (maxZ - minZ + 30)),
  }
}

function disc(c, x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
  c.strokeStyle = '#0b161f'
  c.lineWidth = 3.5
  c.stroke()
}

function radar(c, dots) {
  // Reserve the north indicator and the player's heading. Separate riders
  // even when all three passengers report the same position as their driver.
  const used = [
    [0, -134],
    [0, 0],
  ]
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 21px Inter, Arial'
  for (const m of dots) {
    const d = Math.hypot(m.u, m.v),
      edge = d > 131
    const a = Math.atan2(m.v, m.u)
    const r = Math.max(39, Math.min(d, edge ? 126 : 133))
    let x, y
    search: for (const radius of [r, Math.max(76, r - 34), 110]) {
      for (let i = 0; i < 24; i++) {
        const angle = a + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 36) / radius
        x = Math.cos(angle) * radius
        y = Math.sin(angle) * radius
        if (used.every(([u, v]) => (x - u) ** 2 + (y - v) ** 2 > 34 * 34)) break search
      }
    }
    used.push([x, y])
    if (edge) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.beginPath()
      c.moveTo(12, -9)
      c.lineTo(25, 0)
      c.lineTo(12, 9)
      c.strokeStyle = '#0b161f'
      c.lineWidth = 4
      c.stroke()
      c.fillStyle = m.color
      c.fill()
      c.restore()
    }
    disc(c, x, y, 15, m.color)
    c.fillStyle = '#0b161f'
    c.fillText(Array.from(m.name)[0].toUpperCase(), x, y + 1, 22)
  }
}

// Place the label beside its true world position. Avoid occluding the other
// labels, the local arrow or the numbered stops on the quick travel map.
function tag(c, m, W, H, obstacles) {
  const w = Math.min(232, Math.ceil(c.measureText(m.name).width) + 41)
  let best = null,
    min = Infinity
  for (let row = 0; row < 25; row++)
    for (const side of [m.u > 0 ? -1 : 1, m.u > 0 ? 1 : -1]) {
      const x = Math.max(-W + 9, Math.min(W - w - 9, m.u + (side < 0 ? -w - 26 : 26)))
      const z = Math.max(-H + 24, Math.min(H - 24, m.v)) + (row % 2 ? 1 : -1) * Math.ceil(row / 2) * 43
      if (Math.abs(z) > H - 23) continue
      let score = Math.abs(m.v - z)
      for (const [u, v, rx, rz, cost] of obstacles)
        if (Math.abs(x + w / 2 - u) < rx + w / 2 + 4 && Math.abs(z - v) < rz + 21) score += cost
      if (score < min) {
        min = score
        best = { x, z, w }
      }
    }
  obstacles.push([best.x + w / 2, best.z, w / 2, 18, 20000])
  return best
}

export function dibujarEquipo(c, members, me, big, s, x, z, used) {
  if (!members.length) return
  const dots = members.map((q) => ({ ...q, u: (q.x - x) * s, v: (q.z - z) * s }))
  c.save()
  if (!big) radar(c, dots)
  else {
    const W = c.canvas.width / 2,
      H = c.canvas.height / 2
    c.font = '700 19px Inter, Arial'
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    const obstacles = [
      [(me.x - x) * s, (me.z - z) * s, 18, 18, 10000],
      ...used.map(([u, v]) => [u, v, 12, 12, 56]),
      ...dots.map((m) => [m.u, m.v, 9, 9, 300]),
    ]
    for (const m of dots) {
      m.tag = tag(c, m, W, H, obstacles)
      c.beginPath()
      c.moveTo(m.u, m.v)
      c.lineTo(m.tag.x + (m.u > m.tag.x ? m.tag.w - 10 : 10), m.tag.z)
      c.strokeStyle = m.color
      c.lineWidth = 2.6
      c.stroke()
      disc(c, m.u, m.v, 9, m.color)
    }
    for (const {
      tag: { x, z, w },
      name,
      color,
    } of dots) {
      c.beginPath()
      c.roundRect(x, z - 17, w, 34, 12)
      c.fillStyle = '#0b151ff7'
      c.fill()
      c.strokeStyle = color
      c.lineWidth = 2
      c.stroke()
      disc(c, x + 15, z, 7, color)
      c.fillStyle = '#fff'
      c.fillText(name, x + 29, z + 1, w - 40)
    }
  }
  c.restore()
}
