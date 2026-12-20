import { createServer } from 'node:http'
import { createHash, randomUUID } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { getCache, waitUntil } from '@vercel/functions'
import { isBusModel, maxVehicleModel, snapshot } from '../protocol.mjs'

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
  if (!Number.isInteger(c?.id) || c.id < 0 || c.id > maxVehicleModel) return null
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
    line: clean(Number.isFinite(c.line) ? String(c.line) : c.line, 6),
    south: !!c.south,
  }
}
function list(v, max, n, fn) {
  if (!Array.isArray(v)) return []
  return v
    .slice(0, max)
    .filter((a) => Array.isArray(a) && a.length === n && a.every(Number.isFinite))
    .map(fn)
}
// Only compact, bounded state crosses the room transport. Host owns the drones.
// Per-drone cumulative guest totals tolerate skipped updates and duplicate polls.
function pulseData(r) {
  if (!r || !Number.isInteger(r.slot) || r.slot < 0 || r.slot > 2) return null
  const base = {
    slot: r.slot,
    ...(Number.isInteger(r.arcade) && r.arcade >= 1 && r.arcade <= 3
      ? {
          arcade: r.arcade,
          burst: list([r.burst], 1, 3, (a) => a.map((x) => num(x, -1800, 5100)))[0] || null,
          empty: r.empty === true,
        }
      : {}),
    lift: num(r.lift, -0.6, 0.85),
    pitch: num(r.pitch, -1.55, 1.55),
    aim: num(r.aim, 0, 1),
    reload: num(r.reload, -1, 1),
    seq: int(r.seq, 0, 1e8),
    civil: r.civil === true,
    point: list([r.point], 1, 3, (a) => a.map((x) => num(x, -1800, 5100)))[0] || null,
    mission: clean(r.mission, 12),
  }
  if (!base.mission) return base
  if (r.z === true) {
    const run = {
      ...base,
      z: true,
      out: r.out === true,
      level: int(r.level, 1, 5) || 1,
      map: r.map === 'lanus' ? 'lanus' : 'capital',
      previous: clean(r.previous, 12),
    }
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
            id,
            int(n, 0, 3),
            int(meals, 0, 65535),
            ...(Number.isFinite(kills) ? [int(kills, 0, 100)] : []),
          ])
      : []
    return {
      ...run,
      team,
      frame: int(r.frame, 0, 1e9),
      incoming: list(r.incoming, 40, 2, ([x, z]) => [int(x, -160000, 160000), int(z, -160000, 510000)]),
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
        int(z, -160000, 510000),
        int(a, -315, 315),
        int(k, 0, 3),
        int(s, 0, 110),
        int(h, 0, 68),
        int(b, 0, 100),
        int(v, -2, 4095),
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
    roofId: Number.isInteger(q.roofId) && !car && !transit && !ex ? int(q.roofId, -1, 9999) : -1,
    wear: q.wear ? list(q.wear, 32, 2, ([id, hp]) => [int(id, 0, 9999), int(hp, 0, 100)]) : undefined,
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
    bus: !!car && isBusModel(car.id),
    model: int(q.model, 0, maxVehicleModel),
    transit:
      transit && isBusModel(transit.id)
        ? {
            ...transit,
            ...position(q.transit),
            driver: int(q.transit.driver, 1, 15),
            occupied: !!q.transit.occupied,
          }
        : null,
    rideId: !car && !transit && !ex && typeof q.rideId === 'string' && key.test(q.rideId) ? q.rideId : '',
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
              a[0] <= 4095,
          )
          .map(([id, x, z, a]) => [id, num(x, -1600, 1600), num(z, -1600, 5100), num(a, -100, 100)])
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
// Per-instance resource guardrails. Allow a whole classroom behind a single
// NAT, but bound both new sessions and updates from individual room members.
const peers = new Map()
const sessions = new Map()
const maxPeers = 8192
const maxSessions = 16000
let nextCleanup = 0
function consume(bucket, now, rate, burst) {
  bucket.credit = Math.min(
    burst,
    (bucket.credit ?? burst) + (Math.max(0, now - (bucket.at ?? now)) * rate) / 1000,
  )
  bucket.at = now
  if (bucket.credit < 1) return false
  bucket.credit--
  return true
}
function peer(req) {
  // IncomingMessage has a plain headers object. Only use the edge-provided
  // address on Vercel, never client-supplied forwarding headers locally.
  const addr = (process.env.VERCEL && req.headers['x-real-ip']) || req.socket.remoteAddress || 'local'
  const id = hash(addr)
  const now = Date.now()
  if (now >= nextCleanup) {
    nextCleanup = now + 10000
    for (const [k, v] of peers) if (!v.sockets && now - v.last > 60000) peers.delete(k)
    for (const [k, v] of sessions) if (now - v.at > timeout) sessions.delete(k)
    prune(now)
  }
  if (!peers.has(id)) {
    if (peers.size >= maxPeers) return
    peers.set(id, { sockets: 0, joins: {}, requests: {}, upgrades: {} })
  }
  const found = peers.get(id)
  found.last = now
  return found
}
function activeSession(id, uid, source, now) {
  const name = id + uid
  let bucket = sessions.get(name)
  if (!bucket) {
    if (sessions.size >= maxSessions || !consume(source.joins, now, 24, 256)) return false
    sessions.set(name, (bucket = {}))
  }
  return consume(bucket, now, 22, 40)
}

function trimRoom(room, now) {
  expire(room, now)
  const players = live(room, now)
  // Resolve concurrent last-seat claims in the same order on every instance.
  for (const q of players.slice(limit)) room.members.delete(q.uid)
  if (room.members.size > 24) {
    const gone = [...room.members.values()].filter((q) => q.gone).sort((a, b) => a.stamp - b.stamp)
    for (const q of gone) {
      if (room.members.size <= 24) break
      room.members.delete(q.uid)
    }
  }
}
function mergeRoom(r, data, now) {
  if (!data || !Array.isArray(data.members)) return
  if (data.city?.stamp > (r.city?.stamp || 0)) r.city = data.city
  if (data.party?.stamp > (r.party?.stamp || 0)) r.party = data.party
  for (const q of data.members) {
    const mine = r.members.get(q.uid)
    if (now - q.stamp < timeout && (!mine || mine.stamp < q.stamp)) r.members.set(q.uid, q)
  }
  trimRoom(r, now)
}
function cache() {
  return getCache({ namespace: 'ba-presence-2' })
}
// Only a cold room waits for a regional read. Subsequent ticks never queue
// behind a cache round trip. This cache is best-effort, not a durable database.
async function restore(id, r) {
  try {
    mergeRoom(r, await cache().get(id), Date.now())
  } catch {
    r.sync = Date.now() + 3500
  }
}
async function relay(id, r) {
  const now = Date.now()
  if (!process.env.VERCEL || now < r.sync) return
  r.saving = true
  try {
    const store = cache()
    mergeRoom(r, await store.get(id), Date.now())
    const all = [...r.members.values()]
    const split = all.some((q) => q.worker !== worker && !q.gone)
    r.sync = Date.now() + (split ? 125 : 900)
    await store.set(id, { members: all, party: r.party, city: r.city }, { ttl: 48 })
  } catch {
    r.sync = Date.now() + 3500
  } finally {
    r.saving = false
    if (r.resync) {
      r.resync = false
      r.sync = 0
      await relay(id, r)
    }
  }
}
function publish(id, r, immediate = false) {
  if (!process.env.VERCEL) return
  if (immediate) r.sync = 0
  if (r.sync > Date.now()) return
  if (r.saving) {
    if (immediate) r.resync = true
    return
  }
  waitUntil(relay(id, r))
}
async function processMessage(m, ws, source) {
  if (
    !m ||
    typeof m.room !== 'string' ||
    typeof m.token !== 'string' ||
    !key.test(m.room) ||
    !key.test(m.token)
  )
    return { error: 'invalid' }
  const leaving = m.leave === true
  if (!leaving && (!Number.isFinite(m.q?.x) || !Number.isFinite(m.q?.z))) return { error: 'invalid' }
  const id = hash(m.room),
    uid = hash(m.token)
  if (ws?.uid && (ws.uid !== uid || ws.room !== id)) return { error: 'invalid' }
  if (leaving && !rooms.has(id) && !process.env.VERCEL) return { bye: true }
  if (!activeSession(id, uid, source, Date.now())) return { error: 'slow' }
  if (!rooms.has(id)) {
    if (rooms.size >= 3000) return { error: 'busy' }
    const fresh = { last: Date.now(), members: new Map(), sync: 0 }
    rooms.set(id, fresh)
    if (process.env.VERCEL) fresh.ready = restore(id, fresh)
  }
  const r = rooms.get(id)
  if (r.ready) {
    await r.ready
    r.ready = null
  }
  const now = Date.now()
  expire(r, now)
  const prev = r.members.get(uid)
  if (leaving) {
    if (prev && !prev.gone) {
      r.members.set(uid, { uid, gone: true, stamp: now, worker })
      trimRoom(r, now)
      publish(id, r, true)
    } else if (!r.members.size) rooms.delete(id)
    return { bye: true }
  }
  if (ws) {
    ws.uid = uid
    ws.room = id
  }
  const joining = !prev || prev.gone
  const members = live(r, now)
  if (joining && members.length >= limit) return { error: 'full' }
  r.last = now
  const q = { ...sanitize(m.q), worker, uid, stamp: now, since: joining ? now : prev.since }
  if (q.car && members.some((v) => v.uid !== uid && v.car?.netId === q.car.netId)) return { error: 'vehicle' }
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
  if (
    m.party &&
    typeof m.party.active === 'boolean' &&
    clean(m.party.id, 16) &&
    clean(m.party.id, 16) !== prev?.partyId &&
    now - (r.party?.stamp || 0) >= 650
  ) {
    q.partyId = clean(m.party.id, 16)
    r.party = { stamp: now, active: m.party.active, uid, id: q.partyId }
    r.sync = 0
  } else q.partyId = prev?.partyId
  if (
    typeof m.city === 'string' &&
    m.city.length <= 6000 &&
    /^[a-z0-9+/]+=*$/i.test(m.city) &&
    members[0]?.uid === uid &&
    now - (r.city?.stamp || 0) > 380
  )
    r.city = { stamp: now, uid, data: m.city }
  r.members.set(uid, q)
  if (r.members.size > 24) trimRoom(r, now)
  const all = live(r, now)
  assignSeats(all)
  publish(id, r, joining)
  const compact = m.compact === 1
  return {
    now,
    uid,
    compact: compact ? 1 : undefined,
    city: r.city?.uid === all[0].uid && uid !== all[0].uid && m.seenCity !== r.city.stamp ? r.city : undefined,
    players: all.map((player) => snapshot(player, compact, player.uid === uid)),
    party: r.party,
  }
}
function originOk(req, socket = false) {
  const origin = req.headers.origin
  // A non-browser client can POST JSON without Origin. No cookies, HTTP
  // credentials or room tokens are taken from the URL.
  if (!origin) return !socket
  const host = req.headers.host
  if (process.env.VERCEL) {
    const allowed = [
      'buenos-aires-3d-dun.vercel.app',
      process.env.VERCEL_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.VERCEL_BRANCH_URL,
    ].filter(Boolean)
    return allowed.some((name) => origin === 'https://' + name)
  }
  return origin === 'http://' + host || origin === 'https://' + host
}
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  const reject = (code) => {
    if (code === 429) res.setHeader('Retry-After', '1')
    res.writeHead(code)
    res.end('{}')
  }
  if (!originOk(req)) return reject(403)
  if (req.method === 'GET' || req.method === 'HEAD') {
    res.end('{"service":"ba-salas","version":2}')
    return
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, HEAD, POST')
    return reject(405)
  }
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return reject(415)
  if (+req.headers['content-length'] > bytes) return reject(413)
  const source = peer(req)
  if (!source || !consume(source.requests, Date.now(), 950, 1350)) return reject(429)
  try {
    const chunks = []
    let length = 0
    for await (const chunk of req) {
      length += chunk.length
      if (length > bytes) return reject(413)
      chunks.push(chunk)
    }
    const m = JSON.parse(Buffer.concat(chunks, length).toString('utf8'))
    const reply = await processMessage(m, null, source)
    if (reply.error === 'slow') return reject(429)
    res.end(JSON.stringify(reply))
  } catch {
    reject(400)
  }
})
const wss = new WebSocketServer({ noServer: true, maxPayload: bytes, perMessageDeflate: false })
server.on('upgrade', (req, socket, head) => {
  const refuse = (status) =>
    socket.end('HTTP/1.1 ' + status + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
  if (!originOk(req, true)) return refuse('403 Forbidden')
  const source = peer(req)
  if (
    !source ||
    source.sockets >= 200 ||
    wss.clients.size >= 640 ||
    !consume(source.upgrades, Date.now(), 30, 256)
  )
    return refuse('429 Too Many Requests')
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, source))
})
wss.on('connection', (socket, source) => {
  source.sockets++
  socket.on('error', () => {})
  let last = 0,
    pending = false,
    violations = 0
  const created = Date.now()
  const idle = setInterval(() => {
    if (Date.now() - (last || created) > (socket.uid ? timeout : 6000)) socket.terminate()
  }, 6500)
  socket.once('close', () => {
    clearInterval(idle)
    source.sockets--
  })
  socket.on('message', async (data, binary) => {
    try {
      if (binary) return socket.close(1003)
      const now = Date.now()
      if (pending || now - last < 35) {
        if (++violations > 12) socket.close(1008)
        // Preserve an explicit departure even immediately after a game tick.
        if (pending || data.length > 150 || !JSON.parse(data.toString()).leave) return
      }
      const m = JSON.parse(data.toString())
      last = now
      source.last = now
      pending = true
      const response = await processMessage(m, socket, source)
      pending = false
      violations = Math.max(0, violations - 1)
      if (socket.readyState === 1 && socket.bufferedAmount < 65536) socket.send(JSON.stringify(response))
      if ((response.error && response.error !== 'vehicle') || response.bye) socket.close()
    } catch {
      socket.close(1007)
    }
  })
})
export default server
