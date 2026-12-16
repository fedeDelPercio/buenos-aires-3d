import fs from 'node:fs'
import { XMLParser } from 'fast-xml-parser'
const src = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  isArray: (n) => ['nd', 'tag', 'node', 'way'].includes(n),
}).parse(fs.readFileSync('zona.osm', 'utf8')).osm
function tags(x) {
  return Object.fromEntries((x.tag || []).map((t) => [t.k, t.v]))
}
let nodes = Object.fromEntries(src.node.map((n) => [n.id, [+n.lon, +n.lat]]))
const raw = {
  points: src.node.filter((n) => n.tag).map((n) => [tags(n), nodes[n.id]]),
  ways: src.way.map((w) => [tags(w), w.nd.map((d) => nodes[d.ref]), w.id]),
}
fs.writeFileSync('raw.json', JSON.stringify(raw))
const { points, ways } = raw
console.log(points.filter(([t]) => /^(Güerrín|Obelisco)$/.test(t.name)))
console.log(ways.filter(([t]) => /^(Obelisco|Obelisco de Buenos Aires)$/.test(t.name)))
console.log(ways.filter(([t]) => t.building).length, ways.filter(([t]) => t['building:levels']).length)
for (let name of ['Avenida Corrientes', 'Avenida 9 de Julio', 'Cerrito'])
  console.log(
    name,
    ways
      .filter(([t]) => t.name === name && t.highway && !t.area)
      .slice(0, 10)
      .map(([t, p]) => [t.highway, t.lanes, p[0], p.at(-1)]),
  )
