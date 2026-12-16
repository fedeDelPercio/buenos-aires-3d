// Split an edge where a neighbour starts or ends. A single midpoint can hide an entire shop wall.
import fs from 'node:fs'
export function completeFronts(buildings) {
  const cells = new Map(),
    out = []
  for (const b of buildings) {
    const xx = b[0].map((p) => p[0]),
      zz = b[0].map((p) => p[1])
    for (let i = Math.floor((Math.min(...xx) - 0.2) / 20); i <= (Math.max(...xx) + 0.2) / 20; i++)
      for (let j = Math.floor((Math.min(...zz) - 0.2) / 20); j <= (Math.max(...zz) + 0.2) / 20; j++) {
        let k = 200 * i + j
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(b)
      }
  }
  function inside(x, z, poly) {
    let hit = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [a, b] = poly[i],
        [c, d] = poly[j]
      if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
    }
    return hit
  }
  for (let b of buildings) {
    let [p, h, , base] = b
    for (let i = 0; i < p.length; i++) {
      if (!base[i]) continue
      let [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length],
        dx = X - x,
        dz = Z - z,
        L = Math.hypot(dx, dz)
      if (L < 0.06) continue
      let a = x + (0.068 * dz) / L,
        c = z - (0.068 * dx) / L
      const near = new Set(),
        cuts = [0, 1]
      for (let j = 0, n = Math.ceil(L / 5); j <= n; j++) {
        let k = Math.floor((a + (dx * j) / n) / 20) * 200 + Math.floor((c + (dz * j) / n) / 20)
        for (let obj of cells.get(k) || []) if (obj !== b) near.add(obj)
      }
      for (let [poly] of near)
        for (let m = 0; m < poly.length; m++) {
          let [u, v] = poly[m],
            [U, V] = poly[(m + 1) % poly.length],
            det = dx * (V - v) - dz * (U - u)
          if (Math.abs(det) < 1e-8) continue
          let t = ((u - a) * (V - v) - (v - c) * (U - u)) / det,
            r = ((u - a) * dz - (v - c) * dx) / det
          if (t > 0 && t < 1 && r >= 0 && r <= 1) cuts.push(t)
        }
      cuts.sort((a, b) => a - b)
      for (let j = 1; j < cuts.length; j++) {
        let l = cuts[j - 1],
          r = cuts[j],
          t = (l + r) * 0.5
        if ((r - l) * L < 0.045) continue
        let floor = 0
        for (let [poly, H] of near) if (inside(a + t * dx, c + t * dz, poly)) floor = Math.max(floor, H)
        if (floor < base[i] - 0.01)
          out.push(
            [x + l * dx, z + l * dz, x + r * dx, z + r * dz, floor, base[i]].map((n) => +n.toFixed(3)),
          )
      }
    }
  }
  return out
}
const file = 'public/mapa.json',
  map = JSON.parse(fs.readFileSync(file))
map.fronts = completeFronts(map.buildings)
console.log(
  map.fronts.length,
  map.fronts.filter(([x, z, X, Z, y]) => x > -321 && x < -190 && z < -124 && z > -134 && !y),
)
fs.writeFileSync(file, JSON.stringify(map))
