import { T, scene, camera, PI, clamp, mix, canvasTex } from './engine.js'
import { vehicles, walkers, free, local, ease } from './mobility.js'
import { mount } from './autos.js'
import { map } from './city.js'
import { ding, thump } from './audio.js'
import { chooseStop, distance, pathLength, stops, streetNetwork } from './taxiRutas.js'
import './taxi.css'

const people = [
  {
    id: 5,
    name: 'Vero',
    hello: '¡Buenas! ¿Me llevás hasta',
    story: 'Salí por una porción y terminé con dos grandes. ¿Sentís el olor a muzza?',
    bye: '¡Mil gracias! Quedate con el vuelto.',
  },
  {
    id: 12,
    name: 'Norberto',
    hello: '¿Me acercás a',
    story: 'Mi viejo hacía la noche con un Siam Di Tella. Me enseñó todas las cortadas.',
    bye: 'Una seda ese manejo, maestro.',
  },
  {
    id: 3,
    name: 'Agus',
    hello: 'Estoy llegando tarde. ¿Vamos a',
    story: 'Entro a escena en un rato. El director no sabe que todavía estoy en el taxi.',
    bye: '¡Llegué! Te dejo dos entradas en boletería.',
  },
  {
    id: 6,
    name: 'Pablo',
    hello: '¿Podemos ir a',
    story: 'Es mi primera vez en Buenos Aires. ¡Qué ancha que es la 9 de Julio!',
    bye: '¡Gracias por el paseo!',
  },
  {
    id: 11,
    name: 'Marina',
    hello: '¡Hola! ¿Vamos hasta',
    story: '¿Será cierto que abajo del Obelisco se cruzan tres líneas de subte?',
    bye: '¡Gracias! Que tengas buen turno.',
  },
  {
    id: 10,
    name: 'Tito',
    hello: '¿Me dejás en',
    story: '¿Te puedo pagar con empanadas? Son de carne cortada a cuchillo, eh.',
    bye: 'Era un chiste. ¡Ahí va la plata!',
  },
]
const peso = (n) => '$' + Math.round(n).toLocaleString('es-AR')
const isTaxi = (v) => !!v && v.id >= 12 && v.id <= 14 && !v.bus && !v.special
const rank = {
  name: 'Laburá de taxista',
  detail: 'Corrientes · E para subir y F para trabajar',
  x: -395,
  z: 4.02,
  a: 2.49,
  pitch: -0.247,
}
const curb = stops[0]
const heading = (p, q) => Math.atan2(q.x - p.x, q.z - p.z)
const near = (p, q) => distance(p, q) <= 8.5
const inTaxi = (p) => p.drive && !p.bus && p.model === 3 && !p.change
function guidance() {
  const root = new T.Group()
  scene.add(root)
  root.visible = false
  camera.layers.enable(3)
  const material = (color, opacity) =>
    new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide })
  const ring = new T.Mesh(new T.RingGeometry(2.13, 2.32, 64), material(0xffd23a, 0.95))
  ring.rotation.x = -PI / 2
  root.add(ring)
  const disk = new T.Mesh(new T.CircleGeometry(2.13, 64), material(0xffc735, 0.2))
  disk.rotation.x = -PI / 2
  root.add(disk)
  const pin = canvasTex(160, 200, (c) => {
    c.beginPath()
    c.arc(80, 74, 66, PI * 0.74, PI * 2.26)
    c.lineTo(80, 190)
    c.closePath()
    c.fillStyle = '#ffda4a'
    c.fill()
    c.strokeStyle = '#191c23'
    c.lineWidth = 7
    c.stroke()
    c.fillStyle = '#171b21'
    c.fillRect(53, 37, 7, 77)
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 4; x++) if (!((x + y) % 2)) c.fillRect(60 + x * 15, 37 + y * 15, 15, 15)
  })
  pin.colorSpace = T.SRGBColorSpace
  const icon = new T.Sprite(new T.SpriteMaterial({ map: pin, depthWrite: false }))
  root.add(icon)
  const arrow = new T.Shape()
  arrow.moveTo(-0.76, -0.59)
  arrow.lineTo(0, 0.18)
  arrow.lineTo(0.76, -0.59)
  arrow.lineTo(0.76, -0.1)
  arrow.lineTo(0, 0.69)
  arrow.lineTo(-0.76, -0.1)
  const arrows = new T.InstancedMesh(new T.ShapeGeometry(arrow), material(0xffdf59, 0.91), 15)
  arrows.frustumCulled = false
  root.add(arrows)
  root.traverse((obj) => obj.layers.set(3))
  const m = new T.Object3D()
  return (goal, p, t) => {
    root.visible = !!goal
    if (!goal) return
    const d = distance(goal, p),
      sz = clamp(0.039 * d, 0.76, 3.2)
    icon.position.set(goal.x, 1.78 + sz + Math.sin(t * 3) * 0.1, goal.z)
    icon.scale.set(sz, sz * 1.25, 1)
    ring.position.set(goal.x, 0.103, goal.z)
    disk.position.set(goal.x, 0.101, goal.z)
    disk.material.opacity = 0.19 + 0.06 * Math.sin(t * 3)
    let next = 5.9
    arrows.count = 0
    for (let i = 1; i < goal.path.length && arrows.count < 15; i++) {
      const [x, z] = goal.path[i - 1],
        [X, Z] = goal.path[i],
        len = Math.hypot(X - x, Z - z)
      if (len < 0.001) continue
      while (next < len && arrows.count < 15) {
        m.position.set(mix(x, X, next / len), 0.094, mix(z, Z, next / len))
        if (distance(m.position, goal) > 3.4) {
          m.rotation.set(-PI / 2, Math.atan2(x - X, z - Z), 0, 'YXZ')
          m.updateMatrix()
          arrows.setMatrixAt(arrows.count++, m.matrix)
        }
        next += 6.35
      }
      next -= len
    }
    arrows.instanceMatrix.needsUpdate = true
  }
}
function meter() {
  const el = document.createElement('div')
  el.id = 'taximetro'
  el.hidden = true
  el.innerHTML =
    '<header><span></span><b></b></header><strong></strong><div class="viaje"><svg class="giro" viewBox="0 0 18 18"><path d="M9 16V2M3 8l6-6 6 6"/></svg><span></span></div><div class="relato" aria-live="polite"></div>'
  document.querySelector('#hud').append(el)
  const [mode, price, name, arrow, text, line] = el.querySelectorAll(
    'header span,b,strong,svg,.viaje span,.relato',
  )
  function set(node, value) {
    if (node.textContent !== value) node.textContent = value
  }
  return (data) => {
    el.hidden = !data
    if (!data) return
    if (el.dataset.phase !== data.phase) el.dataset.phase = data.phase
    set(mode, data.mode)
    set(price, data.price)
    set(name, data.name)
    set(text, data.text)
    set(line, data.line)
    arrow.style.display = data.bearing == null ? 'none' : 'block'
    if (data.bearing != null)
      arrow.style.transform = 'rotate(' + Math.round((-data.bearing * 180) / PI) + 'deg)'
  }
}

export function taxi({ p, state, wallet, toast }) {
  const navigate = streetNetwork(map.streets),
    draw = guidance(),
    panel = meter()
  let phase = 'idle',
    car = null,
    rider = null,
    person = null,
    goal = null,
    from = null,
    to = null,
    anchor = null
  let elapsed = 0,
    trip = 0,
    travelled = 0,
    wait = 0,
    base = 0,
    fare = 0,
    tip = 0,
    direct = 0,
    complete = 0,
    revenue = 0,
    service = 100
  let old = null,
    oldSpeed = 0,
    hold = 0,
    remark = '',
    remarkTime = 0,
    cancel = 0,
    cancelling = false
  const locked = () => phase === 'boarding' || phase === 'exit'
  const active = () => phase !== 'idle'
  const occupied = () => phase === 'ride' || locked()
  function reset() {
    if (car) car.door = 0
    if (rider) {
      const i = walkers.indexOf(rider)
      if (i !== -1) walkers.splice(i, 1)
    }
    phase = 'idle'
    p.taxiMeter = p.taxiRider = null
    car = rider = goal = person = null
    cancel = hold = 0
    draw(null)
    panel(null)
  }
  function prepare() {
    // Use the real parked taxi, including if the player left it on another block.
    const taxis = vehicles.filter((v) => isTaxi(v) && v.parked && !v.busy && !v.reserved && !v.driven)
    taxis.sort((a, b) => distance(a, curb) - distance(b, curb))
    for (const v of taxis) {
      for (const [side, q] of [
        [-2.54, -2],
        [-2.54, -0.4],
        [2.55, -1.9],
        [2.45, 0],
      ]) {
        const [x, z] = mount(v, side, q)
        if (free(x, z, v)) return { ...rank, x, z, a: heading({ x, z }, v) }
      }
    }
    return { ...rank }
  }
  function refresh() {
    const path = navigate(p, goal)
    goal.path = path
    goal.meters = pathLength(path)
    anchor = { x: p.x, z: p.z }
  }
  function focus(site) {
    goal = { ...site }
    refresh()
  }
  function transition(value) {
    phase = value
    elapsed = 0
    cancel = 0
  }
  function customerAt(site) {
    const axis = site.x < -45 && Math.abs(site.z) < 7 ? PI / 2 : p.a
    const at = { ...site, a: axis }
    for (const [side, q] of [
      [-3.45, 0.85],
      [-3.35, -1.07],
      [-4.3, 1.32],
      [3.31, 1.03],
      [4.18, -1.4],
      [-5.2, 1.31],
    ]) {
      const [x, z] = mount(at, side, q)
      if (free(x, z, null)) return { x, z }
    }
    return { x: site.x, z: site.z + 4.35 }
  }
  function order() {
    reset()
    car = p.car
    person = people[complete % people.length]
    const closest = stops.reduce((b, s) => (distance(p, s) < distance(p, b) ? s : b), curb)
    from = near(p, closest) ? closest : chooseStop(p, navigate, -1, null, 13)
    to = chooseStop({ ...from, a: p.a }, navigate, 36, from, [51, 57, 101, 150, 143, 92][complete % 6])
    const point = customerAt(from)
    rider = {
      ...point,
      id: person.id,
      scale: 0.98,
      a: heading(point, p),
      phase: 0,
      walk: 0,
      staged: true,
      home: [point.x, point.z, heading(point, p)],
    }
    walkers.push(rider)
    trip = wait = travelled = fare = tip = remarkTime = 0
    service = 100
    cancelling = false
    transition('pickup')
    focus(from)
    ding()
    if (near(p, from) && Math.abs(p.speed) < 0.9) startBoarding()
  }
  // Open only a passenger door with enough room. Aim down the kerb instead
  // of cutting through the car when the passenger starts ahead of it.
  function doorClear() {
    return [-0.88, -0.23, 0.54].every((q) => free(...mount(car, -1.7, q), car))
  }
  let steps = [],
    leg = 0,
    doorTime = 0
  function startBoarding() {
    if (!doorClear() || rider.fallTime != null || rider.recover) return false
    const [x, z] = local(car, rider.x, rider.z)
    const dest = [-1.62, -0.55]
    const side = z > 0 ? 2.9 : -2.9
    // Route around the closest bumper when the customer is across the taxi.
    const corners =
      x > -0.97
        ? [
            [Math.max(x, 1.56), side],
            [-1.75, side],
          ]
        : []
    steps = [...corners, dest].map((pt) => mount(car, ...pt))
    leg = doorTime = 0
    const index = walkers.indexOf(rider)
    if (index >= 0) walkers.splice(index, 1)
    rider.right = null
    p.taxiRider = rider
    goal = null
    transition('boarding')
    p.speed = car.speed = 0
    return true
  }
  function path(dt) {
    const [x, z] = steps[leg]
    const dx = x - rider.x,
      dz = z - rider.z,
      d = Math.hypot(dx, dz)
    const f = Math.min(1, (dt * 2.25) / Math.max(0.0001, d))
    rider.x += dx * f
    rider.z += dz * f
    rider.a = Math.atan2(dx, dz)
    rider.phase += dt * 10
    rider.walk = 1
    if (f === 1) leg++
  }
  function sit(progress) {
    const k = ease(progress)
    ;[rider.x, rider.z] = mount(car, mix(-1.62, -0.383, k), mix(-0.55, 0.058, k))
    rider.seat = k
    rider.walk = 0
    rider.a = car.a + 1.36 * (1 - k)
  }
  function door(dt, exit) {
    if (!exit && leg < steps.length) {
      path(dt)
      return
    }
    doorTime += dt
    const t = doorTime
    const k = ease(t / 0.39) * (1 - ease((t - 1.16) / 0.405))
    car.door = -k
    sit(exit ? 1 - (t - 0.27) / 0.9 : (t - 0.27) / 0.9)
    if (t < 1.58) return
    car.door = 0
    thump(0.068)
    if (exit) {
      Object.assign(rider, {
        staged: false,
        depart: 0,
        departYaw: car.a,
        side: -1,
        a: car.a - 0.61,
        seat: 0,
        walk: 1,
        home: [rider.x, rider.z, car.a],
      })
      walkers.push(rider)
      rider = p.taxiRider = null
      if (cancelling) {
        reset()
        toast('Viaje cancelado')
        return
      }
      tip =
        service >= 80
          ? Math.round((fare * 0.2) / 10) * 10
          : service >= 60
            ? Math.round((fare * 0.1) / 10) * 10
            : 0
      complete++
      revenue += fare + tip
      wallet.earn(fare + tip)
      transition('receipt')
      ding()
    } else {
      focus(to)
      direct = goal.meters
      base = state.hour >= 22 || state.hour < 6 ? 2040 : 1700
      fare = base
      old = { x: p.x, z: p.z }
      oldSpeed = 0
      transition('ride')
    }
  }
  function beginExit(cancelled) {
    if (!doorClear()) return false
    p.speed = car.speed = 0
    goal = null
    cancelling = cancelled
    doorTime = 0
    transition('exit')
    return true
  }
  function rough(cost, line) {
    if (hold > 0) return
    service = Math.max(0, service - cost)
    hold = 2.8
    remarkTime = 2.6
    remark = line
  }
  function ride(dt) {
    sit(1)
    trip += dt
    travelled += Math.min(distance(old, p), dt * 27)
    old.x = p.x
    old.z = p.z
    const v = Math.abs(p.speed)
    if (v < 0.24) wait += dt
    hold = Math.max(0, hold - dt)
    remarkTime = Math.max(0, remarkTime - dt)
    // Demo prices and cap. A detour or parking for hours cannot inflate a fare.
    const metered = Math.min(travelled, direct * 1.18)
    fare = base + Math.round(base * 0.05) * (Math.floor(metered / 12) + Math.floor(Math.min(30, wait) / 10))
    if (p.impact > 0.8 || (oldSpeed - v > 3.2 && v < 0.5)) rough(36, '¡Ojo, casi nos la damos!')
    else if (v > 15.35) rough(17, '¡Más despacio, por favor!')
    else if (Math.abs(p.steer) > 0.415 && v > 9) rough(14, '¡Me vas a marear con esas curvas!')
    else if (travelled > direct * 1.64 + 30) rough(12, '¿No dimos ya esta vuelta?')
    oldSpeed = v
    if (near(p, goal) && v < 0.91) beginExit(false)
  }
  function message() {
    if (cancel > 0) return 'Tocá F otra vez para cancelar sin cobrar.'
    if (phase === 'receipt') return tip ? person.bye : 'Acá tenés lo del viaje. ¡Hasta luego!'
    if (phase === 'exit') return cancelling ? 'Me bajo acá, gracias.' : '¡Acá está perfecto, gracias!'
    if (phase === 'pickup') return '¡Taxi! Estoy en el punto amarillo.'
    if (remarkTime > 0) return remark
    if (phase === 'boarding' || trip < 3.6) return person.hello + ' ' + to.name + '?'
    if (trip < 9.5) return person.story
    return 'Cuando lleguemos, frená en la marca amarilla.'
  }
  const frontTaken = () => !!state.uid && p.friends?.some(q=>q.rideId===state.uid && q.seat===0)
  function prompt() {
    if (!inTaxi(p) || locked()) return ''
    if ((!active()||phase==='receipt') && frontTaken()) return ''
    if (phase === 'idle') return 'Laburar de taxista'
    if (phase === 'receipt') return 'Otro viaje'
    if (cancel > 0) return 'Confirmar cancelación'
    if (Math.abs(p.speed) < 1) return 'Cancelar viaje'
    return ''
  }
  function use() {
    if (!inTaxi(p) || locked()) return false
    if ((!active() || phase === 'receipt') && frontTaken()) {
      toast('Para laburar de taxista, dejá libre el asiento de adelante')
      return true
    }
    if (!active() || phase === 'receipt') order()
    else if (Math.abs(p.speed) > 0.95) toast('Frená para cancelar el viaje')
    else if (cancel > 0) {
      if (phase === 'pickup') {
        reset()
        toast('Pedido cancelado')
      } else if (!beginExit(true)) toast('Buscá espacio para abrir la puerta derecha')
    } else cancel = 3.3
    return true
  }
  function tick(dt) {
    if (!active()) return
    if (!inTaxi(p) || car !== p.car) {
      reset()
      return
    }
    elapsed += dt
    cancel = Math.max(0, cancel - dt)
    if (phase === 'pickup') {
      rider.a = heading(rider, p)
      rider.right = [-0.37, 1.7 + 0.086 * Math.sin(elapsed * 6), 0.26]
      if (near(p, from) && Math.abs(p.speed) < 0.9) startBoarding()
    } else if (locked()) door(dt, phase === 'exit')
    else if (phase === 'ride') ride(dt)
    else if (phase === 'receipt' && elapsed > 9) {
      reset()
      return
    }
    if (!active()) return // A cancelled drop-off clears the rider and the display.
    if (goal && distance(p, anchor) > 3.3) refresh()
    if (goal) goal.path[0] = [p.x, p.z]
    draw(goal, p, state.time)
    let bearing = null
    const done = phase === 'receipt',
      pick = phase === 'pickup' || phase === 'boarding'
    let text =
      phase === 'boarding'
        ? 'Subiendo…'
        : done
          ? 'Viaje ' + peso(fare) + ' · Propina ' + peso(tip)
          : cancelling
            ? 'Viaje cancelado'
            : 'Bajando…'
    if (goal) {
      const close = near(p, goal)
      const next = goal.path[1]
      const ahead = heading(p, { x: next[0], z: next[1] }) - p.a
      const distanceLeft = Math.round(pathLength(goal.path))
      const held = close && Math.abs(p.speed) < 0.91
      bearing = close ? null : ahead
      text = held
        ? 'Dejá libre la puerta derecha'
        : close
          ? 'Frená acá con Espacio'
          : distanceLeft +
            ' m · ' +
            (Math.cos(ahead) < -0.2
              ? 'Da la vuelta'
              : Math.sin(ahead) > 0.34
                ? 'A la izquierda'
                : Math.sin(ahead) < -0.34
                  ? 'A la derecha'
                  : distanceLeft < 24
                    ? 'Andá frenando'
                    : 'Seguí derecho')
    }
    const mode = pick ? 'Pedido' : done ? 'Cobrado' : base === 2040 ? 'T. nocturna' : 'Taxímetro'
    const name = done
      ? 'Turno · ' + complete + (complete === 1 ? ' viaje' : ' viajes')
      : phase === 'pickup'
        ? from.name
        : to.name
    panel({
      phase,
      mode,
      name,
      bearing,
      text,
      price: pick ? 'LIBRE' : peso(fare + (done ? tip : 0)),
      line: person.name + ' · ' + message(),
    })
    p.taxiMeter = {
      mode,
      name,
      fare: pick ? 'LIBRE' : peso(fare + (done ? tip : 0)),
      detail: done ? 'Turno ' + peso(revenue) : Math.round(travelled) + ' m · ' + service + ' %',
    }
  }
  return {
    destinations: [rank],
    prepare,
    tick,
    prompt,
    use,
    leave: reset,
    get reservesSeat() { return phase==='pickup'||occupied() },
    get active() {
      return active()
    },
    get locked() {
      return locked()
    },
    get target() {
      return goal
    },
    get status() {
      return {
        phase,
        elapsed,
        person: person?.name,
        from: from?.name,
        to: to?.name,
        travelled,
        fare,
        tip,
        service,
        complete,
        revenue,
        passenger: occupied(),
        cancel,
      }
    },
  }
}
