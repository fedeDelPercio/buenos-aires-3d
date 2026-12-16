import { descontar } from './desgaste.js'
import { arcade } from './pulsoArcade.js'
import { gestosArcade } from './gestosArcade.js'
import { brote } from './brote.js'
import { intersectCivil, alertar, derribar } from './reaccion.js'
import { selector } from './elegir.js'
import { T, camera, clamp, u, renderer, scene } from './engine.js'
import { Ciclo, equipos, intersectDrone } from './pulsoSim.js'
import { terrain, blocked } from './pulsoTerreno.js'
import { efectosPulso, cue } from './pulsoEfectos.js'
import { indicadorPulso } from './pulsoHud.js'
import { vistaPulso } from './pulsoVista.js'
import { origenRemoto } from './pulsoRemoto.js'
import { enjambre } from './enjambre.js'

const plaza = { x: 9, z: -81, a: -0.099 }
const round = (n) => Math.round(n * 100) / 100
const v = (...xyz) => new T.Vector3(...xyz)
const isLive = (stage) => stage === 'fight' || stage === 'count'
const record = 'ba-pulso-record-1'
function stats() {
  let best = 0
  try {
    best = Number(localStorage.getItem(record)) || 0
  } catch {}
  return {
    wave: 0,
    coop: false,
    hp: 100,
    safe: 0,
    score: 0,
    combo: 0,
    bonus: 0,
    stage: 'free',
    timer: 0,
    shots: 0,
    hits: 0,
    kills: 0,
    best,
  }
}
export function defensa({ p, state, hands, go, toast, unlockAudio, allowed, menu, jump }) {
  let active = false,
    rig,
    gestures,
    fx,
    dx = 0,
    dy = 0,
    duck = 0,
    zoom = 1,
    shock = 0
  let lastStep = 0,
    running = false,
    drawing = false,
    joining = false,
    abandoned = 0,
    lastFire = null,
    loadClock = 0
  let leader = '',
    mission = '',
    remoteClock = 0,
    announced = ''
  const guestHits = new Map(),
    processed = new Map(),
    peerSeq = new Map()
  const sim = new Ciclo(onAction)
  const game = stats()
  const ui = indicadorPulso((k) => {
    if (allowed()) {
      unlockAudio()
      if (k === 'cancelDefense') cancelDefense()
      else if (k === 'Space' && !key(k) && !p.drive && !p.shared) jump?.()
      else if (k !== 'Space') key(k)
    }
  }, press)
  let prepared = false,
    lastCivil = false
  const picker = selector({
    choose,
    menu,
    openPicker,
    store() {
      prepared = false
      exit()
    },
  })
  function canEquip() {
    return !(
      p.change ||
      p.indoors ||
      p.transit ||
      p.ride ||
      p.drive ||
      p.shared ||
      (state.space && state.space !== 'calle') ||
      hands.busy ||
      hands.ready()
    )
  }
  function openPicker() {
    if (!allowed()) return
    sim.release()
    rig ??= vistaPulso()
    menu('equipo')
    picker(rig, sim.pending, canEquip(), active || prepared, isLive(game.stage))
  }
  const fists = equipos.findIndex(e => e.kind === 'punch')
  function choose(slot) {
    if (!equipos[slot]) return
    unlockAudio()
    if (active) {
      if (game.stage === 'lost' || game.stage === 'won') reset()
      sim.select(slot)
      return
    }
    sim.pending = sim.slot = slot
    if (!canEquip()) {
      prepared = true
      toast(equipos[slot].name + ' · Listo para cuando vuelvas a la calle')
      return
    }
    toggle()
  }
  const swarm = enjambre({ blocked, damage, event: (type, q) => cue(type, 0, q) })
  const effects = () => (fx ??= efectosPulso())
  function fov(n) {
    const base = camera.aspect < 0.9 ? 76 : 64
    const value = (360 / Math.PI) * Math.atan(Math.tan((base * Math.PI) / 360) / n)
    if (Math.abs(camera.fov - value) > 0.0001) {
      camera.fov = value
      camera.updateProjectionMatrix()
    }
  }
  const z = brote({
    p,
    state,
    sim,
    toast,
    menu,
    exit,
    allowed,
    unlockAudio,
    preload(layers) {
      rig ??= vistaPulso()
      const group = new T.Group()
      group.children.push(...layers)
      Promise.all([rig.warm(sim.pending), renderer.compileAsync(group, camera, scene)])
        .catch(error => console.warn('Precarga del lobby', error))
        .finally(() => { group.children.length = 0 })
    },
    prepare() {
      // Let players bring one purchase from a kiosk or restaurant into a round.
      hands.reset()
      joining = true
      prepared = false
      active = true
      rig ??= vistaPulso()
      reset()
      try {
        go(0)
      } finally {
        joining = false
      }
      toast('')
    },
    hurt(a) {
      shock = 1.4
      ui.hurt(a)
      cue('damage')
    },
    hit(kill) {
      ui.hit(kill ? 1 : 0, true)
    },
  })
  const skills = arcade({
    z,
    swarm,
    effects,
    score(targets, power) {
      if (game.stage !== 'fight') return
      game.shots++
      if (!targets.length) return
      let points = 0
      for (const target of targets) {
        if (leader) guestHits.set(target.id, (guestHits.get(target.id) || 0) + power)
        else points += award(target, power)
      }
      game.hits++
      ui.hit(points)
      cue(points ? 'kill' : 'hit')
    },
  })
  function resupply() {
    const full = sim.full
    sim.release()
    sim.resupply()
    const message = full ? 'Ya tenés la munición completa' : 'Munición completa · 3 granadas de pulso'
    if (z.active) z.hint(message)
    else toast(message)
    if (!full) cue('energy')
  }
  function reset(keepSupply = false) {
    if (z.active) hands.reset(true)
    z.clear()
    swarm.clear()
    skills.clear()
    fx?.clear()
    Object.assign(game, stats())
    dx = dy = duck = shock = abandoned = remoteClock = loadClock = 0
    lastFire = null
    leader = mission = ''
    guestHits.clear()
    processed.clear()
    const saved = keepSupply ? { ammo: sim.ammo, reserve: sim.reserve } : null
    sim.slot = sim.pending
    sim.reset()
    if (saved) Object.assign(sim, saved)
    zoom = 1
    fov(zoom)
    rig?.reset()
    state.pulse = null
    ui.show(active)
  }
  function exit() {
    if (!active || joining) return
    active = false
    reset(!z.active && !mission)
  }
  function toggle() {
    if (active) {
      exit()
      return
    }
    if (!canEquip()) {
      openPicker()
      return
    }
    prepared = false
    active = true
    rig ??= vistaPulso()
    reset(true)
  }
  function invitation() {
    return p.friends?.find((q) => q.pulse?.mission && !q.pulse.z && q.pulse.host && isLive(q.pulse.stage))
  }
  function start(peer) {
    if (!active) return
    reset()
    joining = true
    try {
      go(0)
    } finally {
      joining = false
    }
    Object.assign(p, plaza, { pitch: 0.14 })
    if (peer) {
      p.x -= 2.1 + ((parseInt((state.uid || '0').slice(-2), 16) || 0) % 6) * 1.24
      p.a += 0.25
      leader = peer.uid
      mission = peer.pulse.mission
    } else mission = Math.random().toString(36).slice(2, 12)
    Object.assign(game, { stage: 'count', timer: 2.35, wave: 1 })
    toast(peer ? 'Escudo y puntaje compartidos' : 'Defendé la plaza · 5 oleadas')
    cue('wave')
  }
  function cancelDefense() {
    if (!isLive(game.stage) || z.active) return
    const message = leader
      ? 'Saliste de la defensa'
      : game.coop
        ? 'Defensa cancelada para el equipo'
        : 'Defensa cancelada'
    reset()
    toast(message)
  }
  function key(k) {
    if (k === 'KeyZ') {
      z.open()
      return true
    }
    if (z.active && k !== 'KeyQ') {
      if (k === 'KeyE') return z.stopped
      if (p.drive || p.shared || p.change) {
        if (k === 'KeyC' || k === 'Space') return false
        if (k === 'Tab' || k === 'KeyR') return true
      }
      if (/^Digit[07-9]$/.test(k)) return true
      if (k === 'KeyF') {
        toast('Z para ver la partida · Q para salir')
        return true
      }
      if (
        z.stopped &&
        ['Tab', 'KeyR', 'Space', 'KeyC', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(
          k,
        )
      )
        return true
    }
    if (k === 'Tab') {
      openPicker()
      return true
    }
    if (k === 'KeyQ') {
      toggle()
      return true
    }
    if (/^Digit[1-6]$/.test(k)) {
      const slot = Number(k.at(-1)) - 1
      choose((active || prepared) && sim.pending === slot ? fists : slot)
      return true
    }
    if (!active) return false
    if (k === 'KeyE') {
      if (isLive(game.stage)) {
        toast('F para cancelar la defensa · Q para volver al paseo')
        return true
      }
      exit()
      return false
    }
    if (k === 'KeyF') {
      if (isLive(game.stage)) cancelDefense()
      else start(invitation())
      return true
    }
    if (k === 'KeyR') {
      sim.charge()
      return true
    }
    if (k === 'Space') return duck >= 0.2
    if (k === 'KeyC') return true
    return false
  }
  function press(button, down) {
    // In first person an empty-handed click uses fists. The first click
    // that captures the pointer or consumes a purchase stays a UI action.
    if (!active && down && button===0 && document.pointerLockElement && allowed() && canEquip() && !hands.carrying) choose(fists)
    if (
      !active ||
      (z.active && (z.stopped || p.drive || p.change || p.shared || hands.carrying || z.status.rescue))
    )
      return
    if (down && !allowed()) return
    if (down && (game.stage === 'lost' || game.stage === 'won')) reset()
    if (down) unlockAudio()
    if (button === 2) sim.sight = down && !sim.gun.kind
    if (button === 0) {
      if (down && !sim.left && !sim.stock && !isLive(game.stage) && sim.slot === sim.pending) {
        const msg = 'Sin cargas · M → Armerías'
        if (z.active) z.hint(msg)
        else toast(msg)
        return
      }
      if (down) sim.triggerDown()
      else sim.trigger = false
    }
  }
  function damage(amount, from) {
    if (game.stage !== 'fight') return
    game.hp = Math.max(0, game.hp - amount)
    game.safe = 3.85
    shock = 1
    cue('damage')
    ui.hurt(Math.atan2(p.x - from.x, from.z - p.z))
  }
  function finish(stage) {
    game.stage = stage
    game.timer = 0
    swarm.clear()
    sim.release()
    cue(stage)
    game.best = Math.max(game.score, game.best)
    try {
      localStorage.setItem(record, String(game.best))
    } catch {}
  }
  function award(q, value) {
    if (!swarm.hit(q.id, value)) return 0
    game.combo = game.bonus > 0 ? Math.min(5, game.combo + 1) : 1
    game.bonus = 3.5
    game.kills++
    const n = [100, 200, 850][q.kind] * game.combo
    game.score += n
    return n
  }
  function onAction(type) {
    if (type === 'ready') lastFire = null
    if (type === 'arcade') {
      lastCivil = false
      lastFire = skills.use(sim.slot).toArray().map(round)
      return
    }
    cue(type, sim.slot)
    if (type !== 'fire') return
    const { gun, spread, aim, slot } = sim
    const dir = camera.getWorldDirection(v())
    const right = v(1, 0, 0).applyQuaternion(camera.quaternion)
    const top = v(0, 1, 0).applyQuaternion(camera.quaternion)
    const origin = camera.position.clone()
    const muzzle = origin
      .clone()
      .addScaledVector(dir, 0.64)
      .addScaledVector(right, 0.152 * (1 - aim))
      .addScaledVector(top, -0.118 + 0.088 * aim)
    const damageZ = new Map()
    let kills = 0,
      hit = false,
      impact = false
    for (let j = 0; j < gun.count; j++) {
      const theta = Math.random() * Math.PI * 2
      const k =
        spread *
        (j
          ? Math.sqrt((j + Math.random()) / gun.count)
          : Math.sqrt(Math.random()) * (gun.count === 1 ? 1 : 0.12))
      const ray = dir
        .clone()
        .addScaledVector(right, Math.cos(theta) * k)
        .addScaledVector(top, Math.sin(theta) * k)
        .normalize()
      const { target, dist, head } = z.active
        ? z.intersect(origin, ray)
        : intersectDrone(origin, ray, swarm.targets, 195)
      const wall = terrain(origin, ray, dist)
      const civil = intersectCivil(origin, ray, wall.dist)
      if (civil) {
        wall.dist = civil.dist
        wall.kind = 'civil'
      }
      const point = origin.clone().addScaledVector(ray, wall.dist)
      if (!j) {
        lastFire = point.toArray().map(round)
        lastCivil = !!civil
        alertar(origin, point)
      }
      if (civil) {
        derribar(civil.actor, origin)
        effects().beam(muzzle, point, gun.color, 'civil', null, !!j)
        continue
      }
      if (wall.vehicle) descontar(wall.vehicle, (wall.vehicle.bus ? 3.1 : 5.3) / gun.count)
      if (target && !wall.kind && z.active) {
        damageZ.set(target.id, head || damageZ.get(target.id) || false)
        wall.kind = 'civil'
        if (!j) lastCivil = true
      } else if (target && !wall.kind) {
        hit = true
        if (leader) guestHits.set(target.id, (guestHits.get(target.id) || 0) + gun.power)
        else kills += award(target, gun.power)
        wall.kind = 'drone'
        wall.normal = v().subVectors(point, target).normalize()
      } else if (!impact && wall.kind) {
        cue('impact', slot, point)
        impact = true
      }
      effects().beam(muzzle, point, gun.color, wall.kind, wall.normal, !!j)
    }
    if (z.active) z.impact(damageZ)
    if (game.stage === 'fight') {
      game.shots++
      if (hit) {
        game.hits++
        ui.hit(kills)
        cue(kills ? 'kill' : 'hit')
      }
    }
  }
  function hostTick(dt) {
    const peers = (p.friends || []).filter(
      (q) => q.pulse?.mission === mission && !q.pulse.host && Math.hypot(q.x - plaza.x, q.z - plaza.z) < 73,
    )
    game.coop = peers.length > 0
    if (game.stage === 'count') {
      swarm.tick(dt, camera.position)
      game.timer = Math.max(0, game.timer - dt)
      if (game.timer <= 0) {
        game.stage = 'fight'
        const center = Math.hypot(p.x - plaza.x, p.z - plaza.z) < 10 ? plaza : { x: p.x, z: p.z, a: p.a }
        swarm.wave(game.wave, center)
        cue('wave')
      }
      return
    }
    for (const q of peers) {
      for (const [id, total] of q.pulse.hits || []) {
        const token = q.uid + '-' + id
        const prev = processed.get(token) || 0
        const t = swarm.targets.find((o) => o.id === id)
        if (t && total > prev) {
          processed.set(token, total)
          award(t, total - prev)
        }
      }
    }
    game.bonus = Math.max(0, game.bonus - dt)
    game.safe = Math.max(0, game.safe - dt)
    if (!game.safe) game.hp = Math.min(100, game.hp + dt * 5.6)
    swarm.tick(
      dt,
      camera.position,
      peers.map((q) => ({ x: q.x, z: q.z, y: q.y + (q.pulse.lift || 0) })),
    )
    if (!game.hp) return finish('lost')
    if (!swarm.remaining) {
      if (game.wave === 5) return finish('won')
      sim.replenish()
      game.wave++
      game.stage = 'count'
      game.timer = 3.6
      game.hp = Math.min(100, game.hp + 20)
      toast('Oleada superada · Energía repuesta')
      cue('energy')
    }
  }
  function guestTick(dt) {
    const host = p.friends?.find((q) => q.uid === leader)?.pulse
    if (!host || host.mission !== mission || !host.host) {
      if (host?.mission === '' || (remoteClock += dt) > 2.7) {
        reset()
        toast('El anfitrión salió de la defensa')
      }
      return
    }
    remoteClock = 0
    if (host.wave !== game.wave) {
      guestHits.clear()
      sim.replenish()
      cue('wave')
    }
    if (game.hp > host.hp + 1) {
      shock = 1
      ui.hurt(0)
      cue('damage')
    }
    Object.assign(game, {
      coop: true,
      score: host.score,
      wave: host.wave,
      timer: host.timer,
      hp: host.hp,
      combo: host.combo,
      bonus: host.bonus,
      kills: host.kills,
    })
    if (!isLive(host.stage)) return finish(host.stage)
    game.stage = host.stage
    swarm.sync(
      host.targets.map(([id, x, y, z, kind, hp, a, charge]) => ({ id, x, y, z, kind, hp, a, charge })),
      dt,
      camera.position,
      host.shots,
    )
  }
  function outgoing() {
    const q = {
      // Older room clients only understand the original three slots.
      slot: sim.gun.kind ? 0 : sim.slot,
      ...(sim.gun.kind ? { arcade: sim.slot - 2, burst: lastFire, empty: !sim.left } : {}),
      lift: round(-duck * 0.58),
      aim: round(sim.aim),
      pitch: round(p.pitch),
      reload: round(sim.reload),
      seq: sim.sequence,
      point: sim.gun.kind ? null : lastFire,
      civil: lastCivil,
      mission,
    }
    if (z.active) return z.send(q)
    if (mission) {
      if (leader) q.hits = Array.from(guestHits.entries())
      else
        Object.assign(q, {
          host: true,
          stage: game.stage,
          wave: game.wave,
          timer: round(game.timer),
          hp: Math.ceil(game.hp),
          score: game.score,
          combo: game.combo,
          bonus: round(game.bonus),
          kills: game.kills,
          targets: swarm.targets.map((o) => [
            o.id,
            round(o.x),
            round(o.y),
            round(o.z),
            o.kind,
            o.hp,
            round(o.a),
            round(o.charge),
          ]),
          shots: swarm.shots.map((o) => [o.id, round(o.x), round(o.y), round(o.z), o.kind]),
        })
    }
    return q
  }
  function peers() {
    if (!p.friends?.length) {
      peerSeq.clear()
      announced = ''
      return
    }
    for (const uid of peerSeq.keys()) if (!p.friends.some((q) => q.uid === uid)) peerSeq.delete(uid)
    const peer = invitation()
    if (peer && !z.active && !mission && announced !== peer.pulse.mission) {
      announced = peer.pulse.mission
      toast(peer.name + ' defiende la plaza · ' + (active ? 'F' : 'Q y F') + ' para sumarte')
    }
    for (const q of p.friends) {
      const r = q.pulse
      const n = peerSeq.get(q.uid)
      peerSeq.set(q.uid, r?.seq || 0)
      if (!r?.seq || n == null || r.seq === n) continue
      if (r.arcade && r.burst) {
        skills.remote(v(q.x, q.y - 0.25, q.z), v(...r.burst), r.arcade)
        continue
      }
      if (!r.point) continue
      const pt =
        origenRemoto(q) ??
        v(
          q.x - 0.24 * Math.cos(q.a) + 0.58 * Math.sin(q.a),
          q.y - 0.31 + 0.58 * Math.sin(r.pitch),
          q.z + 0.24 * Math.sin(q.a) + 0.58 * Math.cos(q.a),
        )
      const end = v(...r.point)
      alertar(pt, end)
      effects().beam(pt, end, equipos[r.slot].color, r.civil ? 'civil' : 'metal', null, true)
      cue('fire', r.slot, pt)
    }
  }
  function tick(dt, walk, keys, sharedDt = 0) {
    z.watch()
    // Opening a menu pauses local inputs, not the shared horde.
    const roundDt = dt || (z.active && state.uid ? sharedDt : 0)
    if (prepared && !active && dt > 0 && canEquip()) toggle()
    drawing = active
    lastStep = dt
    if (dt) {
      fx?.tick(dt)
      skills.tick(dt)
      peers()
    }
    if (!active) return
    if (z.active && (p.drive || p.shared || p.change || hands.carrying || z.status.rescue)) {
      drawing = running = false
      ui.elapse(dt)
      sim.release()
      sim.aim = sim.rise = sim.yaw = dx = dy = duck = shock = 0
      if (zoom !== 1) fov((zoom = 1))
      z.tick(roundDt)
      if (active && state.uid && roundDt && (loadClock -= roundDt) <= 0) {
        state.pulse = outgoing()
        loadClock = 0.055
      }
      return
    }
    if (p.drive || p.ride || p.shared || p.transit || (p.indoors && !z.active) || p.change) {
      exit()
      return
    }
    if (dt) {
      duck += ((keys.KeyC ? 1 : 0) - duck) * (1 - Math.exp(-13 * dt))
      shock *= Math.exp(-8 * dt)
    }
    camera.position.y -= duck * 0.58
    camera.rotation.x += sim.rise + shock * 0.027
    camera.rotation.y += sim.yaw
    camera.rotation.z = sim.yaw * 0.52 + shock * 0.023
    z.tick(roundDt)
    if (!active) return
    running = !!walk && !!(keys.ShiftLeft || keys.ShiftRight) && duck < 0.2
    if (dt) {
      if (isLive(game.stage)) {
        const other = invitation()
        if (!leader && other && other.uid < state.uid && game.stage === 'count' && game.wave === 1) {
          start(other)
        }
        if (Math.hypot(p.x - plaza.x, p.z - plaza.z) > 71) {
          if (!abandoned) toast('Volvé a la plaza para seguir jugando')
          if ((abandoned += dt) > 6) {
            reset()
            toast('Saliste de la zona de defensa')
          }
        } else abandoned = 0
        if (leader) guestTick(dt)
        else if (isLive(game.stage)) hostTick(dt)
      }
      sim.regenerate = isLive(game.stage)
      if (!z.active || !z.stopped) sim.tick(dt, !!walk, running)
      if (fx?.dirty) fx.tick(0)
    }
    if (state.uid && roundDt && (loadClock -= roundDt) <= 0) {
      state.pulse = outgoing()
      loadClock = 0.055
    }
    zoom = z.active && z.stopped ? 1 : 1 + (sim.gun.zoom - 1) * sim.aim * sim.aim * (3 - 2 * sim.aim)
    fov(zoom)
  }
  function draw() {
    if (!active || !drawing) return
    if ((!z.active || !z.stopped) && sim.gun.kind) {
      gestures ??= gestosArcade()
      gestures.draw({
        kind: sim.gun.kind,
        phase: sim.actionPhase,
        time: sim.time,
        walk: sim.walk,
        side: sim.actionSide || 1,
        day: u.day.value,
        rain: state.rain,
        empty: !sim.left && !sim.nextImpact,
      })
    } else if (!z.active || !z.stopped)
      rig.draw({
        dt: lastStep,
        time: sim.time,
        slot: sim.slot,
        aim: sim.aim,
        kick: sim.kick,
        flash: sim.flash,
        reload: sim.reload,
        lower: sim.lower,
        walk: sim.walk,
        run: sim.run,
        dx,
        dy,
        ammo: sim.left,
        max: sim.gun.max,
        day: u.day.value,
        rain: state.rain,
      })
    dx = dy = 0
    ui.update(lastStep, sim, game, swarm.targets, invitation(), !!leader)
  }
  return {
    z,
    tick,
    draw,
    toggle,
    exit,
    press,
    key,
    release: () => sim.release(),
    wheel: (delta) =>
      !p.drive &&
      !p.shared &&
      !p.change &&
      !(z.active && z.stopped) &&
      choose((sim.pending + (delta > 0 ? 1 : equipos.length - 1)) % equipos.length),
    resupply,
    supplyPrompt: () => (sim.full ? 'Armería · Munición completa' : 'Reponer munición y granadas'),
    get defending() {
      return isLive(game.stage)
    },
    choose,
    look(x, y) {
      dx = clamp(dx + x, -120, 120)
      dy = clamp(dy + y, -120, 120)
      return 1 / zoom
    },
    get active() {
      return active
    },
    get slow() {
      return active && (sim.sight || sim.aim > 0.2 || duck > 0.22)
    },
    get status() {
      return z.active ? { ...game, ...z.status, active } : { ...game, leader, mission, active }
    },
    sim,
    swarm,
    terrain,
  }
}
