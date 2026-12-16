import assert from 'node:assert/strict'
import { updatePose } from '../src/movimientoRemoto.js'

function sample(t, speed=14) {
  return {drive:true, car:{netId:125,id:1}, stamp:t, a:0, x:0,y:1.71,z:speed*t*0.001,speed}
}
// Simulate 87 ms sends with varying arrival times and duplicate replies.
function run(fps, move) {
  const dt=1/fps
  const v=sample(0)
  let target=sample(0), n=1, variance=0, delay=0
  const jitter=[7,3,32,8,2,48,1,3,25,5,0,2]
  for(let i=0;i<fps*12;i++) {
    const ms=i*dt*1000
    while(ms>=87*n+jitter[n%jitter.length]) target=sample(87*n++)
    const before=v.z
    move(v,{...target},dt)
    if(i>=fps) {
      variance+=((v.z-before)/dt-14)**2
      delay+=ms-1000*v.z/14
    }
  }
  return {rms:Math.sqrt(variance/(11*fps)),lag:delay/(11*fps)}
}
for (const fps of [30,60,120]) {
  const old=run(fps,(v,q,dt)=>v.z+=(q.z-v.z)*(1-Math.exp(-dt*19)))
  const current=run(fps, updatePose)
  console.log({fps,old,current})
  assert(current.rms < old.rms*0.45)
  assert(current.lag<110)
}
const q=sample(1000)
const v={...q}
for(let i=0;i<120;i++)updatePose(v,q,1/60)
assert(v.z<=q.z+2.65)
const stop={...q,stamp:1100,speed:0}
for(let i=0;i<60;i++)updatePose(v,stop,1/60)
assert(Math.abs(v.z-q.z)<.01)
updatePose(v,{...q,x:1000,z:-800,stamp:1200,a:3.12},1/60)
assert.equal(v.x,1000)
assert.equal(v.z,-800)
updatePose(v,{...q,x:1000,z:-800,stamp:1300,a:-3.12},1/60)
assert(Math.abs(Math.sin(v.a))<.03 && Math.cos(v.a)<-.99)
updatePose(v,{...q,drive:false,car:null,stamp:1400,a:0},1/60)
assert.equal(v.x,0)
assert(Math.abs(v.a)<.0001)
console.log('OK pérdida de datos, frenado, traslado, giro por ±PI y fin del viaje')
