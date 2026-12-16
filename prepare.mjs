import fs from 'node:fs'
import { ShapeUtils, Vector2 } from 'three'
const read = (name) => JSON.parse(fs.readFileSync('datos/' + name + '.json'))
const { roads, areas, pois } = read('city')
const grid = new Map(),
  inside = ([x, z], p) => {
    let hit = false
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      let [a, b] = p[i],
        [c, d] = p[j]
      if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
    }
    return hit
  }
function clean(p) {
  p = p.slice()
  for (let i = p.length - 1; i >= 0 && p.length > 3; i--) {
    const [a, b] = p[(i - 1 + p.length) % p.length],
      [x, z] = p[i],
      [c, d] = p[(i + 1) % p.length]
    if (
      Math.hypot(x - a, z - b) < 0.12 ||
      Math.abs((c - a) * (b - z) - (a - x) * (d - b)) < 0.13 * Math.hypot(c - a, d - b)
    )
      p.splice(i, 1)
  }
  return p
}
const data = read('tejido')
  .filter(
    ([p, h, s]) => s && !s.includes('PLZ1') && s !== '05-038-009' && Math.max(...p[0].map(Math.abs)) < 720,
  )
  .map(([p, h, s]) => [clean(p), h, s])
for (let v of data) {
  let p = v[0],
    xx = p.map((a) => a[0] / 20),
    zz = p.map((a) => a[1] / 20)
  for (let x = Math.floor(Math.min(...xx)); x <= Math.max(...xx); x++)
    for (let z = Math.floor(Math.min(...zz)); z <= Math.max(...zz); z++) {
      let key = x * 200 + z
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push(v)
    }
}
const buildings = []
for (let v of data) {
  let [p, h, s] = v,
    edges = [],
    a = 0
  for (let i = 0; i < p.length; i++) {
    let [x, z] = p[i],
      [u, w] = p[(i + 1) % p.length],
      d = Math.hypot(u - x, w - z)
    a += x * w - z * u
    let X = (x + u) / 2 + ((w - z) * 0.09) / d,
      Z = (z + w) / 2 - ((u - x) * 0.09) / d
    let base = 0
    for (let b of grid.get(Math.floor(X / 20) * 200 + Math.floor(Z / 20)) || [])
      if (b !== v && inside([X, Z], b[0])) base = Math.max(base, b[1])
    edges.push(Math.min(base, h))
  }
  if (a < 8) continue
  let far = Math.max(...p[0].map(Math.abs)) > 550
  if (far && (h < 6 || a < 40)) continue
  buildings.push([
    p,
    h,
    s,
    edges,
    ShapeUtils.triangulateShape(
      p.map((a) => new Vector2(...a)),
      [],
    ).flat(),
  ])
}
let streets = roads.filter(
  ([n, p, t]) =>
    (n &&
      (!['service'].includes(t) || n.startsWith('Metrobús') || n === 'Avenida Corrientes') &&
      !n.includes('Salida') &&
      !(n === 'Avenida Corrientes' && t === 'service')) ||
    t === 'trunk_link',
)
streets.push([
  'Av. Corrientes',
  [
    [-610, 1],
    [-154, -0.5],
  ],
  'service',
  2,
])
for (let x of [-451, -322, -193])
  streets.push([
    '',
    [
      [x, -16],
      [x, 16],
    ],
    'residential',
    2,
  ])
let poi = pois.filter(
  ([n, x, z, t]) =>
    /restaurant|cafe|fast_food|shop|clothes|shoes|book|theatre|hotel|convenience|kiosk|pharmacy|cinema|bank|bar|ice_cream|confectionery|mobile_phone|museum|supermarket|pastry/.test(
      t,
    ) && n.length <= 28,
)
console.log(buildings.length, streets.length, poi.length)
fs.writeFileSync('public/mapa.json', JSON.stringify({ buildings, streets, areas, poi }))
