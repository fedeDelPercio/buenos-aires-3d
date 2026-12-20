import { scene, clamp, PI, mix } from './engine.js'
import { ding, streetAudio } from './audio.js'
import { andenOeste, via } from './lanusPlano.js'
import { formarRoca, moverRocaLanus } from './lanusEstacion.js'
import { puntoRocaConstitucion } from './constitucionEstacion.js'

const stations = [
  { id: 'lanus', name: 'Lanús', center: via(-8, 0), yaw: -Math.asin(0.28), door: -8.6 },
  { id: 'constitucion', name: 'Constitución', center: puntoRocaConstitucion, yaw: 0, door: 0 },
]
const floor = andenOeste.altura
const travelSeconds = 5.05
const cut = 2.51
const boardingSeconds = 0.51
const leavingSeconds = 0.42
const ease = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
function at(station, x, z) {
  const [X, Z] = station.center
  return [
    X + x * Math.cos(station.yaw) + z * Math.sin(station.yaw),
    Z - x * Math.sin(station.yaw) + z * Math.cos(station.yaw),
  ]
}
function local(station, x, z) {
  const dx = x - station.center[0],
    dz = z - station.center[1]
  return [
    dx * Math.cos(station.yaw) - dz * Math.sin(station.yaw),
    dx * Math.sin(station.yaw) + dz * Math.cos(station.yaw),
  ]
}
function traction() {
  const { enabled, ctx, out } = streetAudio()
  if (!enabled) return () => {}
  const now = ctx.currentTime
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 254
  filter.connect(gain).connect(out)
  const motor = ctx.createOscillator(),
    rolling = ctx.createOscillator()
  motor.type = 'triangle'
  rolling.type = 'sawtooth'
  motor.frequency.setValueAtTime(38, now)
  motor.frequency.exponentialRampToValueAtTime(105, now + 2.46)
  motor.frequency.exponentialRampToValueAtTime(29, now + 4.75)
  rolling.frequency.setValueAtTime(21, now)
  rolling.frequency.exponentialRampToValueAtTime(53, now + 2.52)
  rolling.frequency.exponentialRampToValueAtTime(16, now + 4.69)
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.038, now + 1)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.96)
  for (const source of [motor, rolling]) {
    source.connect(filter)
    source.start(now)
    source.stop(now + 5.08)
  }
  const ended = () => {
    motor.disconnect()
    rolling.disconnect()
    filter.disconnect()
    gain.disconnect()
  }
  rolling.onended = ended
  return () => gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.045)
}

export function rocaViaje({ p, toast, onBoard }) {
  const parked = formarRoca(scene, 0, 3)
  parked.setDoors(1)
  const [px, pz] = stations[1].center
  parked.root.position.set(px, 0, pz)
  const veil = document.createElement('div')
  veil.setAttribute('aria-hidden', 'true')
  veil.style.cssText =
    'position:fixed;inset:0;background:#13171b;pointer-events:none;opacity:0;z-index:4;display:none'
  document.body.append(veil)
  let from = null,
    to = null,
    current = null,
    phase = 'calle',
    elapsed = 0,
    startedAt = 0,
    cross = 0,
    along = 0
  let startX = 0,
    startZ = 0
  let cancelAudio = () => {}
  const labelFor = (s) => (s.id === 'lanus' ? 'Estación Lanús' : 'Estación Constitución')
  function drawStation(s, offset, opening) {
    if (s === stations[0]) moverRocaLanus(offset, opening)
    else {
      parked.root.position.z = pz + offset
      parked.setDoors(opening)
    }
  }
  const offsetAt = (t) => {
    const dir = from === stations[0] ? -1 : 1
    if (t < cut) return dir * 15 * Math.pow(clamp((t - 0.93) / (cut - 0.93)), 2)
    return -dir * 14 * Math.pow(1 - clamp((t - cut) / 1.82), 2)
  }
  function position() {
    const offset = phase === 'viaje' ? offsetAt(elapsed) : 0
    const entering = phase === 'viaje' && elapsed < boardingSeconds
    const leaving = phase === 'bajando'
    let X = cross,
      Z = along,
      step = 1
    if (entering) {
      step = elapsed / boardingSeconds
      // Face the open doorway, cross the threshold, then move by the window.
      X = mix(startX, cross, ease((step - 0.24) / 0.48))
      Z = mix(startZ, 0, ease(step / 0.24)) + along * ease((step - 0.72) / 0.28)
    } else if (leaving) {
      step = clamp(elapsed / leavingSeconds)
      X = mix(cross, -2.78, ease((step - 0.32) / 0.68))
      Z = mix(along, 0, ease(step / 0.32))
    }
    const [x, z] = at(current, X, current.door + Z + offset)
    Object.assign(p, {
      x,
      z,
      y: 1.715 + floor + (entering || leaving ? Math.sin(step * PI) * 0.052 : 0),
      speed: 0,
      indoors: true,
    })
  }
  function nearDoor() {
    if (p.drive || p.transit || p.ride || p.shared || p.change || p.airborne || p.indoors) return null
    if (Math.abs(p.y - (1.715 + floor)) > 0.34) return null
    return (
      stations.find((s) => {
        const [x, z] = local(s, p.x, p.z)
        return x < -1.95 && x > -4.8 && Math.abs(z - s.door) < 1.6
      }) || null
    )
  }
  function board(start) {
    const [x, z] = local(start, p.x, p.z)
    startX = x
    startZ = z - start.door
    onBoard?.()
    from = current = start
    to = stations[1 - stations.indexOf(from)]
    phase = 'viaje'
    elapsed = 0
    startedAt = performance.now()
    cross = -0.48
    along = 1.98
    veil.style.display = 'block'
    p.a = from.yaw - (from === stations[0] ? 0.78 : 0.22) * PI
    p.look = 0
    p.pitch = 0.014
    drawStation(from, 0, 1)
    position()
    cancelAudio = traction()
    ding()
    toast('Línea Roca · ' + to.name)
  }
  function leave() {
    if (!current) return
    cancelAudio()
    veil.style.display = 'none'
    veil.style.opacity = '0'
    drawStation(from, 0, 1)
    drawStation(to, 0, 1)
    const [x, z] = at(current, -2.78, current.door)
    Object.assign(p, {
      x,
      z,
      y: 1.715 + floor,
      a: current.yaw - PI / 2,
      pitch: 0.035,
      look: 0,
      indoors: false,
      speed: 0,
    })
    from = to = current = null
    phase = 'calle'
  }
  function prompt() {
    if (phase === 'llegada') return 'Bajar en ' + current.name
    if (phase !== 'calle') return ''
    const s = nearDoor()
    return s ? 'Subir al Roca · ' + stations[1 - stations.indexOf(s)].name : ''
  }
  function use() {
    if (phase === 'llegada') {
      phase = 'bajando'
      elapsed = 0
      startedAt = performance.now()
      p.a = current.yaw - PI / 2
      p.look = 0
      return
    }
    if (phase !== 'calle') return
    const s = nearDoor()
    if (s) board(s)
  }
  function tick() {
    const nearby = Math.abs(p.z - pz) < 340 && Math.abs(p.x - px) < 225
    parked.root.visible = nearby
    if (phase === 'bajando') {
      elapsed = (performance.now() - startedAt) / 1000
      position()
      if (elapsed >= leavingSeconds) leave()
      return
    }
    if (phase !== 'viaje') return
    // Motion elsewhere uses a capped frame delta. This short sequence stays
    // in step with its sound and reaches the other station in five seconds.
    elapsed = Math.min(travelSeconds, (performance.now() - startedAt) / 1000)
    if (elapsed >= cut && current === from) {
      p.a += to.yaw - from.yaw
      current = to
      drawStation(from, 0, 1)
      parked.root.visible = to === stations[1]
    }
    const opening =
      current === from
        ? 1 - ease((elapsed - boardingSeconds) / (0.93 - boardingSeconds))
        : ease((elapsed - 4.43) / 0.53)
    drawStation(current, offsetAt(elapsed), opening)
    const blackout = ease((elapsed - 2.12) / 0.27) * (1 - ease((elapsed - 2.61) / 0.3))
    veil.style.opacity = String(blackout)
    position()
    if (elapsed >= travelSeconds) {
      phase = 'llegada'
      veil.style.display = 'none'
      drawStation(current, 0, 1)
      position()
      ding()
      toast('Llegaste a ' + current.name + ' · E para bajar')
    }
  }
  function move(dt, f, r) {
    if (!current || phase === 'bajando' || (phase === 'viaje' && elapsed < boardingSeconds)) return 0
    const yaw = p.a - current.yaw,
      speed = 2.04 / Math.max(1, Math.hypot(f, r))
    const dx = (f * Math.sin(yaw) - r * Math.cos(yaw)) * speed
    const dz = (f * Math.cos(yaw) + r * Math.sin(yaw)) * speed
    along = clamp(along + dz * dt, -2.66, 5.22)
    // Seats remain outside the aisle, except at the door where players can
    // stand by the glass and watch the platform move past.
    const aisle = Math.abs(along) < 0.61 ? 1.13 : 0.77
    cross = clamp(cross + dx * dt, -aisle, aisle)
    position()
    return Math.hypot(f, r) > 0.1 ? 0.46 : 0
  }
  return {
    prompt,
    use,
    tick,
    move,
    leave,
    get inside() {
      return phase !== 'calle'
    },
    get space() {
      return current ? 'roca-' + current.id : 'calle'
    },
    get label() {
      return phase === 'viaje' ? 'Línea Roca · ' + to.name : current ? labelFor(current) : ''
    },
    get status() {
      return { phase, elapsed, station: current?.id || null, destination: to?.id || null }
    },
  }
}
