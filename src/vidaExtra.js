import { barrios, extraAxes, outerAxis, tramoReemplazado } from './extension.js'

// Follow each curb from the same grid used to draw the street. Continue
// beyond the last crossing so cars only wrap outside the playable area.
const path = (axis) => [[axis[0].x, axis[0].z], ...axis.map((s) => [s.X, s.Z])]
const beyond = (a, b) => {
  const k = 44 / Math.hypot(a[0] - b[0], a[1] - b[1])
  return [a[0] + k * (a[0] - b[0]), a[1] + k * (a[1] - b[1])]
}
function margins(points) {
  return [beyond(points[0], points[1]), ...points, beyond(points.at(-1), points.at(-2))]
}

// Pairs after the first sixteen axes are continuations on the two sides
// of the original neighbourhood. Use the surveyed points in the middle.
export function extendStreet(points, east, index) {
  const i = (east ? 16 : 34) + index * 2
  const start = path(extraAxes[i])
  const remainder = extraAxes[i+1].filter(o=>!tramoReemplazado(o))
  const end = !remainder.length ? [] : path(remainder)
  const k = east ? 0 : 1
  const reverse = points[0][k] > points.at(-1)[k]
  const middle = points.filter((p) => p[k] > start.at(-1)[k] + 3 && (!end.length || p[k] < end[0][k] - 3))
  if (reverse) middle.reverse()
  const all = [...start, ...middle, ...end]
  return margins(reverse ? all.reverse() : all)
}

export function emptyCar(x, z, a, id, finish, netId) {
  return {
    x,
    z,
    a,
    id,
    finish,
    netId,
    driver: 2 + (id % 11),
    parked: true,
    occupied: false,
    speed: 0,
    spin: 0,
  }
}

export function vidaExtra(random) {
  const lanes = [],
    parked = [],
    feet = []
  const park = (x, z, angle) => {
    const id = random() < 0.33 ? 27 + Math.floor(random() * 3) : Math.floor(random() * 15)
    const o = emptyCar(x, z, angle, id, Math.floor(random() * 5), 4000 + parked.length)
    o.curb = [x, z, angle]
    parked.push(o)
  }
  const walk = (x, z, X, Z) => {
    const len = Math.hypot(X - x, Z - z)
    feet.push({
      p: [x, z, X, Z],
      x,
      z,
      len,
      t: random() * len * 2,
      home: [x, z, Math.atan2(X - x, Z - z)],
      v: 0.96 + random() * 0.69,
      id: 1 + Math.floor(random() * 15),
      scale: 0.9 + random() * 0.16,
      phase: random() * Math.PI * 2,
    })
  }
  for (const [i, axis] of extraAxes.entries()) {
    const dir = i % 2 === 0 ? 1 : -1
    if (i < 16 || i >= outerAxis) {
      let portion=[]
      const append=()=>{
        if(portion.length<2)return
        const line=path(portion)
        lanes.push({
          points:margins(dir===1?line:line.reverse()),
          east:i<8||(i>=outerAxis&&i<outerAxis+8),
        })
      }
      for(const s of axis) {
        if(tramoReemplazado(s)){append();portion=[]}
        else portion.push(s)
      }
      append()
    }
    for (const [j, segment] of axis.entries()) {
      if(tramoReemplazado(segment))continue
      const { x, z, X, Z, ax, az, w } = segment
      const len = Math.hypot(X - x, Z - z)
      // The short median crossings also carry the two dedicated busways.
      if (len < 55) continue
      const at = (along, side) => [x + ax * along - az * side, z + az * along + ax * side]
      const yaw = Math.atan2(ax, az)
      const avenue = i >= 44 && i < 48 // continuation of 9 de Julio: five through lanes
      const side = random() > 0.5 ? 1 : -1
      if (!avenue && (i + j) % 2 === 0) {
        // Keep the pavement door clear even when traffic blocks the other
        // side. buildExtension plants a tree or lamp at 32% and 68%.
        let along = (0.25 + 0.5 * random()) * len
        const post = (along < len / 2 ? 0.32 : 0.68) * len
        if (Math.abs(along - post) < 1.65) along = post + (along < post ? -1.65 : 1.65)
        const [px, pz] = at(along, side * (w / 2 - 1.28))
        const angle = yaw + ((i < 16 || i >= outerAxis ? dir : side) < 0 ? Math.PI : 0)
        park(px, pz, angle)
      } else {
        const sidewalk = (avenue ? (i < 46 ? 1 : -1) : side) * (w / 2 + 2.4)
        walk(...at(14, sidewalk), ...at(len - 14, sidewalk))
      }
    }
  }
  // Each square has a small group walking through the arch and a car by
  // the entrance. Keep the middle of the aisle open for arriving players.
  for (const { x, z, j } of barrios) {
    park(x - 13, z - 3.68, j === 1 || j === 14 ? -Math.PI / 2 : Math.PI / 2)
    walk(x - 1.95, z + 2, x - 2.5, z + 31)
    walk(x + 1.8, z + 5, x + 2.2, z + 36)
    walk(x - 23, z + 1.4, x + 23, z + 1.4)
  }
  return { lanes, parked, feet }
}
