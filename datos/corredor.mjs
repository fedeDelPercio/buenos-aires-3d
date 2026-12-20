// Run after downloading the OpenStreetMap extract and installing polygon-clipping
// as described in corredor.md. The game uses only the checked-in result.
import { readFileSync, writeFileSync } from 'node:fs'
import clip from '../backups/geo/node_modules/polygon-clipping/dist/polygon-clipping.cjs.js'
import { bordeRivadavia, corredor, hitosSur } from '../src/corredorPlano.js'

const { elements } = JSON.parse(readFileSync('backups/corredor-osm.json'))
const { west, east, south } = corredor
const round = (x) => Math.round(x * 10) / 10
const project = ({lon,lat}) => {
  const x = (lon + 58.3816296) * 91740, z = (-lat - 34.6037093) * 110940
  return [round(x * 0.99745 - z * 0.0714), round(z * 0.99745 + x * 0.0714)]
}
const nodes = new Map(elements.filter(e => e.type === 'node').map(e => [e.id, project(e)]))
const ways = elements.filter(e => e.type === 'way' && e.nodes.every(n => nodes.has(n)))
const box = (x, z, X, Z) => [[[x,z],[X,z],[X,Z],[x,Z]]]
const close = (p) => p.length > 3 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]
const region = [[...[-593.56,-466,-337,-207,-68,-33,9,45,183.93,313.93,442,574]
  .map(x=>[x,bordeRivadavia(x)]),[east,south],[west,south]]]
const station = box(-197, 2674, 1, 2950)
const sites = [
  station, ...Object.entries(hitosSur).map(([id,{x,z,width,depth}])=>
    box(x-width/2-0.5,z-depth/2-0.5,x+width/2+(id==='uade'?13:0.5),z+depth/2+0.5))
]
const cuts = [...sites]
// Leave the two boundary streets open where the older fictional grid meets
// the survey. Both carry cross traffic between the playable districts.
cuts.push(box(west-2,520,west+10.2,1477),box(east-10.2,520,east+2,1477))
cuts.push(box(west-2,526,west+30,545))
const streets = [], greens = [], overpasses = [], furniture = []
streets.push(['Rivadavia',[[west,536],[-567,531.5]],'residential',2,7,0])
const allowed = /^(trunk|primary|secondary|tertiary|trunk_link|service|residential|unclassified|busway|living_street|pedestrian)$/
const inBand = ([x, z]) => x >= west && x <= east && z >= bordeRivadavia(x) - 0.15 && z <= south
const cutAt = (a,b) => {
  let lo = 0, hi = 1
  for(let i=0;i<19;i++){
    const t=(lo+hi)/2
    const p = a.map((v,k)=>v+t*(b[k]-v))
    if (inBand(p)===inBand(a)) lo=t
    else hi=t
  }
  return a.map((v,k)=>round(v+lo*(b[k]-v)))
}
function paths(p) {
  const result=[]
  let current=[]
  for(let i=0;i<p.length;i++){
    const pt=p[i], prev=p[i-1]
    if(inBand(pt)){
      if(prev&&!inBand(prev)) current.push(cutAt(prev,pt))
      current.push(pt)
    } else if(prev&&inBand(prev)){
      current.push(cutAt(prev,pt))
      if(current.length>1) result.push(current)
      current=[]
    }
  }
  if(current.length>1) result.push(current)
  return result
}
function addCut(a,b,r){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(len < .08) return
  const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len
  const p=(dist,side)=>[round(a[0]+ux*dist-uz*side),round(a[1]+uz*dist+ux*side)]
  cuts.push([[p(-1.5,-r),p(len+1.5,-r),p(len+1.5,r),p(-1.5,r)]])
}
for(const {tags:t={},nodes:ids} of ways){
  const p=ids.map(id=>nodes.get(id))
  if(p.every(([x])=>x<west-30)||p.every(([x])=>x>east+30)||p.every(([,z])=>z<515)||p.every(([,z])=>z>south+25)) continue
  const green=/^(park|garden|common)$/.test(t.leisure)||t.landuse==='grass'||t.natural==='grassland'
  const plaza=t.place==='square'||(t.highway==='pedestrian'&&t.area==='yes')
  if(close(p)&&(green||plaza)){
    if(p.every(inBand)){
      cuts.push([p])
      if(green) greens.push(['park',p,t.name||''])
    }
    continue
  }
  if(!t.highway||t.area==='yes'||t.tunnel||t.indoor||t.access==='private') continue
  const name=t.name||''
  if(t.bridge&&/25 de Mayo/.test(name)){
    for(const path of paths(p)) overpasses.push(path)
    continue
  }
  if(!allowed.test(t.highway)||t.bridge||Number(t.layer)>0) continue
  if(!name&&!/busway|service/.test(t.highway)) continue
  if(t.service==='parking_aisle'||t.service==='driveway')continue
  const type=t.highway
  const n=Math.min(6,Number(t.lanes)|| (type==='trunk' ? 4 : ['primary','secondary','tertiary'].includes(type) ? 2 : 1))
  const bus=name.startsWith('Metrobús')
  const width=bus ? (n>1?6.7:4.5) : type==='pedestrian'?5:type==='living_street'?4.5:type==='residential'?Math.max(6.5,n*3.05):Math.max(6.6,n*3.22)
  for(const path of paths(p)){
    // The reserved terminal is the playable hall and platforms, served by external streets.
    if(path.every(([x,z])=>x>-190&&x<-7&&z>2681&&z<2942)) continue
    streets.push([name,path,type,n,width,t.oneway==='-1'?-1:t.oneway==='yes'||type==='trunk'?1:0])
    const sidewalk = type==='trunk' ? 5.5 : ['primary','secondary','tertiary'].includes(type) ? 3.9 : 3.3
    for(let i=1;i<path.length;i++) addCut(path[i-1],path[i],width/2+sidewalk)
  }
}
for(const e of elements) if(e.type==='node'&&e.tags?.highway==='traffic_signals'){
  const p=nodes.get(e.id)
  if(inBand(p)) furniture.push(p)
}
// Public open space and the continuous median between the outer Lima and
// Bernardo de Irigoyen lanes. Keep the Ministry model available for the plaza.
const median = [[-75,527],[-88,910],[-99,1253],[-110,1538],[-130,1910],[-142,2100],[-159,2254],[-214,2460],[-180,2668],
  [-5,2668],[-10,2471],[-6,2240],[-5,1932],[2,1542],[19,1180],[32,785],[44,525]]
cuts.push([median])
cuts.push(box(-213,2545,-19,2674))

function merge(polys){
  if(!polys.length)return []
  while(polys.length>1){
    const next=[]
    for(let i=0;i<polys.length;i+=24) next.push(clip.union(...polys.slice(i,i+24)))
    polys=next
  }
  return polys[0]
}
const blocks = clip.difference(region, merge(cuts))
const ringArea = (p) => Math.abs(p.reduce((area, [x,z], i) => i ? area+p[i-1][0]*z-x*p[i-1][1] : area,0))/2
const lots=[]
let seed=1911
function random(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
}
for(const b of blocks){
  const size=ringArea(b[0])
  if(size<60)continue
  const xs=b[0].map(q=>q[0]), zs=b[0].map(q=>q[1])
  const lo=Math.min(...xs),hi=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs)
  const nx=Math.max(1,Math.round((hi-lo)/27)), nz=Math.max(1,Math.round((bottom-top)/31))
  for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){
    const X=i=>lo+i/nx*(hi-lo), Z=i=>top+i/nz*(bottom-top)
    for(const [outline] of clip.intersection(b,box(X(x),Z(z),X(x+1),Z(z+1)))){
      const poly=outline.map(p=>p.map(round)).filter((p,i,list)=>!i||p[0]!==list[i-1][0]||p[1]!==list[i-1][1])
      if(poly.length<4||ringArea(poly)<50)continue
      const pts=poly.slice(0,-1)
      const zCenter=(Z(z)+Z(z+1))/2
      const floors=2+Math.floor(random()*4)+(random()<0.22?Math.floor(random()*6):0)
      const scale=zCenter>2020?0.81:1
      lots.push([pts,round(3.8+floors*2.9*scale)])
    }
  }
}
writeFileSync('src/corredor.json',JSON.stringify({streets,greens,lots,overpasses,furniture}))
console.log({streets:streets.length,lots:lots.length,greens:greens.length,overpasses:overpasses.length})
