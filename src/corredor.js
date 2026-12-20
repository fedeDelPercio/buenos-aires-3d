import datos from './corredor.json' with {type:'json'}
import { corredor, hitosSur, terminalConstitucion } from './corredorPlano.js'
import { buildConstitucion } from './constitucionEstacion.js'
import { buildHitosSur } from './constitucionHitos.js'

const callesSur = datos.streets
const wallColors = [0xc6bcaf, 0xa99d92, 0xb6a897, 0xc2b4a5, 0x9f9c96]
const dark = 0x4d5557
const mix = (a,b,t) => a + (b-a)*t

function genericLots({ batch, poly, rect, barrier, map }) {
  for(let i=0;i<datos.lots.length;i++){
    const [p,h]=datos.lots[i], [cx,cz]=p[0]
    const stone=batch('solid',cx,cz)
    const upper=batch(i%6===1?'frentes':'facade',cx,cz)
    const street=batch(i%6<3?'vidrieras':'zocalo',cx,cz,165)
    map.buildings.push([p,h])
    poly(stone,p,h,wallColors[i%wallColors.length])
    for(let j=0;j<p.length;j++){
      const [x,z]=p[j], [X,Z]=p[(j+1)%p.length]
      const w=Math.hypot(X-x,Z-z)
      if(w<0.15)continue
      barrier(x,z,X,Z)
      const tone=0.77+(i%17)*0.0225
      stone.wall(X,Z,x,z,0,3.61,wallColors[(i+j)%wallColors.length])
      upper.wall(X,Z,x,z,3.65,h,[tone,tone*0.98,tone*0.96],(i+13*j)%4,rect(0,0,Math.max(0.5,w/10.3),Math.max(0.4,(h-3.65)/9.5)))
      if(w<3.3)continue
      const n=Math.ceil(w/7.1)
      const dx=(X-x)/w,dz=(Z-z)/w
      const retail=i%6<3, u=(i+j)%8
      for(let k=0;k<n;k++){
        const d=k*w/n,e=(k+1)*w/n
        const uv=retail?rect((u%2)*0.5+0.003,0.753-Math.floor(u/2)*0.25,0.494,0.244)
          :rect((u%4)*0.25+0.003,u>3?0.005:0.505,0.244,0.49)
        street.wall(x+dx*e+dz*0.025,z+dz*e-dx*0.025,x+dx*d+dz*0.025,z+dz*d-dx*0.025,0.07,3.61,0xe9e3d9,0,uv)
      }
      const r=Math.atan2(Z-z,X-x)
      stone.box((x+X)/2,3.68,(z+Z)/2,w,0.18,0.21,wallColors[i%wallColors.length],-r)
    }
  }
}
function viaducto(ctx) {
  const { batch, strip, barrier, lights }=ctx
  for(const p of datos.overpasses){
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1],[X,Z]=p[i], d=Math.hypot(X-x,Z-z)
      if(d<0.05)continue
      const g=batch('solid',x,z)
      const a=Math.atan2(X-x,Z-z)
      g.box((x+X)/2,8.93,(z+Z)/2,11.7,1.37,d+0.12,0xa6a6a0,a)
      strip(batch('road',x,z),x,z,X,Z,10.8,9.625,0x828281,8)
      for(const m of [-5.74,5.74])
        g.box((x+X)/2+Math.cos(a)*m,9.99,(z+Z)/2-Math.sin(a)*m,0.26,0.86,d+0.13,0xb6b4ad,a)
      if(d>12){
        const count=Math.max(1,Math.round(d/31))
        for(let k=0;k<count;k++){
          const t=(k+0.5)/count
          const u=mix(x,X,t),v=mix(z,Z,t)
          g.box(u,8.21,v,0.24,0.085,1.64,0xffe6b2,a,4)
          lights.push([u,8.14,v])
        }
      }
      if(d>31){
        const u=mix(x,X,0.54),v=mix(z,Z,0.54)
        g.box(u,4.24,v,1.35,8.48,1.35,0xa2a29c,a)
        barrier(u,v,u,v,0.95)
      }
    }
  }
}
function plazas({batch, poly, strip, tree, lamp, map, barrier, label}){
  // The north side of the Roca opens onto the paved transport square.
  const x=-101,z=2620
  const paving=[[-210,2558],[-176,2538],[-65,2551],[-22,2580],[-24,2654],[-56,2668],[-168,2664],[-211,2630]]
  poly(batch('stone',x,z),paving,0.021,[1.28,1.28,1.22],0,4)
  map.areas.push(['square',paving,'Plaza Constitución'])
  const g=batch('detail',x,z,220)
  for(const side of [-1,1]){
    const u=x+side*50
    for(const dz of [-51,-24,9]){
      tree(u+side*5,z+dz,9.5)
      lamp(u,z+dz-4)
      for(let k=-1;k<=1;k++) g.box(u+k*0.31,0.49,z+dz+2,0.28,0.084,2.9,0x8b755a)
      for(const e of [-1,1])g.box(u,0.25,z+dz+2+e*1.08,1.03,0.48,0.17,dark)
      barrier(u,z+dz+0.55,u,z+dz+3.45,0.5)
    }
  }
  for(const [n,u,v] of [['Línea C',-49,2595],['Metrobús',-158,2572]]){
    g.box(u,1.51,v,0.09,3.02,0.09,dark)
    label(n,u,2.82,v+0.09,2.65,0.48,0,'#123549')
    label(n,u,2.82,v-0.09,2.65,0.48,Math.PI,'#123549')
  }
  // Light canopies and waiting bays on the flanks leave the central arrival
  // axis from the square to the clock unobstructed.
  for(const [u,v,a] of [[-177,2587,0],[-151,2584,0],[-44,2619,Math.PI/2]]){
    g.box(u,2.98,v,13.2,0.13,2.72,0x597077,a)
    g.box(u,3.06,v,12.6,0.035,2.47,0x809b9e,a)
    for(const t of [-5.9,-2.1,2.1,5.9]){
      const X=u+Math.cos(a)*t-Math.sin(a)*0.96,Z=v-Math.sin(a)*t-Math.cos(a)*0.96
      g.box(X,1.51,Z,0.12,3.02,0.12,0x455359,a)
      barrier(X,Z,X,Z,0.13)
    }
  }
  for(const line of [[-101,2544,-101,2670],[-181,2615,-23,2615]])
    strip(batch('stone',x,z),...line,4.8,0.024,[1.612,1.54,1.42],4)
}
function furniture({tree,lamp,signal,closest,segments,crossing}) {
  const clear = (x,z) => !segments.some(s=>{
    if(s.ped||x<s.minX-s.w/2-1||x>s.maxX+s.w/2+1||z<s.minZ-s.w/2-1||z>s.maxZ+s.w/2+1)return false
    const len=Math.hypot(s.X-s.x,s.Z-s.z)
    const t=Math.min(len,Math.max(0,(x-s.x)*s.ax+(z-s.z)*s.az))
    return Math.hypot(x-s.x-t*s.ax,z-s.z-t*s.az)<s.w/2+0.55
  })
  const cross = new Set()
  for(const [x,z] of datos.furniture){
    if(x<-265||x>175||z>2660)continue
    const {road,d}=closest(x,z)
    if(!road||d>8||road.bus)continue
    const gx=Math.round(x/14),gz=Math.round(z/14),key=gx+512*gz
    if(cross.has(key))continue
    cross.add(key)
    const k=road.w*0.5+0.85
    const east=Math.abs(road.ax)>0.6
    for(const side of [1,-1]) {
      const X=x+road.az*k*side,Z=z-road.ax*k*side
      if(clear(X,Z)){
        signal(X,Z,Math.atan2(road.ax,road.az),east)
        crossing(x+road.ax*1.5,z+road.az*1.5,road.w-0.6,!east)
        break
      }
    }
  }
  const seen=new Set()
  for(const [name,path,type] of callesSur){
    if(!['trunk','primary','secondary','tertiary'].includes(type)||name==='Avenida 9 de Julio')continue
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j-1],[X,Z]=path[j],len=Math.hypot(X-x,Z-z)
      if(len<24)continue
      const dx=(X-x)/len,dz=(Z-z)/len
      for(let u=18;u<len-7;u+=42){
        const a=x+dx*u+dz*5.8,b=z+dz*u-dx*5.8
        if(b<546||Math.abs(a)>540||b>2545) continue
        const key=Math.round(a/18)+1024*Math.round(b/18)
        if(seen.has(key)||!clear(a,b))continue
        seen.add(key)
        lamp(a,b,Math.atan2(-dz,dx))
        if(clear(a+dx*7,b+dz*7))tree(a+dx*7,b+dz*7,7.5+(seen.size%5)*0.6)
      }
    }
  }
}
export function decorarCorredor(ctx) {
  genericLots(ctx)
  viaducto(ctx)
  plazas(ctx)
  furniture(ctx)
  buildHitosSur(ctx,hitosSur)
  buildConstitucion(ctx,terminalConstitucion)
  const [x,z]=terminalConstitucion
  ctx.map.areas.push(['station',[[x-69,z],[x+69,z],[x+65,z+203],[x-65,z+203]],'Estación Constitución'])
}
export function pisoCorredor({batch,strip}) {
  strip(batch('stone',0,2380),corredor.west,2367,corredor.east,2367,1211,0,[1.38,1.39,1.48],3.8)
}
