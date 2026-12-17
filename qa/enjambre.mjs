// node qa/enjambre.mjs — run real meshes, effects and simulation without a WebGL context.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

const engine = new URL('../src/engine.js', import.meta.url).href
const mocks = new Map(
  Object.entries({
    city: 'export const collide=(x,z)=>[x,z]',
    dimensiones: 'export const eyeOffset=()=>0, modelOf=()=>0',
    autos: 'export const mount=()=>[0,0]',
    mobility: 'export const vehicles=[], routes=[], walkers=[], overlap=()=>0',
    traffic: 'export const crossingPeople=new Set()',
    salon: 'export const loadPassengers=()=>{}',
    hinchada: 'export const tela=()=>{}',
    porciones: 'export const porcion=()=>{}',
    merienda: 'export const merienda=()=>{}',
    // Node has no canvas. Only the backpack decoration needs a stand-in.
    mochilaModelo: "import { Group } from 'three'; export const mochilaModelo=()=>Object.assign(new Group(), {name:'mochila'})",
  }).map(([name, source]) => [new URL('../src/' + name + '.js', import.meta.url).href, source]),
)
const stub = registerHooks({
  load(url, ctx, next) {
    if (mocks.has(url)) return { format: 'module', shortCircuit: true, source: mocks.get(url) }
    if (url !== engine) return next(url, ctx)
    return {
      format: 'module',
      shortCircuit: true,
      source: `
     import * as T from 'three'
     export {T}
     export const scene=new T.Scene(), camera=new T.PerspectiveCamera()
     export const u={sun:{value:new T.Vector3(.7,.6,.2)}, haze:{value:new T.Vector3(.7,.83,1)},
       day:{value:1},night:{value:0},rain:{value:0},gold:{value:0},time:{value:0}}
   `,
    }
  },
})
const { enjambre } = await import('../src/enjambre.js')
const { invitados } = await import('../src/invitados.js')
const { origenRemoto } = await import('../src/pulsoRemoto.js')
const { walkers } = await import('../src/mobility.js')
const { scene, u } = await import(engine)
stub.deregister()

const spawn = () => ({ x: 9, y: 1.65, z: -81, a: -0.099 })
const p = spawn(),
  events = [],
  injuries = []
let queries = 0,
  peak = 0,
  obstacle = () => false
const game = enjambre({
  blocked: (from, to) => {
    queries++
    return obstacle(from, to)
  },
  event: (kind, at) => events.push({ kind, at }),
  damage: (amount, from) => injuries.push({ amount, from }),
})

function tick(dt = 1 / 60) {
  queries = 0
  u.time.value += dt
  game.tick(dt, p)
  peak = Math.max(peak, queries)
  assert.ok(queries <= 30)
  for (const o of game.targets) {
    assert.ok(Number.isFinite(o.x + o.y + o.z + o.a + o.pitch + o.roll + o.hp))
    assert.ok(o.y > o.r)
    assert.ok(Math.hypot(o.x, o.z) > 4.9 + o.r)
    assert.ok(Math.hypot(o.x - 2.36, o.z - 50.03) > 0.37 + o.r)
  }
  assert.ok(game.shots.length <= 9)
}
const sizes = [3, 4, 5, 6, 5],
  kinds = new Map()
assert.equal(scene.children.length, 0)
game.tick(0.1, p)
for (let wave = 1; wave <= 5; wave++) {
  events.length = injuries.length = 0
  game.wave(wave, p)
  assert.equal(game.remaining, sizes[wave - 1])
  assert.equal(scene.children.length, 1)
  const group = scene.children[0]
  assert.equal(new Set(game.targets.map((t) => t.id)).size, game.remaining)
  const first = game.targets[0]
  assert.ok(Math.abs(Math.atan2(first.x - p.x, first.z - p.z) - p.a) < 0.02)
  if (wave === 5) assert.equal(first.kind, 2)
  for (let j = 0; j < 520; j++) tick(j % 3 === 0 ? 0.086 : 1 / 60)
  assert.ok(events.some((e) => e.kind === 'launch'))
  assert.ok(injuries.length > 0)
  assert.ok(injuries.every((e) => [6, 10, 13].includes(e.amount)))
  for (const mesh of group.children.filter((m) => m.visible && !m.isInstancedMesh)) {
    const g = mesh.geometry
    for (const a of Object.values(g.attributes)) {
      assert.equal(a.count, g.attributes.position.count)
      assert.ok(a.array.every(Number.isFinite))
    }
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    kinds.set(mesh.name, g.index.count / 3)
  }
  assert.equal(game.hit(-1, 10000), false)
  assert.equal(game.hit(first.id, NaN), false)
  assert.equal(game.hit(first.id, 23), false)
  assert.equal(first.hp, first.max - 23)
  for (const { id } of game.targets.slice()) {
    assert.equal(game.hit(id, 1000), true)
    assert.equal(game.hit(id, 1000), false)
  }
  assert.equal(game.remaining, 0)
  assert.equal(game.shots.length, 0)
  assert.equal(events.filter((e) => e.kind === 'explode').length, sizes[wave - 1])
  tick()
  assert.ok(group.children.some((c) => c.isInstancedMesh && c.count > 0))
  for (let j = 0; j < 25; j++) tick(0.1)
  assert.equal(group.visible, false)
}
assert.equal(kinds.size, 3)
const count = scene.children[0].children.length
for (let j = 0; j < 15; j++) game.wave((j % 5) + 1, p)
assert.equal(scene.children[0].children.length, count)

for (let j = 0; j < 32; j++) {
  const a = (j * Math.PI) / 16
  const edge = { x: p.x + 70 * Math.sin(a), z: p.z + 70 * Math.cos(a), a }
  for (const n of [4, 5]) {
    game.wave(n, edge)
    for (const t of game.targets) {
      assert.ok(Math.hypot(edge.x - t.x, edge.z - t.z) < 36)
      for (const other of game.targets)
        if (t !== other) assert.ok(Math.hypot(t.x - other.x, t.y - other.y, t.z - other.z) > t.r + other.r)
    }
  }
}

// Cover can prevent charging, and newly raised cover can stop a pulse.
events.length = injuries.length = 0
game.wave(4, p)
obstacle = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) > 1
for (let j = 0; j < 90; j++) tick(0.1)
assert.equal(events.length, 0)
obstacle = () => false
for (let j = 0; j < 150 && !game.shots.length; j++) tick(0.05)
assert.ok(game.shots.length)
obstacle = () => true
tick(0.05)
assert.equal(game.shots.length, 0)
assert.equal(injuries.length, 0)
obstacle = () => false

// Sidestep a pulse after launch. It must not follow the player.
game.wave(1, p)
for (let j = 0; j < 240 && !game.shots.length; j++) tick()
assert.equal(game.shots.length, 1)
p.x += 3.6
for (let j = 0; j < 135; j++) tick()
assert.equal(injuries.length, 0)
Object.assign(p, spawn())

// Test two guest packet formats, interpolated movement, sound and removal.
const remoteEvents = []
const guest = enjambre({
  damage: () => assert.fail('guest applied damage'),
  event: (kind) => remoteEvents.push(kind),
  blocked: () => assert.fail('guest ran AI'),
})
game.wave(5, p)
for (let j = 0; j < 240 && !game.shots.length; j++) tick()
assert.ok(game.shots.length)
const initial = game.targets[0].x
guest.sync(game.targets, 0.05, p, game.shots)
assert.equal(guest.remaining, 5)
assert.equal(guest.shots.length, game.shots.length)
assert.equal(remoteEvents.length, 1)
assert.notEqual(guest.targets[0], game.targets[0])
game.targets[0].x += 2
guest.sync(
  game.targets,
  0.05,
  p,
  game.shots.map((b) => [b.id, b.x, b.y, b.z, b.kind]),
)
assert.ok(guest.targets[0].x > initial && guest.targets[0].x < initial + 2)
assert.equal(remoteEvents.length, 1)
guest.sync([], 1 / 60, p, [])
assert.equal(guest.remaining, 0)
assert.equal(guest.shots.length, 0)
assert.equal(remoteEvents.filter((k) => k === 'explode').length, 5)
guest.clear()

// A long crossing of the entire plaza must remain valid at low frame rates.
game.wave(4, p)
for (let i = 0; i < 900; i++) {
  p.z = -130 + (260 * i) / 900
  p.x = Math.sin(i * 0.025) * 5
  tick(0.11)
}
game.clear()
assert.ok(scene.children.every((c) => !c.visible))

// Pose real companion rigs over full pitch and reload ranges. Both hands must
// remain within reach of the two-link solver in personas.js.
const state = { uid: 'host', time: 0 },
  rig = invitados({ p, state })
const q = { uid: 'companion', x: p.x + 2, z: p.z, a: 1.17, y: 1.715, walk: 1, phase: 0, avatar: 3 }
const avatarCount = scene.children.length
let maxReach = 0
const lod = []
for (let slot = 0; slot < 3; slot++) {
  const pulse = (q.pulse = { slot, aim: 0, pitch: 0, reload: -1, seq: 1 })
  rig.update([q])
  assert.equal(walkers.length, 1)
  const actor = walkers[0]
  const accessories = scene.children.slice(avatarCount)
  assert.equal(accessories.length, 2)
  assert.ok(accessories.some(o => o.name === 'mochila'))
  const item = accessories.find(o => o.name !== 'mochila')
  const [body, core, flash] = item.children
  lod.push((body.geometry.index.count + core.geometry.index.count) / 3)
  assert.equal(flash.visible, false)
  for (const mesh of [body, core]) {
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
  }
  const idle = item.position.clone()
  pulse.seq++
  rig.update([q])
  assert.equal(flash.visible, true)
  assert.ok(origenRemoto(q).distanceTo(item.position) > 0.35)
  assert.ok(origenRemoto(q).equals(item.localToWorld(flash.position.clone())))
  assert.ok(item.position.distanceTo(idle) > 0.015)
  let extracted = false
  for (let i = 0; i < 450; i++) {
    pulse.pitch = 1.5 * Math.sin(i / 17)
    pulse.aim = 0.5 + 0.5 * Math.cos(i / 32)
    pulse.reload = i > 100 && i < 240 ? (i - 100) / 140 : -1
    q.phase += 0.19
    state.time += 1 / 60
    rig.update([q])
    if (core.position.y < -0.145) extracted = true
    for (const side of [1, -1]) {
      const [x, y, z] = side === 1 ? actor.left : actor.right
      const d = Math.hypot(x - 0.211 * side, y - 1.371, z - 0.002)
      maxReach = Math.max(d, maxReach)
      assert.ok(d < 0.61, 'IK stretched to ' + d + ' on slot ' + slot)
    }
    assert.ok(Number.isFinite(item.quaternion.w + item.position.z))
  }
  assert.ok(extracted)
  assert.equal(flash.visible, false)
  assert.equal(core.position.y, 0)
  const other = { ...q, uid: 'other', x: q.x + 1 }
  // Allow the first actor's interpolated pitch to settle before comparing
  // its attachment point with an identical, freshly spawned companion.
  for (let i = 0; i < 45; i++) {
    state.time += 1 / 60
    rig.update([q, other])
  }
  const otherItem = scene.children.slice(avatarCount).find(o => o !== item && o.name !== 'mochila')
  assert.equal(otherItem.children[0].geometry, body.geometry)
  assert.ok(Math.abs(origenRemoto(other).distanceTo(origenRemoto(q)) - 1) < 1e-6)
  rig.update([q])
  assert.equal(origenRemoto(other), null)
  assert.equal(scene.children.length, avatarCount + 2)
}
q.drive = true
rig.update([q])
assert.equal(origenRemoto(q), null)
assert.equal(scene.children.length, avatarCount + 1)
assert.equal(scene.getObjectByName('mochila').visible, false)
assert.equal(walkers.length, 0)
q.drive = false
rig.update([q])
q.pulse = null
rig.update([q])
assert.equal(origenRemoto(q), null)
assert.equal(scene.children.length, avatarCount + 1)
assert.equal(scene.getObjectByName('mochila').visible, true)
assert.equal(walkers[0].left, null)
assert.equal(walkers[0].right, null)
rig.clear()
assert.equal(scene.children.length, avatarCount)
assert.equal(walkers.length, 0)
console.log({
  waves: 5,
  triangles: Object.fromEntries(kinds),
  maxBlockedPerTick: peak,
  companionTriangles: lod,
  maxReach,
})
