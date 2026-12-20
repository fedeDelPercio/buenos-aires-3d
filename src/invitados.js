import { T, scene } from './engine.js'
import { mochilaModelo } from './mochilaModelo.js'
import { eyeOffset, modelOf } from './dimensiones.js'
import { mount } from './autos.js'
import { vehicles, routes, walkers, overlap } from './mobility.js'
import { crossingPeople } from './traffic.js'
import { loadPassengers } from './salon.js'
import { tela } from './hinchada.js'
import { porcion } from './porciones.js'
import { merienda } from './merienda.js'
import { pulsoRemoto, quitarPulso } from './pulsoRemoto.js'
import { isBusModel, maxVehicleModel } from '../online/protocol.mjs'

// World coordinates and vehicle-local offsets use metres, +X on the driver's side.
const carSeats = [
  [-0.38, 0.06, 0],
  [-0.38, -1.105, 0],
  [0.38, -1.105, 0],
]
const busSeats = [
  [-0.813, 2.835, 0.675],
  [0.813, 2.835, 0.675],
  [-0.813, 1.925, 0.415],
  [0.813, 1.925, 0.415],
  [-0.813, 1.035, 0.415],
  [0.813, 1.035, 0.415],
  [0.813, 0.145, 0.415],
  [0.813, -0.745, 0.415],
]
const finite = (x, d = 0) => (Number.isFinite(x) ? x : d)
const round = (x) => Math.round(finite(x) * 1000) / 1000
const valid = (x, max) => Number.isInteger(x) && x >= 0 && x <= max
const avatar = (x) => (x >= 1 && valid(x, 15) ? x : 8)
const position = (q) => q && Number.isFinite(q.x) && Number.isFinite(q.z) && Number.isFinite(q.a)
const remove = (a, o) => {
  const i = a.indexOf(o)
  if (i >= 0) a.splice(i, 1)
}
function seatOn(o, n) {
  const seats = o.bus ? busSeats : carSeats
  const [dx, dz, h] = seats[valid(n, seats.length - 1) ? n : 0]
  const [x, z] = mount(o, dx, dz)
  const passenger = { x, z, a: o.a, platform: o.bus ? h : eyeOffset(o.id), seat: o.bus ? 2 : 1, scale: 0.97 }
  // A car passenger has both hands resting in their lap, away from the wheel.
  if (!o.bus) {
    passenger.left = [0.142, 0.958, 0.226]
    passenger.right = [-0.153, 0.958, 0.238]
  }
  return passenger
}
function packActor(v) {
  if (!v) return null
  return [round(v.x), round(v.z), round(v.a), round(v.phase), round(v.walk), round(v.seat), v.id]
}
function unpackActor(v, playerId) {
  const [x, z, a, phase, walk, seat, id] = v
  return {
    x: finite(x),
    z: finite(z),
    a: finite(a),
    phase: finite(phase),
    walk: finite(walk),
    seat: finite(seat),
    id: avatar(playerId || id),
    scale: 0.98,
  }
}
function packCar(o) {
  return {
    id: o.id,
    netId: o.netId,
    spin: round(o.spin),
    steer: round(o.steer),
    door: round(o.door),
    open: round(o.open),
    finish: o.finish || 0,
    south: !!o.south,
    line: o.line,
  }
}
const props = new Map()
const foods = new Set(['pizza', 'cafe', 'chocolate', 'burger', 'soda'])
function prop(key) {
  if (!props.has(key)) {
    if (key === 'flag') {
      const group = new T.Group()
      const { geo, m } = tela(1.08, 0.65)
      const fabric = new T.Mesh(geo, m)
      const shaft = new T.Mesh(
        new T.CylinderGeometry(0.014, 0.016, 1.47, 10),
        new T.MeshBasicMaterial({ color: 0xba8b52 }),
      )
      shaft.position.y = 0.448
      fabric.position.y = 0.515
      fabric.rotation.y = Math.PI - 0.22
      group.add(shaft, fabric)
      props.set(key, group)
    } else {
      const item = key === 'pizza' || key === 'cafe' ? porcion(key) : merienda(key)
      // The food models normally live in the lit first-person scene.
      item.traverse((m) => {
        if (m.isMesh && m.material?.color) {
          const old = m.material
          m.material = new T.MeshBasicMaterial({
            map: old.map,
            color: old.color,
            side: old.side,
            opacity: old.opacity,
            transparent: old.transparent,
          })
          old.dispose()
        }
      })
      props.set(key, item)
    }
  }
  return props.get(key).clone()
}
let bagPrototype
function backpack(peer, actor, time) {
  if (actor.seat || actor.fall || Math.hypot(actor.x - peer.player.x, actor.z - peer.player.z) > 36) {
    if (peer.bag) peer.bag.visible = false
    return
  }
  if (!peer.bag) {
    bagPrototype ??= mochilaModelo(false)
    peer.bag = bagPrototype.clone()
    peer.bag.traverse((o) => o.layers.set(1))
    scene.add(peer.bag)
  }
  const pack = peer.bag,
    sway = actor.walk * Math.sin(actor.phase),
    angle = actor.a - 0.058 * sway
  pack.visible = true
  pack.rotation.set(-0.055, angle + Math.PI, 0.036 * sway, 'YXZ')
  pack.position.set(
    0.021 * actor.walk * Math.cos(actor.phase),
    1.275 + actor.platform + 0.016 * actor.walk * Math.cos(actor.phase * 2) + 0.003 * Math.sin(time * 2.2),
    -0.197,
  )
  pack.position.applyAxisAngle(bagUp, angle)
  pack.position.x += actor.x
  pack.position.z += actor.z
}
const bagUp = new T.Vector3(0, 1, 0)
function hands(peer, q, actor, t) {
  if (q.pulse && !q.pulse.out && pulsoRemoto(peer, q, actor, t)) {
    if (peer.prop) peer.prop.visible = false
    return
  }
  if (peer.pulseRig) quitarPulso(peer)
  const mode = q.handMode
  const item =
    q.flag || mode === 'flag'
      ? 'flag'
      : foods.has(mode)
        ? mode
        : mode === 'use' && foods.has(peer.item)
          ? peer.item
          : null
  const key =
    item && Math.hypot(q.x - peer.player.x, q.z - peer.player.z) < (item === 'flag' ? 92 : 24) ? item : null
  if (peer.item !== key) {
    peer.prop?.removeFromParent()
    peer.item = key
    peer.prop = key ? prop(key) : null
    if (peer.prop) scene.add(peer.prop)
  }
  if (mode === 'ayuda') {
    actor.right = [-0.228, 1.112, 0.49]
    actor.left = [0.228, 1.112, 0.49]
  } else if (mode === 'turista') actor.right = [-0.254, 1.56, 0.52]
  else if (mode === 'buy') actor.left = [0.18, 1.17, 0.48]
  if (!key) return
  const flag = key === 'flag'
  const wave = Math.sin(t * 4.7 + actor.id)
  const sip = mode === 'use'
  const [dx, h, dz] = (actor.right = flag
    ? [-0.35 + 0.103 * wave, 1.52 + 0.082 * Math.sin(t * 6.4), 0.33]
    : sip
      ? [-0.099, 1.504, 0.214]
      : [-0.233, 1.149 + 0.019 * wave, 0.389])
  const [x, z] = mount(actor, dx, dz)
  peer.prop.position.set(x, 0.049 + actor.platform + h, z)
  peer.prop.rotation.set(
    flag ? -0.16 : sip ? 0.23 : 0,
    actor.a + Math.PI * (flag ? 0 : 1),
    flag ? 0.27 * wave : 0,
    'YXZ',
  )
}

// Only borrow the car slot for the time its owner controls it. A busy or locally
// occupied vehicle always has priority over a concurrent remote claim.
function borrow(p, uid, c) {
  // The line 100 shortcut can reassign the line on a bus already in service.
  const bus = isBusModel(c.id)
  const original = vehicles.find(
    (o) => o.netId === c.netId && (o.id === c.id || (o.bus && bus)) && o.netId != null,
  )
  const o =
    original &&
    !original.reserved &&
    !original.driven &&
    !original.busy &&
    !original.special &&
    p.car !== original &&
    p.transit?.o !== original &&
    p.change?.o !== original
      ? original
      : null
  const car = o || { id: c.id, bus, netId: c.netId }
  const route = o && routes.find((r) => r.cars.includes(o))
  const before = o && { ...o }
  if (!o) {
    if (car.bus) {
      car.line = String(c.line || '').slice(0, 6)
      loadPassengers(car, valid(c.netId, 10000) ? c.netId : 0)
    }
    vehicles.push(car)
  } else if (route) remove(route.cars, o)
  Object.assign(car, {
    id: c.id,
    remote: uid,
    parked: true,
    driven: false,
    reserved: true,
    noDriver: false,
    occupied: true,
    busy: false,
  })
  return { car, route, before }
}
function release(loan, park) {
  if (!loan) return
  const { car, route, before } = loan
  if (!before) {
    remove(vehicles, car)
    return
  }
  delete car.remote
  Object.assign(car, {
    reserved: false,
    occupied: false,
    driver: before.driver,
    noDriver: false,
    speed: 0,
    open: 0,
    door: 0,
    steer: 0,
    hold: 0,
  })
  // On an ordinary exit the car stays at the kerb for the next player.
  if (park) return
  // Disconnects should not leave phantom parked vehicles in moving traffic.
  if (route) {
    const step = car.bus ? 16 : 7
    for (let d = 0; d < route.len; d += step) {
      const t = (before.t + d) % route.len
      const [x, z, a] = route.at(t)
      const trial = { ...before, x, z, a }
      if (
        vehicles.some(
          (o) => o !== car && Math.abs(x - o.x) < 14 && Math.abs(z - o.z) < 14 && overlap(trial, o) > -0.55,
        )
      )
        continue
      const { line, ...saved } = trial
      Object.assign(car, { ...saved, t, occupied: true, parked: false, speed: 0, hold: 0 })
      route.cars.push(car)
      route.cars.sort((a, b) => a.t - b.t)
      return
    }
  } else if (!vehicles.some((o) => o !== car && overlap(before, o) > 0)) {
    const { line, ...saved } = before
    Object.assign(car, saved)
  }
}
export function invitados({ p, state }) {
  const peers = new Map()
  const guests = []
  const savedSeats = new Map()
  let phase = 0,
    lastTime = 0
  function snapshot(walk) {
    const t = finite(state.time)
    const stride = walk && !p.drive && !p.shared ? (walk < 0.32 ? 1 : 0.78) : 0
    if (stride) phase += Math.min(0.12, Math.max(0, t - lastTime)) * (stride === 1 ? 13 : 9)
    lastTime = t
    const car = p.drive && p.car ? packCar(p.car) : null
    if (car && p.taxiRider?.seat === 1) car.rider = p.taxiRider.id
    const q = {
      x: round(p.x),
      y: round(p.y + (p.jump || 0)),
      z: round(p.z),
      a: round(p.a),
      drive: !!car,
      bus: !!p.bus,
      speed: round(p.speed),
      model: p.model ?? 0,
      walk: stride,
      phase: round(phase),
      handMode: state.handMode || 'idle',
      car,
      seated: !!(p.shared || p.transit),
      seat: p.shared?.seat,
    }
    if (p.transit) {
      const o = p.transit.o
      q.transit = {
        ...packCar(o),
        x: round(o.x),
        z: round(o.z),
        a: round(o.a),
        speed: round(o.speed),
        occupied: o.occupied !== false,
        driver: o.driver,
      }
    }
    if (p.change?.avatar) {
      const { o, avatar, driver } = p.change
      q.exchange = {
        ...packCar(o),
        x: round(o.x),
        z: round(o.z),
        a: round(o.a),
        player: packActor(avatar),
        driver: packActor(driver),
      }
    }
    return q
  }
  function updateCar(peer, q) {
    const ai = !q.drive && position(q.transit)
    const changing = position(q.exchange) && Array.isArray(q.exchange.player)
    const c = changing ? q.exchange : q.drive ? q.car : ai ? q.transit : null
    const o = peer.loan?.car
    if (o && (c?.id !== o.id || c.netId !== o.netId)) {
      release(peer.loan, !peer.ai || peer.wasDriven)
      peer.loan = null
      peer.wasDriven = false
    }
    if (!c || !valid(c.id, maxVehicleModel)) return
    if (!peer.loan) peer.loan = borrow(p, q.uid, c)
    const car = peer.loan.car
    const source = ai || changing ? c : q
    peer.ai = ai
    if (!ai) peer.wasDriven = true
    Object.assign(car, {
      driver: avatar(ai ? c.driver : q.avatar),
      occupied: !changing && (!ai || c.occupied !== false),
      x: source.x,
      z: source.z,
      a: source.a,
      speed: finite(source.speed),
      spin: finite(c.spin),
      steer: finite(c.steer),
      open: finite(c.open),
      door: finite(c.door),
      south: !!c.south,
      finish: valid(c.finish, 4) ? c.finish : 0,
    })
    if (car.bus && car.people == null) loadPassengers(car, 0)
    peer.changing = changing
    if (changing) {
      guests.push(unpackActor(c.player, q.avatar))
      if (Array.isArray(c.driver)) guests.push(unpackActor(c.driver))
    }
    if (c.rider && !car.bus) guests.push({ ...seatOn(car, 0), id: avatar(c.rider) })
    return car
  }
  function passenger(q, seat = 0) {
    if (!p.shared || !q?.drive || !position(q) || !valid(q.car?.id, maxVehicleModel)) return null
    const car = peers.get(q.uid)?.loan?.car || {
      id: q.car.id,
      netId: q.car.netId,
      bus: !!q.bus,
      x: q.x,
      z: q.z,
      a: q.a,
      steer: finite(q.car.steer),
      speed: finite(q.speed),
    }
    const spot = seatOn(car, seat)
    Object.assign(p.shared, { uid: q.uid, seat, car, model: modelOf(car.id), bus: !!car.bus })
    Object.assign(p, { x: spot.x, z: spot.z, a: spot.a, y: spot.platform + (car.bus ? 1.25 : 1.256) })
    return car
  }
  function seatGuest(car, seat) {
    if (!car?.bus || !car.people) return
    if (!savedSeats.has(car)) savedSeats.set(car, car.people)
    const [x, z] = busSeats[valid(seat, busSeats.length - 1) ? seat : 0]
    car.people = car.people.filter((v) => Math.abs(v.x - x) > 0.15 || Math.abs(v.z + 0.075 - z) > 0.15)
  }
  function restoreSeats() {
    for (const [car, original] of savedSeats) car.people = original
    savedSeats.clear()
  }
  function onStreet(peer, yes) {
    if (!!peer.street === yes) return
    peer.street = yes
    if (yes) {
      walkers.push(peer.actor)
      crossingPeople.add(peer.actor)
    } else {
      remove(walkers, peer.actor)
      crossingPeople.delete(peer.actor)
    }
  }
  function drop(peer) {
    onStreet(peer, false)
    peer.prop?.removeFromParent()
    peer.bag?.removeFromParent()
    quitarPulso(peer)
    release(peer.loan, false)
    peers.delete(peer.uid)
  }
  function update(poses) {
    restoreSeats()
    guests.length = 0
    p.guests = guests
    const active = new Map()
    for (const q of poses) {
      if (
        !position(q) ||
        !q.uid ||
        q.uid === state.uid ||
        (q.space && state.space && q.space !== state.space)
      )
        continue
      active.set(q.uid, q)
    }
    for (const peer of peers.values()) if (!active.has(peer.uid)) drop(peer)
    for (const [uid, q] of active) {
      if (!peers.has(uid)) peers.set(uid, { uid, player: p, actor: { remote: uid, staged: true, scale: 1 } })
      const peer = peers.get(uid)
      const car = updateCar(peer, q)
      if (car && q.drive && p.shared?.uid === uid) {
        passenger(q, p.shared.seat)
        seatGuest(car, p.shared.seat)
      }
    }
    for (const [uid, q] of active) {
      const peer = peers.get(uid)
      const v = q.rideId && (q.rideId === state.uid ? p.car : peers.get(q.rideId)?.loan?.car)
      if (q.drive || v || (peer.loan && peer.changing)) {
        onStreet(peer, false)
        if (peer.prop) peer.prop.visible = false
        if (peer.bag) peer.bag.visible = false
        if (peer.pulseRig) quitarPulso(peer)
        if (v) {
          seatGuest(v, q.seat)
          guests.push({ ...seatOn(v, q.seat), id: avatar(q.avatar) })
        }
        continue
      }
      const actor = peer.actor
      const height = finite(q.y, 1.715) - 1.715
      const ground = Math.abs(height) < 0.06 ? 0 : height
      Object.assign(actor, {
        id: avatar(q.avatar),
        x: q.x,
        z: q.z,
        a: q.a,
        platform: q.theater?.seat ? 0.05 : ground,
        fall: q.pulse?.out ? Math.min(1, (actor.fall || 0) + 0.045) : 0,
        seat: q.theater?.seat ? 2 : 0,
        noBlob: ground !== 0,
        walk: finite(q.walk),
        phase: finite(q.phase),
        left: null,
        right: null,
      })
      onStreet(peer, !q.theater?.seat && !q.seated && Math.abs(ground) < 0.55)
      if (!peer.street) guests.push(actor)
      if (peer.prop) peer.prop.visible = true
      hands(peer, q, actor, finite(state.time))
      backpack(peer, actor, finite(state.time))
    }
  }
  function clear() {
    restoreSeats()
    for (const peer of peers.values()) drop(peer)
    guests.length = 0
    p.guests = null
  }
  return { update, clear, snapshot, passenger }
}
