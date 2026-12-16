import assert from 'node:assert/strict'
import { Horda, intersectZ, plan, niveles } from '../src/horda.js'
const A = { uid: 'host', x: 9, z: -81 },
  B = { uid: 'guest', x: 1, z: -85 }
const dt = 1 / 60
for (let i = 1; i < 6; i++) {
  let seed = 7300
  const create = () =>
    new Horda(i, { rng: () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296 })
  const h = create()
  const step = (game, n, players = [A]) => {
    for (let j = 0; j < n; j++) game.advance(dt, players)
  }
  step(h, 239)
  const promised = h.incoming.map(({x,z})=>({x,z}))
  assert(promised.length > 0)
  step(h, 4)
  for (const [i, o] of h.list.entries()) assert(Math.hypot(o.x-promised[i].x,o.z-promised[i].z)<0.65)
  assert.equal(h.stage, 'fight')
  assert.equal(h.remaining, plan(i, 1))
  const t = h.list[0]
  t.x = A.x
  t.z = A.z + 5
  t.a = Math.PI
  const ray = (y) => intersectZ({ x: A.x, y, z: A.z }, { x: 0, y: 0, z: 1 }, h.list, 10)
  assert(ray(1.62).head)
  assert(!ray(1.1).head)
  assert(!ray(2.3).target)
  assert(!intersectZ({ x: A.x, y: 1.62, z: A.z }, { x: 0, y: 0, z: 1 }, h.list, 2).target)
  assert.equal(t.hp, niveles[i - 1].hp)
  for (let j = 1; j < niveles[i - 1].hp; j++) assert(!h.damage(t.id, 1, false))
  assert(h.damage(t.id, 1, false))
  assert(!h.damage(t.id, 1, true))
  assert(h.damage(h.list[1].id, 1, true))
  assert.equal(h.kills, 2)
  assert.equal(h.heads, 1)
  const team = create()
  step(team, 242, [A, B])
  const one = team.list[0]
  for (let m = 0; m < 25; m++) team.receive(B.uid, [[one.id, 1, 0]])
  assert.equal(one.hp, one.max - 1)
  team.receive(B.uid, [[one.id, 2, 1]])
  assert.equal(team.kills, 1)
  for (let m = 0; m < 30; m++) team.receive(B.uid, [[one.id, 2, 1]])
  assert.equal(team.kills, 1)
  assert.equal(team.team.get(B.uid).waveKills, 1)
  assert.equal(team.team.get(A.uid).waveKills, 0)
  const victory = create()
  for (let j = 0; j < 5000 && victory.stage !== 'won'; j++) {
    victory.advance(dt, [A, B])
    if (victory.stage === 'count') assert.equal(victory.team.get(A.uid).waveKills, 0)
    for (const o of victory.list) if (!o.dead) victory.damage(o.id, 1, true, A.uid)
  }
  assert.equal(victory.stage, 'won')
  assert.equal(
    victory.kills,
    [1, 2, 3, 4, 5].reduce((v, w) => v + plan(i, w, 2), 0),
  )
  const times = []
  for (let k = 0; k < 12; k++) {
    const loss = create(),
      history = []
    while (loss.stage !== 'lost' && loss.time < 70) {
      loss.advance(1 / 32, [A])
      const n = loss.team.get(A.uid).bites
      if (history.at(-1) !== n) history.push(n)
    }
    assert.deepEqual(history, [0, 1, 2, 3])
    assert.equal(loss.stage, 'lost')
    times.push(loss.time - 4)
  }
  console.log(
    niveles[i - 1].name,
    '· cuerpo',
    niveles[i - 1].hp,
    '· hordas en dúo',
    victory.kills,
    '· segundos hasta perder inmóvil',
    Math.round((times.reduce((a, b) => a + b) / times.length) * 10) / 10,
  )
}
console.log('OK 5 dificultades, bajas, 3 mordidas, fin de ronda, duplicados y 60 simulaciones')
