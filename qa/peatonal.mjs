// Run with node qa/peatonal.mjs. Uses the real Metrobús path and stop logic.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import * as T from 'three'

const get = (name) =>
  fs
    .readFileSync('src/' + name + '.js', 'utf8')
    .replace(/^import [^]*?from ['"].+?['"]\s*$/gm, '')
    .replace(/^export /gm, '')
const part = (name, start, end) => get(name).split(start)[1].split(end)[0]
const noop = () => {}
const code = [
  get('dimensiones'),
  'const width=halfWidth,PI=Math.PI,TAU=2*Math.PI,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,k)=>a+(b-a)*k',
  'const mount' + part('autos', 'const mount', '// Sweep'),
  get('mobility'),
  get('utileria').split('function model(')[0],
  get('artistas').split('function guitar(')[0],
  'function route(' + part('traffic', 'function route(', 'function traffic('),
  get('viaje'),
  get('frases'),
  get('calle'),
  'park=new Stage(["trapito","","",0,0]);clean=new Stage(["limpia","","",0,0]);({agenda,Stage,sites,vehicles,routes,route,configureService,serviceGap,eventUse,eventStep,visitEvent,frases,bodyGap,overlap})',
].join('\n')
function scenario(key) {
  const lines = []
  const game = vm.runInNewContext(code, {
    Math: Object.assign(Object.create(Math), { random: () => 0.37 }),
    T,
    scene: new T.Group(),
    model: () => new T.Mesh(),
    link: () => noop,
    shadow: noop,
    lens: noop,
    sign: noop,
    coffee: noop,
    collide: (x, z) => [x, z],
    thump: noop,
    horn: noop,
    ambience: noop,
    hush: noop,
    crossingPeople: new Set(),
    random: () => 0.37,
    say: (actor, id, player, time) => {
      assert.ok(!actor.talk, 'overlap: ' + id)
      lines.push(id)
      actor.talk = 1
      actor.until = time + game.frases[id][1]
      return true
    },
  })
  let p = { x: 0, z: 0, a: 0 },
    time = 0
  const stage = new game.Stage(game.agenda.find((r) => r[0] === key))
  stage.notify = () => lines.push('notice')
  game.sites.push(stage)
  function step(n = 1) {
    for (let k = 0; k < n; k++) {
      time += 0.02
      for (const a of stage.actors) if (time > a.until) a.talk = 0
      game.eventStep(p, { time, cycle: 0, hour: 9 }, 0.02, false)
    }
  }
  return { game, p, stage, step, lines, go: () => game.visitEvent(key, p) }
}
for (const [key, reply] of [
  ['medias', 'oferta'],
  ['trapito', 'notice'],
  ['limpia', 'listo'],
  ['cafe', 'notice'],
]) {
  const { game, stage, p, go, step, lines } = scenario(key)
  go()
  p.x = stage.x
  p.z = stage.z + 2
  step()
  assert.ok(game.eventUse(), key)
  step(125)
  assert.deepEqual(lines, [key])
  step(370)
  assert.deepEqual(lines, [key, reply])
}
console.log('F anticipada en cuatro encuentros OK')
{
  const { game, go, p, stage, step, lines } = scenario('bondi')
  const path = JSON.parse(fs.readFileSync('public/mapa.json'))
    .streets.filter(([n]) => n === 'Metrobús 9 de Julio (Norte)')
    .flatMap(([, p]) => p)
    .filter(([, z]) => Math.abs(z) < 600)
    .sort((a, b) => b[1] - a[1])
  game.route(path, 0, 12, false, true)
  const r = game.routes[0]
  game.configureService(r)
  for (let i = 0; i < 5; i++) {
    lines.length = 0
    go()
    const coach = r.cars.find((c) => c.lastStop === r.stations[1])
    assert.ok(coach)
    assert.ok(r.cars.every((c) => c === coach || game.overlap(c, coach) < 0))
    const onPlatform = (o) => Math.abs(o.x - 4.758) < 3 && Math.abs(o.z + 183) < 15.5
    assert.ok(onPlatform(p))
    let wave = false,
      minZ = stage.z
    for (let frame = 0; frame < 530; frame++) {
      const gap = game.serviceGap(coach, r, 0.02, 100)
      assert.equal(gap, 100)
      coach.t += coach.speed * 0.02
      ;[coach.x, coach.z, coach.a] = r.at(coach.t)
      step()
      const actor = stage.actors[0]
      assert.ok(onPlatform(actor))
      wave ||= !!actor.left
      minZ = Math.min(minZ, actor.z)
    }
    assert.ok(wave && minZ < stage.z - 5)
    assert.deepEqual(lines, ['bondi'])
    assert.ok(game.vehicles.length === 12)
  }
  console.log('Metrobús Norte J ×5, andén, saludo, corrida, grito y flota OK')
}
{
  const { game, stage, go, step } = scenario('cruce')
  go()
  const car = { x: stage.x + 1.1, z: stage.z - 7.46, id: 2, a: Math.PI / 2, speed: 0 }
  game.vehicles.push(car)
  const a = stage.actors[0]
  step(355)
  assert.ok(game.bodyGap(car, a.x, a.z) > 0.67 && a.z > car.z)
  game.vehicles.pop()
  let min = 20,
    max = -20
  for (let i = 0; i < 1900; i++) {
    const prev = a.z
    step()
    assert.ok(Math.abs(prev - a.z) < 0.032)
    min = Math.min(min, a.z)
    max = Math.max(max, a.z)
  }
  assert.ok(min < stage.z - 14.85 && max === stage.z)
  console.log('Cruce, espera, reanudación e ida y vuelta sin saltos OK')
}
{
  const { p, stage, go, step } = scenario('perros')
  go()
  step(30)
  assert.equal(stage.obstacles.length, 5)
  for (const o of [stage.actors[0], ...stage.obstacles]) {
    const { x, z } = o
    p.x = x - 0.79
    p.z = z
    step(10)
    assert.equal(o.x, x)
    assert.equal(o.z, z)
  }
  console.log('Paseador y cinco contactos OK')
}
{
  const { game, p, stage, step, go } = scenario('medias')
  p.x = stage.x
  p.z = stage.z - 21
  step()
  assert.ok(stage.active)
  step(4100)
  assert.ok(stage.active, 'should remain while in sight')
  p.a = Math.PI
  step()
  assert.ok(!stage.active)
  p.a = 0
  step(3900)
  assert.ok(!stage.active, 'should not pop in')
  p.a = Math.PI
  step(55)
  assert.ok(stage.active)
  go()
  step(80)
  assert.ok(game.eventUse())
  console.log('Inicio, duración, espera fuera de cámara y visita J OK')
}
