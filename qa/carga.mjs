// Prueba cerrada: el único destino es nuestro proceso local en un puerto efímero.
// No usa cuentas ni salas de producción. Ejecutar: node qa/carga.mjs --compact
// --larga corre 60 s por escenario. --referencia omite el desgaste de
// vehículos para poder comparar con la versión anterior del protocolo.
// Las latencias miden el viaje completo de cada mensaje por loopback.
// El volumen contabiliza los cuerpos JSON, sin cabeceras de transporte.
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes, createHash } from 'node:crypto'
import { performance, monitorEventLoopDelay } from 'node:perf_hooks'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'
import WebSocket from '../online/node_modules/ws/wrapper.mjs'

const now = () => performance.now()
const key = () => randomBytes(12).toString('hex')
const round = (n) => Math.round(n * 100) / 100
const players = (n, make) => Array.from({ length: n }, (_, i) => make(i))
const stock = process.argv.includes('--referencia')
const compact = process.argv.includes('--compact')
const duration = process.argv.includes('--larga') ? 60 : 15
const scenarios = [
  { rooms: 16, size: 8, hybrid: false },
  { rooms: 25, size: 4, hybrid: true },
]
const loopback = '127.0.0.1'
const serverSource = new URL('../online/api/jugar.js', import.meta.url)

function latency(samples) {
  const data = samples.slice().sort((a, b) => a - b)
  const pct = (p) => round(data[Math.max(0, Math.ceil(data.length * p) - 1)] || 0)
  return { samples: data.length, p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: pct(1) }
}

function packet(client, t) {
  const { slot, team, uid, token, name } = client
  const host = slot === 0
  const a = t / 5 + slot * 0.3
  const x = round(4 + Math.cos(a) * 9),
    z = round(-35 + Math.sin(a) * 9)
  const pulse = {
    slot: 1,
    mission: team.mission,
    z: true,
    map: 'capital',
    level: 5,
    seq: Math.round(t * 5),
    pitch: 0.1,
    aim: 0,
    point: [x, 1.7, z],
    out: false,
  }
  if (host)
    Object.assign(pulse, {
      host: true,
      stage: 'fight',
      wave: 5,
      frame: Math.round(t * 1000),
      kills: 30,
      heads: 17,
      total: 76,
      remaining: 46,
      team: team.members.filter((c) => c.uid).map((c) => [c.uid, 0, 0, 3]),
      cars: [
        [98, 75],
        [2, 85],
        [5, 93],
      ],
      aid: [],
      incoming: [],
      mob: players(46, (i) => [
        i + 1,
        Math.round(Math.cos(a + i) * 3200),
        -3500 + Math.round(Math.sin(a + i) * 2600),
        Math.round(Math.sin(i) * 150),
        i % 4,
        31,
        33,
        0,
        0,
        0,
        0,
      ]),
    })
  else
    Object.assign(pulse, {
      meals: 0,
      hits: [
        [2, 1, 0],
        [5, 2, 0],
      ],
      rescue: '',
    })
  const driving = slot === 1
  const q = {
    x,
    y: 1.71,
    z,
    a: round(a),
    name,
    space: 'calle',
    hour: 18.61,
    rain: 0,
    sky: 0,
    cycle: round(t % 24),
    walk: driving ? 0 : 0.78,
    phase: round(t * 9),
    handMode: 'idle',
    avatar: slot + 1,
    pulse,
    falls: [],
    drive: driving,
    speed: driving ? 1.1 : 0,
    car: driving ? { id: 1, netId: 2, spin: round(t * 7), steer: round(Math.cos(t) / 4) } : null,
  }
  if (host && !stock && t >= 2)
    q.wear = [
      [98, 75],
      [2, 85],
    ]
  // El cliente comparte un vector de posiciones cada ~590 ms.
  const city =
    host && uid && t - client.packed >= 0.59 ? Buffer.alloc(1800, slot + 1).toString('base64') : undefined
  if (city) client.packed = t
  return { token, room: team.room, q, city, seenCity: client.seen, compact: compact ? 1 : undefined }
}

async function call(client, origin, msg) {
  const body = JSON.stringify(msg)
  const start = now()
  const signal = AbortSignal.timeout(4100)
  let data
  if (client.ws) {
    const response = once(client.ws, 'message', { signal })
    client.ws.send(body)
    data = (await response)[0]
  } else {
    const response = await fetch(origin + '/api/jugar', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json' },
      body,
      signal,
      redirect: 'error',
    })
    assert.ok(response.ok, 'HTTP ' + response.status)
    data = Buffer.from(await response.arrayBuffer())
  }
  return {
    reply: JSON.parse(data.toString()),
    dt: now() - start,
    rx: data.length,
    tx: Buffer.byteLength(body),
  }
}

async function run(origin, config) {
  const { rooms, size, hybrid } = config
  const groups = players(rooms, (id) => ({ room: key(), mission: key().slice(0, 12), id }))
  const clients = groups.flatMap(
    (team) =>
      (team.members = players(size, (slot) => ({
        team,
        slot,
        token: key(),
        name: 'R' + team.id + '-' + slot,
        packed: -1,
        seen: 0,
        frame: 0,
        http: hybrid && slot === size - 1,
        lag: [],
      }))),
  )
  let capacityChecks = 0,
    tx = 0,
    rx = 0,
    errors = 0,
    wear = 0,
    cities = 0
  const failures = new Set()
  const record = (e) => {
    errors++
    failures.add(e.code || e.name || 'error')
    if (errors === 1) console.error(e.name, e.message.slice(0, 100))
  }
  const endpoint = origin.replace(/^http:/, 'ws:') + '/api/jugar'
  try {
    for (let i = 0; i < size; i++) {
      await Promise.all(
        groups.map(async (g) => {
          const c = g.members[i]
          if (!c.http) {
            c.ws = new WebSocket(endpoint, { origin, perMessageDeflate: false })
            c.ws.on('error', record)
            await once(c.ws, 'open', { signal: AbortSignal.timeout(5000) })
          }
          const { reply } = await call(c, origin, packet(c, 0))
          assert.equal(reply.error, undefined, 'ingreso')
          assert.equal(reply.players.length, i + 1)
          assert.match(reply.uid, /^[a-f0-9]{24}$/)
          c.uid = reply.uid
        }),
      )
    }
    assert.equal(new Set(clients.map((c) => c.uid)).size, clients.length)
    if (size === 8) {
      for (const g of groups) {
        const { reply } = await call({}, origin, {
          token: key(),
          room: g.room,
          q: { x: 1, z: -30, name: 'Espera' },
        })
        assert.equal(reply.error, 'full')
        capacityChecks++
      }
    }
    await sleep(140)
    const start = now()
    const target = start + duration * 1000
    await Promise.all(
      clients.map(async (c, index) => {
        const interval = c.http ? 183 : 87
        const expected = new Map(c.team.members.map((m) => [m.uid, m.name]))
        await sleep((index * 29.3) % interval)
        while (now() < target) {
          const sent = now(),
            t = (sent - start) / 1000
          try {
            const { reply, dt, rx: received, tx: sentBytes } = await call(c, origin, packet(c, t))
            assert.equal(reply.error, undefined)
            assert.equal(reply.uid, c.uid)
            assert.equal(reply.players.length, size)
            assert.equal(new Set(reply.players.map((p) => p.uid)).size, size)
            for (const p of reply.players) {
              assert.equal(expected.get(p.uid), p.name)
              if (!compact || p.uid !== c.uid) assert.equal(p.pulse.mission, c.team.mission)
            }
            const leader = reply.players.find((p) => p.uid === c.team.members[0].uid)
            if (!compact || leader.uid !== c.uid) {
              assert.equal(leader.pulse.mob.length, 46)
              assert.ok(leader.pulse.frame >= c.frame)
              c.frame = leader.pulse.frame
            }
            if (leader.wear?.length === 2) wear++
            if (reply.city) {
              assert.equal(reply.city.uid, leader.uid)
              c.seen = reply.city.stamp
              cities++
            }
            tx += sentBytes
            rx += received
            c.lag.push(dt)
          } catch (e) {
            record(e)
            break
          }
          await sleep(Math.max(38, interval - (now() - sent)))
        }
      }),
    )
    const seconds = (now() - start) / 1000
    const counts = clients.map((c) => c.lag.length)
    const minHordeSeconds = Math.min(...clients.filter((c) => c.slot !== 0).map((c) => c.frame)) / 1000
    const metric = latency(clients.flatMap((c) => c.lag))
    const http = clients.filter((c) => c.http)
    const minimum = Math.min(...clients.map((c) => (c.lag.length * (c.http ? 183 : 87)) / (1000 * duration)))
    return {
      ...config,
      players: clients.length,
      http: http.length,
      seconds: round(seconds),
      errors,
      failures: [...failures],
      capacityChecks,
      latencyMs: metric,
      wsMs: latency(clients.filter((c) => !c.http).flatMap((c) => c.lag)),
      httpMs: latency(http.flatMap((c) => c.lag)),
      active: counts.filter((n) => n > 0).length,
      minExpectedShare: round(minimum),
      responsesPerSecond: round(metric.samples / seconds),
      egressMbps: round((rx * 8) / 1e6 / seconds),
      ingressMbps: round((tx * 8) / 1e6 / seconds),
      payloadBytesOut: rx,
      bytesPerResponse: round(rx / Math.max(1, metric.samples)),
      minHordeSeconds,
      wear,
      cities,
      pass:
        !errors &&
        minimum >= 0.8 &&
        minHordeSeconds >= duration - 1 &&
        metric.p95 < 87 &&
        cities > 0 &&
        (stock || wear > 0),
    }
  } finally {
    await Promise.allSettled(
      clients.map(async (c) => {
        if (c.ws && c.ws.readyState !== 1) return
        try {
          await call(c, origin, { room: c.team.room, token: c.token, leave: true })
        } finally {
          c.ws?.terminate()
        }
      }),
    )
  }
}

async function localServer() {
  delete process.env.VERCEL
  const { default: server } = await import(serverSource)
  const lag = monitorEventLoopDelay({ resolution: 10 })
  lag.enable()
  server.listen(0, loopback)
  await once(server, 'listening')
  process.on('disconnect', () => process.exit(0))
  process.on('message', () => {
    process.send({
      rssMB: round(process.memoryUsage().rss / 1e6),
      loopP99ms: round(lag.percentile(99) / 1e6),
    })
    lag.reset()
  })
  process.send({ port: server.address().port })
}

async function main() {
  const child = fork(new URL(import.meta.url), ['--local'], { execArgv: [] })
  try {
    const [{ port }] = await once(child, 'message', { signal: AbortSignal.timeout(10000) })
    const origin = 'http://' + loopback + ':' + port
    const results = {
      local: true,
      stock,
      compact,
      configuredSeconds: duration,
      node: process.version,
      hash: createHash('sha256').update(readFileSync(serverSource)).digest('hex'),
      runs: [],
    }
    for (const config of scenarios) {
      const result = await run(origin, config)
      child.send('metrics')
      const [metrics] = await once(child, 'message', { signal: AbortSignal.timeout(5000) })
      Object.assign(result, metrics)
      results.runs.push(result)
      console.log(JSON.stringify(result))
      if (!result.pass) process.exitCode = 1
    }
    mkdirSync('backups', { recursive: true })
    writeFileSync(
      'backups/carga' + (stock ? '-base' : '') + (compact ? '-compact' : '') + '.json',
      JSON.stringify(results, null, 2),
    )
  } finally {
    child.kill()
  }
}

if (process.argv.includes('--local') && process.send) await localServer()
else await main()
