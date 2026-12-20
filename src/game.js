import { setStreetLighting } from './iluminacion.js'
import { incendio, limpiarIncendios } from './incendio.js'
import { salud, destruido, siniestros } from './desgaste.js'
import { inventario } from './mochila.js'
import { armarPuestos, puestoCerca } from './armerias.js'
import { defensa } from './pulso.js'
import { multijugador } from './amigos.js'
import { actividades } from './novedades.js'
import { wallet, voice, stopVoice } from './ciudadViva.js'
import { campeonato } from './campeon.js'
import { taxi } from './taxi.js'
import { comercios } from './comercios.js'
import { subte } from './subte.js'
import { rocaViaje } from './rocaViaje.js'
import { firstPerson } from './primeraPersona.js'
import { beginEvents, eventStep, eventPrompt, eventUse, festival, visitEvent, leaveEvents } from './calle.js'
import { reflectBus } from './salon.js'
import { busAction, busAtDoor, busPrompt, signalStop, walkAisle, followBus, visitBus } from './viaje.js'
import { eyeOffset, profile } from './dimensiones.js'
import { enLanus, alturaLanus } from './lanusPlano.js'
import { animarTren } from './lanusEstacion.js'
import { alturaConstitucion } from './constitucionEstacion.js'
import { jump, ground } from './salto.js'
import { elevator, resetLift, liftAction, useLift, walkTower } from './ascensor.js'
import { cockpit, instruments, cabinClip, cabinView } from './cabina.js'
import {
  advanceCar,
  onFoot,
  board,
  free,
  nearest,
  exchange,
  parkCurrent,
  ease,
  overlap,
  bodyGap,
  walkers,
} from './mobility.js'
import { modelOf, mount, body, axle, rim, stance } from './autos.js'
import {
  T,
  renderer,
  camera,
  assets,
  sky,
  finish,
  render,
  PI,
  TAU,
  clamp,
  mix,
  scene,
  Batch,
  u,
  textures,
  canvasTex,
  rearView,
  prepareWeather,
} from './engine.js'
import { city, adUpdate, collide, closest } from './city.js'
import { places as makePlaces, wave } from './places.js'
import { traffic, vehicles, moveTraffic, drawTraffic, models, routes } from './traffic.js'
import { initFX, effects } from './fx.js'
import { soundState, encounters, audioStep, sound, audible, horn, ding } from './audio.js'
import { initUI, showSpeed, baseMap, places, $, drawUI, mapDraw, toast } from './ui.js'
const player = {
  x: 9,
  z: -81,
  a: -0.099,
  pitch: 0.312,
  y: 1.71,
  jump: 0,
  jumpSpeed: 0,
  airborne: false,
  roof: null,
  speed: 0,
  drive: false,
  id: 0,
  model: 0,
  ride: '',
  indoors: false,
  look: 0,
}
const p = player,
  state = {
    hour: 18.56,
    rain: 0,
    sky: 2,
    auto: true,
    mode: '',
    time: 0,
    cycle: 4,
    fps: 0,
    scale: 1,
    live: false,
    status: '',
    quality: 'auto',
    sensitivity: 1,
    running: false,
  }
let waitingForPlay = location.hash === '#jugar',
  lastInput = performance.now(),
  idle = false,
  keys = {},
  joyX = 0,
  joyY = 0,
  clicked = false,
  locked = false,
  drag = false,
  driveCam = 0,
  prev = 0,
  hudTime = 0,
  adTime = 0,
  step = 0,
  action = '',
  frames = 0,
  measure = 0,
  trigger = 0,
  lastLook = 0,
  paused = false
const el = renderer.domElement
function pause(value) {
  paused = value
  resetKeys()
  $('#hud').classList.toggle('paused', value)
  if (value) document.exitPointerLock?.()
}
function resetKeys() {
  pulso?.release()
  keys = {}
  joyX = joyY = 0
  drag = false
  if ($('#pad i')) $('#pad i').style.transform = ''
}
function resize() {
  let w = innerWidth,
    h = innerHeight
  const ratio = Math.min(1.35, devicePixelRatio, Math.sqrt(2100000 / (w * h))) *
    (state.quality === 'auto' ? state.scale : Number(state.quality))
  // setPixelRatio also calls setSize. Set the drawing buffer once so a
  // change of adaptive resolution doesn't reallocate it twice.
  renderer.setDrawingBufferSize(w, h, ratio)
  camera.aspect = w / h
  camera.fov = w / h < 0.9 ? 76 : 64
  camera.updateProjectionMatrix()
}
function menu(mode = '') {
  resetKeys()
  if (mode === state.mode) mode = ''
  if (mode) document.exitPointerLock?.()
  state.mode = mode
  $('#menu').hidden = !mode
  $('#hud').hidden = !!mode
  for (let k of [
    'mapPanel',
    'controls',
    'climate',
    'streetPanel',
    'trucos',
    'amigos',
    'equipo',
    'brote',
    'mochila',
  ])
    $('#' + k).hidden = k !== mode
  if (mode)
    $('#menu h2').textContent = {
      mochila: 'Mochila',
      brote: 'Modo zombis',
      equipo: 'Elegí tu equipo',
      trucos: 'Trucos',
      amigos: 'Jugar con amigos',
      streetPanel: 'En la calle',
      mapPanel: 'Traslado rápido',
      controls: 'Controles',
      climate: 'Hora y clima',
    }[mode]
  if (mode) {
    $('#menu section').scrollTop = 0
    $('#close').focus({ preventScroll: true })
  }
  if (mode === 'trucos') {
    $('#clave').value = ''
    $('#codeStatus').textContent = fiesta.active
      ? 'Escribí muchachos para terminar el festejo.'
      : 'Escribí muchachos para vivir la final del Mundial.'
    $('#clave').focus()
  }
  if (mode === 'mochila') bag.show()
  if (mode === 'mapPanel') mapDraw($('#big'), p, true)
  if (mode === 'climate') {
    $('#roomWeather').hidden = !state.guest
    $('#hour').value = state.hour
    $('#autoTime').checked = state.auto
  }
}
let metro, roca, shops, cab, fiesta, online, pulso, bag
const local = () => (roca?.inside ? roca : metro.inside ? metro : shops.inside ? shops : null)
function nearDoor() {
  if (p.drive || p.transit || p.ride || p.change || p.shared) return null
  return local() || (shops.prompt() ? shops : metro.prompt() ? metro : roca?.prompt() ? roca : null)
}
function offer() {
  if (pulso?.active || p.airborne || p.jump) return ''
  if (p.shared || hands.blockingEvent || local()) return ''
  if (cab.active || cab.prompt()) return cab.prompt()
  return eventPrompt() || fiesta.prompt()
}
function respond() {
  if (pulso?.active || p.airborne || p.jump) return
  if (p.shared || local() || hands.blockingEvent) return
  if (cab.active || cab.prompt()) cab.use()
  else if (eventPrompt()) eventUse()
  else if (fiesta.prompt()) fiesta.use()
}
function setDestination(i) {
  if (!places[i]) return
  if (pulso?.z.active && enLanus(places[i][3]) !== (pulso.z.status.map==='lanus')) {
    toast('Terminá la partida o salí con Q para cambiar de mapa')
    return
  }
  ground(p)
  if (!pulso?.z.active && (places[i][6] !== 'armerias' || pulso?.defending)) pulso?.exit()
  online?.unride()
  hands?.reset()
  cab.leave()
  local()?.leave()
  stopVoice()
  leaveEvents()
  parkCurrent(p)
  p.impact = 0
  const alt = i === 8 ? cab.prepare() : null
  const [name, , x, z, a, pitch] = alt
    ? [alt.name, alt.detail, alt.x, alt.z, alt.a, alt.pitch || 0]
    : places[i]
  Object.assign(p, { x, z, a, pitch, y: 1.71, speed: 0, drive: false, ride: '', look: 0, indoors: false })
  if (i === 7 && !pulso?.z.active) visitBus(p)
  resetLift()
  pause(false)
  state.running = true
  menu()
  trigger = 0
  toast(i === 2 ? 'Güerrín · Móvil de TV a 10 m a la derecha' : name)
}
function vehicleAction() {
  if (p.change || p.ride || p.indoors) return null
  if (p.drive) return p.car
  const car = nearest(p)
  return destruido(car) ? null : car
}
function faceEscape(car) {
  // Look out from the car, so holding W actually clears the encirclement.
  if (!car) return
  const away = Math.atan2(p.x - car.x, p.z - car.z)
  let best = -Infinity,
    heading = away
  for (const turn of [0, -0.48, 0.48, -0.99, 0.99, -1.36, 1.36]) {
    const a = away + turn
    let room = 0
    for (const r of [0.64, 1.15, 1.9, 2.7]) {
      const x = p.x + r * Math.sin(a),
        z = p.z + r * Math.cos(a)
      if (!free(x, z, car) || pulso.z.list.some((o) => !o.dead && Math.hypot(x - o.x, z - o.z) < 0.61)) break
      room = r
    }
    if (room > best) {
      best = room
      heading = a
    }
    if (room === 2.7) break
  }
  Object.assign(p, { a: heading, look: 0, pitch: -0.08 })
}
function abandonWreck() {
  if (p.bus || p.transit) {
    const o = p.car || p.transit.o
    Object.assign(o, {speed: 0, driven:false, occupied:false, parked:true})
    Object.assign(p,{car:null,bus:false,transit:null,speed:0,drive:false,y:1.715})
    driveCam=0
    for(const side of [-1,1])for(let i=0;i<12;i++) {
      const [x,z] = mount(o,2.11*side,4.84-i*.86)
      if (!free(x,z,o)) continue
      Object.assign(p,{x,z})
      faceEscape(o)
      return
    }
    ;[p.x,p.z] = mount(o,2.2,0)
    return
  }
  if (p.shared) {
    const car = p.shared.car
    online.unride()
    faceEscape(car)
    return
  }
  if (!p.drive || p.change) return
  const o = p.car
  p.speed = o.speed = 0
  if (board(p, o)) exchange(p, 0)
  else {
    // If both doors are blocked, find a clear landing around the bumper.
    parkCurrent(p)
    search: for (let radius = 1.55; radius < 8; radius += 0.48) {
      for (let j = 0; j < 16; j++) {
        const [x, z] = mount(o, radius * Math.cos((j * PI) / 8), radius * Math.sin((j * PI) / 8))
        if (bodyGap(o, x, z) < 0.4 || !free(x, z, o)) continue
        Object.assign(p, { x, z, look: 0, pitch: 0, y: 1.715 })
        faceEscape(o)
        break search
      }
    }
  }
  driveCam = 0
}
function guerrin() {
  if (p.indoors && !local() && p.z < 23 && p.x > -404 && !hands.carrying) return 'Pedir una porción'
  if (Math.abs(p.x + 402) < 5 && p.z > 5 && p.z < 12.5) return 'Entrar a Güerrín'
  return ''
}
function pizza() {
  if (p.indoors) hands.take('pizza')
  else Object.assign(p, { x: -402, z: 13.36, a: 0.17, pitch: -0.06 })
  resetKeys()
}
function supplyAvailable() {
  return (
    !p.drive &&
    !p.shared &&
    !p.change &&
    !p.indoors &&
    !p.ride &&
    !p.transit &&
    !hands.carrying &&
    !hands.busy &&
    !cab.locked &&
    !pulso.defending &&
    puestoCerca(p)
  )
}
function environment() {
  p.indoors = !!local() || (p.x > -406.4 && p.x < -397.5 && p.z > 12.45 && p.z < 31.6)
  if (p.airborne || p.jump) return ''
  if (pulso?.z.active) {
    if (pulso.z.stopped || p.change) return ''
    if (p.shared || p.drive) {
      if (pulso.z.status.carHP === 0) return 'Salir del auto'
      return p.shared ? online.prompt() : Math.abs(p.speed) <= 1.25 ? 'Bajar del auto' : ''
    }
    if (hands.carrying) return ''
    const rescue = pulso.z.rescuePrompt()
    if (rescue) return rescue
    if (supplyAvailable()) return pulso.supplyPrompt()
    const snack = eventPrompt('cafe') || guerrin()
    if (snack) return snack + (snack.startsWith('Pedir') && pulso.z.status.bites ? ' · +1 vida' : '')
    const ride = online?.prompt()
    if (ride) return ride
    const car = vehicleAction()
    if (!car || !pulso.z.health(car)) return ''
    return 'Subir al ' + models[modelOf(car.id)] + ' · ' + Math.ceil(pulso.z.health(car)) + '%'
  }
  if (supplyAvailable()) return pulso.supplyPrompt()
  if (pulso?.active || hands.busy || cab.locked) return ''
  const shared = online?.prompt()
  if (p.shared || shared) return shared || ''
  const visit = nearDoor()
  if (visit) return visit.prompt()
  if (p.bus || p.transit) return busPrompt(p)
  const bus = busAtDoor(p)
  if (bus) return busPrompt(p, bus)
  if (p.ride) return liftAction(p)
  if (p.change) return ''
  const car = vehicleAction()
  if (p.drive) return Math.abs(p.speed) < 1.25 ? 'Bajar del auto' : ''
  if (car) return 'Subir al ' + models[modelOf(car.id)] + (salud(car)<100?' · '+ Math.ceil(salud(car))+'%':'')
  return guerrin()
}
function interact() {
  if (p.airborne || p.jump) return
  const outbreak = pulso?.z.active
  if (outbreak) {
    if (pulso.z.stopped || p.change) return
    if ((p.drive || p.shared) && pulso.z.status.carHP === 0) return abandonWreck()
  } else if (pulso?.active && !supplyAvailable()) return
  if (hands.busy) return
  action = environment()
  if (p.change || cab.locked) return
  if (outbreak && !p.drive && !p.shared && !hands.carrying && pulso.z.rescue()) return resetKeys()
  if (supplyAvailable()) {
    pulso.resupply()
    return resetKeys()
  }
  if (outbreak && !p.drive && !p.shared) {
    if (hands.carrying) return
    if (eventUse('cafe')) return resetKeys()
    if (guerrin()) return pizza()
  }
  if (online?.use()) {
    resetKeys()
    return
  }
  const visit = !outbreak && nearDoor()
  if (visit) {
    visit.use()
    resetKeys()
    return
  }
  const bus = !outbreak && busAtDoor(p)
  if (bus || p.bus || p.transit) {
    busAction(p, bus, toast)
    driveCam = p.bus ? 1 : 0
    resetKeys()
    return
  }
  const car = vehicleAction()
  if (outbreak && (!car || !pulso.z.health(car))) {
    pulso.z.hint(car ? 'Auto destruido · Buscá otro' : 'Acercate a un auto detenido')
    return
  }
  if (car) {
    if (p.drive && Math.abs(p.speed) > 1.25) {
      if (outbreak) pulso.z.hint('Frená para bajar')
      else toast('Frená para bajar')
      return
    }
    if (board(p, car)) {
      if (p.drive) cab.leave()
      resetKeys()
      driveCam = 0
      exchange(p, 0)
    } else if (outbreak) pulso.z.hint('Acercate a una puerta con espacio libre')
    else toast('Acercate a una puerta con espacio libre')
    return
  }
  if (p.ride) {
    if (action) useLift(p)
    return
  }
  if (!action) {
    if (p.indoors) {
      toast(hands.ready() ? 'Hacé clic para terminar tu pedido' : 'Acercate al mostrador de Güerrín')
      return
    }
    toast('Acercate a un auto o a la puerta delantera del colectivo')
    return
  }
  if (guerrin()) pizza()
}
function jumpOnFoot() {
  if (state.mode || paused || local() || hands.busy || hands.carrying || cab.locked) return
  if (pulso.z.active && (pulso.z.stopped || pulso.z.status.rescue)) return
  if (pulso.active && keys.KeyC) return
  jump(p)
}
function locomotion(dt) {
  if (hands.locked) return 0
  const outbreak = pulso?.z.active
  if (outbreak && pulso.z.stopped) {
    ground(p)
    if (p.drive) p.speed = p.car.speed = 0
    return 0
  }
  if (!outbreak && !p.change && destruido(p.car || p.shared?.car || p.transit?.o)) {
    cab.leave()
    abandonWreck()
    toast('Vehículo destruido')
  }
  if (outbreak && pulso.z.status.wreckTime >= 1.6 && !p.change && (p.shared || p.drive)) abandonWreck()
  if (p.shared) {
    p.look = clamp(p.look + dt * 1.9 * (!!keys.ArrowLeft - !!keys.ArrowRight), -PI, PI)
    p.pitch = clamp(p.pitch + dt * 1.3 * (!!keys.ArrowUp - !!keys.ArrowDown), -1.4, 1.4)
    return 0
  }
  if (p.change) {
    const wreck = outbreak && pulso.z.status.carHP === 0 && p.change.exit && p.change.o
    exchange(p, dt * (outbreak ? (wreck ? 2.6 : 1.55) : 1))
    if (wreck && !p.change) faceEscape(wreck)
    return 0
  }
  if (p.impact) p.impact = Math.max(0, p.impact - dt * 0.48)
  let f = clamp(+!!keys.KeyW - +!!keys.KeyS - joyY, -1, 1),
    r = clamp(+!!keys.KeyD - +!!keys.KeyA + joyX, -1, 1),
    sprint = !pulso?.slow && (keys.ShiftLeft || keys.ShiftRight)
  if (!p.drive) {
    p.a += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * dt * 1.9
    p.pitch = clamp(p.pitch + ((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * dt * 1.34, -1.5, 1.5)
    if (local()) return local().move(dt, f, r, sprint)
    if (p.transit) return walkAisle(p, dt, f, r)
    if (p.ride) {
      if (p.ride === 'spiral' || p.ride === 'down') {
        p.look = clamp(p.look + dt * 1.9 * ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)), -PI, PI)
        if (state.time - lastLook > 1.8 && Math.abs(f) > 0.01 && !keys.ArrowLeft && !keys.ArrowRight)
          p.look = mix(p.look, 0, dt * 2)
      }
      return walkTower(p, dt, f, r, sprint)
    }
    let speed = (sprint ? 6.7 : pulso?.slow ? 1.86 : 3.25) / Math.max(Math.hypot(f, r), 1)
    const dx = (f * Math.sin(p.a) - r * Math.cos(p.a)) * speed,
      dz = (f * Math.cos(p.a) + r * Math.sin(p.a)) * speed
    let [X, Z] = collide(p.x + dx * dt, p.z + dz * dt, 0.31)
    if (pulso?.z.active) [X, Z] = pulso.z.avoid(X, Z)
    ;[p.x, p.z] = onFoot(X, Z, p.x, p.z, p, dt)
    if (!outbreak && p.x >= -3.44 && p.x < -3 && Math.abs(p.z) < 0.607) {
      ground(p)
      p.ride = 'steps'
      p.look = 0
      p.pitch = 0
      return walkTower(p, 0, f, r, sprint)
    }
    const walking = !p.airborne && Math.hypot(dx, dz) > 0.1
    step += walking ? dt * (sprint ? 14 : 10) : 0
    p.y =
      1.715 + alturaLanus(p.x,p.z) + alturaConstitucion(p.x,p.z) +
      ([186, 224, -183, -216].some((z) => Math.abs(p.x + 0.026 * z) < 3 && Math.abs(p.z - z) < 15.5)
        ? 0.39
        : 0) +
      (walking ? (pulso?.slow ? 0.009 : 0.036) * Math.sin(step) : 0)
    if (!pulso?.active && walking && p.pitch > 0.22) p.pitch = mix(p.pitch, 0.04, dt * 2.7)
    return walking ? (sprint ? 0.27 : 0.39) : 0
  }
  if (cab.locked || destruido(p.car)) {
    p.speed = p.car.speed = 0
    return 0
  }
  f = clamp(f + +!!keys.ArrowUp - +!!keys.ArrowDown, -1, 1)
  r = clamp(r + +!!keys.ArrowRight - +!!keys.ArrowLeft, -1, 1)
  let acc =
    f * (p.speed * f < 0 ? (p.bus ? 7 : 12) : p.bus ? 3.5 : 6.9) -
    Math.sign(p.speed) * (keys.Space ? 18 : 1.05 + p.speed * p.speed * 0.006)
  let v = clamp(p.speed + acc * dt, p.bus ? -4 : -7, p.bus ? 17 : 25)
  if ((!f || keys.Space) && v * p.speed <= 0) v = 0
  p.steer = mix(p.steer || 0, -r * 0.51, clamp(dt * 9))
  const a =
    p.a +
    dt *
      clamp((v * Math.tan(p.steer)) / (p.bus ? 6.523 : (profile(p.id)?.wheelbase ?? 2.65)), -1.42, 1.42) *
      (1 - 0.012 * Math.abs(v))
  if (state.time - lastLook > 1.7 && !(driveCam === 1 && Math.abs(v) < 0.1)) p.look = mix(p.look, 0, dt * 3.4)
  // Preserve the colectivo's reduced speed away from the road.
  if (p.bus && Math.abs(v) > 5) {
    const { road, d } = closest(p.x, p.z)
    if (d > road.w / 2 + 1 && !road.ped) v *= 0.85
  }
  advanceCar(p, v, a, dt)
  return 0
}
let dash, hands
function cameraUpdate() {
  u.headlight.value.set(p.x, p.z, p.drive ? Math.sin(p.a) : 0, p.drive ? Math.cos(p.a) : 0)
  const passenger = p.shared?.car
  const interior =
    (passenger?.bus ? passenger : null) || p.transit?.o || (p.bus && driveCam === 1 ? p.car : null)
  if (interior) u.busSpace.value.set(interior.x, interior.z, Math.sin(interior.a), Math.cos(interior.a))
  else u.busSpace.value.set(0, 0, 0, 0)
  if (p.bus) u.headlight.value.set(...mount(p, 0, 4.91), Math.sin(p.a), Math.cos(p.a))
  dash.visible = (!!passenger && !passenger.bus) || (!p.bus && !p.change && p.drive && driveCam === 1)
  cabinClip(dash.visible)
  if (p.change) {
    const { o, s, t, duration, exit } = p.change
    const k = ease((t - duration + 0.48) / 0.48)
    let [X, Z] = mount(o, s * (5.35 - 0.48 * ease(t / 2)), -2.35 + t * 0.24)
    const [xx, zz] = mount(o, s * 0.65, 0)
    for (let v = 0.1; v < 1; v += 0.06) {
      let x = mix(xx, X, v),
        z = mix(zz, Z, v),
        [a, b] = collide(x, z, 0.21)
      if (Math.hypot(x - a, z - b) > 0.017) {
        X = mix(xx, X, v - 0.07)
        Z = mix(zz, Z, v - 0.07)
        break
      }
    }
    // Lift the view over a neighbouring lane instead of obscuring the open door.
    if (p.change.lift == null) {
      p.change.lift = 0
      for (const neighbour of vehicles) {
        if (neighbour === o || Math.abs(neighbour.x - xx) > 12 || Math.abs(neighbour.z - zz) > 12) continue
        for (let v = 0.23; v < 1; v += 0.1)
          if (bodyGap(neighbour, mix(xx, X, v), mix(zz, Z, v)) < 0.53) {
            p.change.lift = Math.max(p.change.lift, neighbour.bus ? 4.7 : 1.96)
          }
      }
    }
    const [endX, endZ] = exit ? mount(o, s * 1.78, -0.24) : mount(o, 0, -6.72)
    camera.position.set(mix(X, endX, k), mix(2.16 + p.change.lift, exit ? 1.715 : 3.38, k), mix(Z, endZ, k))
    const [x, z] = exit ? mount(o, 0.35, 0.37) : mount(o, 0, 4.55)
    camera.lookAt(mix(xx, x, k), mix(0.848, exit ? 1.53 : 0.59, k), mix(zz, z, k))
    return
  }
  if (dash.visible) {
    const driver = passenger || p
    dash.rotation.y = driver.a
    dash.position.set(driver.x, eyeOffset(driver.id), driver.z)
    instruments(passenger ? { ...driver, model: p.shared.model, car: driver } : p, state)
  }
  let hit = p.impact ? Math.sin(p.impact * PI) ** 0.68 : 0
  let yaw = p.a + p.look + (p.drive && driveCam === 0 ? hit * 0.69 : 0),
    pitch = p.pitch
  camera.position.set(p.x, p.y + p.jump, p.z)
  if (passenger && !passenger.bus) pitch = cabinView(passenger, p.shared.seat, p.look, p.pitch)
  if (p.drive) {
    if (driveCam === 0) {
      let d = p.bus ? 13.8 : 6.72 + ((profile(p.id)?.length ?? 4.364) - 4.364) * 0.5
      for (let t = 1; t < d; t += 0.5) {
        const x = p.x - Math.sin(yaw) * t,
          z = p.z - Math.cos(yaw) * t
        let [X, Z] = collide(x, z, 0.28)
        if (Math.hypot(x - X, z - Z) > 0.01) {
          d = Math.max(1, t - 0.4)
          break
        }
      }
      camera.position.set(
        p.x - d * Math.sin(yaw) + (p.bus ? 1.32 * Math.cos(yaw) : 0),
        1.8 + eyeOffset(p.id) + d * 0.235 + hit * 1.75,
        p.z - d * Math.cos(yaw) - (p.bus ? 1.32 * Math.sin(yaw) : 0),
      )
      if (p.bus) yaw -= 0.109
      pitch = clamp(-0.243 + p.pitch - 0.168 * hit, -0.7, 0.38)
    } else if (p.bus) {
      // Rotate about the neck and lean into the aisle to look past the seat.
      const turn = Math.abs(p.look)
      const side = ease((turn - 0.14) / 1.52)
      const back = ease((turn - 1.36) / 1.37)
      const lean = 0.42 * back + 0.073 * Math.max(0, -Math.sin(p.look)) * (1 - back)
      const [x, z] = mount(p, 0.654 - lean, 4.304 + 0.087 * back)
      camera.position.set(x, 1.924 + 0.038 * side + 0.043 * back, z)
      pitch -= 0.29 - 0.092 * side - 0.059 * back
    } else {
      pitch = cabinView(p, -1, p.look, p.pitch)
    }
  }
  camera.rotation.set(pitch, yaw + PI, 0, 'YXZ')
}
function look(dx, dy) {
  if (state.mode || paused || p.change || hands.locked) return
  dx *= state.sensitivity
  dy *= state.sensitivity
  const k = 0.00255 * (pulso?.active ? pulso.look(dx, dy) : 1)
  if (p.shared || p.drive || p.ride === 'spiral' || p.ride === 'down') {
    p.look = clamp(p.look - dx * k, -PI, PI)
    lastLook = state.time
  } else p.a -= dx * k
  p.pitch = clamp(p.pitch - dy * k, -1.5, 1.5)
}
function unlockAudio() {
  if (!clicked) {
    clicked = true
    sound(true)
  }
}
let nextUpdate = 0,
  requestId = 0
function standalone(field) {
  if (state.guest && field) state[field] = true
  state.live = false
  state.status = ''
  requestId++
}
function localHour() {
  let [h, m, s] = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
    .format(new Date())
    .split(':')
    .map(Number)
  return (h + m / 60 + s / 3600) % 24
}
async function currentWeather() {
  const id = ++requestId
  nextUpdate = Date.now() + 900000
  state.status = 'Consultando Open-Meteo…'
  try {
    const res = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=-34.60371&longitude=-58.38163&current=temperature_2m,precipitation,cloud_cover,weather_code',
      { signal: AbortSignal.timeout(8000) },
    )
    if (!res.ok) throw new Error()
    const { current: c } = await res.json()
    if (id !== requestId || (state.guest && !state.personalSky)) return
    if (!Number.isFinite(c.temperature_2m)) throw new Error()
    state.live = true
    state.auto = false
    state.hour = localHour()
    state.clouds = clamp(c.cloud_cover / 100)
    state.sky = c.precipitation > 0 || c.weather_code >= 51 ? 1 : 0
    state.status =
      Math.round(c.temperature_2m) +
      ' °C · ' +
      (state.sky ? 'Lluvia' : state.clouds > 0.6 ? 'Nublado' : 'Sin lluvia') +
      ' · Open-Meteo · Actualización cada 15 min'
  } catch {
    if (id !== requestId) return
    state.status = 'Sin datos de Open-Meteo. Continúa el clima de la demo.'
    state.live = false
  }
}
function toggleCamera() {
  if (!p.drive || p.change || paused || state.mode) return
  driveCam = 1 - driveCam
  p.look = p.pitch = 0
}
function bindLookSetting() {
  const slider = $('#sensitivity')
  const key = 'baires-sensibilidad'
  function apply(save) {
    state.sensitivity = slider.valueAsNumber / 100
    $('#sensitivityValue').value = slider.value + ' %'
    slider.setAttribute('aria-valuetext', slider.value + ' %')
    if (save) {
      try {
        localStorage.setItem(key, slider.value)
      } catch {}
    }
  }
  try {
    const saved = Number(localStorage.getItem(key))
    if (saved >= Number(slider.min) && saved <= Number(slider.max)) slider.value = String(saved)
  } catch {}
  apply(false)
  slider.oninput = () => apply(true)
  $('#resetLook').onclick = () => {
    slider.value = slider.defaultValue
    apply(true)
  }
}
function bind() {
  bindLookSetting()
  $('#cam').onclick = toggleCamera
  $('#roomWeather').onclick = () => {
    standalone()
    state.personalSky = state.personalHour = false
  }
  $('#live').onclick = () => {
    if (state.guest) state.personalSky = state.personalHour = true
    if (state.live) {
      standalone('personalHour')
      state.auto = true
    } else currentWeather()
  }
  for (const event of ['keydown', 'pointerdown', 'pointermove', 'touchstart', 'focus'])
    window.addEventListener(event, () => {
      lastInput = performance.now()
      if (event !== 'pointermove') waitingForPlay = false
      if (idle) {
        idle = false
        requestAnimationFrame(frame)
      }
    })
  window.addEventListener('resize', resize)
  window.addEventListener('blur', resetKeys)
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === el
    if (!locked) pulso.release()
  })
  el.addEventListener('contextmenu', (e) => {
    if (pulso.active) e.preventDefault()
  })
  el.addEventListener('mousedown', (e) => {
    if (!e.sourceCapabilities?.firesTouchEvents) pulso.press(e.button, true)
  })
  window.addEventListener('mouseup', (e) => pulso.press(e.button, false))
  el.addEventListener(
    'wheel',
    (e) => {
      if (!state.mode && !paused && e.deltaY && !e.ctrlKey) {
        e.preventDefault()
        pulso.wheel(e.deltaY)
      }
    },
    { passive: false },
  )
  let tap = null
  el.addEventListener('pointerdown', (e) => {
    if (paused || state.mode) return
    tap =
      (!pulso.active || pulso.z.active) && e.button === 0 && hands.ready()
        ? { id: e.pointerId, t: performance.now(), distance: 0 }
        : null
    if (document.pointerLockElement) return
    unlockAudio()
    drag = true
    // A second click can arrive while Chrome is switching to pointer lock.
    try {
      el.setPointerCapture?.(e.pointerId)
    } catch (error) {
      if (error.name !== 'InvalidStateError') throw error
    }
  })
  el.addEventListener('pointerup', (e) => {
    drag = false
    if (paused || state.mode) {
      tap = null
      return
    }
    const eat = tap?.id === e.pointerId && tap.distance < 9 && performance.now() - tap.t < 600
    tap = null
    if (eat && hands.consume()) return
    if (hands.busy) return
    if (e.pointerType === 'mouse' && !locked && !state.mode) el.requestPointerLock?.()?.catch(() => {})
  })
  el.addEventListener('pointercancel', () => {
    tap = null
    drag = false
  })
  document.addEventListener('pointermove', (e) => {
    if (tap?.id === e.pointerId) tap.distance += Math.hypot(e.movementX, e.movementY)
    if ((locked || drag) && e.target === el) look(e.movementX, e.movementY)
  })
  const gameKey = (e) => e.code.replace(/^Numpad(?=\d$)/, 'Digit')
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const k = gameKey(e)
    if (k === 'Escape') {
      menu()
      pause(false)
      return
    }
    if (state.mode === 'trucos' || state.mode === 'amigos') return
    if (state.mode === 'mochila') {
      if (!e.repeat && k === 'KeyI') menu()
      else if (!e.repeat && k === 'KeyE') bag.store()
      else if (!e.repeat && /^Digit[1-6]$/.test(k)) bag.select(+k.at(-1) - 1)
      return
    }
    if (!state.mode && k === 'KeyI') {
      if (!e.repeat) bag.open()
      return
    }
    if (state.mode === 'controls' && k !== 'KeyH' && e.target.closest?.('#lookSetting')) return
    if (state.mode === 'brote') {
      if (!e.repeat && k === 'KeyZ') menu()
      else if (!e.repeat && k === 'KeyN') {
        state.requestZ = true
        menu('amigos')
      } else if (!e.repeat && k === 'KeyQ' && pulso.z.active) {
        menu()
        pulso.exit()
      } else if (!e.repeat && /^Digit[12345]$/.test(k)) $('#brote [data-level="' + k.at(-1) + '"]')?.click()
      else if (!e.repeat && k === 'Enter' && document.activeElement === $('#close')) {
        e.preventDefault()
        $('#z-start').click()
      }
      return
    }
    if (state.mode === 'equipo') {
      if (k === 'Tab' || k === 'KeyQ' || /^Digit[1-6]$/.test(k)) {
        e.preventDefault()
        if (e.repeat) return
        if (k === 'Tab') menu()
        else if (k === 'KeyQ') {
          if ($('#p-store').disabled) menu()
          else $('#p-store').click()
        } else {
          menu()
          pulso.choose(Number(k.at(-1)) - 1)
        }
      }
      return
    }
    if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault()
    keys[k] = true
    if (e.repeat) return
    unlockAudio()
    if (!state.mode && !paused && pulso.z.active) {
      if (k === 'Space' && hands.consume()) return
      if (k === 'KeyF' && eventPrompt('cafe')) return interact()
    }
    if (!state.mode && !paused && k === 'KeyE' && supplyAvailable()) return interact()
    if (!state.mode && !paused && pulso.key(k)) {
      e.preventDefault()
      return
    }
    if (k === 'KeyG') {
      e.preventDefault()
      return menu('trucos')
    }
    if (k === 'KeyY' && online?.status.room) {
      e.preventDefault()
      menu('amigos')
      $('#mensaje').focus()
      return
    }
    if (k === 'KeyN') {
      e.preventDefault()
      return menu('amigos')
    }
    if (k === 'KeyJ') return menu('streetPanel')
    if (k === 'KeyM') return menu('mapPanel')
    if (k === 'KeyH') return menu('controls')
    if (k === 'KeyT') return menu('climate')
    if (state.mode) return
    if (k === 'KeyP') {
      pause(!paused)
      return
    }
    if (paused) return
    if (k === 'Space' && hands.consume()) return
    if (k === 'KeyF') respond()
    if (k === 'Space' && !p.drive) jumpOnFoot()
    if (k === 'KeyE') interact()
    if (k === 'KeyC') toggleCamera()
    if (k === 'KeyB') p.transit ? signalStop(p) : horn()
    if (k === 'KeyR') {
      standalone('personalSky')
      state.sky = state.rain > 0.35 ? 0 : 1
      toast(state.sky ? 'Lluvia' : 'Despejado')
    }
    if (k === 'KeyL') {
      standalone('personalHour')
      state.hour = [8, 14, 18.65, 22].find((h) => h > state.hour + 0.2) ?? 8
    }
    if (k === 'KeyX') $('#hud').hidden = !$('#hud').hidden
  })
  window.addEventListener('keyup', (e) => {
    keys[gameKey(e)] = false
  })
  $('#clock').onclick = () => menu('climate')
  $('#toWork').onclick = () => menu('mapPanel')
  $('#toCode').onclick = () => menu('trucos')
  $('#online').onclick = () => menu('amigos')
  $('#trucos').onsubmit = (e) => {
    e.preventDefault()
    if ($('#clave').value.trim().toLowerCase() !== 'muchachos') {
      $('#codeStatus').textContent = 'Código desconocido. Probá con muchachos.'
      $('#clave').select()
      return
    }
    unlockAudio()
    menu()
    pause(false)
    fiesta.toggle()
    online?.celebrate()
  }
  $('#help').onclick = () => menu('controls')
  $('#radar').onclick = () => menu('mapPanel')
  $('#close').onclick = () => menu()
  $('#menu').onclick = (e) => {
    if (e.target === $('#menu')) menu()
  }
  $('#street').onclick = () => menu('streetPanel')
  $('#consume').onclick = () => {
    if (!paused && !state.mode) {
      unlockAudio()
      hands.consume()
    }
  }
  $('#eventUse').onclick = () => {
    if (!paused && !state.mode && !hands.blockingEvent) {
      unlockAudio()
      respond()
    }
  }
  for (const button of document.querySelectorAll('[data-scene]')) {
    button.onclick = () => {
      unlockAudio()
      if (pulso.z.active && button.dataset.scene === 'cafe') {
        setDestination(Number($('#dest [data-group="cafe"]').dataset.to))
        return
      }
      pulso.exit()
      setDestination(0)
      visitEvent(button.dataset.scene, p)
      $('#notice').classList.remove('seen')
    }
  }
  $('#sound').onclick = () => {
    clicked = true
    sound(!audible)
  }
  $('#interact').onclick = () => {
    if (!paused) {
      unlockAudio()
      interact()
    }
  }
  $('#full').onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen().catch(() => toast('Usá F11 para pantalla completa'))
  document.querySelectorAll('[data-to]').forEach(
    (b) =>
      (b.onclick = () => {
        unlockAudio()
        setDestination(+b.dataset.to)
      }),
  )
  document.querySelectorAll('[data-hour]').forEach(
    (b) =>
      (b.onclick = () => {
        standalone('personalHour')
        state.hour = +b.dataset.hour
        $('#hour').value = state.hour
      }),
  )
  document.querySelectorAll('[data-sky]').forEach(
    (b) =>
      (b.onclick = () => {
        standalone('personalSky')
        state.sky = +b.dataset.sky
      }),
  )
  $('#hour').oninput = (e) => {
    standalone('personalHour')
    state.hour = +e.target.value
    state.auto = false
  }
  $('#autoTime').onchange = (e) => {
    standalone('personalHour')
    state.auto = e.target.checked
  }
  $('#quality').onchange = (e) => {
    state.quality = e.target.value
    resize()
  }
  const pad = $('#pad'),
    joy = (e) => {
      let r = pad.getBoundingClientRect(),
        x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height / 2,
        d = Math.max(Math.hypot(x, y), 35)
      joyX = x / d
      joyY = y / d
      $('#pad i').style.transform = 'translate(' + joyX * 33 + 'px,' + joyY * 33 + 'px)'
    }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    joy(e)
    unlockAudio()
  }
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) joy(e)
  }
  pad.onpointerup = pad.onpointercancel = resetKeys
  $('#touchRun').onpointerdown = (e) => {
    e.target.setPointerCapture(e.pointerId)
    keys.ShiftLeft = true
    keys.Space = true
  }
  $('#touchRun').onpointerup = $('#touchRun').onpointercancel = () => (keys.ShiftLeft = keys.Space = false)
}
let pendingResize = false
// Hidden tabs lose animation frames. Keep the shared simulation moving at
// the browser's background timer cadence, without rendering the city.
let sleepTimer
document.addEventListener('visibilitychange', () => {
  clearInterval(sleepTimer)
  if (!document.hidden) {
    prev = performance.now()
    return
  }
  resetKeys()
  let then = performance.now()
  sleepTimer = setInterval(() => {
    const now = performance.now()
    const elapsed = Math.min(1.25, (now - then) / 1000)
    then = now
    if (!online?.active || !pulso?.z.active) return
    online.tick(elapsed, 0)
    pulso.tick(0, 0, {}, elapsed)
  }, 250)
})

let garageMission = ''
function frame(now) {
  if (pendingResize) {
    resize()
    pendingResize = false
  }
  let dt = clamp((now - prev) / 1000, 0, 0.08)
  prev = now
  if (document.hidden) {
    requestAnimationFrame(frame)
    return
  }
  if (!(online?.active && pulso.z.active) && now - lastInput > 180000 && !Object.values(keys).some(Boolean) && !p.ride && !p.shared) {
    idle = true
    return
  }
  let walk = 0
  if (waitingForPlay && frames > 0) {
    idle = true
    return
  }
  if (!paused && !state.mode) {
    state.time += dt
    state.cycle = (state.cycle + dt) % 24
    if (state.auto && (!state.guest || state.personalHour)) state.hour = (state.hour + dt * 0.014) % 24
    for (let j = 0, n = Math.ceil(dt / 0.032); j < n; j++) {
      walk = locomotion(dt / n)
      moveTraffic(dt / n, state.cycle, p)
      followBus(p)
    }
  }
  if (!paused) {
    if (state.live && (!state.guest || state.personalSky)) {
      if (now - hudTime > 85) state.hour = localHour()
      if (Date.now() > nextUpdate) currentWeather()
    }
    u.clouds.value = mix(
      u.clouds.value,
      state.live || (state.guest && !state.personalSky) ? state.clouds : 0,
      Math.min(dt, 1),
    )
    let target =
      state.guest && !state.personalSky
        ? state.rain
        : state.sky === 2
          ? state.time % 187 > 118
            ? 1
            : 0
          : state.sky
    state.rain = mix(state.rain, target, Math.min(dt * 1.35, 1))
    if (Math.abs(state.rain - target) < 0.001) state.rain = target
    if (fiesta.active && !enLanus(p.z) && state.time - adTime > 0.21) {
      adUpdate(state.time, fiesta.broadcast)
      adTime = state.time
    }
    wave(state.time)
  }
  if (!paused && !state.mode) {
    hands.tick(dt, walk)
    cab.tick(dt)
    metro.tick(dt)
    roca.tick(dt)
    shops.tick(dt)
    fiesta.tick(dt)
  }
  state.taxiReserved = cab.reservesSeat
  p.taxiTarget = cab.target
  p.localLabel = local()?.label || ''
  const indoors = !!local()
  if (indoors) p.indoors = true
  const attr = indoors ? 'yes' : 'no'
  if ($('#hud').dataset.local !== attr) $('#hud').dataset.local = attr
  state.space = roca.inside
    ? roca.space
    : metro.inside
    ? metro.space || 'metro-' + metro.status.station
    : shops.inside
      ? 'local-' + shops.status.name + '-' + shops.status.place
      : 'calle'
  state.handMode = hands.status.mode
  if (online?.active) {
    const journey = metro.inside ? metro.status : null,
      show = shops.inside ? shops.status : null
    state.train = journey?.paid
      ? { phase: journey.phase, dir: journey.dir, time: journey.trainT, leg: journey.leg }
      : null
    state.theater = show?.place === 'platea' ? { time: show.elapsed, seat: show.seated } : null
  }
  online?.tick(dt, walk)
  state.outbreak = pulso.z.active
  eventStep(p, state, dt, paused || !!state.mode)
  cameraUpdate()
  animarTren(state.time)
  setStreetLighting(enLanus(p.z))
  pulso.tick(paused || state.mode ? 0 : dt, walk, keys, online?.active ? dt : 0)
  if (pulso.z.active && pulso.z.stopped && hands.carrying) hands.reset(true)
  $('#hud').toggleAttribute('data-food', pulso.z.active && hands.carrying)
  if (!pulso.active || hands.carrying) hands.lean()
  if (!pulso.active && !p.airborne && !p.jump) fiesta.lean()
  showSpeed(p)
  if (garageMission !== pulso.z.status.mission) {
    limpiarIncendios()
    garageMission = pulso.z.status.mission
  }
  if (siniestros()) incendio(vehicles, p, paused || (state.mode && !online?.active) ? 0 : dt, salud)
  drawTraffic(p, p.drive && driveCam === 1)
  const tunnel = alturaLanus(p.x,p.z)<-3.55
  effects(dt, indoors || tunnel ? 0 : state.rain, p.indoors || !!p.ride || tunnel)
  const riding = p.shared || p.drive
  const economy = state.quality === '.55' || (state.quality === 'auto' && (state.scale < 0.81 || (state.fps > 0 && state.fps < 43)))
  if (dash.visible && Math.abs(p.look) < 1.87)
    rearView(dash, p.shared?.car || p, economy || (!!riding && state.fps < 45))
  reflectBus(
    renderer,
    p.bus && driveCam === 1 ? p.car : p.shared?.bus ? p.shared.car : p.transit?.o,
    state.time,
  )
  render(indoors ? 13 : state.hour, indoors || tunnel ? 0 : state.rain, state.time, state.cycle, economy)
  online?.labels()
  if (pulso.active && !p.drive && !p.shared && !p.change && !hands.carrying) pulso.draw()
  else hands.draw(driveCam === 1)
  if (hudTime === 0 || now - hudTime > 85) {
    action = environment()
    $('#hud').toggleAttribute('data-supply', !!action && !!supplyAvailable())
    drawUI(p, state, action, audible)
    const act = offer()
    $('#eventUse').hidden = !act
    if (act && $('#eventUse span').textContent !== act) $('#eventUse span').textContent = act
    let near = 0
    for (let o of vehicles) if (Math.abs(o.x-p.x)<28 && Math.abs(o.z-p.z)<28)
      near = Math.max(near, clamp(1 - Math.hypot(o.x - p.x, o.z - p.z) / 28))
    encounters(p, walkers, state.time)
    audioStep(p, near, state.sky === 0 ? 0 : state.rain, state.time, walk)
    hudTime = now
  }
  frames++
  if (now - measure >= 1800) {
    state.fps = (frames * 1000) / (now - measure)
    if (measure && state.quality === 'auto' && state.time > 2) {
      let s = state.scale
      if (state.fps < (riding ? 43 : 36)) s = Math.max(0.55, s - (state.fps < 28 ? 0.2 : 0.105))
      else if (state.fps > 57) s = Math.min(1, s + 0.035)
      if (s !== state.scale) {
        state.scale = s
        pendingResize = true
      }
    }
    measure = now
    frames = 0
  }
  requestAnimationFrame(frame)
}
export async function start() {
  initUI()
  const [data] = await Promise.all([
    window.cityData || fetch(window.cityFiles?.['mapa.json'] || './mapa.json').then((r) => r.json()),
    assets(),
  ])
  city(data)
  makePlaces()
  armarPuestos()
  elevator()
  dash = cockpit()
  traffic()
  beginEvents(toast)
  state.voice = voice
  $('#hud').insertAdjacentHTML('beforeend', '<div id="saldo"><b></b><i></i></div>')
  state.wallet = wallet(toast)
  const services = { p, state, toast, wallet: state.wallet }
  cab = taxi(services)
  metro = subte({ ...services, buy: (kind, cost, vendor) => hands.take(kind, null, cost, vendor) })
  shops = comercios({ ...services, buy: (kind, cost, vendor) => hands.take(kind, null, cost, vendor) })
  roca = rocaViaje({
    p,
    toast,
    onBoard() {
      cab.leave()
      online?.unride()
      ground(p)
      hands.reset()
      stopVoice()
    },
  })
  actividades(state, metro, shops, cab, p)
  fiesta = campeonato(services)
  hands = firstPerson(p, state, dash, toast, (kind) => pulso?.z.consume(kind))
  sky()
  finish()
  initFX()
  baseMap()
  await prepareWeather()
  online = multijugador({ ...services, menu, fiesta, go: setDestination, unlockAudio })
  pulso = defensa({
    ...services,
    hands,
    jump: jumpOnFoot,
    go: setDestination,
    unlockAudio,
    menu,
    allowed: () => !state.mode && !paused,
  })
  bag = inventario({ menu, hands, pulso, p, state, toast })
  bind()
  resize()
  if (new URLSearchParams(location.search).has('zombis')) pulso.z.open()
  else if (new URLSearchParams(location.search).has('fps')) {
    pulso.toggle()
    p.pitch = 0.14
  }
  state.running = true
  const localQA = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  if (localQA && new URLSearchParams(location.search).has('qa'))
    window.demo = {
      state,
      p,
      pulso,
      vehicles,
      salud,
      walkers,
      overlap,
      bodyGap,
      nearest,
      advanceCar,
      exchange,
      board,
      parkCurrent,
      camera,
      renderer,
      scene,
      collide,
      closest,
      routes,
      moveTraffic,
      body,
      axle,
      rim,
      stance,
      profile,
      walkTower,
      useLift,
      liftAction,
      festival,
      metro,
      roca,
      shops,
      cab,
      fiesta,
      get online() {
        return online
      },
      offer,
      respond,
      hands,
      visitEvent: (key) => {
        setDestination(0)
        visitEvent(key, p)
      },
      eventPrompt,
      eventUse,
      encounters,
      soundState,
      locomotion,
      jump: jumpOnFoot,
      go: setDestination,
      pose(x, y, z, tx, ty, tz, hour = 18, rain = 0) {
        ground(p)
        parkCurrent(p)
        Object.assign(p, {
          x,
          y,
          z,
          a: Math.atan2(tx - x, tz - z),
          pitch: Math.atan2(ty - y, Math.hypot(tx - x, tz - z)),
          drive: false,
          ride: '',
          look: 0,
        })
        Object.assign(state, { hour, rain, sky: rain, auto: false })
        return renderer.info.render
      },
    }
  requestAnimationFrame((t) => {
    frame(t)
    $('#loading')?.remove()
  })
}
