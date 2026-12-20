import { PI } from './engine.js'
import { board, room, surface } from './comercioArte.js'

const cream = 0xf2dfba
const burgundy = 0x752b2b
const wood = 0x744828
const steel = 0xb3afa2
const light = 0xffe1a5

export function lasPalmasInterior() {
  const venue = room()
  const { g, box, block, actor, sign, shell } = venue
  shell(10.6, 13.8, 4.05, 0xc4af8d, 0xa89783, 0x948069)
  for (const side of [-1,1]) {
    box(side*5.16,0.57,6.9,0.18,1.15,13.55,burgundy)
    box(side*5.08,1.21,6.9,0.12,0.085,13.42,wood,3)
    // A row of tablecloths and high-backed café chairs leaves the aisle free.
    for (const [i,z] of [2.65,5.15,7.59].entries()) {
      const x=side*3.65
      box(x,0.78,z,1.62,0.11,0.96,wood,3)
      box(x,0.843,z,1.68,0.052,1.02,i%2 ? 0xd1b393 : 0xede0c0)
      for(const u of [-0.65,0.65]) for(const v of [-0.32,0.32])
        box(x+u,0.38,z+v,0.092,0.76,0.088,wood,3)
      block(x,z,1.92,2.14)
      for(const a of [-1,1]){
        const e=z+a*0.87
        box(x,0.49,e,0.59,0.084,0.59,wood,3)
        box(x,0.855,e+a*0.24,0.58,0.73,0.073,burgundy)
        for (const u of [-0.25,0.25]) for (const v of [-0.22,0.22])
          box(x+u,0.24,e+v,0.035,0.46,0.039,wood)
        g.cyl(x,0.876,z+a*0.26,0.162,0.018,cream,18)
        g.cyl(x+0.29,0.876,z+a*0.29,0.052,0.114,0xa4c0b7,12)
      }
      if(i!==1 || side>0)actor(side<0?4+2*i:7+i,x,z+0.84,PI,0.12,1)
      g.cyl(x,3.11,z,0.021,0.9,0x514238)
      g.cyl(x,2.99,z,0.36,0.21,cream,18,0,0.18)
      g.cyl(x,2.97,z,0.29,0.042,light,18,1)
    }
  }
  const menu = surface(832,340,({rect,text})=>{
    rect(0,0,832,340,'#391e1a')
    rect(12,12,808,316,'#482522')
    text('LAS PALMAS',416,75,69,'#fae5b6',800,'Georgia')
    text('P I Z Z E R Í A   ·   C A F E T E R Í A',416,144,29,'#efaf95')
    rect(70,185,692,2,'#b77352')
    text('PIZZA AL MOLDE',416,230,42,'#ffe7be',700)
    text('MUZZARELLA   ·   FUGAZZETA   ·   NAPOLITANA',416,288,25,'#fcd2a3')
  })
  box(0,0.58,9.36,5.02,1.16,1.08,burgundy)
  box(0,1.14,9.36,5.16,0.135,1.21,cream,2)
  box(0,0.93,8.813,4.95,0.078,0.031,steel,4)
  for(let i=-9;i<=9;i++)box(i*0.25,0.54,8.818,0.036,0.84,0.02,0x9b5050)
  block(0,10.33,5.37,3.04)
  sign(menu,0,2.9,13.63,5.65,2.01)
  const pizzaTop=surface(256,256,({c,circle})=>{
    circle(128,128,118,'#a85b2c')
    circle(128,128,103,'#c36432')
    circle(128,128,99,'#f0c97b')
    let seed=425
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    for(let i=0;i<330;i++){
      const a=rand()*Math.PI*2,d=98*Math.sqrt(rand())
      const palette=['#c97730','#b8673c','#d99d43','#f8da88','#fff0ad']
      c.globalAlpha=0.32
      circle(128+Math.cos(a)*d,128+Math.sin(a)*d,1+rand()*5,palette[i%palette.length])
    }
    c.globalAlpha=1
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      circle(128+Math.cos(a)*55,128+Math.sin(a)*55,6.4,i%3===0?'#737746':'#484a26')
    }
  })
  for(const x of [-1.55,1.55]) {
    box(x,1.25,9.31,0.59,0.19,0.54,0x28201e)
    box(x,1.44,9.44,0.36,0.21,0.23,0x28201e)
    g.cyl(x+0.81,1.213,9.56,0.377,0.018,steel,32)
    g.cyl(x+0.81,1.231,9.56,0.309,0.034,0x9d562d,32)
    const topping=sign(pizzaTop,x+0.81,1.267,9.56,0.682,0.682,0)
    topping.rotation.x=-PI/2
    topping.material.transparent=true
    topping.material.alphaTest=0.075
  }
  for(const side of [-1,1]){
    sign(board(side<0?'PIZZA A LA PIEDRA':'PEDIDOS EN CAJA','#d7b282','#4c2928',58),
      side*3.74,2.79,13.68,2.4,0.45)
    box(side*4.25,1.39,0.22,1.7,1.98,0.06,0x587479)
    for(const y of [0.39,1.36,2.41])box(side*4.25,y,0.275,1.75,0.064,0.06,wood)
  }
  const vendor=actor(0,0.03,10.02)
  venue.vendors=[vendor]
  venue.width=4.95
  venue.end=13.43
  return venue.finish()
}
