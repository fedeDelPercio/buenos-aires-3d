import { baseLanus, enLanus, limitesLanus, via } from './lanusPlano.js'
import { lanusMapa } from './lanusMapa.js'
import { inter, intervalo } from './lanusGeografia.js'

// Each carriageway in the OSM extract follows its actual direction of flow.
// Continue past the playable boundary so a car never turns around at the kerb.
export function vidaLanus(segments, libre, random) {
  const roads = segments.filter((s) => enLanus(s.z) && s.name?.includes('Yrigoyen'))
  if (!roads.length) return
  const lanes = [],
    feet = [],
    parked = [],
    addedLanes = [],
    eastLanes = [],
    trapitos = []
  for (const dir of [1, -1]) {
    const stretches = roads
      .filter(
        (s) =>
          (s.Z - s.z) * dir > 0 && Math.min(s.z, s.Z) < baseLanus + 270 && Math.max(s.z, s.Z) > baseLanus - 270,
      )
      .sort((a, b) => dir * (a.z - b.z))
    if (!stretches.length) continue
    const points = stretches.map((s) => [s.x, s.z])
    const end = stretches.at(-1)
    points.push([end.X, end.Z])
    lanes.push(points)
  }

  // Split paths at doors, columns and planting beds instead of walking through
  // them. The same collision grid and seed give peers the same civilian IDs.
  function walk([x, z], [X, Z], spacing = 12) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.45)
    const dx = (X - x) / n,
      dz = (Z - z) / n
    let start = 0
    for (let i = 0; i <= n + 1; i++) {
      if (i <= n && libre(x + i * dx, z + i * dz, 0.64)) continue
      const a = x + start * dx,
        b = z + start * dz
      const c = x + (i - 1) * dx,
        d = z + (i - 1) * dz
      start = i + 1
      const len = Math.hypot(c - a, d - b)
      if (len < 8) continue
      const count = Math.max(1, Math.round(len / spacing))
      for (let j = 0; j < count; j++) {
        const k = (j + 0.22 + random() * 0.56) / count
        const reverse = random() < 0.5
        const yaw = Math.atan2(c - a, d - b) + (reverse ? Math.PI : 0)
        const px = a + (c - a) * k,
          pz = b + (d - b) * k
        feet.push({
          p: [a, b, c, d],
          x: px,
          z: pz,
          a: yaw,
          len,
          t: len * (reverse ? 2 - k : k),
          home: [px, pz, yaw],
          v: 0.96 + random() * 0.65,
          id: 1 + Math.floor(random() * 15),
          scale: 0.9 + random() * 0.17,
          phase: random() * Math.PI * 2,
        })
      }
    }
  }
  const at = (x, z) => [x, baseLanus + z]
  // Pavements outside the shops, then the pedestrian islands at the terminal.
  for (const [x, z, X, Z] of [
    [-120.7, -196, -118.5, -124],
    [-118, -116, -117.5, -87],
    [-117.2, -68, -114, 7],
    [-113.8, 14, -111.7, 68],
    [-95.7, -198, -93.5, -118],
    [-93, -108, -92, -75],
    [-92, -62, -89.9, 6],
    [-89.8, 16, -88.5, 69],
    [-72.5, -60, -72.5, 59],
    [-62.4, -59, -62.4, 60],
  ])
    walk(at(x, z), at(X, Z))
  // Parallel to the tracks. Break on both sides of the stairs at t=21 and 94.
  for (const d of [-35, -26, 23, 29]) {
    walk(via(d, -58), via(d, 13), 9)
    walk(via(d, 29), via(d, 82), 9)
  }
  walk(via(-49, -6), via(-22, -6), 8)
  walk(via(-47, 9), via(-25, 9), 8)

  // A parked car next to the island leaves room to approach both its doors
  // and the moving buses. Their real line roster is supplied below.
  for (const [x, z, id] of [
    [-94.4, -49, 0],
    [-93.6, -18, 27],
    [-93, 12, 28],
    [-92, 56, 29],
    // A car alongside the first bay makes the two-stage jump possible on foot.
    [-82, -26, 0],
  ]) {
    if ([-1, 0, 1].every((s) => libre(x, baseLanus + z + s * 1.5, 1.28)))
      parked.push({ x, z: baseLanus + z, angle: Math.PI + 0.029, id })
  }
  // Complete each 1-way branch beyond the original station traffic loops.
  // Use the actual OSM sequence, including the change of bearing near Casares.
  function path(name, dir, byX, bounds) {
    const axis = byX ? 0 : 1
    const parts = []
    for (const [street, a, b, width, ped, one] of lanusMapa.avenues) {
      if (!street.includes(name) || ped) continue
      const clip = intervalo(a, b, bounds)
      if (!clip || Math.abs(a[axis] - b[axis]) < 0.1) continue
      const reverse = (b[axis] - a[axis]) * dir < 0
      if ((one === 1 && reverse) || (one === -1 && !reverse)) continue
      const q = inter(a, b, clip[reverse ? 1 : 0])
      const p = inter(a, b, clip[reverse ? 0 : 1])
      const len = Math.hypot(p[0] - q[0], p[1] - q[1])
      if (len < 0.25) continue
      // Shift to the appropriate side of the two-way carriageway only.
      const inset = one ? 0 : Math.min(2.3, width * 0.22)
      const dx = ((p[1] - q[1]) * -inset) / len,
        dz = ((p[0] - q[0]) * inset) / len
      parts.push([q, p, at(q[0] + dx, q[1] + dz), at(p[0] + dx, p[1] + dz)])
    }
    parts.sort((a, b) => dir * (a[0][axis] - b[0][axis]))
    const chains = []
    let chain = [],
      prev
    for (const [q, p, A, B] of parts) {
      if (prev && Math.hypot(q[0] - prev[0], q[1] - prev[1]) > 9) {
        if (chain.length > 1) chains.push(chain)
        chain = []
      }
      if (!chain.length || Math.hypot(A[0] - chain.at(-1)[0], A[1] - chain.at(-1)[1]) > 0.25) chain.push(A)
      chain.push(B)
      prev = p
    }
    if (chain.length > 1) chains.push(chain)
    const length = (row) =>
      row.reduce((d, p, i) => (i ? d + Math.hypot(p[0] - row[i - 1][0], p[1] - row[i - 1][1]) : 0), 0)
    const best = chains.sort((a, b) => length(b) - length(a))[0]
    if (best && length(best) >= 275) addedLanes.push(best)
  }
  path('25 de Mayo', 1, true, [-1445, -280, -345, 115])
  path('Yrigoyen', -1, false, [-155, -1340, 10, -345])
  path('Yrigoyen', 1, false, [-169, -1340, 10, -345])

  // Small flows on the avenues. Paths are broken before planting beds,
  // signals and crossings using the same test as the old station sidewalks.
  for (const s of segments) {
    if (!s.lanusExtra || !/25 de Mayo|Gobernador Carlos Casares|Quindimil|Yrigoyen/.test(s.name)) continue
    const len = Math.hypot(s.X - s.x, s.Z - s.z)
    if (len < 28) continue
    for (const side of [-1, 1]) {
      const edge = side * (s.w * 0.5 + 1.72)
      const point = (t) => [s.x + s.ax * t + s.az * edge, s.z + s.az * t - s.ax * edge]
      walk(point(6), point(len - 6), 27)
    }
  }

  const parking = [-1278, -915, -711, -481]
  for (const x of parking) {
    const row = lanusMapa.avenues.find(
      ([name, a, b]) => name.includes('25 de Mayo') && x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]),
    )
    if (!row) continue
    const [, a, b, w] = row
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(dx, dz)
    const z = baseLanus + a[1] + ((x - a[0]) / dx) * dz
    const px = x + (dz / len) * (w * 0.5 - 0.85),
      pz = z - (dx / len) * (w * 0.5 - 0.85)
    if (libre(px, pz, 1.28)) parked.push({ x: px, z: pz, angle: yaw, id: [29, 28, 27, 0][parking.indexOf(x)] })
  }
  // The Paseo 9 de Julio from the tracks to Salta is permanently pedestrian.
  // Traffic crosses it using the signed approach streets around the shops.
  const localBounds = [limitesLanus.minX + 5, limitesLanus.minZ - baseLanus + 5,
    limitesLanus.maxX - 5, limitesLanus.maxZ - baseLanus - 5]
  const eastRoads = [
    ['Anatole France',[[39.3,212.7],[116.4,125.1],[192.8,37.4],[267.2,-48.3],[302,-88.4]],5],
    ["General O’Higgins",[[285,116.9],[208.3,205.7],[132.1,292.9]],4],
    ['Domingo Basavilbaso',[[348.3,175.1],[268.6,260.1],[190.1,343.8]],3],
    ['Ituzaingó',[[304,134.02],[285,116.9],[192.8,37.4],[100,-45.3],[58.3,-79.3]],4],
    ['29 de Septiembre',[[85.2,-163.3],[69.7,-110],[61.6,-82.2],[51,-46.1],[41.6,-13.6],[37.4,0.7],[26.3,38.7],
      [17.7,68],[10.6,92.6],[0.1,128.5],[-9.2,160.3],[-15.5,181.9],[-45.4,284.5]],7],
  ]
  for(const [name,points,count] of eastRoads) {
    const tracks=[]
    let current=[]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i], clip=intervalo(a,b,localBounds)
      if(!clip)continue
      const start=inter(a,b,clip[0]),end=inter(a,b,clip[1])
      const n=Math.max(1,Math.ceil(Math.hypot(end[0]-start[0],end[1]-start[1])/2.4))
      for(let j=0;j<=n;j++){
        const p=at(...inter(start,end,j/n))
        if(current.length&&Math.hypot(p[0]-current.at(-1)[0],p[1]-current.at(-1)[1])<0.05)continue
        if(libre(...p,1.04))current.push(p)
        else {
          if(current.length>1)tracks.push(current)
          current=[]
        }
      }
    }
    if(current.length>1)tracks.push(current)
    const length=(row)=>row.reduce((sum,p,i)=>sum+(i?Math.hypot(p[0]-row[i-1][0],p[1]-row[i-1][1]):0),0)
    const track=tracks.sort((a,b)=>length(b)-length(a))[0]
    if(track&&length(track)>52)eastLanes.push({name,points:track,count:Math.max(2,Math.min(count,Math.floor(length(track)/25)))})
    if(['Anatole France',"General O’Higgins",'Domingo Basavilbaso'].includes(name)) {
      for(let i=1;i<points.length;i++) {
        const a=points[i-1],b=points[i], len=Math.hypot(b[0]-a[0],b[1]-a[1])
        if(len<35)continue
        const p=at(...inter(a,b,0.46)), dx=(b[1]-a[1])/len,dz=(a[0]-b[0])/len
        const x=p[0]+dx*2.95,z=p[1]+dz*2.95,ahead=Math.atan2(b[0]-a[0],b[1]-a[1])
        if([0,-1.7,1.7].every(d=>libre(x+Math.sin(ahead)*d,z+Math.cos(ahead)*d,1.05))) {
          parked.push({x,z,angle:ahead,id:27+(i%3)})
          break
        }
      }
    }
  }

  for(const [street,x,localZ,model,side] of [
    [/Yrigoyen/,-111,-63,8,-1],
    [/25 de Mayo/,-503,58,6,1],
    [/Anatole France/,129,108,4,1],
    [/O.Higgins/,213,199,14,-1],
  ]) {
    const z=localZ+baseLanus
    let near
    for(const s of segments) {
      if(s.ped||!enLanus(s.z)||!street.test(s.name))continue
      const len=Math.hypot(s.X-s.x,s.Z-s.z)
      if(len<6)continue
      const t=Math.max(4,Math.min(len-4,(x-s.x)*s.ax+(z-s.z)*s.az))
      const px=s.x+s.ax*t,pz=s.z+s.az*t,d=Math.hypot(px-x,pz-z)
      if(!near||d<near.d)near={s,px,pz,d}
    }
    if(!near||near.d>65)continue
    const {s,px,pz}=near
    for(const depth of [1.18,1.55,2.0,2.65]) {
      const offset=side*(s.w/2+depth)
      const x=px+s.az*offset,z=pz-s.ax*offset
      if(!libre(x,z,0.59))continue
      const a=Math.atan2(px-x,pz-z)
      trapitos.push({x,z,a,home:[x,z,a],id:model,scale:1,phase:random()*Math.PI*2,trapito:true,staged:true})
      break
    }
  }
  // Sample both rounded ends of the transfer loop. Stops face the two
  // covered islands and local car routes remain on Hipólito Yrigoyen.
  const servicePoints=[]
  for(const [z,t] of [[-71,Math.PI],[71,0]])
    for(let i=0;i<=8;i++) {
      const a=t+(i/8)*Math.PI
      servicePoints.push(at(-74+5*Math.cos(a),z+5*Math.sin(a)))
    }
  servicePoints.push(servicePoints[0])
  const service={points:servicePoints,ids:[30,19,32,33,31],stops:[at(-79,-12),at(-69,21)]}
  return { lanes, addedLanes, eastLanes, parked, feet, trapitos, service }
}
