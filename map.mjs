import fs from 'node:fs'
import sharp from 'sharp'
const { points, ways } = JSON.parse(fs.readFileSync('raw.json'))
const transform = ([lon, lat]) => {
  const x = (lon + 58.3816296) * 91740,
    z = (-lat - 34.6037093) * 110940
  return [
    Math.round((x * 0.99745 - z * 0.0714) * 100) / 100,
    Math.round((z * 0.99745 + x * 0.0714) * 100) / 100,
  ]
}
const center = (p) => p.reduce((a, b) => a.map((v, i) => v + b[i] / p.length), [0, 0])
let svg =
  '<svg width="2460" height="2280" viewBox="-630 -570 1230 1140" xmlns="http://www.w3.org/2000/svg"><rect x="-630" y="-570" width="1230" height="1140" fill="#ebeae4"/>'
const world = { buildings: [], roads: [], areas: [], trees: [], pois: [] }
for (let [t, ps, id] of ways) {
  if (ps.some((p) => !p)) continue
  const p = ps.map(transform),
    [x, z] = center(p)
  if (t.building) {
    if (t.building === 'roof' || t.building === 'obelisk') continue
    world.buildings.push([p, +t.height || +t['building:levels'] * 3.3 || 0, t.name || '', id])
    svg += '<polygon points="' + p.join(' ') + '" fill="#a5948a" stroke="#666" stroke-width=".5"/>'
  } else if (
    t.highway &&
    /^(trunk|primary|secondary|tertiary|trunk_link|service|residential|unclassified|busway|living_street|pedestrian)$/.test(
      t.highway,
    ) &&
    !t.tunnel
  ) {
    world.roads.push([t.name || '', p, t.highway, +t.lanes || 0, t.oneway, t.bus || t.access])
    svg +=
      '<polyline points="' +
      p.join(' ') +
      '" fill="none" stroke="' +
      (t.highway === 'pedestrian'
        ? '#a37'
        : t.highway === 'service'
          ? '#33a'
          : t.highway === 'busway'
            ? '#077'
            : '#515661') +
      '" stroke-width="' +
      (t.lanes * 3 || 4) +
      '"/>'
  } else if (
    t.leisure ||
    t.landuse === 'grass' ||
    t.place === 'square' ||
    t.natural === 'grassland' ||
    t.area === 'yes' ||
    t['area:highway']
  ) {
    world.areas.push([
      t.leisure || t.landuse || t.place || t['area:highway'] || t.natural || t.highway || '',
      p,
      t.name || '',
    ])
    svg += '<polygon points="' + p.join(' ') + '" fill="#6e5" opacity=".45"/>'
  }
}
for (let [t, p] of points) {
  let [x, z] = transform(p)
  if (t.natural === 'tree') world.trees.push([x, z])
  if (
    t.name &&
    (t.shop ||
      t.amenity ||
      t.tourism ||
      t.public_transport ||
      t.railway ||
      t.historic ||
      t.leisure ||
      t.artwork_type)
  ) {
    world.pois.push([
      t.name,
      x,
      z,
      t.shop ||
        t.amenity ||
        t.tourism ||
        t.public_transport ||
        t.railway ||
        t.historic ||
        t.leisure ||
        t.artwork_type,
    ])
    if (Math.abs(z) < 55 || Math.abs(x) < 100)
      svg += '<circle cx="' + x + '" cy="' + z + '" r=".9" fill="red"/>'
  }
}
for (let x = -600; x <= 600; x += 50)
  for (let z = -550; z < 570; z += 50)
    svg += '<text x="' + x + '" y="' + z + '" font-size="5" fill="#202020">' + x + ',' + z + '</text>'
console.log(Object.values(world).map((a) => a.length))
fs.mkdirSync('public', { recursive: true })
fs.writeFileSync('datos/city.json', JSON.stringify(world))
await sharp(Buffer.from(svg + '</svg>'))
  .png()
  .toFile('map.png')
await sharp('map.png').extract({ left: 260, top: 820, width: 1480, height: 640 }).toFile('center.png')
