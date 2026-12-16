// One-off import from © OpenStreetMap contributors, ODbL 1.0.
// See datos/lanus.md. No download or geometry library is needed by the game.
import { readFileSync, writeFileSync } from 'node:fs'
import clip from '../backups/geo/node_modules/polygon-clipping/dist/polygon-clipping.cjs.js'
const { elements } = JSON.parse(readFileSync('backups/lanus-osm.json'))
const round = (n) => Math.round(n * 10) / 10
const nodes = new Map(
  elements
    .filter((e) => e.type === 'node')
    .map((e) => [e.id, [round((e.lon + 58.3906) * 91560), round(-(e.lat + 34.70739) * 110940)]]),
)
const roads = [],
  cuts = []
const box = (x, z, X, Z) => [
  [
    [x, z],
    [X, z],
    [X, Z],
    [x, Z],
  ],
]
const station = (d, t) => [round(-2 + 0.96 * d - 0.28 * t), round(0.28 * d + 0.96 * t)]
function cut([x, z], [X, Z], w) {
  const len = Math.hypot(X - x, Z - z)
  if (!len) return
  const a = (X - x) / len,
    b = (Z - z) / len
  const point = (d, f) => [round(x + a * f - b * d), round(z + b * f + a * d)]
  cuts.push([[point(-w, -0.9), point(w, -0.9), point(w, len + 0.9), point(-w, len + 0.9)]])
}
for (const { tags: t, nodes: ids } of elements) {
  if (
    !ids ||
    !t?.name ||
    !/^(primary|residential|secondary|tertiary|pedestrian|living_street|unclassified)$/.test(t.highway) ||
    t.tunnel ||
    t.bridge
  )
    continue
  const name = t.name
  const width = /Yrigoyen/.test(name)
    ? 9
    : /29 de Septiembre|25 de Mayo/.test(name)
      ? 10
      : t.highway === 'pedestrian'
        ? 6
        : 8
  const points = ids
    .map((id) => nodes.get(id))
    .filter(Boolean)
    .map(([x, z]) => {
      // Widen the sidewalk at the eastern bridge and tunnel landings to
      // accommodate both accessible ramps and the staircases.
      if (
        /29 de Septiembre/.test(name) ||
        (x > -80 && x < 44 && z > -90 && z < 170 && 0.96 * (x + 2) + 0.28 * z > 20)
      )
        x = Math.max(x, round((38 - 0.28 * z) / 0.96 - 2))
      return [x, z]
    })
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    if (a.every((v, j) => Math.min(v, b[j]) > 355 || Math.max(v, b[j]) < -355)) continue
    if (Math.min(...[a, b].map(([x, z]) => Math.max(Math.abs(x), Math.abs(z)))) > 480) continue
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.45) continue
    if (a[0] > -90 && Math.abs(0.96 * (a[0] + 2) + 0.28 * a[1]) < 18) continue
    roads.push([name, a, b, width, t.highway === 'pedestrian' ? 1 : 0])
    cut(a, b, width / 2 + (/Yrigoyen/.test(name) ? 5.3 : 3.7))
  }
}
// Right of way, interchange, plaza, side streets and landmark overrides.
cuts.push([
  [-32, 32].flatMap((d, i) =>
    i ? [station(d, 620), station(d, -620)] : [station(d, -620), station(d, 620)],
  ),
])
cuts.push([
  [
    [-102, -76],
    [-12, -76],
    [-51, 112],
    [-95, 112],
  ],
])
cuts.push(box(-96, -176, -39, -138), box(-154, -116, -119, -91), box(-152, -56, -119, -40))
cuts.push(box(-104, -140, -21, -74))
const blocks = clip.difference(box(-351, -335, 351, 335), ...cuts)
const area = (p) =>
  Math.abs(p.reduce((s, [x, z], i) => (i ? s + x * p[i - 1][1] - z * p[i - 1][0] : s), 0) / 2)
const lots = []
let seed = 966
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
for (const block of blocks) {
  const x = block[0].map((p) => p[0]),
    z = block[0].map((p) => p[1])
  const loX = Math.min(...x) - 1,
    loZ = Math.min(...z) - 1,
    hiX = Math.max(...x) + 1,
    hiZ = Math.max(...z) + 1
  const rows = Math.ceil((hiZ - loZ) / 25),
    cols = Math.ceil((hiX - loX) / 22)
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const X = (k) => round(loX + (k * (hiX - loX)) / cols),
        Z = (k) => round(loZ + (k * (hiZ - loZ)) / rows)
      for (const [outline] of clip.intersection(block, box(X(j), Z(i), X(j + 1), Z(i + 1)))) {
        if (area(outline) < 12) continue
        const poly = outline.slice(0, -1).map((p) => p.map(round))
        const floors = random() < 0.075 ? Math.floor(6 + random() * 9) : Math.floor(1 + random() * 3.4)
        lots.push([poly, round(4.1 + (floors - 1) * 3.1)])
      }
    }
}
writeFileSync('src/lanus.json', JSON.stringify({ roads, lots }))
console.log(roads.length, 'segments', lots.length, 'lots')
