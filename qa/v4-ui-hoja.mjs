import sharp from 'sharp'
import fs from 'node:fs'
const prefix='qa/v4-ui'+(process.argv[3]||'')+'-'
const id=process.argv[2]
const {states,errors}=JSON.parse(fs.readFileSync(prefix+'result.json'))
console.log(errors)
const a=states.filter(o=>o.n.startsWith(id))
const w=495,h=279
const arr=[]
for(let i=0;i<a.length;i++){
 const input=await sharp(prefix+a[i].n+'.jpg').resize(w,h,{fit:'contain'}).png().toBuffer()
 console.log(a[i].n,a[i].drive,a[i].id,a[i].x.toFixed(1),a[i].z.toFixed(1),a[i].rain.toFixed(2),a[i].text.slice(-75).replaceAll('\n',' '))
 arr.push({input,left:i%3*w,top:Math.floor(i/3)*h})
}
await sharp({create:{width:w*3,height:h*Math.ceil(a.length/3),channels:3,background:'black'}}).composite(arr).jpeg({quality:90}).toFile(prefix+id+'.jpg')
