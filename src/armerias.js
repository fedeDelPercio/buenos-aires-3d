import { batch } from './engine.js'
import { barrier, label, shade } from './city.js'

// Coordinates refer to the clear approach in front of the counter, not the
// centre of the kiosk. The four outer sites are one block from each square.
export const armerias = [
  { name: 'Obelisco', x: -10.5, z: -40.2, a: Math.PI },
  { name: 'Norte', x: 278, z: -873.95, a: Math.PI },
  { name: 'Este', x: 1013, z: -115.95, a: Math.PI },
  { name: 'Sur', x: -272, z: 775.8, a: Math.PI },
  { name: 'Oeste', x: -1013, z: 5.8, a: Math.PI },
]

const setback = 1.85
export function puestoCerca(p) {
  if (p.drive || p.ride || p.transit || p.change || p.shared || p.indoors) return null
  for (const point of armerias) {
    const front = p.z - point.z + setback
    if (front > 0.5 && front < 3.35 && Math.abs(p.x - point.x) < 1.96) return point
  }
  return null
}

export function armarPuestos() {
  armerias.forEach(({ x, z: entry, name }, i) => {
    const z = entry - setback
    const g = batch('solid', x, z, 240)
    const fine = batch('detail', x, z, 85)
    const ink = 0x16232f,
      steel = 0x627383,
      trim = 0x21caba,
      amber = 0xffca59
    const box = (u, y, v, w, h, d, color, fx = 0) => g.box(x + u, y, z + v, w, h, d, color, 0, fx)
    const detail = (u, y, v, w, h, d, color, fx = 0) => fine.box(x + u, y, z + v, w, h, d, color, 0, fx)
    const sign = (text, u, y, v, w, h, fg, bg, yaw = 0) => label(text, x + u, y, z + v, w, h, yaw, bg, fg, 1)

    // Narrow pavement kiosk. Keep the through lane behind the customer clear.
    barrier(x - 1.24, z, x + 1.24, z, 0.56)
    shade(x, z + 0.13, 5.2, 2.8)
    box(0, 0.075, 0, 3.48, 0.15, 1.16, 0x424e55)
    box(0, 0.54, 0, 3.36, 0.78, 1.04, ink)
    box(0, 1.54, -0.44, 3.36, 1.37, 0.16, 0x283846)
    box(0, 0.96, 0.06, 3.56, 0.1, 1.3, steel)
    box(0, 0.91, 0.61, 3.45, 0.035, 0.06, trim, 1)
    for (const s of [-1, 1]) {
      box(s * 1.59, 1.64, 0, 0.18, 1.32, 1.04, ink)
      box(s * 1.59, 1.6, 0.535, 0.035, 1.13, 0.05, trim, 1)
      for (let n = 0; n < 7; n++) detail(s * 1.15, 0.34 + n * 0.05, 0.53, 0.55, 0.024, 0.04, steel)
      for (let n = 0; n < 5; n++) detail(s * 1.687, 1.14 + n * 0.17, 0, 0.022, 0.021, 0.82, steel)
    }
    sign('PULSO   /   0' + (i + 1), 0, 0.53, 0.528, 1.38, 0.29, '#88faed', '#16232f')
    box(0, 2.47, 0.04, 3.61, 0.54, 1.29, ink)
    box(0, 2.78, 0.04, 3.74, 0.09, 1.42, steel)
    box(0, 2.715, 0.69, 3.6, 0.025, 0.055, trim, 1)
    box(0, 2.195, 0.44, 3.02, 0.045, 0.17, 0xffedc2, 4)
    sign('A R M E R Í A', -0.3, 2.46, 0.69, 2.67, 0.45, '#f8f5da', '#152634')
    sign('24 h', 1.36, 2.46, 0.692, 0.59, 0.36, '#142534', '#ffca59')
    sign('A R M E R Í A', 0, 2.46, -0.611, 3.12, 0.43, '#f8f5da', '#152634', Math.PI)
    sign(name.toUpperCase(), 0, 1.61, -0.526, 2.38, 0.35, '#88faed', '#192733', Math.PI)

    // Numbered supply cases, recessed cubbies and a lit pickup terminal.
    for (let row = 0; row < 3; row++) {
      const y = 1.025 + 0.36 * row
      detail(-0.38, y, -0.07, 2.19, 0.04, 0.58, steel)
      for (let k = 0; k < 4; k++) {
        const u = -1.21 + 0.54 * k
        const accent = [trim, amber, 0xff8750][(k + row + i) % 3]
        detail(u, y + 0.155, 0, 0.47, 0.26, 0.39, 0x3f535e)
        detail(u, y + 0.256, 0, 0.49, 0.046, 0.42, accent)
        detail(u, y + 0.137, 0.204, 0.16, 0.035, 0.022, 0x101720)
        for (const s of [-1, 1]) detail(u + s * 0.173, y + 0.2, 0.22, 0.034, 0.1, 0.022, steel)
      }
    }
    box(1.113, 1.59, 0.03, 0.725, 1.16, 0.69, ink)
    sign('RETIRÁ', 1.113, 1.9, 0.38, 0.58, 0.18, '#10252d', '#74f5d7')
    detail(1.113, 1.54, 0.388, 0.52, 0.21, 0.04, 0x060d13)
    detail(1.113, 1.43, 0.39, 0.54, 0.035, 0.05, trim, 1)
    for (let n = 0; n < 3; n++) detail(0.96 + n * 0.087, 1.24, 0.386, 0.05, 0.05, 0.036, amber, 1)

    // A double-sided blade sign is legible when walking along the block.
    box(-1.42, 3.28, 0, 0.08, 0.98, 0.09, steel)
    box(-1.42, 3.61, 0.24, 0.2, 0.96, 0.96, ink)
    for (const s of [-1, 1]) {
      const u = -1.42 + s * 0.107
      sign('⚡', u, 3.61, 0.24, 0.85, 0.85, '#fff2b9', '#096660', (s * Math.PI) / 2)
    }
  })
}
