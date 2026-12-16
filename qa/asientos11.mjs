import { host } from '../online/local.mjs'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
const server = process.argv[2] ? null : host(5341)
const url = (process.argv[2] || 'http://127.0.0.1:5341') + '/api/jugar'
const key = () => randomBytes(12).toString('hex')
const room = key(),
  ids = Array.from({ length: 5 }, key)
const put = async (i, q = {}, leave = false) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      token: ids[i],
      room,
      q: { x: 7, z: -81, name: 'QA' + i, space: 'calle', ...q },
      leave,
    }),
  })
  assert(res.ok)
  const data = await res.json()
  assert(!data.error)
  return data
}
const driver = { drive: true, car: { id: 12, netId: 220 }, model: 3 }
const list = (r) => r.players.filter((o) => o.rideId)
const seats = (r) =>
  list(r)
    .map((o) => o.seat)
    .sort()
try {
  const { uid } = await put(0, driver)
  const join = { seat: 0, rideId: uid, anySeat: true }
  const sync = async () => {
    await Promise.all([1, 2, 3].map((i) => put(i, join)))
    return await put(0, driver)
  }
  let r = await sync()
  for (let i = 0; i < 12 && list(r).length !== 3; i++) {
    await new Promise((cb) => setTimeout(cb, 430))
    r = await sync()
  }
  assert.deepEqual(seats(r), [0, 1, 2])
  const four = await put(4, join)
  assert(!four.players.find((o) => o.uid === four.uid).rideId)
  console.log('4/4 tres entradas simultáneas por la misma puerta y quinta persona a pie')
  if (server) {
    const seatsById = (r) => Object.fromEntries(list(r).map((q) => [q.uid, q.seat]))
    const before = seatsById(r)
    for (let i = 0; i < 4; i++) assert.deepEqual(seatsById(await sync()), before)
    r = await put(0, { ...driver, speed: 8 })
    assert.deepEqual(seats(r), [0, 1, 2])
    const q = await put(1)
    const free = before[q.uid]
    assert.equal(list(await put(4, join)).length, 2)
    await put(0, driver)
    r = await put(4, join)
    assert.equal(list(r).find((v) => v.uid === r.uid).seat, free)
    const reserved = await put(0, { ...driver, car: { ...driver.car, reserved: true } })
    assert.deepEqual(seats(reserved), [1, 2])
    const getOut = await put(0)
    assert.equal(list(getOut).length, 0)
    console.log(
      'OK estabilidad durante el viaje, no subir en movimiento, liberación, reserva taxi y fin del viaje',
    )
    const data = await put(2, {
      falls: [
        [2, 2.33, -4, 0.2],
        [-1, 4, 3, 2],
        [28, 1, 2, null],
        ['A', 4, 4, 0.5],
      ],
    })
    assert.deepEqual(data.players.find((o) => o.uid === data.uid).falls, [[2, 2.33, -4, 0.2]])
  }
} finally {
  await Promise.allSettled(ids.map((_, i) => put(i, {}, true)))
  server?.close()
}
