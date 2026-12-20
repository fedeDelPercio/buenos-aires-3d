import datos from './corredor.json' with { type: 'json' }

export const callesSur = datos.streets
export const jardinesSur = datos.greens

const mix = (a,b,t) => a + (b-a)*t

// For the continuous 9 de Julio lanes, sample the surveyed centre lines
// before their split into ramps. Get directions from OSM's one-way tags.
const anchors = {
  'Avenida 9 de Julio|1': [[522,-33],[900,-30],[1500,-63],[2040,-90]],
  'Avenida 9 de Julio|-1': [[522,9],[900,-2],[1500,-21],[1880,-37],[2040,-65]],
  'Metrobús 9 de Julio (Sur)|1': [[522,-4],[900,-13],[1480,-34],[1870,-58],[2210,-133],[2510,-172]],
  'Metrobús 9 de Julio (Norte)|-1': [[522,-19],[900,-24],[1480,-48],[1870,-68],[2040,-38],[2190,-24],[2570,10]],
  'Lima|1': [[522,-68],[910,-84],[1510,-99],[2100,-133],[2313,-147]],
  'Bernardo de Irigoyen|-1': [[522,45],[910,35],[1500,16],[2100,4],[2500,54]],
}
function guess(rows,z){
  let i=1
  while(i<rows.length-1&&z>rows[i][0]) i++
  return mix(rows[i-1][1], rows[i][1], (z-rows[i-1][0])/(rows[i][0]-rows[i-1][0]))
}
export function seguirSur(name,dir) {
  const stops = anchors[name+'|'+dir]
  if(!stops)return []
  const legs=[]
  for(const [n,p,, , ,oneway] of callesSur) if(n===name)
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i]
      if(Math.abs(b[1]-a[1])>0.1&&(!oneway||Math.sign(b[1]-a[1])*oneway===dir))
        legs.push(a[1]<b[1]?[a,b]:[b,a])
    }
  const path=[]
  for(let z=534;z<=stops.at(-1)[0];z+=6){
    const expected=guess(stops,z)
    let best=23, x
    for(const [a,b] of legs){
      if(a[1]>z||b[1]<z) continue
      const u=mix(a[0],b[0],(z-a[1])/(b[1]-a[1]))
      const error=Math.abs(u-expected)
      if(error<best){best=error;x=u}
    }
    if(x!==undefined)path.push([x,z])
  }
  return path
}
