import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { host } from '../online/local.mjs'
import WebSocket from '../online/node_modules/ws/wrapper.mjs'
const local = !process.argv[2] ? host(5335) : null
const url = (process.argv[2] || 'http://127.0.0.1:5335') + '/api/jugar'
const key = () => randomBytes(12).toString('hex')
const room = key()
const players = Array.from({ length: 9 }, (_, i) => ({
  token: key(),
  room,
  q: { x: i, z: 30, name: 'P' + i },
}))
const sockets = []
async function send(i, props = {}) {
  const data = JSON.stringify({ ...players[i], ...props })
  if (!sockets[i]) {
    const res = await fetch(url, {
      method: 'POST',
      body: data,
      headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok) throw Error(res.status + ' ' + (await res.text()).slice(0, 220))
    return res.json()
  }
  await new Promise((r) => setTimeout(r, 100))
  const socket = sockets[i]
  socket.send(data)
  return JSON.parse((await once(socket, 'message', { signal: AbortSignal.timeout(10000) }))[0].toString())
}
try {
  for (let i = 0; i < 2; i++) {
    const socket = (sockets[i] = new WebSocket(url.replace('http', 'ws'), { origin: new URL(url).origin }))
    await once(socket, 'open', { signal: AbortSignal.timeout(15000) })
  }
  const a = await send(0)
  assert.equal(a.players.length, 1)
  let b = await send(1)
  for (let retry = 0; retry < 7 && b.players.length < 2; retry++) {
    await send(0)
    b = await send(1)
  }
  assert.equal(b.players.length, 2)
  const testPulse = {
    mission: 'testroom',
    slot: 2,
    seq: 1,
    aim: 1,
    pitch: 0,
    reload: -1,
    point: [18, 5, -67],
    host: true,
    wave: 1,
    hp: 100,
    timer: 0,
    score: 0,
    stage: 'fight',
    targets: Array.from({ length: 8 }, (_, i) => [11 + i, 8.34, 5, -66.54, 1, 128, 2, 0.5]),
    shots: [[1, 11, 5, -63, 1], []],
  }
  const snap = await send(0, { q: { ...players[0].q, space: 'calle', pulse: testPulse } })
  const verified = snap.players.find((o) => o.uid === snap.uid).pulse
  assert.equal(verified.targets.length, 6)
  assert.equal(verified.shots.length, 1)
  assert.deepEqual(verified.point, testPulse.point)
  const invite = await send(1, {
    q: {
      ...players[1].q,
      space: 'calle',
      pulse: {
        slot: 1,
        mission: 'testroom',
        hits: [
          [11, 142],
          [12, 1e6],
          [13, 'invalid'],
        ],
      },
    },
  })
  assert.deepEqual(invite.players.find((o) => o.uid === invite.uid).pulse.hits, [
    [11, 142],
    [12, 4096],
  ])
  console.log('Mensajes de defensa compartida, límites y tipos OK')
  const flag = { id: key().slice(0, 12), active: true }
  const city = Buffer.from(new Uint16Array([102, 405, 480, 1501, 65535]).buffer).toString('base64')
  await send(0, { party: flag, say: { id: key(), text: 'Hola!' }, city })
  let c = await send(1)
  for (let i = 0; i < 10 && c.party?.id !== flag.id; i++) {
    await send(0)
    c = await send(1)
  }
  assert.equal(c.party.id, flag.id)
  assert.equal(c.city.data, city)
  const short = await send(1, { seenCity: c.city.stamp })
  assert.equal(short.city, undefined)
  assert.equal(c.players.find((q) => q.uid === a.uid).say.text, 'Hola!')
  assert.equal((await send(2, { room: key() })).players.length, 1)
  players[0].q.car = { id: 3, netId: 69 }
  players[0].q.drive = true
  await send(0)
  players[1].q.rideId = a.uid
  let guest = await send(1)
  for (let i = 0; i < 10 && !guest.players.find((q) => q.uid === b.uid)?.seated; i++) {
    await send(0)
    guest = await send(1)
  }
  assert.equal(guest.players.find((q) => q.uid === b.uid).seated, true)
  console.log('2 WebSockets, HTTP, aislamiento, chat, fiesta, acompañante OK')
  if (local) {
    for (let i = 2; i < 8; i++) assert.equal((await send(i)).players.length, i + 1)
    assert.equal((await send(8)).error, 'full')
    // Simultaneous entry cannot award one seat or steering wheel twice.
    const busy = await send(7, { q: { x: 0, z: 0, drive: true, car: { id: 3, netId: 69 } } })
    assert.equal(busy.error, 'vehicle')
    const denied = await send(6, { q: { x: 0, z: 0, rideId: a.uid, seat: 0 } })
    assert.equal(denied.players.find((v) => v.uid === denied.uid).rideId, '')
    const other = await send(6, { q: { x: 0, z: 0, rideId: a.uid, seat: 1 } })
    assert.equal(other.players.find((v) => v.uid === other.uid).rideId, a.uid)
    const safe = await send(5, {
      q: { name: '<b>hola</b>', x: 0, z: 0 },
      say: { id: 'abc', text: '<b>mensaje</b>' },
    })
    const member = safe.players.find((q) => q.uid === safe.uid)
    assert(!member.name.includes('<') && !member.say.text.includes('>'))
    assert(!JSON.stringify(safe).includes(players[0].token))
    assert.equal((await send(3, { room: 'bad' })).error, 'invalid')
    assert.equal((await send(8, { room: key(), q: { x: 'wrong' } })).error, 'invalid')
    assert.equal((await send(0, { leave: true })).bye, true)
    assert.equal((await send(8)).players.length, 8)
    console.log('8 jugadores, tope, salida, validación OK')
  } else {
    await send(1, { leave: true })
    await send(0, { leave: true })
  }
} finally {
  for (const o of sockets) o.terminate()
  local?.close()
}
