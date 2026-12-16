// Curb positions in city metres. The first three fares share the accessible
// south side of Corrientes; drivers can also work on the surrounding streets.
export const stops = [
  ['Güerrín', -393, 1.48],
  ['Talcahuano', -342, 1.48],
  ['Multiteatro', -297, 1.48],
  ['Libertad', -205, 1.9],
  ['El Nacional', -88, 2.9],
  ['Obelisco', -56, 3.1],
  ['Carlos Pellegrini', 78, 2.3],
  ['Suipacha', 181, 2.1],
  ['Teatro Ópera', 244, 2.5],
  ['Tabarís', 276, 2.7],
  ['Esmeralda', 311, 2.7],
  ['Teatro Astros', 398, 2.7],
  ['Teatro Apolo', -416, 1.4],
  ['Uruguay', -466, 1.4],
  ['La Giralda', -531, 1.3],
  ['9 de Julio y Mitre', 14, 385],
  ['9 de Julio y Perón', 18, 281],
  ['Metrobús Sur', 25, 203],
  ['9 de Julio y Sarmiento', 25, 154],
  ['Jardín BA', 49, -48],
  ['9 de Julio y Lavalle', 31, -154],
  ['9 de Julio y Tucumán', 34, -245],
  ['9 de Julio y Viamonte', 37, -356],
  ['Plaza Lavalle', -18, -327],
  ['Metrobús Norte', -22, -188],
  ['Cerrito y Lavalle', -29, -104],
  ['Plaza de la República', -50, 31],
  ['Sarmiento y Cerrito', -30, 113],
  ['9 de Julio y Perón', -33, 249],
  ['9 de Julio y Mitre', -36, 383],
  ['Talcahuano y Lavalle', -321, -114],
  ['Talcahuano y Sarmiento', -325, 121],
  ['Libertad y Sarmiento', -194, 124],
  ['Libertad y Lavalle', -193, -120],
  ['Esmeralda y Sarmiento', 325, 118],
  ['Esmeralda y Lavalle', 331, -104],
  ['Uruguay y Lavalle', -453, -111],
  ['Uruguay y Sarmiento', -454, 113],
  ['Sarmiento y Suipacha', 178, 137],
  ['Sarmiento y Carlos Pellegrini', 72, 136],
  ['Lavalle y Libertad', -215, -135],
  ['Lavalle y Talcahuano', -302, -137],
].map(([name, x, z]) => ({ name, x, z }))
export function distance(p, q) {
  return Math.hypot(q.x - p.x, q.z - p.z)
}
// Route on the local, directed street data. Ignore pedestrian paths, the
// dedicated busway and the synthetic service strip west of the Obelisco.
export function streetNetwork(streets) {
  const nodes = new Map(),
    edges = []
  function node([x, z]) {
    const key = x + '/' + z
    if (!nodes.has(key)) nodes.set(key, { x, z, to: [] })
    return nodes.get(key)
  }
  for (const [name, pts, kind, , dir] of streets) {
    if (!name || name.startsWith('Metrobús') || kind === 'pedestrian' || kind === 'service') continue
    for (let i = 1; i < pts.length; i++) {
      const a = node(pts[i - 1]),
        b = node(pts[i]),
        len = distance(a, b)
      if (
        len < 0.01 ||
        Math.abs(a.x) > 583 ||
        Math.abs(a.z) > 524 ||
        Math.abs(b.x) > 583 ||
        Math.abs(b.z) > 524
      )
        continue
      const add = (u, v) => {
        const e = { u, v, len, name, dx: (v.x - u.x) / len, dz: (v.z - u.z) / len }
        u.to.push(e)
        edges.push(e)
      }
      if (dir !== '-1') add(a, b)
      if (dir !== 'yes' && dir !== '1') add(b, a)
    }
  }
  function project(p, heading = false) {
    let best = Infinity,
      hit
    const sin = Math.sin(p.a),
      cos = Math.cos(p.a)
    for (const e of edges) {
      const x = p.x - e.u.x,
        z = p.z - e.u.z
      const t = Math.max(0, Math.min(e.len, x * e.dx + z * e.dz))
      const d = (x - t * e.dx) ** 2 + (z - t * e.dz) ** 2 + (heading ? 12 * (1 - sin * e.dx - cos * e.dz) : 0)
      if (d < best) {
        best = d
        hit = { e, t }
      }
    }
    return hit
  }
  function route(start, end) {
    const direct = [
      [start.x, start.z],
      [end.x, end.z],
    ]
    if (distance(start, end) < 28) return direct
    // The rank in front of Güerrín and the drop-off bays form a clear,
    // continuous curb. Avoid sending a driver across to the through lanes.
    if (start.x < -47 && end.x < -47 && start.x < end.x && Math.abs(start.z) < 10 && Math.abs(end.z) < 10) {
      if (start.x < -253 && end.x > -243) return [direct[0], [-255, 4.9], [-241, 4.9], direct[1]]
      return direct
    }
    const a = project(start, true),
      b = project(end)
    if (!a || !b || (a.e === b.e && b.t >= a.t)) return direct
    const src = a.e.v,
      goal = b.e.u,
      open = new Set([src]),
      cost = new Map([[src, 0]]),
      prev = new Map()
    while (open.size) {
      let u,
        best = Infinity
      for (const v of open) {
        const score = cost.get(v) + distance(v, goal)
        if (score < best) {
          best = score
          u = v
        }
      }
      if (u === goal) break
      open.delete(u)
      for (const e of u.to) {
        const d = cost.get(u) + e.len
        if (cost.has(e.v) && d >= cost.get(e.v)) continue
        cost.set(e.v, d)
        prev.set(e.v, u)
        open.add(e.v)
      }
    }
    if (!cost.has(goal)) return direct
    const middle = []
    for (let u = goal; u; u = prev.get(u)) {
      if (distance(start, u) > 4 && distance(end, u) > 5) middle.push([u.x, u.z])
    }
    return [direct[0], ...middle.reverse(), direct[1]]
  }
  return route
}
export function pathLength(path) {
  let length = 0
  for (let i = 1; i < path.length; i++)
    length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
  return length
}
export function chooseStop(p, route, min, previous, ideal) {
  const dx = Math.sin(p.a),
    dz = Math.cos(p.a)
  let best,
    score = Infinity
  for (const site of stops
    .filter((o) => o !== previous && distance(p, o) > min)
    .sort((a, b) => distance(p, a) - distance(p, b))
    .slice(0, 10)) {
    const dest = route(p, site),
      length = pathLength(dest)
    const heading =
      ((dest[1][0] - p.x) * dx + (dest[1][1] - p.z) * dz) /
      Math.max(1, Math.hypot(dest[1][0] - p.x, dest[1][1] - p.z))
    const risk = Math.abs(length - ideal) + Math.max(0, 1 - heading) * 32
    if (risk < score) {
      score = risk
      best = site
    }
  }
  return best
}
