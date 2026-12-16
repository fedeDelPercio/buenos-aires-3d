import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { host } from '../online/local.mjs'

const server = host(5351)
const token = () => randomBytes(12).toString('hex')
const room = token(),
  tokens = Array.from({ length: 8 }, token)
const pulse = { z: true, mission: 'pruebaba', slot: 0, level: 5 }
const put = async (i, details, city, extra = {}) => {
  const res = await fetch('http://127.0.0.1:5351/api/jugar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      room,
      token: tokens[i],
      city,
      q: {
        x: i,
        z: -81,
        y: 1.71,
        a: 0,
        space: 'calle',
        name: 'Jugador ' + i,
        pulse: { ...pulse, ...details },
        ...extra,
      },
    }),
  })
  assert(res.ok)
  return res.json()
}
try {
  const hits = Array.from({ length: 46 }, (_, i) => [i + 1, 68, 1])
  const mob = Array.from({ length: 46 }, (_, i) => [i + 1, 1560, -6164, -314, 2, 74, 40, 58, 391, 0, 7])
  const ids = []
  for (let j = 0; j < 8; j++) ids.push((await put(j, { hits })).uid)
  const team = ids.map((uid, i) => [uid, i % 4, 81 + i, 2*i])
  const incoming = [[152500, -98002], [14322,389833]]
  mob[0][2]=369901
  const data = await put(
    0,
    { host: true, map:'lanus', previous:'capital1', stage: 'fight', wave: 5, remaining: 96, total: 96, team, mob, incoming, frame: 5137, aid: [[ids[0], ids[3], 55]] },
    'a'.repeat(5900),
  )
  assert.equal(data.players.length, 8)
  for (let j = 1; j < 8; j++) {
    const view = await put(j, { hits, meals: 81 + j, rescue: ids[3] })
    assert.equal(view.players.find((v) => v.uid === ids[j]).pulse.meals, 81 + j)
    const state = view.players.find((v) => v.uid === ids[0]).pulse
    assert.equal(state.map, 'lanus')
    assert.equal(state.previous,'capital1')
    assert.deepEqual(state.team, team)
    assert.deepEqual(state.incoming, incoming)
    assert.equal(state.frame, 5137)
    assert.equal(view.players.find((v) => v.uid === ids[j]).pulse.rescue, ids[3])
    assert.deepEqual(state.aid, [[ids[0], ids[3], 55]])
    assert.equal(state.level, 5)
    assert.deepEqual(state.mob, mob)
    assert.equal(state.remaining, 96)
    for (const q of view.players) if (!q.pulse.host) assert.deepEqual(q.pulse.hits, hits)
  }
  const cars = [
    [0, 0],
    [9700, 35],
    [9701, 100],
    [798, 93],
  ]
  mob[0] = [1, 105800, 99800, -314, 2, 74, 0, 0, -2, 53, 0]
  mob[1] = [2, -153300, -147300, -314, 3, 0, 68, 60, 1041, 0, 0]
  const driver = { drive: true, car: { id: 29, netId: 9700 }, x: 1056, z: 997 }
  const hostStatus = { host: true, stage: 'fight', team, cars, mob, crushed: 12 }
  await put(0, hostStatus, undefined, driver)
  for (let j = 1; j <= 3; j++) await put(j, { hits }, undefined, { rideId: ids[0], seat: j - 1 })
  const passengers = await put(0, hostStatus, undefined, driver)
  assert.equal(passengers.players.filter((v) => v.rideId === ids[0]).length, 3)
  const owner = passengers.players.find((v) => v.uid === ids[0])
  assert.equal(owner.pulse.crushed, 12)
  assert.deepEqual(owner.pulse.mob, mob)
  assert.deepEqual(owner.pulse.cars, cars)
  assert.equal(owner.car.netId, 9700)
  const parked = await put(0, hostStatus, undefined, {
    ...driver,
    exchange: { id: 29, netId: 9700, x: 1056, z: 997 },
  })
  assert.equal(parked.players.filter((v) => v.rideId === ids[0]).length, 0)
  assert.equal(parked.players.find((v) => v.uid === ids[0]).pulse.mission, pulse.mission)
  console.log('OK coordenadas de los extremos, asedio y atropello, 4 ocupantes, salida sin perder la misión')
  const bad = await put(0, {
    host: true,
    level: 9,
    stage: 'mal',
    team: [[3, 3]],
    mob: [null, ['x'], ...mob, ...mob],
  })
  const clean = bad.players.find((v) => v.uid === ids[0]).pulse
  assert.equal(clean.mob.length, 44)
  assert.deepEqual(clean.team, [])
  assert.equal(clean.stage, 'lost')
  assert.equal(clean.level, 5)
  console.log(
    'OK · 8 conexiones HTTP, 46 modelos activos, estado de ciudad, datos de 7 invitados y límites del protocolo',
  )
} finally {
  server.close()
}
