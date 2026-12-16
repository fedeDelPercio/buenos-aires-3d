import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Horda, TRAPITO, escalaTrapito, niveles, plan, intersectZ } from '../src/horda.js'

const dt = 1 / 60
const p = { uid: 'p', x: 9, z: -81, a: 0 }
const other = { uid: 'b', x: 820, z: -720, a: 0 }
function fresh(level, overrides = {}) {
  let s = 1936
  const h = new Horda(level, {
    rng: () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296,
    ...overrides,
  })
  h.timer = 0
  h.advance(dt, [p, other])
  return h
}
function isolated(level = 2, overrides) {
  const h = fresh(level, overrides)
  const o = h.list.find((z) => z.kind === TRAPITO)
  assert(o)
  Object.assign(o, { x: p.x, z: p.z + 8, a: Math.PI })
  h.list = [o]
  h.reserve = 0
  return { h, o }
}

for (let level = 1; level <= 5; level++) {
  const { h, o } = isolated(level)
  assert(!o.bodyTarget)
  assert.equal(o.hp, 2 * niveles[level - 1].hp)
  const look = (y) => intersectZ({ x: p.x, y, z: p.z }, { x: 0, y: 0, z: 1 }, [o], 12)
  assert.equal(look(1.94).head, true)
  assert.equal(look(1.33).head, false)
  assert.equal(look(1.33).target, o)
  assert.equal(look(2.32).target, null)
  o.bite = 0.59
  assert.equal(look(1.8).head, true)
  h.receive(other.uid, [[o.id, o.max - 1, 0]])
  h.receive(other.uid, [[o.id, o.max - 1, 0]])
  assert.equal(o.hp, 1)
  h.receive(other.uid, [[o.id, o.max, 0]])
  assert.equal(o.hp, 0)
  assert.equal(h.kills, 1)
  assert.equal(h.heads, 0)
  const second = isolated(level)
  assert(second.h.damage(second.o.id, 1, true))
  assert.equal(second.h.heads, 1)
  assert.equal(second.o.hp, 0)

  const run = fresh(level)
  const counts = new Array(5).fill(0)
  for (let i = 0; i < 8000 && run.stage !== 'won'; i++) {
    for (const q of run.list) {
      if (q.dead) continue
      if (q.kind === TRAPITO) counts[run.wave - 1]++
      run.damage(q.id, 1, true)
    }
    run.advance(dt, [p, other])
  }
  assert.equal(run.stage, 'won')
  assert(counts.every((n) => n >= 1))
  assert.equal(
    run.kills,
    counts.reduce((s, _, i) => s + plan(level, i + 1, 2), 0),
  )
  console.log(niveles[level - 1].name, '· resistencia', o.max, '· trapitos en dúo por oleada', counts)
}

// One lunge is one bite. A charging attendant can never skip an invulnerability interval.
{
  const { h, o } = isolated()
  const speeds = [],
    bites = []
  for (let i = 0; i < 1000 && h.stage !== 'lost'; i++) {
    h.advance(dt, [p])
    speeds.push(o.speed)
    const n = h.team.get(p.uid).bites
    if (bites.at(-1) !== n) bites.push(n)
  }
  assert(Math.max(...speeds) > 1.55 * o.pace)
  assert.equal(h.stage, 'lost')
  assert.deepEqual(bites, [0, 1, 2, 3])
}

function firstHit(kind, speed) {
  const car = { netId: 123, id: 0, x: p.x, z: p.z, a: 0, length: 2.12, width: 0.9, speed, hp: 100 }
  const hits = []
  const { h, o } = isolated(2, { carHit: (v, n, t) => hits.push([n, t]) })
  Object.assign(o, { x: p.x, z: p.z + 2.33, kind })
  for (let j = 0; j < 120 && !hits.length; j++) h.advance(dt, [{ ...p, car }])
  assert.equal(hits.length, 1)
  assert.equal(h.team.get(p.uid).bites, 0)
  return hits[0]
}
const [damage, type] = firstHit(TRAPITO, 0)
assert.equal(type, 'attack')
assert(damage >= 2 * firstHit(0, 0)[0])
assert.deepEqual(firstHit(TRAPITO, 7), [2, 'crush'])

// Check the actual Three.js instance buffers without a GPU. Both LODs must
// include the red cap and the cloth, with the same transform as their shadow.
const url = new URL('../src/engine.js', import.meta.url).href
const stub = registerHooks({
  load(file, ctx, next) {
    if (file !== url) return next(file, ctx)
    return {
      format: 'module',
      shortCircuit: true,
      source: `
      import * as T from 'three'
      export {T}
      export const u={},textures={},scene=new T.Scene(),camera=new T.PerspectiveCamera(),lightProfile=false
    `,
    }
  },
})
const { scene } = await import(url)
const { infectados } = await import('../src/infectados.js')
stub.deregister()
const render = infectados()
const { o } = isolated()
render.tick(dt, [
  { ...o, x: 0, z: 4 },
  { ...o, id: 5, x: 0, z: 5, kind: 0 },
  { ...o, id: 6, x: 0, z: 40 },
])
assert.equal(scene.children.length, 3)
const [near, far, shadow] = scene.children
assert.equal(near.count, 2)
assert.equal(far.count, 1)
assert.equal(shadow.count, 3)
for (const mesh of scene.children) {
  const m = mesh.instanceMatrix.array
  assert(Math.abs(Math.hypot(m[0], m[1], m[2]) - escalaTrapito) < 1e-6)
  if (mesh === shadow) continue
  const { rig, extra } = mesh.geometry.attributes
  const regions = new Set(Array.from({ length: rig.count }, (_, i) => rig.getY(i)))
  assert(regions.has(9) && regions.has(10))
  assert.equal(extra.getY(0), TRAPITO)
}
assert(Math.abs(Math.hypot(...near.instanceMatrix.array.slice(16, 19)) - 1) < 1e-6)
console.log('OK · carga, mordidas, daño de auto, escala, accesorios y tres mallas compartidas')
