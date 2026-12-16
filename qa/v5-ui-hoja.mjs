import sharp from 'sharp'
import fs from 'node:fs'
const prefix='qa/v5-ui'+(process.argv[3]||'')+'-'
const id=process.argv[2]
const {states,errors,station}=JSON.parse(fs.readFileSync(prefix+'result.json'))
console.log(errors,station)
const a=states.filter(o=>o.n.startsWith(id))
const w=456,h=257
const arr=[]
for(let i=0;i<a.length;i++){
 const input=await sharp(prefix+a[i].n+'.jpg').resize(w,h,{fit:'contain'}).png().toBuffer()
 const st=a[i]
 console.log(st.n,st.drive,st.line,st.count,st.speed?.toFixed(1),st.x.toFixed(1),st.z.toFixed(1),st.a.toFixed(2),st.transit?.toFixed(2),st.prompt)
 arr.push({input,left:i%3*w,top:Math.floor(i/3)*h})
}
await sharp({create:{width:w*3,height:h*Math.ceil(a.length/3),channels:3,background:'black'}}).composite(arr).jpeg({quality:90}).toFile(prefix+id+'.jpg')
