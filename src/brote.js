import { desbloqueado, ganarCapital, via, rumbo, alturaLanus } from './lanusPlano.js'
import { camera, u } from './engine.js'
import { collide, sueloLibre } from './city.js'
import { autosDelBrote } from './traffic.js'
import { garajeZ } from './cochesZ.js'
import { vehicles } from './mobility.js'
import { ObstaculosZ } from './obstaculosZ.js'
import { RutasZ } from './rutasZ.js'
import { Horda, intersectZ, niveles, withinReach, rescueSeconds } from './horda.js'
import { infectados } from './infectados.js'
import { victimas } from './victimas.js'
import { cue } from './pulsoEfectos.js'
import { avisosDeHorda } from './avisosHorda.js'
import { panelZ } from './broteHud.js'

const { sin, cos, min, max, round, abs, hypot, atan2 } = Math
const live = (s) => s === 'fight' || s === 'count'
const blank = () => ({
  mission: '',
  map: 'capital',
  previous: '',
  leader: '',
  stage: 'free',
  level: 1,
  wave: 1,
  kills: 0,
  heads: 0,
  bites: 0,
  meals: 0,
  recovered: 0,
  out: false,
  message: '',
  messageTime: 0,
  carHP: null,
  carHit: 0,
  wreckTime: 0,
  crushed: 0,
  timer: 0,
  remaining: 0,
  incoming: [],
  total: 0,
  team: [],
  rescue: '',
  aid: [],
  progress: 0,
})
const point = (o) => ({ x: o.x, y: 1.5 + alturaLanus(o.x, o.z), z: o.z })
export function brote({ p, state, sim, toast, menu, prepare, preload, exit, hurt, hit, unlockAudio, allowed }) {
  const traffic = new ObstaculosZ(collide)
  const guestRoutes = new RutasZ(sueloLibre, traffic.slide, traffic.clear)
  const s = blank(),
    garage = garajeZ(),
    people = victimas(),
    warnings = avisosDeHorda()
  let art,
    model,
    actors = [],
    miss = 0,
    nextCry = 0,
    pulse = 0,
    brief = '',
    local = '',
    remote = null,
    lastFrame = 0,
    clock = 0
  const hits = new Map()
  const peers = () => p.friends || []
  const room = () => p.mapFriends || peers()
  const nombre = uid => uid === state.uid || uid === 'solo' ? 'Vos' :
    room().find(q=>q.uid===uid)?.name || 'Compañero'
  const invitations = () => room().filter(q =>
    q.pulse?.z && q.pulse.host && q.pulse.mission && q.pulse.mission !== s.mission && live(q.pulse.stage))
  function clear() {
    if (!s.mission) return
    art?.clear()
    warnings.clear()
    p.incoming = null
    lastFrame = 0
    people.clear()
    garage.reset()
    autosDelBrote(false)
    Object.assign(s, blank())
    model = remote = null
    actors = []
    hits.clear()
    clock = miss = pulse = nextCry = 0
    u.outbreak.value = 0
    hud.hide()
  }
  function start(level, peer, mapId = 'capital', previous = '') {
    if (!allowed() && state.mode !== 'brote') return
    if (peer && !invitations().some(q=>q.uid===peer.uid && q.pulse.mission===peer.pulse.mission)) return
    unlockAudio()
    const r = peer?.pulse
    const map = (r?.map || mapId) === 'lanus' ? 'lanus' : 'capital'
    level = r?.level || level
    if (!niveles[level - 1]) return
    prepare()
    local = state.uid || 'solo'
    Object.assign(s, {
      level, map, previous,
      mission: r?.mission || Math.random().toString(36).slice(2, 12),
      leader: peer?.uid || '',
      stage: 'count',
      timer: 4,
    })
    garage.start(s)
    const shift = peer ? 1.6 + (parseInt(local.slice(-2), 16) % 6) * 1.16 : 0
    if (map === 'lanus') {
      const [x,z] = via(-44, -12 + shift)
      Object.assign(p, {x,z,a:rumbo - shift*.032,pitch:.045})
    } else Object.assign(p, { x: 9 - shift, z: -81, a: -0.099 + shift * 0.038, pitch: -0.032 })
    autosDelBrote(true)
    if (!peer) model = new Horda(level, {
      slide: traffic.slide, dynamic: traffic.clear, libre: sueloLibre, carHit: garage.carHit,
    })
    art ??= infectados()
    brief = s.mission
    hud.show()
    cue('alarm')
  }
  function nextMap() {
    if (!s.leader && ganarCapital(s)) start(s.level, null, 'lanus', s.mission)
  }
  const hud = panelZ({ menu, start, exit, invite: invitations, nombre, state, unlocked: desbloqueado, nextMap, open: () => open() })
  function open() {
    if (!allowed()) return
    unlockAudio()
    hud.open(s)
    // Build the skin and compile its material once while the player is
    // choosing the session, before the first group enters the scene.
    if (!art) {
      art = infectados()
      const layers = art.warm()
      art.clear()
      preload?.(layers)
    }
  }
  function watch() {
    const offers = invitations()
    const [q] = offers
    // A new Lanús mission can explicitly continue the old Capital party.
    // No unrelated room or ordinary replay may move a player automatically.
    if (s.leader && s.map === 'capital' && s.wave === 5 && (s.stage==='fight' || s.stage==='won')) {
      const next = offers.find(v=>v.uid===s.leader && v.pulse.map==='lanus' && v.pulse.previous===s.mission)
      if (next && (allowed() || state.mode==='brote')) {
        ganarCapital({...s,stage:'won'})
        start(next.pulse.level,next)
        return
      }
    }
    if (!s.mission && q && brief !== q.pulse.mission) {
      brief = q.pulse.mission
      toast(q.name + ' juega a Zombis · Z para sumarte')
    }
    if (state.mode === 'brote') hud.refresh(s)
    hud.invite(q)
  }
  // Guests repeat their last completed order until the host acknowledges it.
  // Consume the number only once, even if another snapshot arrives after a bite.
  function restore(a, seq) {
    if (!a || !Number.isSafeInteger(seq) || seq <= (a.meals || 0)) return
    a.meals = seq
    if (a.bites > 0 && a.bites < 3) {
      a.bites--
      a.safe = max(a.safe, 1.25)
    }
  }
  function rescueTarget() {
    if (s.out || !live(s.stage) || p.drive || p.shared || p.change) return
    let nearest,
      dist = Infinity
    for (const q of peers()) {
      if (s.rescue && q.uid !== s.rescue) continue
      if (q.pulse?.mission !== s.mission || !s.team.some(([id, n]) => id === q.uid && n === 3)) continue
      if (!withinReach(p, q, sueloLibre)) continue
      const d = hypot(q.x - p.x, q.z - p.z)
      if (d < dist) {
        nearest = q
        dist = d
      }
    }
    return nearest
  }
  function host(dt) {
    const roster = room().filter((q) => q.pulse?.z && q.pulse.mission === s.mission && !q.pulse.host)
    // The host may create a room after starting a solo round.
    if (state.uid && local !== state.uid) {
      const existing = model.team.get(local)
      if (existing) {
        model.team.delete(local)
        model.team.set(state.uid, existing)
        existing.uid = state.uid
      }
      local = state.uid
    }
    const players = garage.players(p, local, roster)
    for (const player of players)
      player.rescue = player.uid === local ? s.rescue : roster.find((q) => q.uid === player.uid)?.pulse.rescue
    restore(model.team.get(local), s.meals)
    for (const q of roster) restore(model.team.get(q.uid), q.pulse.meals)
    for (const q of roster) model.receive(q.uid, q.pulse.hits || [])
    traffic.update(vehicles, players, actors)
    const targets = people.targets(players)
    const steps = Math.ceil(dt / 0.032)
    for (let i = 0; i < steps; i++) model.advance(dt / steps, players, targets)
    actors = model.list
    Object.assign(s, {
      stage: model.stage,
      incoming: model.incoming,
      wave: model.wave,
      timer: model.timer,
      kills: model.kills,
      heads: model.heads,
      total: model.total,
      remaining: model.stage === 'count' ? model.total : model.remaining,
      aid: model.aid.map((r) => [r.uid, r.target, Math.min(99, round((100 * r.elapsed) / rescueSeconds))]),
      team: players.map((q) => {
        const a = model.team.get(q.uid)
        return [q.uid, a?.bites || 0, a?.meals || 0, a?.waveKills || 0]
      }),
    })
  }
  function guest(dt) {
    const r = room().find((q) => q.uid === s.leader)?.pulse
    if (!r?.host || !r.z || r.mission !== s.mission) {
      if ((miss += dt) > 3.6) {
        exit()
        toast('El anfitrión salió de la partida de zombis')
      }
      return false
    }
    miss = 0
    // A server poll may repeat the same simulation frame. Don't restart
    // interpolation unless the host advanced, even if a new object arrived.
    if (remote !== r && (!remote || !r.frame || r.frame > (remote.frame || 0))) {
      const gap = remote && r.frame && remote.frame ? (r.frame - remote.frame) / 1000 : clock - lastFrame
      lastFrame = clock
      remote = r
      garage.sync(r)
      const prior = new Map(actors.map((o) => [o.id, o]))
      actors = r.mob.map(([id, X, Z, A, kind, S, hp, bite, victim, dead, hurt]) => {
        const x = X * 0.01,
          z = Z * 0.01,
          a = A * 0.01
        const o = prior.get(id) || { id, x, z, a }
        if (hypot(o.x - x, o.z - z) > 2.5) {
          o.x = x
          o.z = z
        }
        return Object.assign(o, {
          travel: min(0.26, max(0.05, gap)),
          X: x,
          Z: z,
          A: a,
          kind,
          speed: S * 0.1,
          hp,
          bite: bite * 0.01,
          victim: max(0, victim),
          runOver: victim === -2,
          carStrike: victim === -1,
          dead: dead * 0.01,
          hurt: hurt * 0.1,
        })
      })
      for (const id of hits.keys()) if (!actors.some((o) => o.id === id && !o.dead)) hits.delete(id)
      Object.assign(s, {
        stage: r.stage,
        incoming: (r.incoming || []).map(([x,z])=>({ x: x * 0.01, z: z * 0.01 })),
        wave: r.wave,
        timer: r.timer,
        kills: r.kills,
        heads: r.heads,
        remaining: r.remaining,
        total: r.total,
        team: r.team,
        aid: r.aid || [],
      })
    }
    if (clock - lastFrame > 1.4 && !s.messageTime && !s.out) {
      s.message = 'Esperando al anfitrión…'
      s.messageTime = 0.45
    }
    traffic.update(vehicles, [], actors)
    for (const o of actors) {
      const k = o.travel > dt ? dt / o.travel : 1
      o.travel = max(0, o.travel - dt)
      const x = o.x + (o.X - o.x) * k, z = o.z + (o.Z - o.z) * k
      ;[o.x, o.z] = o.dead ? [x, z] : guestRoutes.move(o, x, z)
      o.a += atan2(sin(o.A - o.a), cos(o.A - o.a)) * k
    }
    return true
  }
  function spectator() {
    const mate = peers().find((q) => s.team.some(([uid, n]) => n < 3 && uid === q.uid))
    if (!mate) return
    camera.position.set(mate.x - 2.85 * sin(mate.a), 2.58, mate.z - 2.85 * cos(mate.a))
    camera.rotation.set(-0.184, mate.a + Math.PI, 0, 'YXZ')
    s.spectator = mate.name
  }
  function tick(dt) {
    if (!s.mission) return
    if (dt > 0 && live(s.stage)) {
      const wave = s.wave,
        bites = s.bites,
        stage = s.stage
      clock += dt
      s.messageTime = max(0, s.messageTime - dt)
      s.recovered = max(0, s.recovered - dt)
      if (s.rescue && !rescueTarget()) s.rescue = ''
      if (s.leader) {
        if (!guest(dt)) return
      } else host(dt)
      garage.tick(dt, p, s, clock)
      const row = s.team.find((q) => q[0] === local)
      if (row) {
        s.bites = row[1]
        s.meals = max(s.meals, row[2] || 0)
      }
      if (s.rescue && s.team.some(([id, n]) => id === s.rescue && n < 3)) {
        s.rescue = ''
        s.message = '¡Compañero de pie!'
        s.messageTime = 1.8
        cue('energy')
      }
      if (row && s.out && s.bites < 3 && live(s.stage)) {
        s.out = false
        s.spectator = ''
        s.recovered = s.messageTime = 2.4
        s.message = '¡Te reanimaron! · 1/3 vidas'
        cue('energy')
      } else if (s.bites < bites && !s.out) {
        s.recovered = s.messageTime = 1.8
        s.message = 'Recuperaste 1 vida · ' + (3 - s.bites) + '/3'
        cue('energy')
      }
      if (s.bites > bites) {
        const nearest = model?.team.get(local)?.from || actors.find((q) => q.bite)
        const a = nearest ? atan2(p.x - nearest.x, nearest.z - p.z) : 0
        hurt(a)
        if (s.bites >= 3) {
          s.out = true
          s.rescue = ''
          sim.release()
          sim.sight = false
        }
      }
      s.progress =
        s.aid.find(([helper, down]) =>
          s.out ? down === local : helper === local && down === s.rescue,
        )?.[2] || 0
      if (s.wave !== wave) {
        sim.replenish()
        hits.clear()
        cue('energy')
      }
      if (s.stage === 'fight' && stage === 'count') cue('alarm')
      if (!live(s.stage)) {
        ganarCapital(s)
        document.exitPointerLock?.()
        sim.release()
        cue(s.stage)
      }
      if (s.stage === 'fight' && clock > nextCry) {
        let d = 100,
          nearest
        for (const o of actors) {
          const gap = hypot(o.x - p.x, o.z - p.z)
          if (!o.dead && gap < d) {
            nearest = o
            d = gap
          }
        }
        if (nearest) {
          cue('growl', 0, point(nearest))
          nextCry = clock + 0.67 + Math.random() * 0.82 + min(1, d * 0.055)
        }
      }
      if (s.bites === 2 && clock > pulse) {
        cue('heart')
        pulse = clock + 0.91
      }
      for (const o of actors) {
        if (o.bite > 0.26 && !o.cried) {
          cue('snarl', 0, point(o))
          o.cried = true
        }
        if (o.bite === 0) o.cried = false
      }
      u.outbreak.value = min(1, u.outbreak.value + dt * 0.72)
    }
    people.tick(dt, actors, !!s.leader)
    // Keep the whole crowd for a second camera (mirrors, rain, spectator).
    art.tick(dt, actors, !p.drive && !p.shared && !p.transit && !s.out && !state.rain)
    if (s.out && live(s.stage)) spectator()
    p.incoming = live(s.stage) ? s.incoming : null
    warnings.update(p.incoming, clock, p)
    hud.update(s, actors, p, dt)
  }
  function send(q) {
    Object.assign(q, { z: true, mission: s.mission, map: s.map, previous:s.previous, level: s.level, out: s.out })
    if (s.leader) {
      q.hits = Array.from(hits.values())
      q.meals = s.meals
      q.rescue = s.rescue
    } else
      Object.assign(q, {
        host: true,
        frame: round(clock * 1000),
        incoming: s.incoming.map(({x,z})=>[round(x*100),round(z*100)]),
        stage: s.stage,
        wave: s.wave,
        timer: round(s.timer * 10) * 0.1,
        kills: s.kills,
        heads: s.heads,
        remaining: s.remaining,
        total: s.total,
        team: s.team,
        aid: s.aid,
        cars: garage.snapshot(),
        crushed: s.crushed,
        mob: actors.map((o) => [
          o.id,
          round(o.x * 100),
          round(o.z * 100),
          round(atan2(sin(o.a), cos(o.a)) * 100),
          o.kind,
          round(o.speed * 10),
          o.hp,
          round(o.bite * 100),
          // Positive IDs are civilians. The two negative codes select car animations.
          o.runOver ? -2 : o.carId != null ? -1 : o.victim,
          o.dead ? max(1, round(o.dead * 100)) : 0,
          round(o.hurt * 10),
        ]),
      })
    return q
  }
  function impact(damage, amount = 1) {
    let head = false,
      kill = false
    for (const [id, critical] of damage) {
      if (s.leader) {
        const row = hits.get(id) || [id, 0, 0]
        row[1] += amount
        if (critical) row[2] = 1
        hits.set(id, row)
      } else if (model.damage(id, amount, critical, local)) kill = true
      head ||= critical
    }
    if (damage.size) {
      hit(head || kill)
      hud.mark(head, kill)
      cue(head || kill ? 'kill' : 'hit')
    }
  }
  function avoid(x, z) {
    for (const o of actors) {
      if (o.dead || abs(x - o.x) > 1 || abs(z - o.z) > 1) continue
      const d = hypot(x - o.x, z - o.z)
      if (d < 0.66 && d < hypot(p.x - o.x, p.z - o.z)) {
        const k = 0.66 / max(0.001, d)
        x = o.x + (x - o.x) * k
        z = o.z + (z - o.z) * k
      }
    }
    return [x, z]
  }
  return {
    open,
    tick,
    send,
    watch,
    health: garage.health,
    rescuePrompt() {
      return s.rescue
        ? 'Cancelar reanimación'
        : rescueTarget()
          ? 'Reanimar compañero · ' + rescueSeconds + ' s'
          : ''
    },
    rescue() {
      if (s.rescue) {
        s.rescue = ''
        return true
      }
      const q = rescueTarget()
      if (!q) return false
      s.rescue = q.uid
      sim.release()
      sim.sight = false
      return true
    },
    consume() {
      if (!s.mission || !live(s.stage) || s.out) return
      if (s.bites === 0) {
        s.message = 'Vida completa · 3/3'
        s.messageTime = 1.4
        return
      }
      s.meals++
    },
    hint(message) {
      s.message = message
      s.messageTime = 1.5
    },
    clear,
    avoid,
    impact,
    intersect: (origin, dir) => intersectZ(origin, dir, actors, 125),
    get active() {
      return !!s.mission
    },
    get stopped() {
      return s.out || !live(s.stage)
    },
    get status() {
      return s
    },
    get list() {
      return actors
    },
  }
}
