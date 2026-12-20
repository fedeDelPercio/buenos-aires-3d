// OSM import for the blocks beyond the original station scene. See lanus.md.
import { readFileSync, writeFileSync } from 'node:fs'
import clip from '../backups/geo/node_modules/polygon-clipping/dist/polygon-clipping.cjs.js'
import { contornoLanus, nucleoLanus, inter, intervalo } from '../src/lanusGeografia.js'

const elements = new Map()
for (const source of ['lanus-osm', 'lanus-oeste-osm', 'lanus-norte-osm'])
  for (const item of JSON.parse(readFileSync(`backups/${source}.json`)).elements)
    elements.set(item.type + item.id, item)

const round = (n) => Math.round(n * 10) / 10
const coord = ({ lon, lat }) => [round((lon + 58.3906) * 91560), round(-(lat + 34.70739) * 110940)]
const nodes = new Map([...elements.values()].filter((e) => e.type === 'node').map((e) => [e.id, coord(e)]))
const box = ([x, z, X, Z]) => [
  [
    [x, z],
    [X, z],
    [X, Z],
    [x, Z],
  ],
]
const point = (a, b, t) => inter(a, b, t).map(round)
const roads = [],
  rails = [],
  cuts = [],
  parks = [],
  sourceRoads = []
const seen = new Set()

function cut([x, z], [X, Z], width) {
  const len = Math.hypot(X - x, Z - z)
  if (len < 0.4) return
  const dx = (X - x) / len,
    dz = (Z - z) / len
  const at = (t, s) => [round(x + dx * t - dz * s), round(z + dz * t + dx * s)]
  cuts.push([[at(-0.95, -width), at(len + 0.95, -width), at(len + 0.95, width), at(-0.95, width)]])
}

for (const { tags: t, nodes: ids } of elements.values()) {
  if (!ids?.length || !t || t.tunnel) continue
  const road = /^(primary|secondary|tertiary|residential|living_street|unclassified|pedestrian)$/.test(
    t.highway,
  )
  const rail = t.railway === 'rail'
  const verts = ids.map((id) => nodes.get(id))
  if (t.leisure === 'park' && ids[0] === ids.at(-1) && verts.every(Boolean)) {
    for (const [p] of clip.intersection([verts], box(contornoLanus)))
      if (p.length >= 4) {
        for (const [shape] of clip.difference([p], box(nucleoLanus))) {
          parks.push([t.name || '', shape.slice(0, -1).map((q) => q.map(round))])
          cuts.push([shape])
        }
      }
  }
  if (!road && !rail) continue
  const name = t.name || ''
  const major = /Yrigoyen|25 de Mayo|Quindimil|Carlos Casares/.test(name)
  const w = rail
    ? 4.2
    : /Yrigoyen/.test(name)
      ? /^yes|^1$/.test(t.oneway)
        ? 9
        : 13.4
      : major || t.highway === 'primary' || t.highway === 'secondary'
        ? t.oneway === 'yes'
          ? 10
          : 11.5
        : t.highway === 'pedestrian'
          ? 6
          : 8
  const ped = t.highway === 'pedestrian' ? 1 : 0
  const oneway = t.oneway === 'yes' || t.oneway === '1' ? 1 : t.oneway === '-1' ? -1 : 0
  for (let i = 1; i < verts.length; i++) {
    const a = verts[i - 1],
      b = verts[i]
    if (!a || !b) continue
    const bounds = intervalo(a, b, contornoLanus)
    if (!bounds) continue
    const core = intervalo(a, b, nucleoLanus)
    // The main viaduct is represented at street grade in this playable edition.
    // Other unrelated flyovers are excluded to avoid false junctions.
    if (t.bridge && !major && !rail) continue
    if (rail) cut(point(a, b, bounds[0]), point(a, b, bounds[1]), 3.6)
    else {
      cut(point(a, b, bounds[0]), point(a, b, bounds[1]), w / 2 + (major ? 4.4 : 3.1))
      sourceRoads.push([name, point(a, b, bounds[0]), point(a, b, bounds[1]), w, ped, oneway])
    }
    const ranges = core
      ? [
          [bounds[0], core[0]],
          [core[1], bounds[1]],
        ]
      : [bounds]
    for (const [lo, hi] of ranges) {
      if (hi <= lo) continue
      const P = point(a, b, lo),
        Q = point(a, b, hi)
      if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) < 0.5) continue
      const key = [name, [P.join(','), Q.join(',')].sort().join(';')].join('|')
      if (seen.has(key)) continue
      seen.add(key)
      if (rail) rails.push([P, Q])
      else roads.push([name, P, Q, w, ped, oneway])
    }
  }
}

const area = (p) =>
  Math.abs(
    p.reduce((s, [x, z], i) => {
      const [X, Z] = p[(i + 1) % p.length]
      return s + x * Z - z * X
    }, 0) / 2,
  )
const lots = []
let seed = 1285
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}

for (const [outline] of clip.difference(box(contornoLanus), box(nucleoLanus), ...cuts)) {
  const xs = outline.map((p) => p[0]),
    zs = outline.map((p) => p[1])
  const x = Math.min(...xs),
    z = Math.min(...zs),
    X = Math.max(...xs),
    Z = Math.max(...zs)
  const cols = Math.max(1, Math.ceil((X - x) / 28)),
    rows = Math.max(1, Math.ceil((Z - z) / 35))
  const atX = (i) => round(x + (i * (X - x)) / cols)
  const atZ = (i) => round(z + (i * (Z - z)) / rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      for (const [p] of clip.intersection([outline], box([atX(i), atZ(j), atX(i + 1), atZ(j + 1)]))) {
        if (area(p) < 22) continue
        const h = random() < 0.036 ? 13 + Math.floor(random() * 6) * 3.1 : 4.1 + Math.floor(random() * 4) * 3.1
        lots.push([p.slice(0, -1).map((q) => q.map(round)), round(h)])
      }
}

// Store just the two real avenue reference polylines needed for runtime traffic.
const avenues = sourceRoads.filter(([name]) => /25 de Mayo|Quindimil|Yrigoyen/.test(name))
writeFileSync('src/lanusOeste.json', JSON.stringify({ roads, lots, rails, parks, avenues }))
console.log(roads.length, 'street segments', lots.length, 'building lots', rails.length, 'rail segments')
