import * as T from 'three'
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const src = (n) =>
  readFileSync('src/' + n + '.js', 'utf8')
    .replace(/^import [^]*?from ['"].+?['"]\s*$/gm, '')
    .replace(/^export /gm, '')
const engine = src('engine')
const helpers = src('utileria')
const code = `
const PI=Math.PI, TAU=2*PI, clamp=(x,l=0,r=1)=>Math.min(r,Math.max(l,x)), mix=(a,b,k)=>a+(b-a)*k
const scene=new T.Scene(),material=()=>new T.ShaderMaterial(), streetAudio=()=>({}),barrier=()=>{}
const canvasTex=(w,h,draw)=>{
  draw(new Proxy({}, {get:(obj,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}}))
  return new T.Texture()
}
${engine.slice(engine.indexOf('const rgb = new Map()'), engine.indexOf('const batches = new Map()'))}
${helpers.slice(helpers.indexOf('function group('), helpers.indexOf('function shadow('))}
${src('personas')}
${src('subteArte')}
${src('subte')}
return {subte,scene}
`
const { subte, scene } = Function('T', code)(T)
const p = {},
  notices = [],
  voices = [],
  wallet = {
    balance: 30000,
    spend(amount) {
      if (this.balance < amount) return false
      this.balance -= amount
      return true
    },
  }
const orders = []
const B = subte({
  p,
  state: { voice: (k) => voices.push(k) },
  toast: (t) => notices.push(t),
  wallet,
  buy(kind, price, vendor) {
    if (wallet.spend(price)) orders.push({ kind, vendor })
  },
})
let dt = 0.05
function wait(test, timeout = 30, f = 0, r = 0) {
  for (let t = 0; t < timeout; t += dt) {
    if (test(B.status)) return
    B.move(dt, f, r, false)
    B.tick(dt)
    assert([p.x, p.y, p.z, p.a, p.pitch].every(Number.isFinite))
    assert(!B.prompt().includes('undefined'))
  }
  throw Error('Timeout ' + test.toString() + ' ' + JSON.stringify(B.status) + ' ' + B.prompt())
}
function walkIn(at, right = false) {
  Object.assign(p, B.destinations[at])
  assert.match(B.prompt(), /Subte B/)
  B.use()
  wait((s) => s.phase === 'gate')
  if (right) wait(() => p.x < 2199, 1, 0, 1)
}
function trip(start, dest, right = false) {
  walkIn(start, right)
  const before = wallet.balance
  B.use()
  assert.equal(wallet.balance, before - 900)
  wait((s) => s.doors > 0.87)
  assert.match(B.prompt(), /Subir/)
  B.use()
  wait((s) => s.moving)
  assert.equal(B.status.target, dest)
  B.use()
  wait((s) => s.phase === 'platform')
  assert.equal(B.status.station, dest)
  assert.match(B.prompt(), /Salida/)
  B.use()
  wait((s) => !B.inside)
  assert(Math.abs(p.x - B.destinations[['pellegrini', 'uruguay', 'florida'].indexOf(dest)].x) < 1)
  console.log(B.destinations[start].name, '→', dest, 'OK')
}
for (const [idx, dest, right] of [
  [0, 'uruguay'],
  [1, 'pellegrini'],
  [0, 'florida', true],
  [2, 'pellegrini'],
]) {
  trip(idx, dest, right)
}
dt = 1 / 60
walkIn(1)
B.use()
wait((s) => s.doors > 0.89)
wait((s) => s.phase === 'train', 3, 1)
wait((s) => s.moving)
wait((s) => s.station === 'pellegrini')
wait((s) => s.moving)
wait((s) => s.station === 'florida' && s.phase === 'platform')
B.use()
wait((s) => !B.inside)
console.log('Paso por dos estaciones y salida automática OK')
walkIn(0)
B.use()
wait((s) => s.phase === 'platform')
const beforePurchase = wallet.balance
wait(() => B.prompt().includes('alfajor'), 2, 0, -1)
B.use()
assert.equal(orders.length, 1)
assert.equal(orders[0].kind, 'chocolate')
assert.equal(wallet.balance, beforePurchase - 500)
const seller = orders[0].vendor
assert(Math.hypot(seller.x - p.x, seller.z - p.z) < 1.62)
seller.handoff = 0.76
B.tick(dt)
assert(seller.right[2] > 0.4)
seller.handoff = 0
wait(() => !B.prompt().includes('alfajor'), 2, 0, 1)
wait((s) => !B.inside, 12, -1)
console.log('Vendedor del andén, encargo, gesto y salida a pie OK')
wallet.balance = 0
walkIn(0)
B.use()
assert.equal(B.status.phase, 'gate')
p.a = Math.PI
B.use()
wait(() => !B.inside)
console.log('Saldo insuficiente y salida OK')
let tris = 0,
  meshes = 0
scene.traverse((o) => {
  if (!o.isMesh) return
  const geo = o.geometry
  assert(geo.attributes.position.array.every(Number.isFinite))
  assert(geo.attributes.normal.array.every(Number.isFinite))
  assert(geo.attributes.uv.array.every(Number.isFinite))
  assert(geo.attributes.tint.array.every(Number.isFinite))
  tris += (geo.index.count / 3) * (o.isInstancedMesh ? o.count : 1)
  meshes++
})
console.log({ meshes, tris, voices })
