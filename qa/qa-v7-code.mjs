// Exercise street state without a renderer, other traffic or network.
import fs from 'node:fs'
import vm from 'node:vm'
import * as T from 'three'
const get=(name)=>fs.readFileSync('src/'+name+'.js','utf8').replace(/^import [^]*?from ['"].+?['"]\s*$/gm,'').replace(/^export /gm,'')
const text=[
get('dimensiones'),
'const width=halfWidth,PI=Math.PI,TAU=2*Math.PI,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),mix=(a,b,k)=>a+(b-a)*k',
get('autos').split('// Sweep')[0].slice(get('autos').indexOf('const mount')),
get('mobility'),
get('utileria').split('function model(')[0],
get('artistas').split('function guitar(')[0],
get('calle')
].join('\n')
const noop=()=>{}, play=()=>noop
let attempts=0,horns=0
const create=()=>vm.runInNewContext(text+'\n;park=new Stage(["trapito","","",0,0]);clean=new Stage(["limpia","","",0,0]);({Stage,agenda,sites,walkers,eventUse,eventPrompt,crossingPeople,vehicles,reactive,getPark:()=>park,getClean:()=>clean,beginEvents,bodyGap,onFoot,nearest,eventStep,clear:()=>{prompt=null},addCar:waitCar})',{
 T,scene:new T.Group(),model:()=>new T.Mesh(),link:play,shadow:noop,lens:noop,party:play,guitar:play,sign:noop,delivery:play,trick:play,coffee:noop,
 collide:(x,z)=>[x,z],thump:noop,say:(_,id)=>id!=='taxi'||++attempts>50,horn:()=>horns++,ambience:noop,hush:noop,crossingPeople:new Set(),
})
for(let run=0;run<2;run++){
 attempts=horns=0
 const m=create()
 const row=k=>m.agenda.find(r=>r[0]===k)
 const t=(s,p,limit)=>{for(let j=0;j<limit*50;j++){m.clear();s.d=Math.hypot(p.x-s.x,p.z-s.z);s.elapsed+=.02;s.near+=.02;s.player=p;s.update(s.elapsed,p,3,.02);s.sync(.02)}}
 const sample=(k,seconds)=>{let s=new m.Stage(row(k)),p={x:s.x+s.dx,z:s.z+s.dz,drive:false};s.notify=noop;s.start();t(s,p,seconds);return {s,p}}
 const log=(title,obj)=>console.log(run,title,JSON.stringify(obj))
 {
  const {s,p}=sample('ayuda',.7)
  log('help:cta',{prompt:m.eventPrompt(),success:m.eventUse(),method:typeof s.start,road:m.crossingPeople.size,nearest:!!m.nearest(p)})
  t(s,p,1);log('help:progress',{prompt:m.eventPrompt()})
  t(s,p,1);log('help:atBoot',{lateral:Math.abs(p.z-s.car.z),gap:m.bodyGap(s.car,p.x,p.z)})
  t(s,p,2);log('help:assisted',{finished:s.finished,dx:s.meters})
  s.end()
  try{s.start();s.end();log('help:repeat','PASA')}catch(e){log('help:repeat',e.message)}
 }
 {
  const guest={x:-215,z:1.46,a:0};m.walkers.push(guest)
  const {s,p}=sample('ayuda',5)
  t(s,p,1.5);log('help:walker',{gap:m.bodyGap(s.car,guest.x,guest.z)})
  m.walkers.splice(0,1);t(s,p,22);log('help:ignored',{finished:s.finished,dx:s.meters});s.end()
 }
 {
  const {s,p}=sample('ayuda',.7);m.eventUse();t(s,p,.6);m.eventUse();t(s,p,.2);log('help:drop',{assist:s.assist,meters:s.meters})
  m.eventUse();p.z+=10;t(s,p,.1);log('help:away',{assist:s.assist,meters:s.meters})
  s.end()
 }
 for(const k of ['moto','taxi']){
  const {s}=sample(k,20.5),a=s.actors[0]
  if(k==='taxi')log('horn:queued',{attempts,horns})
  log(k,{hidden:a.absent,props:a.node.visible,road:m.crossingPeople.has(a),foot:m.onFoot(a.x-.1,a.z,a.x-.9,a.z),x:a.x})
  s.end()
 }
 for(const k of ['medias','cafe','musico','trapito','limpia','cruce','pelea']){
  const {s,p}=sample(k,2)
  p.x=s.x;p.z=s.z-1.5;t(s,p,1)
  const prompt=m.eventPrompt(),used=m.eventUse()
  t(s,p,9)
  log(k,{prompt,used,done:[...s.done],progress:s.progress})
  s.end()
 }
 {
  const {s,p}=sample('perros',1)
  m.sites.push(s)
  const rig=s.root.children[0]
  const meshes=rig.children.filter(o=>o.isGroup)
  const previous=s.obstacles.map(o=>[o.x,o.z])
  t(s,p,1)
  const check=s.obstacles.map((c,i)=>{
    const pos=meshes[i].getWorldPosition(new T.Vector3())
    const [x,z]=m.onFoot(c.x-.01,c.z,c.x-.97,c.z)
    return {delta:Math.hypot(c.x-previous[i][0],c.z-previous[i][1]).toFixed(4),drift:Math.hypot(c.x-pos.x,c.z-pos.z).toFixed(5),collision:Math.hypot(x-c.x,z-c.z).toFixed(4)}
  })
  log('dogs:contacts',check)
  const c=s.obstacles[0],cx=c.x,cz=c.z
  p.x=cx-.81;p.z=cz;t(s,p,.5)
  log('dogs:yield',{motion:Math.hypot(c.x-cx,c.z-cz)})
  p.x+=100
  m.eventStep(p,{time:10,cycle:1,hour:16},.02,false)
  log('dogs:gone',{active:s.active,registered:m.walkers.length,free:s.obstacles.filter(o=>Math.abs(m.onFoot(o.x-.01,o.z,o.x-.97,o.z)[0]-(o.x-.01))<.0001).length})
  m.sites.pop()
 }
 const {s,p}=sample('trapito',1);p.x=s.x;p.z=s.z+4;t(s,p,.2);m.eventUse();p.z+=8;t(s,p,.02);p.z-=8;t(s,p,.02)
 log('trapito:away',{actions:[...s.done]})
 for(let i=0;i<50;i++){s.end();s.start();t(s,p,.02)}s.end()
 log('end',{people:m.walkers.length,cars:m.vehicles.length,road:m.crossingPeople.size})
 {
  let starts=0
  const node=()=>({gain:{setTargetAtTime:noop},pan:{setTargetAtTime:noop},connect(n){return n},context:{currentTime:0},start(){starts++},stop:noop})
  const ctx={currentTime:0,createBufferSource:node,createGain:node,createStereoPanner:node}
  const audio=vm.runInNewContext(get('frases')+'\n'+get('ambiente')+'\nloading=true;({say,ambience,load:()=>bank={}})',{
   streetAudio:()=>({ctx,out:node(),enabled:true}),clamp:(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),document:{querySelector:()=>({})}
  })
  const a={x:2,z:2,active:true},b={...a},p={x:3,z:2,a:0}
  audio.say(a,'pelea',p,0);audio.ambience(p,{time:.39},{},false)
  const before=starts;audio.load();audio.ambience(p,{time:.78},{},false);const after=starts
  const switched=audio.say(b,'tarde',p,5.1);audio.ambience(p,{time:5.12},{},false)
  log('audio:swap',{before,after,switched,oldTalk:a.talk,newTalk:b.talk,starts})
 }
}
