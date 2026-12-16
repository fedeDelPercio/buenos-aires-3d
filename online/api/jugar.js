import { createServer } from 'node:http'
import { createHash, randomUUID } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { getCache } from '@vercel/functions'

// Only short-lived presence. Room keys are capabilities in the URL fragment.
// Never expose the connection token or keep chat history or player profiles.
const rooms = new Map(),
  worker = randomUUID(),
  timeout = 45000,
  limit = 8,
  bytes = 24576
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 24)
const key = /^[a-f0-9]{24}$/
const clean = (s, len) =>
  typeof s === 'string'
    ? s
        .replace(/[\x00-\x1f<>\\\u202a-\u202e\u2066-\u2069]/g, '')
        .trim()
        .slice(0, len)
    : ''
const num = (x, min = -10000, max = 10000) => (Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : 0)
const int = (x, min, max) => Math.trunc(num(x, min, max))
function position(q) {
  return {
    x: num(q.x),
    z: num(q.z),
    y: num(q.y, -1000, 1000),
    a: num(q.a, -1e6, 1e6),
    speed: num(q.speed, -70, 70),
  }
}
function vehicle(c) {
  if (!Number.isInteger(c?.id) || c.id < 0 || c.id > 29) return null
  return {
    id: c.id,
    netId: int(c.netId, 0, 9999),
    spin: num(c.spin, -1e7, 1e7),
    steer: num(c.steer, -2, 2),
    door: num(c.door, -2, 2),
    open: num(c.open, 0, 1),
    finish: int(c.finish, 0, 4),
    rider: int(c.rider, 0, 15),
    reserved: c.reserved === true,
    line: clean(String(c.line ?? ''), 6),
    south: !!c.south,
  }
}
// Only compact, bounded state crosses the room transport. Host owns the drones.
// Per-drone cumulative guest totals tolerate skipped updates and duplicate polls.
function pulseData(r) {
  if (!r || !Number.isInteger(r.slot) || r.slot < 0 || r.slot > 2) return null
  const list = (v, max, n, fn) =>
    Array.isArray(v)
      ? v
          .slice(0, max)
          .filter((a) => Array.isArray(a) && a.length === n && a.every(Number.isFinite))
          .map(fn)
      : []
  const base = {
    slot: r.slot,
    ...(Number.isInteger(r.arcade) && r.arcade >= 1 && r.arcade <= 3
      ? {
          arcade: r.arcade,
          burst: list([r.burst], 1, 3, (a) => a.map((x) => num(x, -1800, 4100)))[0] || null,
          empty: r.empty === true,
        }
      : {}),
    lift: num(r.lift, -0.6, 0.85),
    pitch: num(r.pitch, -1.55, 1.55),
    aim: num(r.aim, 0, 1),
    reload: num(r.reload, -1, 1),
    seq: int(r.seq, 0, 1e8),
    civil: r.civil === true,
    point: list([r.point], 1, 3, (a) => a.map((x) => num(x, -1800, 4100)))[0] || null,
    mission: clean(r.mission, 12),
  }
  if (!base.mission) return base
  if (r.z === true) {
    const run = { ...base, z: true, out: r.out === true, level: int(r.level, 1, 5) || 1,
      map: r.map === 'lanus' ? 'lanus' : 'capital', previous:clean(r.previous,12) }
    if (!r.host)
      return {
        ...run,
        meals: int(r.meals, 0, 65535),
        rescue: typeof r.rescue === 'string' && key.test(r.rescue) ? r.rescue : '',
        hits: list(r.hits, 46, 3, ([id, n, h]) => [int(id, 1, 500), int(n, 1, 100), int(h, 0, 1)]),
      }
    const team = Array.isArray(r.team)
      ? r.team
          .slice(0, 8)
          .filter((a) => Array.isArray(a) && typeof a[0] === 'string' && key.test(a[0]))
          .map(([id, n, meals, kills]) => [
            id, int(n, 0, 3), int(meals, 0, 65535),
            ...(Number.isFinite(kills) ? [int(kills, 0, 100)] : []),
          ])
      : []
    return {
      ...run,
      team,
      frame: int(r.frame, 0, 1e9),
      incoming: list(r.incoming, 40, 2, ([x, z]) => [int(x, -160000, 160000), int(z, -160000, 410000)]),
      aid: Array.isArray(r.aid)
        ? r.aid
            .slice(0, 8)
            .filter(
              (a) =>
                Array.isArray(a) &&
                typeof a[0] === 'string' &&
                typeof a[1] === 'string' &&
                key.test(a[0]) &&
                key.test(a[1]),
            )
            .map(([helper, down, n]) => [helper, down, int(n, 0, 100)])
        : [],
      host: true,
      stage: ['count', 'fight', 'lost', 'won'].includes(r.stage) ? r.stage : 'lost',
      wave: int(r.wave, 1, 5) || 1,
      timer: num(r.timer, 0, 6),
      kills: int(r.kills, 0, 500),
      heads: int(r.heads, 0, 500),
      remaining: int(r.remaining, 0, 100),
      total: int(r.total, 0, 100),
      cars: list(r.cars, 1024, 2, ([id, hp]) => [int(id, 0, 9999), int(hp, 0, 100)]),
      crushed: int(r.crushed, 0, 500),
      mob: list(r.mob, 46, 11, ([id, x, z, a, k, s, h, b, v, d, t]) => [
        int(id, 1, 500),
        int(x, -160000, 160000),
        int(z, -160000, 410000),
        int(a, -315, 315),
        int(k, 0, 3),
        int(s, 0, 110),
        int(h, 0, 68),
        int(b, 0, 100),
        int(v, -2, 2047),
        int(d, 0, 250),
        int(t, 0, 10),
      ]),
    }
  }
  if (!r.host) return { ...base, hits: list(r.hits, 6, 2, ([id, n]) => [int(id, 11, 56), int(n, 0, 4096)]) }
  return {
    ...base,
    host: true,
    stage: ['count', 'fight', 'won', 'lost'].includes(r.stage) ? r.stage : 'lost',
    wave: int(r.wave, 1, 5) || 1,
    hp: int(r.hp, 0, 100),
    timer: num(r.timer, 0, 5),
    score: int(r.score, 0, 100000),
    combo: int(r.combo, 0, 5),
    bonus: num(r.bonus, 0, 4),
    kills: int(r.kills, 0, 23),
    targets: list(r.targets, 6, 8, ([id, x, y, z, k, h, a, c]) => [
      int(id, 11, 56),
      num(x, -90, 90),
      num(y, 0, 80),
      num(z, -170, 160),
      int(k, 0, 2),
      int(h, 0, 540),
      num(a, -100, 100),
      num(c, 0, 1),
    ]),
    shots: list(r.shots, 9, 5, ([id, x, y, z, k]) => [
      int(id, 0, 65535),
      num(x, -170, 170),
      num(y, 0, 85),
      num(z, -220, 190),
      int(k, 0, 2),
    ]),
  }
}
// Authoritative physical seats. Preserve a boarding time across snapshots so
// two requests for the same door converge even after merging Vercel workers.
function assignSeats(players) {
  const occupied = new Map()
  const passengers = players
    .filter((q) => q.rideId)
    .sort((a, b) => (a.boarded || a.stamp) - (b.boarded || b.stamp) || a.uid.localeCompare(b.uid))
  for (const rider of passengers) {
    const driver = players.find((q) => q.uid === rider.rideId)
    const seats = occupied.get(rider.rideId) || new Set()
    const max = driver?.bus ? 7 : 2
    let seat = rider.seat
    if (
      !driver?.car ||
      driver.space !== rider.space ||
      driver.exchange ||
      ((rider.pulse?.z || driver.pulse?.z) &&
        (!rider.pulse?.z ||
          !driver.pulse?.z ||
          driver.bus ||
          rider.pulse.out ||
          driver.pulse.out ||
          rider.pulse.mission !== driver.pulse.mission)) ||
      rider.vehicleId !== driver.car.netId ||
      seat > max
    )
      seat = -1
    else {
      if (driver.car.rider || driver.car.reserved) seats.add(0)
      if (seats.has(seat)) {
        seat = rider.anySeat
          ? (Array.from({ length: max + 1 }, (_, i) => i).find((i) => !seats.has(i)) ?? -1)
          : -1
      }
    }
    if (seat < 0) {
      rider.rideId = ''
      rider.seated = false
      continue
    }
    rider.seat = seat
    seats.add(seat)
    occupied.set(driver.uid, seats)
  }
}
function sanitize(q) {
  const car = q.drive ? vehicle(q.car) : null
  const transit = !car && vehicle(q.transit)
  const ex = vehicle(q.exchange)
  const actor = (a) => (Array.isArray(a) ? a.slice(0, 32).map((x) => num(x)) : null)
  return {
    ...position(q),
    roofId: Number.isInteger(q.roofId) && !car && !transit && !ex ? int(q.roofId,-1,9999) : -1,
    wear: q.wear ? list(q.wear,32,2,([id,hp])=>[int(id,0,9999),int(hp,0,100)]) : undefined,
    name: clean(q.name, 18) || 'Visitante',
    pulse:
      !transit && ((!car && !ex) || q.pulse?.z === true) && q.space === 'calle' ? pulseData(q.pulse) : null,
    space: clean(q.space, 110) || 'calle',
    train: q.train
      ? {
          phase: clean(q.train.phase, 12),
          dir: int(q.train.dir, -1, 1),
          time: num(q.train.time, 0, 22),
          leg: num(q.train.leg, 0, 12),
        }
      : null,
    theater: q.theater ? { time: num(q.theater.time, 0, 86400), seat: !!q.theater.seat } : null,
    avatar: int(q.avatar, 1, 15) || 1,
    flag: !!q.flag,
    walk: num(q.walk, 0, 1),
    phase: num(q.phase),
    handMode: clean(q.handMode, 15),
    exchange: ex
      ? { ...ex, ...position(q.exchange), player: actor(q.exchange.player), driver: actor(q.exchange.driver) }
      : null,
    car,
    drive: !!car,
    bus: !!car && car.id >= 15 && car.id <= 26,
    model: int(q.model, 0, 29),
    transit:
      transit && transit.id >= 15 && transit.id <= 26
        ? {
            ...transit,
            ...position(q.transit),
            driver: int(q.transit.driver, 1, 15),
            occupied: !!q.transit.occupied,
          }
        : null,
    rideId: !car && !transit && !ex && key.test(q.rideId) ? q.rideId : '',
    anySeat: q.anySeat === true,
    falls: Array.isArray(q.falls)
      ? q.falls
          .slice(0, 12)
          .filter(
            (a) =>
              Array.isArray(a) &&
              a.length === 4 &&
              a.every(Number.isFinite) &&
              Number.isInteger(a[0]) &&
              a[0] >= 1 &&
              a[0] <= 2047,
          )
          .map(([id, x, z, a]) => [id, num(x, -1600, 1600), num(z, -1600, 4100), num(a, -100, 100)])
      : undefined,
    seat: int(q.seat, 0, 7),
    hour: num(q.hour, 0, 24),
    rain: num(q.rain, 0, 1),
    sky: int(q.sky, 0, 2),
    clouds: num(q.clouds, 0, 1),
    cycle: num(q.cycle, 0, 24),
  }
}
const live = (room, now) =>
  [...room.members.values()]
    .filter((q) => !q.gone && now - q.stamp < timeout)
    .sort((a, b) => a.since - b.since || a.uid.localeCompare(b.uid))
function expire(room, now) {
  for (const [uid, q] of room.members) if (now - q.stamp > timeout) room.members.delete(uid)
}
function prune(now) {
  for (const [id, room] of rooms) if (now - room.last > timeout) rooms.delete(id)
}
// A Vercel region may serve a room from more than one function instance.
// Merge by player and time, including explicit departures so stale copies cannot revive them.
async function relay(id, r, now) {
  if (!process.env.VERCEL || r.saving || now < r.sync) return
  r.saving = true
  try {
    const cache = getCache({ namespace: 'ba-presence-2' })
    const data = await cache.get(id)
    if (data) {
      if (data.city?.stamp > (r.city?.stamp || 0)) r.city = data.city
      if (data.party?.stamp > (r.party?.stamp || 0)) r.party = data.party
      for (const q of data.members) {
        const mine = r.members.get(q.uid)
        if (now - q.stamp < timeout && (!mine || mine.stamp < q.stamp)) r.members.set(q.uid, q)
      }
    }
    const all = [...r.members.values()]
    const split = all.some((q) => q.worker !== worker && !q.gone)
    r.sync = now + (split ? 125 : 900)
    await cache.set(id, { members: all.slice(-24), party: r.party, city: r.city }, { ttl: 48 })
  } catch {
    r.sync = now + 3500
  } finally {
    r.saving = false
  }
}
async function processMessage(m, ws) {
  const now = Date.now()
  if (
    !m ||
    typeof m.room !== 'string' ||
    typeof m.token !== 'string' ||
    !key.test(m.room) ||
    !key.test(m.token)
  )
    return { error: 'invalid' }
  const id = hash(m.room),
    uid = hash(m.token)
  if (ws) {
    if (ws.uid && (ws.uid !== uid || ws.room !== id)) return { error: 'invalid' }
    ws.uid = uid
    ws.room = id
  }
  if (!rooms.has(id)) {
    prune(now)
    if (rooms.size >= 3000) return { error: 'busy' }
    rooms.set(id, { last: now, members: new Map(), sync: 0 })
  }
  const r = rooms.get(id)
  r.last = now
  expire(r, now)
  const prev = r.members.get(uid)
  if (m.leave) {
    r.members.set(uid, { uid, gone: true, stamp: now, worker })
    r.sync = 0
    await relay(id, r, now)
    return { bye: true }
  }
  if (!m.q || typeof m.q !== 'object' || !Number.isFinite(m.q.x) || !Number.isFinite(m.q.z))
    return { error: 'invalid' }
  if ((!prev || prev.gone) && live(r, now).length >= limit) return { error: 'full' }
  const q = { ...sanitize(m.q), worker, uid, stamp: now, since: prev && !prev.gone ? prev.since : now }
  if (q.car && live(r, now).some((v) => v.uid !== uid && v.car && v.car.netId === q.car.netId))
    return { error: 'vehicle' }
  if (q.rideId) {
    const driver = r.members.get(q.rideId)
    const same = prev?.rideId === q.rideId && prev.vehicleId === driver?.car?.netId
    if (!driver?.car || (!same && Math.abs(driver.speed) > 1.25)) q.rideId = ''
    else {
      q.boarded = same ? prev.boarded : now
      q.vehicleId = driver.car.netId
      if (same && q.anySeat) q.seat = prev.seat
    }
  }
  q.seated = !!(q.transit || q.rideId)
  if (m.say && clean(m.say.id, 16) !== prev?.say?.id && now - (prev?.say?.stamp || 0) > 650) {
    const text = clean(m.say.text, 120)
    if (text) q.say = { id: clean(m.say.id, 16), text, stamp: now }
  } else if (prev?.say && now - prev.say.stamp < 6000) q.say = prev.say
  if (m.party && typeof m.party.active === 'boolean' && clean(m.party.id, 16) !== prev?.partyId) {
    q.partyId = clean(m.party.id, 16)
    r.party = { stamp: now, active: m.party.active, uid, id: q.partyId }
    r.sync = 0
  } else q.partyId = prev?.partyId
  if (
    typeof m.city === 'string' &&
    m.city.length <= 6000 &&
    /^[a-z0-9+/]+=*$/i.test(m.city) &&
    live(r, now)[0]?.uid === uid &&
    now - (r.city?.stamp || 0) > 380
  )
    r.city = { stamp: now, uid, data: m.city }
  r.members.set(uid, q)
  assignSeats(live(r, now))
  await relay(id, r, now)
  const all = live(r, Date.now()).slice(0, limit)
  assignSeats(all)
  if (!all.some((v) => v.uid === uid)) return { error: 'full' }
  return {
    now: Date.now(),
    uid,
    city:
      r.city?.uid === all[0].uid && uid !== all[0].uid && m.seenCity !== r.city.stamp ? r.city : undefined,
    players: all.map(({ worker, partyId, boarded, vehicleId, anySeat, ...player }) => player),
    party: r.party,
  }
}
function originOk(req) {
  if (!req.headers.origin) return true
  try {
    return new URL(req.headers.origin).host === (req.headers['x-forwarded-host'] || req.headers.host)
  } catch {
    return false
  }
}
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  if (!originOk(req)) {
    res.writeHead(403)
    res.end('{}')
    return
  }
  if (req.method !== 'POST') {
    res.end('{"service":"ba-salas","version":2}')
    return
  }
  try {
    let raw = ''
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > bytes) throw Error()
    }
    const m = JSON.parse(raw)
    res.end(JSON.stringify(await processMessage(m)))
  } catch {
    res.writeHead(400)
    res.end('{}')
  }
})
const wss = new WebSocketServer({ server, maxPayload: bytes, perMessageDeflate: false })
wss.on('connection', (socket, req) => {
  socket.on('error', () => {})
  if (!originOk(req)) return socket.close(1008)
  let last = 0
  const idle = setInterval(() => {
    if (Date.now() - (last || created) > timeout) socket.terminate()
  }, 6500)
  const created = Date.now()
  socket.once('close', () => clearInterval(idle))
  socket.on('message', async (data) => {
    try {
      const m = JSON.parse(data.toString())
      if (!m.leave && Date.now() - last < 35) return
      last = Date.now()
      const response = await processMessage(m, socket)
      if (socket.readyState === 1 && socket.bufferedAmount < 65536) socket.send(JSON.stringify(response))
      if ((response.error && response.error !== 'vehicle') || response.bye) socket.close()
    } catch {
      socket.close(1007)
    }
  })
})
export default server
