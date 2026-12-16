// Local deterministic taxi test with the game's mobility, real street graph,
// scene objects, door sequence and balance. The DOM and audio nodes are inert.
import fs from 'node:fs'
import vm from 'node:vm'
import { strict as assert } from 'node:assert'
import * as T from 'three'

const map=JSON.parse(fs.readFileSync('public/mapa.json','utf8'))
const code=name=>fs.readFileSync('src/'+name+'.js','utf8').replace(/^import .+$/gm,'').replace(/^export /gm,'')
const scene=new T.Scene(),camera=new T.PerspectiveCamera()
const noop=()=>{}
const element=()=>({append:noop,dataset:{},style:{},querySelectorAll:()=>Array.from({length:6},element)})
const root=element()
const context={T,camera,scene,document:{createElement:element,querySelector:()=>root},map,
  canvasTex:(w,h,draw)=>{draw(new Proxy({},{get:()=>noop}));return new T.Texture()},
  ding:noop,thump:noop,collide:(x,z)=>[x,z]}
const app=vm.runInNewContext([
  code('dimensiones'),
  'const width=halfWidth,PI=Math.PI,TAU=2*Math.PI,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,k)=>a+(b-a)*k',
  'const mount'+code('autos').split('const mount')[1].split('// Sweep')[0],
  code('mobility'),code('taxiRutas'),code('taxi'),
  '({taxi,advanceCar,waitCar,board,walkers,nearest,exchange,streetNetwork,chooseStop,stops,pathLength,vehicles})'
].join('\n'),context)
const {waitCar,taxi,advanceCar,nearest,board,exchange,walkers,vehicles,streetNetwork,chooseStop,pathLength,stops}=app
const car=waitCar(-393,1.48,Math.PI/2,12)
waitCar(-248,1.72,Math.PI/2,4)
let count=0,balance=0
const state={time:0,hour:14}
const p={speed:0,drive:false,ride:false,spin:0,impact:0}
const cab=taxi({p,state,toast:noop,wallet:{earn(pesos){count++;balance+=pesos}}})
Object.assign(p,cab.prepare())
assert.equal(nearest(p),car)
assert(board(p,car))
for(let i=0;i<500&&p.change;i++)exchange(p,.02)
assert.equal(p.model,3)
assert(cab.prompt().includes('taxista'))
assert(cab.use())
assert(cab.locked)
assert(!cab.use())
const step=()=>{state.time+=.02;cab.tick(.02)}
function until(phase){
 for(let i=0;i<750&&cab.status.phase!==phase;i++)step()
 assert.equal(cab.status.phase,phase)
}
until('ride')
assert.equal(p.taxiRider.seat,1)
assert.equal(cab.target.x,-342)
assert.equal(cab.status.fare,1700)
assert.equal(cab.target.meters,51)
function drive(){
 const end=cab.target.x
 let frames=0
 while(cab.status.phase==='ride'&&frames++<640){
   const remaining=end-p.x
   const v=Math.max(0,Math.min(10,p.speed+(remaining<4?-19:6.9)*.02))
   advanceCar(p,v,Math.PI/2,.02)
   step()
 }
 assert.equal(cab.status.phase,'exit')
 until('receipt')
 assert.equal(p.taxiRider,null)
 assert.equal(car.door,0)
}
drive()
assert(balance>1700&&cab.status.tip>0)
assert.equal(count,1)
assert.equal(cab.status.complete,1)
console.log('Pickup and first drop-off',cab.status)
state.hour=23
cab.use()
until('ride')
assert.equal(cab.target.name,'Multiteatro')
assert.equal(cab.status.fare,2040)
p.impact=1;step();p.impact=0
assert(cab.status.service<80)
drive()
assert.equal(count,2)
assert.equal(balance,cab.status.revenue)
assert.equal(cab.status.complete,2)
console.log('Next fare with collision at night',cab.status)
cab.use()
until('ride')
assert(cab.use());assert(cab.use());until('idle')
assert.equal(count,2)
assert.equal(p.taxiRider,null)
assert.equal(car.door,0)
assert.equal(p.taxiMeter,null)
assert(!cab.active)
for(const id of [12,13,14]){
  Object.assign(car,{id,x:231,z:159})
  Object.assign(p,{id,x:231,z:159})
  const n=walkers.length
  cab.use();step()
  assert.equal(cab.status.phase,'pickup')
  assert.equal(walkers.length,n+1)
  cab.leave()
  assert.equal(walkers.length,n)
  assert.equal(p.taxiRider,null)
}
const route=streetNetwork(map.streets)
let total=0
for(const s of stops){
 for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
   const pos={...s,a},next=chooseStop(pos,route,36,s,118),path=route(pos,next)
   assert(pathLength(path)>36)
   assert(Number.isFinite(pathLength(path)))
   assert.equal(path.at(-1)[0],next.x)
   total++
 }
}
console.log('Cancellation without charge, three taxi variants and',total,'route choices OK')
