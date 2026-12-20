// Local grid in metres. The new survey joins the existing Rivadavia border.
export const corredor = { west: -593.56, east: 574, north: 521, south: 2970 }
const seamX = [-593.56, -466, -337, -207, -68, -33, 9, 45, 183.93, 313.93, 442, 574]
const seamZ = [536, 530, 529, 525, 522, 521, 522, 522, 523, 522, 522, 522]
export function bordeRivadavia(x) {
  let i = 1
  while (i < seamX.length - 1 && x > seamX[i]) i++
  const t = (x - seamX[i - 1]) / (seamX[i] - seamX[i - 1])
  return seamZ[i - 1] + (seamZ[i] - seamZ[i - 1]) * t
}
export const enCorredor = (x, z) =>
  x >= corredor.west && x <= corredor.east && z > bordeRivadavia(x) && z <= corredor.south

export const terminalConstitucion = [-101, 2680]
export const hitosSur = {
  mop: { x: -60, z: 939, width: 37, depth: 49 },
  uade: { x: -171.5, z: 1474, width: 119, depth: 116 },
}
export const puntosSur = [
  ['Edificio de Evita', 'Ex Ministerio de Obras Públicas', -65, 824, 0.058, 0.43, 'sur'],
  ['UADE', 'Campus urbano · Lima 757', -81, 1468, -2.02, 0.23, 'sur'],
  ['Plaza Constitución', 'Estación del Ferrocarril Roca', -101, 2601, 0, 0.15, 'sur'],
]
export function nombreCorredor(x, z) {
  if (z > 2460 && x > -490 && x < 270) return 'CONSTITUCIÓN'
  if (z > 1330 && x > 96) return 'SAN TELMO'
  if (z > 1638) return 'CONSTITUCIÓN'
  return 'MONSERRAT'
}
