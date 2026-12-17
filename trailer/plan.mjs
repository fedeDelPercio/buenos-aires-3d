// Los cortes y la mezcla comparten una única línea de tiempo en segundos.
export const fps = 24
export const tomas = [
  ['obelisco', 4],
  ['avenida', 2],
  ['volante', 4],
  ['lluvia', 2],
  ['guerrin', 3],
  ['muzza', 2],
  ['movil', 3],
  ['julio', 4],
  ['sube', 2],
  ['anden', 3],
  ['puertas', 2],
  ['viaje', 2],
  ['fiesta', 2],
  ['campeones', 3],
  ['cierre', 4],
]
export const inicio = (toma) =>
  tomas
    .slice(
      0,
      tomas.findIndex(([id]) => id === toma),
    )
    .reduce((n, [, d]) => n + d, 0)
export const duracion = tomas.reduce((n, [, d]) => n + d, 0)
export const audioJulio = 13.025
export const dir = 'backups/rodaje'
