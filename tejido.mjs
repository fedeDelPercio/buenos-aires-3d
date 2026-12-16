import fs from 'node:fs'
import readline from 'node:readline'
const transform = ([lon, lat]) => {
  const x = (lon + 58.3816296) * 91740,
    z = (-lat - 34.6037093) * 110940
  return [
    Math.round((x * 0.99745 - z * 0.0714) * 100) / 100,
    Math.round((z * 0.99745 + x * 0.0714) * 100) / 100,
  ]
}
let buildings = [],
  r = readline.createInterface({ input: fs.createReadStream('tejido.geojson') })
for await (let line of r) {
  if (!line.startsWith('{ "type"') || !line.match(/-58\.(37|38|39)/) || !line.match(/-34\.(59|60|61)/))
    continue
  let {
    properties: { smp, altura },
    geometry,
  } = JSON.parse(line.replace(/,$/, ''))
  for (let [coords] of geometry.coordinates) {
    let p = coords.slice(0, -1).map(transform)
    if (!p.length || Math.max(Math.abs(p[0][0]), Math.abs(p[0][1])) > 760 || altura < 2 || altura > 160)
      continue
    let a =
      p.reduce((sum, [x, z], i) => sum + x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0], 0) / 2
    if (Math.abs(a) < 6) continue
    if (a < 0) p.reverse()
    buildings.push([p, altura, smp])
  }
}
fs.writeFileSync('datos/tejido.json', JSON.stringify(buildings))
console.log(buildings.length)
console.log(buildings.filter(([p]) => p.some(([x, z]) => Math.abs(x + 402) < 11 && Math.abs(z - 13) < 3)))
console.log(
  buildings
    .filter(([p]) => p.some(([x, z]) => Math.abs(x) < 56 && Math.abs(z) < 60))
    .map(([p, h, s]) => [s, h, p[0]]),
)
