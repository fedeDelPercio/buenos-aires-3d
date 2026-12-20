// Coordinates are metres relative to the old station datum until rendering.
export const nucleoLanus = [-351, -335, 351, 335]
export const contornoLanus = [-1460, -1390, 351, 335]

// Return the portion of a segment that lies inside an axis-aligned area.
export function intervalo(a, b, [x, z, X, Z]) {
  let lo = 0
  let hi = 1
  for (const [i, low, high] of [
    [0, x, X],
    [1, z, Z],
  ]) {
    const delta = b[i] - a[i]
    if (!delta) {
      if (a[i] < low || a[i] > high) return null
      continue
    }
    const j = (low - a[i]) / delta
    const k = (high - a[i]) / delta
    lo = Math.max(lo, Math.min(j, k))
    hi = Math.min(hi, Math.max(j, k))
    if (hi <= lo) return null
  }
  return [lo, hi]
}

export const inter = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
