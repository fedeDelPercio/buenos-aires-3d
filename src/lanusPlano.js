// The railway is 16.26 degrees off the map grid. d runs across the tracks,
// t along them towards Temperley. The world offset keeps both areas online.
export const baseLanus = 4600
export const limitesLanus = Object.freeze({
  minX: -1420,
  maxX: 323,
  minZ: baseLanus - 1340,
  maxZ: baseLanus + 310,
})
// The guard band classifies collision queries that take a step beyond the kerb.
export const enLanus = (z) => z > limitesLanus.minZ - 66 && z < limitesLanus.maxZ + 190
export const via = (d, t) => [-2 + 0.96 * d - 0.28 * t, baseLanus + 0.28 * d + 0.96 * t]
export const lateral = (x, z) => (x + 2) * 0.96 + (z - baseLanus) * 0.28
export const tramo = (x, z) => -(x + 2) * 0.28 + (z - baseLanus) * 0.96
export const rumbo = Math.atan2(0.96, 0.28)
// West platform beside track 1. Coordinates match westEntrance in the model.
export const andenOeste = Object.freeze({
  oeste: -15.0,
  este: -9.91,
  inicio: -148,
  fin: 86,
  altura: 1.42,
  entrada: -12,
  anchoEscalera: 4.365,
  pie: -15.10,
  desembarco: -13.255,
})
export const cruces = [
  {
    t: 21,
    width: 6.4,
    rise: -3.65,
    run: 11.6,
    steps: 22,
    title: 'Paso bajo nivel',
  },
  {
    t: 94,
    width: 4.6,
    rise: 6.8,
    run: 14.8,
    steps: 40,
    title: 'Puente peatonal',
  },
]
export function alturaLanus(x, z) {
  if (!enLanus(z)) return 0
  const t = tramo(x, z),
    d = Math.abs(lateral(x, z))
  for (const c of cruces) {
    if (Math.abs(t - c.t) > c.width / 2 || d >= 15 + c.run) continue
    return c.rise * Math.min(1, (15 + c.run - d) / c.run)
  }
  const a = andenOeste
  if (t > a.inicio && t < a.fin && lateral(x,z) < a.este) {
    const west = lateral(x,z)
    if (Math.abs(t - a.entrada) < a.anchoEscalera / 2 && west > a.pie && west < a.desembarco)
      return a.altura * (west - a.pie) / (a.desembarco - a.pie)
    if (west >= a.oeste && (west >= a.desembarco || Math.abs(t-a.entrada) >= a.anchoEscalera/2))
      return a.altura
  }
  return 0
}
export function viaCerrada(x, z, r) {
  if (Math.abs(lateral(x, z)) >= 15 + r) return false
  const t = tramo(x, z)
  if (Math.abs(t) > 354) return false
  const a = andenOeste, d = lateral(x,z)
  if (r < 0.56 && d < a.este - r && t > a.inicio + r && t < a.fin - r) return false
  return !cruces.some((c) => Math.abs(t - c.t) < c.width / 2 - r)
}
export const puntosLanus = [
  ['Estación Lanús', 'Línea Roca · Acceso oeste', ...via(-44, -12), rumbo, 0.072, 'lanus'],
  ['Bingo Lanús', 'Av. Hipólito Yrigoyen 4450', -119, baseLanus - 157, Math.PI / 2, 0.115, 'lanus'],
  ['Las Pampas', 'Frente a las dársenas', -97, baseLanus - 48, -Math.PI / 2, 0.074, 'lanus'],
  ['Paso bajo nivel', 'Escaleras y rampa a Lanús Este', ...via(-32, 21), rumbo, -0.19, 'lanus'],
  ['Puente peatonal', 'Escalera sobre las vías', ...via(-34, 94), rumbo, 0.255, 'lanus'],
  ['Lanús Este', '29 de Septiembre y 9 de Julio', ...via(31, 25), rumbo + 0.42, 0.015, 'lanus'],
  ['Centro de transbordo', 'Colectivos · Av. Hipólito Yrigoyen', -53, baseLanus + 9, -1.94, 0.02, 'lanus'],
  ['Av. 25 de Mayo', 'Lanús Oeste · Centro comercial', -461, baseLanus + 63, -1.66, 0.055, 'lanus'],
  [
    'Carlos Casares',
    'Gobernador Carlos Casares y Av. 25 de Mayo',
    -1280,
    baseLanus - 176,
    -1.78,
    0.055,
    'lanus',
  ],
  ['Manuel Quindimil', 'Ex Máximo Paz · Hipólito Yrigoyen', -176.4, baseLanus - 1038.5, -2.25, 0.055, 'lanus'],
]
export function nombreLanus(x, z) {
  const d = lateral(x, z),
    t = tramo(x, z)
  for (const c of cruces) if (Math.abs(t - c.t) < c.width / 2 && Math.abs(d) < 16 + c.run) return c.title
  if (x < -90 && Math.abs(z - baseLanus + 156) < 18 && x > -124) return 'Bingo Lanús'
  if (x < -91 && Math.abs(z - baseLanus + 48) < 9 && x > -123) return 'Las Pampas'
  if (Math.abs(d) < 58 && Math.abs(t) < 132) return 'Estación Lanús'
  if (x > -94 && x < -60 && Math.abs(z - baseLanus) < 80) return 'Centro de transbordo'
  return ''
}

// Only completing the five Capital waves unlocks the campaign default.
// A free-play visit (including joining a friend's room) never sets this flag.
const record = 'ba3d.campana.lanus.v1'
let earned = false
export function desbloqueado() {
  try {
    return earned || localStorage.getItem(record) === '1'
  } catch {
    return earned
  }
}
export function ganarCapital(s) {
  if (s.map !== 'capital' || s.stage !== 'won' || s.wave !== 5) return false
  earned = true
  try {
    localStorage.setItem(record, '1')
  } catch {}
  return true
}
