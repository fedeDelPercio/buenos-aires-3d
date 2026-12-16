import { baseLanus, enLanus, via } from './lanusPlano.js'

// Each carriageway in the OSM extract follows its actual direction of flow.
// Continue past the playable boundary so a car never turns around at the kerb.
export function vidaLanus(segments, libre, random) {
  const roads = segments.filter((s) => enLanus(s.z) && s.name?.includes('Yrigoyen'))
  if (!roads.length) return
  const lanes = [],
    feet = [],
    parked = []
  for (const dir of [1, -1]) {
    const stretches = roads
      .filter(
        (s) =>
          (s.Z - s.z) * dir > 0 &&
          Math.min(s.z, s.Z) < baseLanus + 270 &&
          Math.max(s.z, s.Z) > baseLanus - 270,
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

  // Northbound buses open towards their islands. The kerb cars sit outside
  // the moving lane, with enough room for a player to reach either door.
  for (const [x, z, id, bus = false] of [
    [-79, -26, 20, true],
    [-69, 3, 25, true],
    [-94.4, -49, 0],
    [-93.6, -18, 27],
    [-93, 12, 28],
    [-92, 56, 29],
    // A car alongside the first bay makes the two-stage jump possible on foot.
    [-82, -26, 0],
  ]) {
    const angle = bus ? Math.PI : Math.PI + 0.029
    if ([-1, 0, 1].every((s) => libre(x, baseLanus + z + s * (bus ? 4.8 : 1.5), bus ? 1.55 : 1.28)))
      parked.push({ x, z: baseLanus + z, angle, id, bus })
  }
  return { lanes, parked, feet }
}
