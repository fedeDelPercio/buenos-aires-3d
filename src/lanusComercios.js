import { batch, poly, rect, PI } from './engine.js'
import { baseLanus as B } from './lanusPlano.js'

// Front anchors in the station survey. The yaw points from the door to the avenue.
// Dimensions are simplified to make every storefront fit between the mapped sidewalks.
const sites = [
  { id: 'las-palmas', name: 'Pizzería Las Palmas', detail: 'Av. Hipólito Yrigoyen 4498', front: [-89.4, -88], r: -PI/2, w: 16.8, d: 19, h: 8.5 },
  { id: 'mcd-lanus-oeste', name: 'McDonald’s · Lanús Oeste', detail: 'Av. Hipólito Yrigoyen 4475', front: [-122, -103.5], r: PI/2, existing: true },
  { id: 'mcd-lanus-este', name: 'McDonald’s · Lanús Este', detail: 'Av. 9 de Julio 1196', front: [110, 110.6], r: -0.719, w: 15.8, d: 21.5, h: 8.4 },
  { id: 'burger-king-lanus', name: 'Burger King · Lanús Este', detail: 'Av. 9 de Julio 1415', front: [279, 277.6], r: 2.421, w: 13.8, d: 18, h: 7 },
  { id: 'baum-lanus', name: 'Baum', detail: 'Del Valle Iberlucea 2714', front: [-233, -531], r: -1.53, w: 17.6, d: 18, h: 7.5 },
  { id: 'patagonia-lanus', name: 'Refugio Patagonia', detail: 'Del Valle Iberlucea 2617', front: [-254.5, -637.4], r: 1.61, w: 14.4, d: 19, h: 7.7 },
  { id: 'big-pons', name: 'Big Pons', detail: 'José María Moreno 101', front: [-260.8, -676.4], r: 0.035, w: 12.7, d: 18, h: 8.4 },
  { id: 'omi-lanus', name: 'OMI', detail: 'José María Moreno 142', front: [-298, -658], r: -3.107, w: 12.1, d: 20.5, h: 7.7 },
  { id: 'panera-rosa', name: 'La Panera Rosa', detail: 'Del Valle Iberlucea 2524', front: [-242.3, -742.5], r: -1.53, w: 16.2, d: 23, h: 7.4 },
  { id: 'vea-lanus', name: 'Vea', detail: 'Av. Hipólito Yrigoyen 4174', front: [-101.2, -459], r: -1.536, w: 25.4, d: 36.5, h: 6.6 },
  { id: 'municipalidad-lanus', name: 'Municipalidad de Lanús', detail: 'Av. Hipólito Yrigoyen 3863', front: [-212, -870], r: 1.607, w: 56.8, d: 35, h: 18.4, court: 49, arrival: 28 },
  { id: 'el-patio-lanusita', name: 'El Patio Lanusita', detail: 'Del Valle Iberlucea 2746', front: [-231.6, -495], r: -1.53, w: 18, d: 23.7, h: 5.4 },
  { id: 'dolce-vita-lanus', name: 'Dolce Vita', detail: 'Del Valle Iberlucea 2824', front: [-229.6, -412], r: -1.53, w: 15.6, d: 21, h: 7.9 },
]

const point = ({front:[x,z],r},u,v) => [x+Math.cos(r)*u+Math.sin(r)*v,z-Math.sin(r)*u+Math.cos(r)*v]
export const comerciosLanus = sites.map(s => {
  const [x,z] = point(s,0,s.arrival ?? 2.65)
  const [doorX,doorZ] = s.front
  return {
    id:s.id,name:s.name,detail:s.detail,x,z:z+B,a:s.r+PI,pitch:0.12,r:s.r,
    door:[doorX,doorZ+B],
  }
})

const replacements=sites.filter(s=>!s.existing)
const world = (s,u,v) => {
  const [x,z]=point(s,u,v)
  return [x,z+B]
}
const rectangle = (s,half,behind,ahead) => [
  point(s,-half,-behind),point(s,half,-behind),point(s,half,ahead),point(s,-half,ahead)
]
const boxBounds = p => ({
  x:Math.min(...p.map(q=>q[0])),X:Math.max(...p.map(q=>q[0])),
  z:Math.min(...p.map(q=>q[1])),Z:Math.max(...p.map(q=>q[1])),
})
const cuts=replacements.map(s=>{
  const w=s.w/2+0.12, z=-s.d-0.21, Z=s.court??2.8
  const bounds=boxBounds(rectangle(s,w,-z,Z))
  const [x,y]=s.front, c=Math.cos(s.r), t=Math.sin(s.r)
  return {bounds,s,planes:[
    ([u,v])=>w+(u-x)*c-(v-y)*t,
    ([u,v])=>w-(u-x)*c+(v-y)*t,
    ([u,v])=>-z+(u-x)*t+(v-y)*c,
    ([u,v])=>Z-(u-x)*t-(v-y)*c,
  ]}
})
function halfPlane(p,f,sign) {
  const out=[]
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length], da=sign*f(a),db=sign*f(b)
    if(da>=0)out.push(a)
    if((da<0&&db>0)||(da>0&&db<0)){
      const t=da/(da-db)
      out.push(a.map((v,k)=>Math.round((v+(b[k]-v)*t)*1000)/1000))
    }
  }
  return out
}
function area(p) {
  return Math.abs(p.reduce((sum,[x,z],i)=>{
    const [X,Z]=p[(i+1)%p.length]
    return sum+x*Z-X*z
  },0))/2
}

// Keep neighboring parcels intact when the survey's generic subdivisions
// overlap the exact front of a landmark. Subtract just the building and apron.
export function recortarComerciosLanus(p) {
  const a=boxBounds(p)
  let parts=[p]
  for(const {bounds:b,planes} of cuts){
    if(a.X<=b.x||a.x>=b.X||a.Z<=b.z||a.z>=b.Z)continue
    parts=parts.flatMap(poly=>{
      const fragments=[]
      let inside=poly
      for(const f of planes){
        const outside=halfPlane(inside,f,-1)
        if(outside.length>2&&area(outside)>1.05)fragments.push(outside)
        inside=halfPlane(inside,f,1)
        if(inside.length<3)break
      }
      return fragments
    })
  }
  return parts
}

const charcoal=0x262626, glass=0x657684, amber=0xffd49b, wood=0x7e5031, steel=0x384045
const cream=0xe1d7c4
const styles={
  'las-palmas':{color:0xe1ded2,frame:0x5c2926,band:0xb32926,bg:'#ab2422',fg:'#fff2dc',headline:'LAS PALMAS',sub:'PIZZERÍA  •  CAFETERÍA',lower:4.3},
  'mcd-lanus-este':{color:0xc4b8a5,frame:0x241f1e,band:0x242320,bg:'#242320',fg:'#f6eee3',headline:'McDonald’s',sub:'McCafé',lower:4.25},
  'burger-king-lanus':{color:0xb5a592,frame:0x392b27,band:0x47342a,bg:'#47342a',fg:'#fff1d7',headline:'BURGER KING',sub:'PARRILLA  •  HAMBURGUESAS',lower:4.85},
  'baum-lanus':{color:0x484641,frame:0x262525,band:0x222321,bg:'#222321',fg:'#f7e4be',headline:'BAUM',sub:'CERVECERÍA ARTESANAL',lower:3.9},
  'patagonia-lanus':{color:0x7c5e40,frame:0x463721,band:0x4f3925,bg:'#4f3925',fg:'#efc56e',headline:'PATAGONIA',sub:'R E F U G I O',lower:3.95},
  'big-pons':{color:0x7e6960,frame:0x201f20,band:0x282623,bg:'#282623',fg:'#ffce32',headline:'BIG PONS',sub:'SMASH BURGERS',lower:4.35},
  'omi-lanus':{color:0xb49976,frame:0x292627,band:0x342e35,bg:'#342e35',fg:'#ffd4e9',headline:'O M I',sub:'RESTO BAR  &  MUSIC',lower:4.05},
  'panera-rosa':{color:0xe5ccc1,frame:0xae5376,band:0xd181a1,bg:'#d181a1',fg:'#fff0e9',headline:'La Panera Rosa',sub:'CAFÉ  •  DELI  •  PASTELERÍA',lower:3.85},
  'vea-lanus':{color:0xe2dcce,frame:0x886838,band:0xfaad1c,bg:'#faad1c',fg:'#a72826',headline:'Vea',sub:'SUPERMERCADO',lower:4.55},
  'el-patio-lanusita':{color:0xa48b72,frame:0x343831,band:0x344639,bg:'#344639',fg:'#fff0bd',headline:'EL PATIO',sub:'L A N U S I T A',lower:3.65},
  'dolce-vita-lanus':{color:0xe3d9bf,frame:0x434239,band:0x55473c,bg:'#55473c',fg:'#f3e7d6',headline:'Dolce Vita',sub:'CAFÉ  •  COCINA',lower:3.95},
}
function rig(s,label) {
  const [x,z]=world(s,0,0)
  const body=batch('solid',x,z,540)
  const detail=batch('detail',x,z,155)
  const glazing=batch('windows',x,z,180)
  const p=(u,y,v)=>{const [X,Z]=world(s,u,v);return [X,y,Z]}
  const box=(u,y,v,w,h,d,c,fx=0)=>body.box(...p(u,y,v),w,h,d,c,s.r,fx)
  const deco=(u,y,v,w,h,d,c,fx=0)=>detail.box(...p(u,y,v),w,h,d,c,s.r,fx)
  const glassPanel=(u,y,v,w,h,c=glass)=>glazing.panel(...p(u,y,v),w,h,s.r,c,3)
  const display=(u,y,v,w,h,tint,uv)=>batch('vidrieras',x,z,176).panel(...p(u,y,v),w,h,s.r,tint,0,uv)
  const cylinder=(u,y,v,r,h,c,n=10,fx=0,top=r)=>detail.cyl(...p(u,y,v),r,h,c,n,fx,top)
  const sign=(text,u,y,v,w,h,bg,fg,fx=1,font='bold')=>label(text,...p(u,y,v),w,h,s.r,bg,fg,fx,font)
  function line(a,b,color,width=0.055,fx=0){
    const d=Math.hypot(b[0]-a[0],b[1]-a[1])
    const nx=(b[1]-a[1])/d*width,nY=(a[0]-b[0])/d*width
    detail.face([p(a[0]-nx,a[1]-nY,a[2]),p(b[0]-nx,b[1]-nY,b[2]),p(b[0]+nx,b[1]+nY,b[2]),p(a[0]+nx,a[1]+nY,a[2])],color,fx)
  }
  function awning(w,height,reach,c,second=c) {
    const segments=Math.max(5,Math.round(w/0.75))
    for(let n=0;n<segments;n++){
      const a=(n/segments-0.5)*w,b=((n+1)/segments-0.5)*w,h=height-0.6
      body.face([p(b,height,0.025),p(a,height,0.025),p(a,h,reach),p(b,h,reach)],n%2?c:second)
      box((a+b)/2,h-0.13,reach,(b-a)+0.004,0.26,0.055,n%2?c:second)
    }
    for(const half of [-1,1])deco(half*(w/2-0.08),height-0.32,reach/2,0.055,0.06,reach,steel)
  }
  return {body,detail,p,box,deco,glassPanel,display,cylinder,sign,line,awning}
}
function arches(g,u,y,v,scale) {
  for(const side of [-1,1]) {
    const arc=t=>{
      const a=t*PI
      return [u+scale*(side*0.73+0.72*Math.cos(a)),y+scale*(0.84+1.19*Math.sin(a)),v]
    }
    for(let i=0;i<22;i++)g.line(arc(i/22),arc((i+1)/22),0xffc429,0.112*scale,4)
    g.line(arc(0),[arc(0)[0],y,v],0xffc429,0.112*scale,4)
    g.line(arc(1),[arc(1)[0],y,v],0xffc429,0.112*scale,4)
  }
}
function patio(site,g,style) {
  const count=site.id==='panera-rosa'?2:3
  for(let i=0;i<count;i++){
    const u=-site.w/2+1.55+i*2.25
    if(Math.abs(u)<1.8)continue
    const v=1.01,y=0.75
    g.cylinder(u,0.07,v,0.095,0.67,steel)
    g.cylinder(u,y,v,0.42,0.055,style.frame,18)
    for(const j of [-0.53,0.53]){
      g.deco(u+j,0.43,v,0.38,0.055,0.42,style.band)
      g.deco(u+j*1.36,0.63,v,0.06,0.48,0.43,style.band)
      for(const k of [-1,1])g.deco(u+j,0.22,v+k*0.17,0.34,0.43,0.033,steel)
    }
  }
}
function tienda(s,g) {
  const t=styles[s.id], lower=t.lower
  const storefront=lower-0.73
  g.box(0,s.h/2-0.005,-s.d*0.5-0.54,s.w,s.h-0.01,s.d-1.08,t.color)
  g.box(0,0.05,-0.34,s.w,0.1,0.83,0x94918d)
  g.box(0,s.h-0.095,-s.d/2,s.w+0.16,0.18,s.d+0.19,t.frame)
  g.box(0,storefront+0.31,0.045,s.w,0.82,0.22,t.band)
  g.box(0,storefront-0.10,0.032,s.w,0.08,0.29,t.frame)
  g.sign(t.headline,0,storefront+0.37,0.162,Math.min(s.w*0.85,11.3),0.565,t.bg,t.fg)
  g.sign(t.sub,0,storefront+0.81,0.13,Math.min(s.w*0.62,6.8),0.215,t.bg,t.fg,0)
  for(const side of [-1,1]) {
    g.box(side*(s.w/2-0.14),storefront/2,-0.26,0.28,storefront,0.62,t.frame)
    g.box(side*(s.w/2-0.035),s.h*0.6,-s.d/2,0.071,0.075,s.d-0.16,0x9c9690)
  }
  const bay=Math.max(7,Math.round(s.w/1.85)) | 1
  const step=(s.w-0.56)/bay
  const paneTile=s.id==='las-palmas'?0:s.id==='vea-lanus'?1:s.id==='el-patio-lanusita'?4:5
  const tint = s.id==='vea-lanus'?0xe6e7e3:s.id==='omi-lanus'?0xbba387:0xe8dbc4
  for(let i=0;i<bay;i++){
    const u=(i+0.5-bay/2)*step
    const door=i===Math.floor(bay/2)
    g.box(u,1.57,-0.44,step-0.07,3.02,0.08,t.frame)
    const part=(i+0.32)/bay
    const U=0.007+paneTile%2*0.5+part*0.45,V=0.751-Math.floor(paneTile/2)*0.25
    if(s.id!=='omi-lanus'||door)
      g.display(u,1.54,0.01,step-0.075,door?3.03:2.55,tint,rect(U,V+0.011,0.424/bay,0.219))
    else g.glassPanel(u,1.54,0.01,step-0.075,2.55,i%2?0x454e60:0x5b5960)
    if(!door){
      g.deco(u,0.33,0.025,step-0.037,0.45,0.112,t.color)
      g.deco(u,0.89,-0.31,step*0.48,0.12,0.42,wood)
      for(let j=-2;j<=2;j++)
        g.deco(u+j*0.15,2.63,-0.28,0.049,0.052,0.077,amber,4)
    }else {
      g.deco(u,1.18,0.053,0.04,0.59,0.054,0xb9b8a9)
      g.deco(u-0.2,1.18,0.077,0.033,0.44,0.079,0xbfb7a8)
      g.deco(u+0.2,1.18,0.077,0.033,0.44,0.079,0xbfb7a8)
    }
    g.deco(u-step/2,storefront/2,0.042,0.055,storefront,0.10,t.frame)
    g.deco(u,3.05,0.047,step,0.068,0.096,t.frame)
  }
  // Upper floor glass/separations make the modern storefronts read at a distance.
  const brick=[ 'las-palmas','big-pons','omi-lanus','dolce-vita-lanus' ].includes(s.id)
  if(s.h>6&&s.id!=='vea-lanus'&&s.id!=='patagonia-lanus'){
    const cols=Math.floor(s.w/(brick?3.15:2.55)), W=s.w/cols, H=Math.min(2.4,s.h-lower-0.89)
    for(let i=0;i<cols;i++){
      const u=(i+0.5-cols/2)*W
      const span=W*(brick?0.61:0.81)
      g.box(u,lower+H/2+0.43,0.016,span,H,0.12,t.frame)
      g.glassPanel(u,lower+H/2+0.43,0.093,span-0.12,H-0.13)
      g.deco(u,lower+H/2+0.43,0.128,0.043,H-0.07,0.044,t.frame)
      g.deco(u,lower+0.37,0.11,span+0.20,0.09,0.18,cream)
      if(brick)g.deco(u,lower+H+0.46,0.116,span+0.16,0.12,0.18,cream)
    }
  }
  switch(s.id){
    case 'las-palmas':
      g.awning(s.w+0.14,3.07,1.72,0xb42a28,0xc53330)
      g.sign('LAS PALMAS   PIZZERÍA - CAFETERÍA',0,2.39,1.795,s.w*0.88,0.24,'#b82f2b','#fff1e2')
      g.box(0,s.h+0.28,-1.4,s.w,0.56,0.22,0x8b3432)
      g.box(0,s.h+0.63,-1.4,s.w,0.07,0.081,0xb6a089)
      for(let u=-s.w/2+0.2;u<s.w/2;u+=0.52)g.deco(u,s.h+0.43,-1.4,0.031,0.39,0.059,0xc0ac98)
      for(const side of [-1,1]){
        const u=side*(s.w/2-1.0)
        g.cylinder(u,4.72,0.30,0.23,0.30,0xa56e4a)
        g.cylinder(u,5.00,0.32,0.099,0.63,0x44653e,10,0,0.33)
      }
      break
    case 'mcd-lanus-este':
      g.box(0,7.56,0.082,s.w,1.53,0.25,0x533b36)
      for(let u=-s.w/2+0.25;u<s.w/2;u+=0.37)g.deco(u,7.57,0.222,0.09,1.41,0.15,0x654941)
      g.box(-s.w*0.35,6.62,0.13,4.36,4.34,0.64,0x8f2928)
      arches(g,-s.w*0.35,5.56,0.46,0.91)
      g.sign('McCafé',s.w*0.31,2.55,0.127,3.34,0.52,'#342e25','#eee6d9')
      break
    case 'burger-king-lanus':
      g.cylinder(-s.w*0.37,3.94,0.12,0.1,2.39,t.frame)
      g.box(-s.w*0.37,6.33,0.18,2.54,2.32,0.22,0xde9d53)
      g.sign('BURGER',-s.w*0.37,6.58,0.31,2.01,0.39,'#e9bf84','#a73826')
      g.sign('KING',-s.w*0.37,6.01,0.31,1.75,0.44,'#e9bf84','#a73826')
      g.awning(s.w-1.3,3.34,0.94,0x3a2c27)
      break
    case 'baum-lanus':
    case 'patagonia-lanus':
    case 'el-patio-lanusita':
      g.awning(s.w-0.1,3.35,1.69,t.frame)
      for(let u=-s.w/2+0.4;u<s.w/2;u+=0.66){
        g.deco(u,2.73,1.684,0.025,0.10,0.038,steel)
        g.cylinder(u,2.60,1.686,0.041,0.075,amber,8,4)
      }
      patio(s,g,t)
      if(s.id==='baum-lanus'){
        g.box(0,s.h+0.23,-0.69,s.w,0.46,0.15,0x2e2f2b)
        g.sign('BAUM',0,5.84,0.17,3.12,0.80,'#2e2f2b','#f7e4be')
      }
      if(s.id==='patagonia-lanus'){
        for(let u=-s.w/2+0.065;u<s.w/2;u+=0.37)
          g.deco(u,5.83,0.067,0.235,3.66,0.153,Math.floor(u*4)%3===0?0x755336:0x9a754e)
        const q=[[-4.8,5.59],[-3,6.24],[-2,6.09],[-0.56,7.16],[0.37,6.59],[1.6,7.18],[2.55,6.42],[3.10,6.52],[4.9,5.59]]
        for(let i=1;i<q.length;i++)g.line([...q[i-1],0.16],[...q[i],0.16],0xe5ba77,0.037,4)
      }
      if(s.id==='el-patio-lanusita')
        for(const side of [-1,1]){
          g.box(side*(s.w/2-0.65),0.42,0.9,1.16,0.72,1.29,wood)
          for(let i=0;i<5;i++)g.cylinder(side*(s.w/2-0.70),0.74,0.5+i*0.22,0.27,0.56+i*0.06,0x526e3a,9,0,0.14)
        }
      break
    case 'panera-rosa':
      g.awning(s.w-0.18,3.19,1.55,0xd287a8,0xe8b1c4)
      patio(s,g,t)
      for(const side of [-1,1]){
        g.cylinder(side*(s.w/2-1),0.035,0.81,0.26,0.39,0xbc758f)
        g.cylinder(side*(s.w/2-1),0.43,0.81,0.33,0.45,0x67915e,10,0,0.17)
      }
      break
    case 'big-pons':
      g.awning(s.w-0.34,3.11,1.15,0x252628)
      g.box(0,7.14,0.172,s.w*0.905,0.67,0.09,0x302b25)
      g.sign('BIG PONS',0,7.14,0.221,5.78,0.56,'#302b25','#ffce32')
      patio(s,g,t)
      break
    case 'omi-lanus': {
      function arch(q){
        return [Math.cos(q)*2.32,1.91+Math.sin(q)*1.54,0.201]
      }
      for(let i=0;i<28;i++)g.line(arch(i*PI/28),arch((i+1)*PI/28),0xfac27c,0.052,4)
      for(const side of [-1,1])g.line([side*2.32,1.91,0.204],[side*2.32,0.08,0.204],0xfac27c,0.052,4)
      break
    }
    case 'vea-lanus':
      g.box(0,5.65,0.08,s.w,0.61,0.23,0xbd3326)
      g.sign('Vea',-s.w*0.24,5.07,0.15,5.35,1.04,'#ffb629','#a52d23')
      g.box(0,2.89,0.21,8.8,0.22,0.54,0xffaa19)
      break
  }
}
function municipio(s,g) {
  const height=s.h,w=s.w,d=s.d
  g.box(0,height*0.5,-d/2-0.18,w,height,d-0.36,0xc8c5bd)
  g.box(0,height-0.40,-d/2,w+0.2,0.72,d+0.14,0xe0dfd6)
  g.box(0,5.8,0.035,w*0.72,11.6,0.27,0x777f80)
  for(let level=0;level<4;level++){
    const y=3.01+level*3.22
    for(let i=-9;i<=9;i++){
      const u=i*2.62
      g.box(u,y,0.20,2.37,2.72,0.14,0x414c55)
      g.glassPanel(u,y,0.291,2.23,2.54,i%4===0?0x647d90:0x81959d)
      g.deco(u,y+0.2,0.319,2.26,0.050,0.045,steel)
      g.deco(u+0.10,y,0.318,0.066,2.59,0.044,steel)
    }
  }
  g.box(0,4.14,2.39,8.62,0.24,5.03,0x205583)
  for(const side of [-1,1])g.box(side*4.07,2.14,4.72,0.29,4.28,0.28,0x244e6e)
  g.sign('Lanús Gobierno',0,16.03,0.36,19.5,1.20,'#e2e0d7','#206291',0)
  for(let i=0;i<6;i++){
    const color=[0xbe2551,0xd26531,0xf1bc43,0x75aa60,0x3f789a,0x68579e][i]
    g.box(0,(i+1)*0.062,4.95-i*0.41,8.41,(i+1)*0.124,0.46,color)
  }
  g.box(-10.4,1.73,4.08,0.86,3.46,0.44,0x27618c)
  g.sign('Bienvenid@s',-10.4,2.65,4.32,2.70,0.40,'#27618c','#fff4e7')
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const u=side*(10.1+i*4.7)
    g.box(u,0.26,7.9,3.65,0.52,2.51,0x8b8b77)
    g.cylinder(u,0.54,7.9,0.74,0.55,0x677c45,7,0,0.25)
  }
  g.cylinder(8.7,0,11.8,0.43,1.18,0x9e937e)
  g.cylinder(8.7,1.18,11.8,0.29,0.34,0x72614b,15,0,0.15)
  g.cylinder(8.7,1.5,11.8,0.18,0.32,0x7d664b,14,0,0.16)
  g.cylinder(8.7,1.78,11.8,0.16,0.055,0x645540,14,0,0.035)
}
export function construirComerciosLanus(ctx) {
  for(const s of replacements){
    const corners=rectangle(s,s.w/2,s.d,0).map(([x,z])=>[x,z+B])
    const g=rig(s,ctx.label)
    if(s.court) {
      const apron=rectangle(s,s.w/2+0.1,0,s.court).map(([x,z])=>[x,z+B])
      poly(batch('stone',...apron[0]),apron,0.014,[1.22,1.14,1.05],0,3.3)
      ctx.map.areas.push(['square',apron,'Municipalidad de Lanús'])
      municipio(s,g)
    } else tienda(s,g)
    ctx.map.buildings.push([corners,s.h,s.name])
    for(let i=0;i<corners.length;i++)ctx.barrier(...corners[i],...corners[(i+1)%corners.length])
  }
}
