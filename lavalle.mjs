import fs from 'node:fs'
import { XMLParser } from 'fast-xml-parser'
const src = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  isArray: (n) => ['nd', 'tag', 'node', 'way'].includes(n),
}).parse(fs.readFileSync('datos/lavalle.osm', 'utf8')).osm
function tags(x) {
  return Object.fromEntries((x.tag || []).map((t) => [t.k, t.v]))
}
let nodes = Object.fromEntries(src.node.map((n) => [n.id, [+n.lon, +n.lat]]))
const transform = ([lon, lat]) => {
  const x = (lon + 58.3816296) * 91740,
    z = (-lat - 34.6037093) * 110940
  return [
    Math.round((x * 0.99745 - z * 0.0714) * 100) / 100,
    Math.round((z * 0.99745 + x * 0.0714) * 100) / 100,
  ]
}
const center = (p) => p.reduce((a, b) => a.map((v, i) => v + b[i] / p.length), [0, 0])
let ways = src.way.map((w) => [tags(w), w.nd.map((d) => transform(nodes[d.ref])), w.id]),
  pts = src.node.filter((n) => n.tag).map((n) => [tags(n), transform(nodes[n.id])])
const inside = ([x, z]) => x < -185 && x > -323 && z > -525 && z < -137
const park = src.relation.find((r) => tags(r).leisure === 'park' && tags(r).name === 'Plaza Lavalle')
const lawns = park.member.map((m) => ways.find((w) => w[2] === m.ref)[1])
const walks = ways
  .filter(([t, p]) => inside(center(p)) && t.highway === 'footway' && !t.tunnel)
  .map((w) => w[1])
const trees = pts.filter(([t, p]) => inside(p) && t.natural === 'tree').map((w) => w[1])
console.log(
  park.id,
  lawns.map((p) => p.slice(0, 6)),
  walks.map((p) => [p[0], p.at(-1)]),
  trees.length,
)
fs.writeFileSync('src/lavalle.json', JSON.stringify({ lawns, walks, trees }))
