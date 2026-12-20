import { T, PI, scene, clamp } from './engine.js'
import { walkers } from './mobility.js'
import { collide } from './city.js'
import { handoffPoint } from './calle.js'
import { accesosComerciales } from './frentes.js'
import { board, panel, restaurant, kiosk, X, fmt } from './comercioArte.js'
import { lobby, auditorium, cartelera } from './comercioTeatro.js'
import { ding } from './audio.js'
import { comerciosLanus } from './lanusComercios.js'
import { lasPalmasInterior } from './lasPalmasInterior.js'

const order = [
  'Maxikiosko',
  'Open 25 hs',
  'Maxiquiosco',
  'El Nacional',
  'Teatro Broadway',
  'Multiteatro Comafi',
  'Apolo',
  'Opera Allianz',
  'Tabaris',
  'Astros',
]
const price = { burger: 5500, pizza: 3800, chocolate: 1500, soda: 1800, ticket: 6000 }
const product = { burger: 'Hamburguesa', pizza: 'Porción de muzzarella', chocolate: 'Alfajor', soda: 'Lata', ticket: 'Platea' }
const restaurantesLanus = new Map([
  ['las-palmas','pizza'], ['mcd-lanus-oeste','burger'], ['mcd-lanus-este','burger'],
])
function entryDoors() {
  const doors = [
    { name: 'McDonald’s', type: 'burger', x: 75.37, z: 15.8, r: -PI * 0.75 },
    ...order
      .map((name) => accesosComerciales.find((d) => d.name === name && Math.abs(d.z) < 32))
      .filter(Boolean),
    ...comerciosLanus.filter(d=>restaurantesLanus.has(d.id)&&d.door).map(d=>({
      id:d.id,
      name:d.name,
      type:restaurantesLanus.get(d.id),
      x:d.door[0],
      z:d.door[1],
      r:d.r??Math.atan2(d.x-d.door[0],d.z-d.door[1]),
      arrival:d,
    })),
  ]
  const tags = {
    burger: board('ENTRADA', '#241e1b', '#ffcb28', 78),
    pizza: board('ENTRADA', '#752b2b', '#f8e7bd', 78),
    kiosco: board('ABIERTO  24 H', '#12326a', '#ffeb58', 67),
    teatro: board('BOLETERÍA', '#641c21', '#ffedaa', 69),
  }
  let index = 0
  for (const door of doors) {
    const { x, z, r, type, name } = door
    const nx = Math.sin(r),
      nz = Math.cos(r)
    door.nx = nx
    door.nz = nz
    door.show = type === 'teatro' ? index++ % 2 : null
    const [xx, zz] = door.arrival
      ? [door.arrival.x,door.arrival.z]
      : collide(x + nx * 2.86, z + nz * 2.86, 0.38)
    door.to = {
      id:door.id,
      name,
      detail:
        door.arrival?.detail??(type === 'teatro'
          ? cartelera[door.show] + ' · Platea ' + fmt(price.ticket)
          : type === 'burger'
            ? 'Corrientes y Carlos Pellegrini'
            : 'Kiosco 24 h · Alfajores y bebidas'),
      x: xx,
      z: zz,
      a: door.arrival?.a??PI + r,
      pitch: 0.041,
    }
    const width = type === 'burger' ? 1.36 : 1.13
    door.tag = panel(
      scene,
      tags[type],
      x + nx * 0.145,
      type === 'burger' ? 2.67 : 2.13,
      z + nz * 0.145,
      width,
      0.235,
      r,
    )
  }
  return doors
}
export function comercios({ p, state, toast, wallet, buy }) {
  const doors = entryDoors(),
    destinations = doors.map((d) => d.to)
  // Build each set only on its first visit. Two different shows share the box office.
  const rooms = new Map()
  let here = null,
    current = null,
    place = '',
    seat = null,
    elapsed = 0,
    stride = 0
  function streetDoor() {
    if (p.drive || p.change || p.ride || p.transit || p.y > 2.4) return
    let best,
      dist = 3.97
    for (const d of doors) {
      const dx = p.x - d.x,
        dz = p.z - d.z
      const f = dx * d.nx + dz * d.nz,
        l = dx * d.nz - dz * d.nx
      if (f < -0.16 || Math.abs(l) > (d.type === 'burger' ? 3.55 : 2.09)) continue
      const len = Math.hypot(dx, dz)
      if (len < dist) {
        best = d
        dist = len
      }
    }
    return best
  }
  function detach() {
    if (!current) return
    current.root.visible = false
    for (const o of current.people) {
      const i = walkers.indexOf(o)
      if (i !== -1) walkers.splice(i, 1)
    }
    current = null
    seat = null
  }
  function set(x, z, a = 0, pitch = -0.086, y = 1.71) {
    Object.assign(p, { x: X + x, z, a, pitch, y, speed: 0, look: 0 })
  }
  function enter(key) {
    detach()
    const roomKey = key === 'platea' ? key + here.show : key
    if (!rooms.has(roomKey))
      rooms.set(
        roomKey,
        key === 'pizza'
          ? lasPalmasInterior()
          : key === 'burger'
          ? restaurant()
          : key === 'kiosco'
            ? kiosk()
            : key === 'teatro'
              ? lobby()
              : auditorium(here.show),
      )
    current = rooms.get(roomKey)
    current.root.visible = true
    for (const o of current.people) walkers.push(o)
    place = key
    elapsed = 0
    p.indoors = true
    if (key === 'platea') {
      current.animate(0)
      set(0, 7.17, 0, 0.09)
      toast(cartelera[here.show] + ' · Buscá una butaca con luz')
    } else {
      set(0, 1.58, 0, key === 'burger' ? -0.024 : -0.05)
      if (key === 'teatro') {
        current.posters.forEach((pair, i) => pair.forEach((m) => (m.visible = i === here.show)))
        toast(cartelera[here.show] + ' · Acercate a la boletería')
      } else
        toast(
          key === 'pizza'
            ? 'Pedí una porción en el mostrador'
            : key === 'burger'
            ? 'Pedí tu hamburguesa en la caja'
            : 'Alfajores en la caja izquierda · Latas a la derecha',
        )
    }
  }
  function leave() {
    if (!here) return
    const { to } = here
    detach()
    Object.assign(p, { x: to.x, z: to.z, a: to.a + PI, pitch: -0.04, look: 0, y: 1.71, indoors: false })
    here = null
    place = ''
    elapsed = 0
  }
  function next() {
    if (!here) {
      const d = streetDoor()
      if (d) {
        const prefix =
          d.type !== 'teatro'
            ? 'Entrar a '
            : d.name.startsWith('Teatro ')
              ? 'Entrar al '
              : 'Entrar al teatro '
        return { title: prefix + d.name, door: d }
      }
      return
    }
    const x = p.x - X
    if (seat) return { title: 'Levantarte', up: true }
    if (p.z < 1.22 && Math.abs(x) < 1.98) return { title: 'Salir a la calle', exit: true }
    if (place === 'platea') {
      if (p.z > 11.45 && Math.abs(x) > 5.52) return { title: 'Salir a la calle', exit: true }
      if (Math.abs(x) < 1.48) {
        const s = current.seats.find(
          (o) =>
            Math.sign(o.x - X) === (x < 0 ? -1 : 1) &&
            Math.abs(p.z - o.z) < 1.09 &&
            !p.friends?.some((q) => q.theater?.seat && Math.hypot(q.x - o.x, q.z - o.z) < 0.45),
        )
        if (s) return { title: 'Sentarte · Fila ' + (8 - s.j), seat: s }
      }
      return
    }
    let kind
    if (place === 'teatro' && p.z > 2.42 && Math.abs(x) < 2.35) kind = 'ticket'
    if (place === 'burger' && p.z > 4.56 && Math.abs(x) < 2.5) kind = 'burger'
    if (place === 'pizza' && p.z > 7.48 && Math.abs(x) < 2.35) kind = 'pizza'
    if (place === 'kiosco' && p.z > 2.31) kind = x < -0.44 ? 'soda' : 'chocolate'
    if (kind)
      return {
        title:
          (kind === 'ticket' ? 'Entrada' : 'Comprar') +
          ' · ' +
          (kind === 'ticket' ? '' : product[kind] + ' · ') +
          fmt(price[kind]),
        kind,
      }
  }
  function prompt() {
    const a = next()
    // Leave the exit accessible while the player is still carrying a snack.
    if (a?.kind && a.kind !== 'ticket' && state.handMode && state.handMode !== 'idle') return ''
    return a?.title || ''
  }
  function use() {
    const a = next()
    if (!a) {
      if (here)
        toast(
          place === 'platea'
            ? 'Pasillo central · Salida al fondo o a los costados del escenario'
            : 'Acercate al mostrador o volvé a la puerta',
        )
      return false
    }
    if (a.door) {
      here = a.door
      enter(here.type)
    } else if (a.exit) leave()
    else if (a.up) {
      set(0.63 * Math.sign(seat.x - X), seat.z, 0, 0.084)
      seat = null
    } else if (a.seat) {
      seat = a.seat
      set(seat.x - X, seat.z, Math.atan2(X - seat.x, 15.8 - seat.z), 0.098, 1.4)
    } else if (a.kind === 'ticket') {
      if (!wallet.spend(price.ticket)) return false
      ding()
      enter('platea')
    } else return buy(a.kind, price[a.kind], current.vendors[a.kind === 'soda' ? 1 : 0])
    return true
  }
  function tick(dt) {
    for (const d of doors) d.tag.visible = !here && Math.abs(d.x - p.x) < 54 && Math.abs(d.z - p.z) < 54
    if (!here) return
    elapsed += dt
    if (place === 'platea' && state.peerShow && Math.abs(state.peerShow.time - elapsed) > 0.24)
      elapsed = state.peerShow.time
    current.animate?.(elapsed)
    for (const o of current.vendors || []) {
      if (o.handoff > 0) handoffPoint(o)
      else o.right = [-0.247, 1.135 + 0.043 * Math.sin(2.4 * elapsed), 0.274]
      o.left = [0.236, 1.134 + 0.026 * Math.cos(2 * elapsed), 0.267]
      o.phase = elapsed * 0.58
    }
  }
  function move(dt, f, r, sprint) {
    if (!current || seat) return 0
    const speed = (sprint ? 4.71 : 2.56) / Math.max(1, Math.hypot(f, r))
    const dx = (f * Math.sin(p.a) - r * Math.cos(p.a)) * speed * dt,
      dz = (f * Math.cos(p.a) + r * Math.sin(p.a)) * speed * dt
    const oldX = p.x - X,
      oldZ = p.z
    let x = clamp(oldX + dx, -current.width, current.width),
      z = clamp(oldZ + dz, 0.46, current.end)
    for (const [x1, z1, x2, z2] of current.obstacles) {
      const a = x1 - 0.285,
        b = x2 + 0.285,
        c = z1 - 0.285,
        d = z2 + 0.285
      if (x > a && x < b && oldZ > c && oldZ < d) x = oldX <= a ? a : oldX >= b ? b : oldX
      if (z > c && z < d && x > a && x < b) z = oldZ <= c ? c : oldZ >= d ? d : oldZ
    }
    p.x = X + x
    p.z = z
    const distance = Math.hypot(x - oldX, z - oldZ)
    stride += distance * 3.8
    p.y = 1.71 + Math.sin(stride) * 0.026 * clamp(distance / (dt || 1))
    return distance > 0.0001 ? (sprint ? 0.302 : 0.415) : 0
  }
  return {
    tick,
    move,
    prompt,
    use,
    leave,
    destinations,
    get inside() {
      return !!here
    },
    get label() {
      return here ? here.name + (place === 'platea' ? ' · Platea' : '') : ''
    },
    get status() {
      return {
        place,
        name: here?.name,
        show: cartelera[here?.show],
        seated: !!seat,
        elapsed,
        prompt: prompt(),
        x: p.x - X,
        z: p.z,
      }
    },
  }
}
