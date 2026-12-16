import { PI, clamp, mix } from './engine.js'
import { streetAudio } from './audio.js'
import { entrance, stationArt, offsets, doorsAt } from './subteArte.js'

// The centre of the map already has three Pellegrini portals, built by city.js.
// The outer stations are reached from the same side of Corrientes as Güerrín.
const stations = [
  { id: 'uruguay', name: 'Uruguay', detail: 'Corrientes y Uruguay', mouths: [[-433, 9.91]] },
  {
    id: 'pellegrini',
    name: 'Carlos Pellegrini',
    detail: 'Combina con C y D',
    mouths: [
      [109, -9.5],
      [-92, 7.45],
      [-153, -10.35],
    ],
  },
  { id: 'florida', name: 'Florida', detail: 'Corrientes y Florida', mouths: [[570, 9.02]] },
]
const base = 2200,
  fare = 900
const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const portals = stations.flatMap((s, i) => s.mouths.map(([x, z]) => ({ i, x, z })))
function sidewalk({ x, z }) {
  const dz = -Math.sign(z) * 2.31
  return { x: x - 3.62, z: z + dz, a: Math.atan2(3.62, -dz), pitch: 0.151 }
}
function audio() {
  const { enabled, ctx, out } = streetAudio()
  return enabled && ctx && out ? { ctx, out } : null
}
function tone(hz, duration = 0.17, delay = 0, volume = 0.065, end = hz) {
  const system = audio()
  if (!system) return
  const { ctx, out } = system,
    at = ctx.currentTime + delay
  const osc = ctx.createOscillator(),
    amp = ctx.createGain()
  osc.frequency.setValueAtTime(hz, at)
  osc.frequency.exponentialRampToValueAtTime(end, at + duration)
  amp.gain.setValueAtTime(0.0001, at)
  amp.gain.exponentialRampToValueAtTime(volume, at + 0.014)
  amp.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  osc.connect(amp).connect(out)
  osc.start(at)
  osc.stop(at + duration + 0.03)
}
function trainSound() {
  let bank = null
  function stop() {
    if (!bank) return
    bank.snd.stop()
    bank.low.stop()
    bank = null
  }
  return {
    stop,
    step(force) {
      const system = audio()
      if (!system || force < 0.02) {
        stop()
        return
      }
      const { ctx, out } = system
      if (!bank) {
        const snd = ctx.createBufferSource(),
          buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++)
          data[i] = (Math.random() * 2 - 1) * (0.72 + 0.28 * Math.cos((i / data.length) * PI * 16) ** 8)
        const f = ctx.createBiquadFilter(),
          loud = ctx.createGain(),
          low = ctx.createOscillator(),
          level = ctx.createGain()
        f.type = 'lowpass'
        f.frequency.value = 450
        snd.buffer = buffer
        snd.loop = true
        snd.connect(f).connect(loud).connect(out)
        low.connect(level).connect(out)
        loud.gain.value = level.gain.value = 0
        snd.start()
        low.start()
        bank = { snd, f, loud, low, level }
      }
      const now = ctx.currentTime
      bank.loud.gain.setTargetAtTime(0.17 * force, now, 0.083)
      bank.level.gain.setTargetAtTime(0.041 * force, now, 0.096)
      bank.low.frequency.setTargetAtTime(45 + force * 109, now, 0.082)
      bank.snd.playbackRate.setTargetAtTime(0.57 + force * 1.32, now, 0.105)
      bank.f.frequency.setTargetAtTime(228 + force * 585, now, 0.068)
    },
  }
}

export function subte({ p, state, toast, wallet, buy }) {
  const vendor = { x: base + 2.82, z: -2.77, a: PI, handoff: 0, platform: -0.029 }
  const destinations = [1, 0, 2].map((i) => ({
    name: 'Subte B · ' + stations[i].name,
    detail: stations[i].detail,
    ...sidewalk(portals.find((o) => o.i === i)),
  }))
  for (const o of portals) if (o.i !== 1) entrance(o.x, o.z, o.i)
  let room,
    phase = 'street',
    origin = null,
    i = 1,
    dir = -1,
    age = 0,
    clock = 0,
    trainT = 0,
    leg = 0
  let exitAtNext = false,
    atDestination = false,
    paid = false,
    open = 0,
    car = 0,
    entranceLane = 0
  let called = false,
    chime = false,
    gateWalk = 0,
    gateStart = 0,
    exitFrom = 0
  const spins = [0, 0, 0],
    sound = trainSound()
  const inbound = 5.4,
    dwell = 10.5,
    leaving = 5.4,
    rideSeconds = 12
  const doorPoints = offsets.flatMap((x) => doorsAt.map((d) => ({ x: x + d, car: x })))
  const destination = () => stations[i + dir]
  const name = () => stations[i].name
  const near = () => {
    if (p.drive || p.change || p.transit || p.ride) return
    return portals.find((o) => Math.hypot(Math.max(0, Math.abs(o.x - p.x) - 2.32), o.z - p.z) < 2.84)
  }
  function enter(o) {
    room ??= stationArt(base)
    room.root.visible = true
    origin = o
    i = o.i
    dir = i === 0 ? 1 : -1
    Object.assign(p, { x: base - 0.88, z: -18, y: 5.29, a: 0, pitch: -0.352, look: 0, speed: 0 })
    phase = 'down'
    age = trainT = leg = open = gateWalk = 0
    exitAtNext = paid = atDestination = called = chime = false
    toast('Línea B · ' + name())
    tick(0)
  }
  function leave() {
    sound.stop()
    if (room) room.root.visible = false
    phase = 'street'
    open = trainT = leg = gateWalk = 0
    paid = exitAtNext = atDestination = false
  }
  function surface() {
    const o = origin?.i === i ? origin : portals.find((o) => o.i === i)
    leave()
    Object.assign(p, sidewalk(o), {
      x: o.x - 4.25,
      z: o.z + 0.11,
      y: 1.715,
      look: 0,
      speed: 0,
      a: -PI / 2,
      pitch: -0.034,
    })
    toast('Salida · ' + stations[i].detail)
  }
  function stairsUp() {
    if (phase === 'gate') {
      gateWalk = 0
      phase = 'up'
      age = 0
      exitFrom = p.z
      p.x = base + 0.88
      p.a = PI
      p.look = 0
      p.pitch = 0.282
    } else {
      gateWalk = 0
      phase = 'out'
      age = 0
      exitFrom = p.z
      entranceLane = p.x - base
      p.a = PI
      p.pitch = -0.07
    }
  }
  const lane = () => Math.round(clamp((p.x - base) / 1.3, -1, 1))
  function validate() {
    entranceLane = lane()
    dir = i === 0 ? 1 : i === 2 ? -1 : entranceLane === -1 ? 1 : -1
    if (!paid && !wallet.spend(fare)) {
      tone(209, 0.27)
      toast('Saldo insuficiente · Volvé a la calle por la escalera')
      return
    }
    paid = true
    tone(1060)
    tone(1410, 0.167, 0.108)
    age = 0
    phase = 'turnstile'
    gateStart = spins[entranceLane + 1]
    gateWalk = p.z
    p.x = base + entranceLane * 1.3
    p.a = 0
    p.pitch = -0.117
    trainT = 0
    atDestination = called = chime = false
    toast('SUBE · −$' + fare + ' · Hacia ' + destination().name)
  }
  function closestDoor() {
    const x = p.x - base
    return doorPoints.reduce((a, b) => (Math.abs(x - a.x) < Math.abs(x - b.x) ? a : b))
  }
  function board(door = closestDoor(), manual = false) {
    phase = 'train'
    car = door.car
    exitAtNext = atDestination = false
    p.x = base + door.x
    p.z = manual ? 0.544 : 1.69
    p.y = 1.739
    if (!manual) {
      p.a = door.x > car ? -PI / 2 : PI / 2
      p.pitch = -0.096
    }
    // Give a passenger who boarded at the last moment time to turn around.
    if (!state.uid) {
      trainT = Math.min(trainT, inbound + dwell - 2.8)
      trainT = Math.max(trainT, inbound + dwell - 4.4)
    } else if (p.friends?.some((q) => q.train?.phase === 'train' && Math.abs(q.x - p.x) < 0.41)) {
      p.x += door.x > car ? -0.79 : 0.79
    }
    toast('Próxima estación · ' + destination().name)
  }
  function alight(manual = false) {
    const door = closestDoor()
    phase = 'platform'
    age = 0
    exitAtNext = false
    atDestination = true
    p.x = base + door.x
    p.z = manual ? -0.59 : -1.49
    p.y = 1.71
    if (!manual) {
      p.a = Math.atan2(-door.x, -6.8)
      p.pitch = -0.055
    }
    toast(name() + ' · Seguí los carteles de salida')
  }
  function depart() {
    phase = 'moving'
    leg = 0
    open = 0
    state.voice?.(destination().id)
  }
  function arrive() {
    i += dir
    phase = 'train'
    leg = 0
    trainT = inbound
    open = 0
    chime = false
    atDestination = true
    toast(name() + (i === 1 ? ' · Combinación con C y D' : ' · Fin del tramo jugable'))
  }
  function prompt() {
    if (phase === 'street') {
      const o = near()
      return o ? 'Subte B · Entrar a ' + stations[o.i].name : ''
    }
    if (phase === 'gate') {
      if (p.z < -9.13 || Math.cos(p.a) < -0.51) return 'Salir a Corrientes'
      return 'SUBE · $' + fare + ' · ' + destination().name
    }
    if (phase === 'turnstile' || phase === 'out' || phase === 'up' || phase === 'down') return ''
    if (phase === 'moving')
      return exitAtNext ? (i + dir === 1 ? 'Seguir a bordo' : '') : 'Bajar en ' + destination().name
    const boarded = phase === 'train'
    if (boarded) return open > 0.72 ? 'Bajar en ' + name() : ''
    if (
      buy &&
      (!state.handMode || state.handMode === 'idle') &&
      Math.hypot(p.x - vendor.x, p.z - vendor.z) < 1.62
    )
      return 'Comprar un alfajor · $500'
    if (atDestination && (p.z < -1.02 || !destination() || open < 0.72)) return 'Salida · ' + name()
    if (p.z < -5.03 || (Math.cos(p.a) < -0.59 && p.z < -2.1)) return 'Salir a Corrientes'
    if (open > 0.72 && destination()) return 'Subir · ' + destination().name
    return 'Esperar el tren a ' + destination()?.name
  }
  function use() {
    if (phase === 'street') {
      const o = near()
      if (!o) return false
      enter(o)
    } else if (phase === 'gate') {
      if (p.z < -9.13 || Math.cos(p.a) < -0.51) stairsUp()
      else validate()
    } else if (phase === 'moving') {
      if (i + dir !== 1) {
        exitAtNext = true
        toast('Bajás en ' + destination().name)
      } else {
        exitAtNext = !exitAtNext
        toast(exitAtNext ? 'Bajás en ' + destination().name : 'Seguís hasta ' + stations[i + dir * 2].name)
      }
    } else if (phase === 'platform') {
      const action = prompt()
      if (action.startsWith('Salir') || action.startsWith('Salida')) stairsUp()
      else if (action.startsWith('Comprar')) buy('chocolate', 500, vendor)
      else if (open > 0.72 && destination()) board()
      else if (destination()) trainT = inbound - 0.94
      else stairsUp()
    } else if (phase === 'train' && open > 0.72) alight()
    return true
  }
  function move(dt, f, r, sprint) {
    if (phase === 'down' || phase === 'up') {
      if (f > 0.1) age += dt * (sprint ? 2 : 1)
      return 0
    }
    if (!['gate', 'platform', 'train', 'moving'].includes(phase)) return 0
    const moving = Math.hypot(f, r) > 0.1,
      speed = ((sprint ? 4.59 : 2.61) * dt) / Math.max(1, Math.hypot(f, r))
    let x = p.x - base + (Math.sin(p.a) * f - Math.cos(p.a) * r) * speed
    let z = p.z + (Math.cos(p.a) * f + Math.sin(p.a) * r) * speed
    if (phase === 'gate') {
      p.x = base + clamp(x, -1.85, 1.85)
      p.z = clamp(z, -9.58, -7.64)
      dir = i === 0 ? 1 : i === 2 ? -1 : lane() === -1 ? 1 : -1
      if (z < -9.574) stairsUp()
    } else if (phase === 'platform') {
      if (z < -5.68 && Math.abs(x) < 1.95) {
        stairsUp()
        return 0
      }
      if (z > -0.32 && open > 0.82 && destination() && Math.abs(x - closestDoor().x) < 0.53) {
        board(closestDoor(), true)
        return 0
      }
      // Keep a free lane between the platform edge and commuters.
      for (const [u, v] of [
        [2.82, -2.77],
        ...[-12.1, -7.2, -4, -2.8, 4.64, 7.65, 10.29, 13.5, -16.86].map((v, j) => [
          v,
          -1.33 - (j % 3) * 0.422,
        ]),
      ]) {
        const d = Math.hypot(x - u, z - v)
        if (d > 0 && d < 0.58) {
          x = u + ((x - u) * 0.58) / d
          z = v + ((z - v) * 0.58) / d
        }
      }
      for (let j = -7; j <= 7; j++)
        if (j && Math.abs(x - j * 5.9) < 0.588 && Math.abs(z + 4.556) < 0.588) {
          if (Math.abs(p.x - base - j * 5.9) >= 0.588) x = p.x - base
          else z = p.z
        }
      p.x = base + clamp(x, -42.3, 42.3)
      p.z = clamp(z, -5.68, -0.32)
    } else {
      const inDoor = Math.abs(x - closestDoor().x) < 0.51
      if (z < 0.449 && open > 0.79 && inDoor) {
        alight(true)
        return 0
      }
      p.x = base + clamp(x, car - 8.072, car + 8.072)
      p.z = clamp(z, inDoor ? 0.449 : 1.16, inDoor ? 2.532 : 2.106)
    }
    return moving ? (sprint ? 0.285 : 0.417) : 0
  }

  function tick(dt) {
    if (phase === 'street') return
    age += dt
    clock += dt
    let carX = 164,
      slideX = 0,
      force = 0,
      shown = i
    if (phase === 'down') {
      const t = clamp(age / 3.72)
      p.x = base - 0.88 * (1 - ease((t - 0.77) / 0.23))
      p.y = 1.736 + 3.6 * (1 - clamp(t / 0.806))
      p.z = -18 + 9.76 * t
      p.pitch = mix(-0.352, -0.052, ease((t - 0.46) / 0.49))
      if (t >= 1) {
        phase = 'gate'
        age = 0
        toast(
          i === 1 ? 'SUBE · Centro a Uruguay · D a Florida' : 'Apoyá la SUBE para ir a ' + destination().name,
        )
      }
    } else if (phase === 'turnstile') {
      const t = clamp(age / 1.276)
      spins[entranceLane + 1] = gateStart + (ease((t - 0.144) / 0.385) * PI * 2) / 3
      p.z = mix(gateWalk, -3.45, ease(t))
      if (t === 1) {
        phase = 'platform'
        age = 0
        trainT = 0
      }
    } else if (phase === 'out') {
      const t = clamp(age / Math.max(0.85, Math.abs(entranceLane) * 0.176))
      p.x = base + mix(entranceLane, 0, ease(t))
      p.z = mix(exitFrom, -5.69, t)
      if (t === 1) {
        phase = 'up'
        age = 0
        exitFrom = p.z
        p.a = PI
      }
    } else if (phase === 'up') {
      const t = clamp(age / 4.166)
      p.z = mix(exitFrom, -18, t)
      p.y = 1.736 + 3.6 * clamp((-p.z - 10) / 8)
      p.x = base + 0.88 * ease((t - 0.12) / 0.21)
      p.pitch = mix(-0.09, 0.315, ease((t - 0.05) / 0.33))
      if (t === 1) {
        surface()
        return
      }
    }
    if (['platform', 'train', 'up', 'out'].includes(phase) && paid) {
      trainT += dt
      // Passengers on the same platform see one timetable. Each pays and boards independently.
      const leader = state.peerTrain
      if (
        !atDestination &&
        leader?.dir === dir &&
        leader.phase !== 'moving' &&
        Math.abs(leader.time - trainT) > 0.34
      )
        trainT = leader.time
      const approach = clamp(trainT / inbound),
        last = inbound + dwell
      const leaveTime = trainT - last
      if (approach < 1) {
        carX = -dir * 130 * (1 - approach) ** 2
        force = 0.94 * Math.sin(PI * approach)
        open = 0
        if (trainT > 3.91 && !chime) {
          tone(1308, 0.58, 0, 0.021, 735)
          chime = true
        }
        if (!called && trainT > 1.12) {
          state.voice?.('alfajores')
          called = true
        }
      } else {
        if (trainT - dt < inbound) tone(726)
        carX = 0
        open = ease((trainT - inbound) / 0.864) * (1 - ease((leaveTime + 0.83) / 0.791))
        if (leaveTime >= -2 && leaveTime - dt < -2) {
          for (let j = 0; j < 3; j++) tone(907, 0.151, j * 0.294)
        }
        if (phase === 'train') {
          if (open > 0.88 && exitAtNext) alight()
          else if (!destination() && leaveTime > -3.11) alight()
          else if (leaveTime > 0) depart()
        }
        if (leaveTime > 0) {
          if (phase === 'moving') carX = 0
          else {
            carX = dir * 130 * clamp(leaveTime / leaving) ** 2
            force = 0.92 * Math.sin(PI * clamp(leaveTime / leaving))
            if (leaveTime > leaving) {
              if (!destination()) dir = -dir
              trainT = 0
              chime = false
            }
          }
        }
      }
    }
    if (phase === 'moving') {
      carX = 0
      leg += dt
      if (state.peerTrain?.phase === 'moving' && Math.abs(state.peerTrain.leg - leg) > 0.35)
        leg = state.peerTrain.leg
      const t = clamp(leg / rideSeconds)
      const progress = 0.5 - 0.5 * Math.cos(PI * t)
      force = 0.994 * Math.sin(PI * t)
      p.y = 1.734 + (0.007 * Math.sin(49 * leg) + 0.01 * Math.cos(7.27 * leg)) * force
      slideX = dir * (progress >= 0.5 ? 1 - progress : -progress) * 312
      if (progress >= 0.5) shown = i + dir
      if (t >= 1) arrive()
    }
    sound.step(force)
    room.draw(shown, dir, clock, slideX, carX, open, spins, p.x - base, vendor)
  }

  return {
    tick,
    move,
    prompt,
    use,
    leave,
    destinations,
    get inside() {
      return phase !== 'street'
    },
    get space() {
      const id = 'metro-' + stations[i].id
      return phase === 'moving' ? id + '-' + destination().id : id
    },
    get label() {
      return phase === 'moving' ? 'B · Próxima ' + destination().name : 'Subte B · ' + name()
    },
    get status() {
      return {
        phase,
        station: stations[i].id,
        target: destination()?.id,
        doors: open,
        moving: phase === 'moving',
        paid,
        clock,
        trainT,
        leg,
        dir,
        car,
        exitAtNext,
      }
    },
  }
}
