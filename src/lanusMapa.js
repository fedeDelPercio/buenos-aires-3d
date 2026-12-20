import central from './lanus.json' with { type: 'json' }
import west from './lanusOeste.json' with { type: 'json' }
import { intervalo, inter, nucleoLanus } from './lanusGeografia.js'

// Preserve the original station blocks and clips. New OSM data starts at
// their boundary so the same asphalt cannot be drawn by both sections.
const roads = central.roads.flatMap(([name, a, b, width, pedestrian]) => {
  const range = intervalo(a, b, nucleoLanus)
  return range ? [[name, inter(a, b, range[0]), inter(a, b, range[1]), width, pedestrian]] : []
})
export const centralRoadCount = roads.length
export const centralLotCount = central.lots.length
export const lanusMapa = {
  roads: [...roads, ...west.roads],
  lots: [...central.lots, ...west.lots],
  rails: west.rails,
  parks: west.parks,
  avenues: west.avenues,
}
