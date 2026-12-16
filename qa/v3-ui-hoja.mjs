import sharp from 'sharp'
import fs from 'node:fs'
const prefix='qa/v3-ui'+(process.argv[3]||'')+'-'
const id=process.argv[2]
const a=JSON.parse(fs.readFileSync(prefix+'result.json')).filter(o=>o.n?.startsWith(id)&&fs.existsSync(prefix+o.n+'.jpg'))
console.table(a.map(({n,x,y,z,ride,action,look,npc,speed,rain})=>({n,x:x.toFixed(2),y:y.toFixed(2),z:z.toFixed(2),ride,action,look,speed:speed.toFixed(2),rain:rain.toFixed(2),npc:npc.at(-1).at(-1).toFixed(2)})))
const w=485,h=273
const arr=[]
for(let i=0;i<a.length;i++){
 const input=await sharp(prefix+a[i].n+'.jpg').resize(w,h,{fit:'contain'}).png().toBuffer()
 arr.push({input,left:i%3*w,top:Math.floor(i/3)*h})
}
await sharp({create:{width:w*3,height:h*Math.ceil(a.length/3),channels:3,background:'black'}}).composite(arr).jpeg({quality:88}).toFile(prefix+id+'.jpg')
