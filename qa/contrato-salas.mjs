// Dos instancias HTTP aisladas con el mismo adaptador de caché en memoria.
// Ninguna petición se envía a Vercel. El mismo test cubre el código de despliegue.
import { registerHooks } from 'node:module'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { snapshot, expand } from '../online/protocol.mjs'
import WebSocket from '../online/node_modules/ws/wrapper.mjs'
const key = () => randomBytes(12).toString('hex')
const rooms = new Map(),
  background = new Set()
const mock = {
  getCache: () => ({
    get: async (id) => structuredClone(rooms.get(id)),
    set: async (id, value) => {
      rooms.set(id, structuredClone(value))
    },
  }),
  waitUntil: (promise) => {
    background.add(promise)
    promise.finally(() => background.delete(promise))
  },
}
globalThis.testCache = mock
const shim =
  'data:text/javascript,' + encodeURIComponent('export const {getCache,waitUntil}=globalThis.testCache')
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@vercel/functions') return { url: shim, shortCircuit: true }
    return next(specifier, context)
  },
})
const servers = []
process.env.VERCEL = '1'
process.env.VERCEL_URL = 'bagame.example.test'
const origin = 'https://' + process.env.VERCEL_URL
try {
  for (let i = 0; i < 2; i++) {
    const { default: server } = await import('../online/api/jugar.js?instance=' + i)
    servers.push(server)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
  }
  const url = (i) => 'http://127.0.0.1:' + servers[i].address().port + '/api/jugar'
  const room = key(),
    token = key()
  const first = { room, token, compact: 1, q: { x: 3, z: 5, space: 'calle', name: 'Mar', wear: [[42, 87]] } }
  const second = { room, token: key(), compact: 1, q: { x: 4, z: 4, name: 'Sol' } }
  const post = async (i, m, extra = {}, expected = 200) => {
    const response = await fetch(url(i), {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json', ...extra },
      body: JSON.stringify(m),
    })
    assert.equal(response.status, expected)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const result = await response.json()
    await Promise.all([...background])
    return expand(result)
  }
  await post(0, first, { origin: 'https://otra.example.test' }, 403)
  await post(0, first, { 'Content-Type': 'text/plain' }, 415)
  assert.equal(rooms.size, 0)
  const a = await post(0, first)
  assert.equal(a.players.length, 1)
  assert.equal(rooms.size, 1)
  const b = await post(1, second)
  assert.equal(b.players.length, 2)
  assert.notEqual(a.uid, b.uid)
  assert.deepEqual(b.players.find((p) => p.uid === a.uid).wear, [[42, 87]])
  assert.equal(JSON.stringify(b).includes(token), false)
  assert.equal(JSON.stringify(b).includes(room), false)
  const isolated = await post(1, { ...second, room: key(), token: key() })
  assert.equal(isolated.players.length, 1)
  // El equipo se reúne también si la caché cambia mientras ambos están activos.
  await sleep(970)
  await post(0, first)
  const reunited = await post(0, first)
  assert.equal(reunited.players.length, 2)
  const resumed = await post(1, first)
  assert.equal(resumed.uid, a.uid)
  assert.equal(resumed.players.length, 2)
  await sleep(6)
  await post(1, { room, token, leave: true })
  await sleep(180)
  await post(0, second)
  const left = await post(0, second)
  assert.deepEqual(
    left.players.map((p) => p.uid),
    [b.uid],
  )
  const reconnect = await post(0, first)
  assert.equal(reconnect.players.length, 2)
  assert.equal(reconnect.uid, a.uid)
  const socket = new WebSocket(url(0).replace('http:', 'ws:'), { origin })
  await once(socket, 'open', { signal: AbortSignal.timeout(3000) })
  socket.send(JSON.stringify(first))
  const wsReply = JSON.parse(
    (await once(socket, 'message', { signal: AbortSignal.timeout(3000) }))[0].toString(),
  )
  socket.close()
  assert.equal(wsReply.uid, a.uid)
  assert.equal(wsReply.players.length, 2)
  console.log(
    'OK · dos instancias, origen, JSON, identidad HTTP/WS, desgaste, aislamiento, salida y reconexión',
  )
  const prev = {
    uid: a.uid,
    rideId: b.uid,
    seat: 1,
    seated: true,
    car: null,
    drive: false,
    worker: 'test',
    token: key(),
    pulse: { slot: 0, z: true, host: true, team: [], mission: 'abc' },
  }
  const data = snapshot(prev, true, false)
  assert.equal(data.worker, undefined)
  assert.equal(data.token, undefined)
  assert.equal(snapshot(prev, true, true).pulse, undefined)
  prev.seat = 0
  prev.seated = false
  prev.rideId = ''
  const next = expand({ compact: 1, players: [snapshot(prev, true, false)] }).players[0]
  assert.equal(next.rideId, '')
  assert.equal(next.seated, false)
  assert.equal(next.seat, 0)
  assert.equal(next.car, null)
  assert.equal(next.drive, false)
  assert.equal(next.pulse.mission, 'abc')
  console.log('OK · formato compacto, datos privados excluidos y asientos actualizados')
  const lanus = { room: key(), token: key(), compact: 1 }
  const observer = { ...lanus, token: key(), q: { x: -74, z: 4621, name: 'Test Lanús' } }
  const bus = { id: 33, netId: 2014, line: '79' }
  const driver = await post(0, { ...lanus, q: { x:-69, z:4621, drive:true, car:bus } })
  const driving = (await post(0,observer)).players.find(p=>p.uid===driver.uid)
  assert.equal(driving.bus,true)
  assert.equal(driving.car.id,33)
  assert.equal(driving.car.line,'79')
  await post(0,{...lanus,q:{x:-69,z:4621,transit:{...bus,x:-69,z:4621,driver:8,occupied:true}}})
  const boarding = (await post(0,observer)).players.find(p=>p.uid===driver.uid)
  assert.equal(boarding.transit.id,33)
  assert.equal(boarding.drive,false)
  console.log('OK · conducir y subir a un colectivo de Lanús sobreviven la validación de la sala')
} finally {
  for (const s of servers) s.close()
  hooks.deregister()
  delete globalThis.testCache
}
