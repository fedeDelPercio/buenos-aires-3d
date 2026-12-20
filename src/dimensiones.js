// Metres. Length, body width (without mirrors), height and wheelbase per
// Argentine specification. The remaining stations describe the modelled profile.
export const profiles = [
  {
    name: 'Toyota Etios',
    length: 3.777,
    width: 1.695,
    height: 1.51,
    wheelbase: 2.46,
    frontAxle: 1.1235,
    tyre: 0.3015,
    waist: 0.967,
    rear: -1.788,
    back: -1.48,
    front: 1.005,
    rake: 0.213,
    roof: 0.644,
    mirrors: 1.974,
    eye: 0.033,
    taper: 0.107,
    wrap: 0.119,
    slope: 0.035,
    nose: 0.134,
  },
  {
    name: 'Toyota Corolla',
    length: 4.63,
    width: 1.78,
    height: 1.435,
    wheelbase: 2.7,
    frontAxle: 1.38,
    tyre: 0.316,
    waist: 0.903,
    rear: -1.878,
    back: -1.005,
    front: 1.169,
    rake: 0.106,
    roof: 0.619,
    mirrors: 2.038,
    eye: -0.045,
    taper: 0.128,
    wrap: 0.203,
    slope: 0.067,
    nose: 0.123,
  },
  {
    name: 'Jeep Renegade',
    length: 4.268,
    width: 1.805,
    height: 1.698,
    wheelbase: 2.57,
    frontAxle: 1.242,
    tyre: 0.352,
    waist: 1.058,
    rear: -2.035,
    back: -1.822,
    front: 1.093,
    rake: 0.568,
    roof: 0.742,
    mirrors: 2.04,
    eye: 0.17,
    taper: 0.034,
    wrap: 0.061,
    slope: 0.012,
    nose: 0.036,
  },
]
// 15 through 26 are reserved for buses.
export const profile = (id) => (id >= 27 ? profiles[id - 27] : undefined)
export const tyre = (id) => profile(id)?.tyre ?? 0.319
export const eyeOffset = (id) => profile(id)?.eye ?? 0
export const halfWidth = (o) =>
  o.bus
    ? 1.32
    : o.special === 'same'
      ? 1.02
      : o.special === 'fiat'
        ? 0.79
        : profile(o.id)
          ? profile(o.id).width / 2
          : 0.945
export const modelOf = (id) => (id >= 27 && id <= 29 ? id - 23 : id >= 12 ? 3 : id % 3)
export const lengthOf = (o) =>
  o.bus
    ? 5.96
    : o.special === 'same'
      ? 2.83
      : o.special === 'fiat'
        ? 1.82
        : profile(o.id)
          ? profile(o.id).length / 2
          : [2.182, 2.0275, 2.269, 2.182][modelOf(o.id)]
export function axle(o, front) {
  const p = profile(o.id)
  if (p) return p.frontAxle - (front ? 0 : p.wheelbase)
  return (front ? [1.282, 1.2025, 1.348, 1.282] : [-1.239, -1.3355, -1.3, -1.239])[modelOf(o.id)]
}
export const stance = (id) =>
  profile(id) ? profile(id).width / 2 - 0.043 : [0.854, 0.864, 0.902, 0.854][modelOf(id)]
// The parked examples keep a recognisable paint finish. Traffic adds other finishes.
const colors = [
  [0xd2d4d5, 0x902d27, 0x595a5f, 0xecece8, 0x284972],
  [0xf3f2ec, 0x31373d, 0x7a2027, 0xb2aea9, 0x233750],
  [0x646c54, 0x25272c, 0xefece6, 0x8b3027, 0x7d8284],
]
export function paint(id, variant = 0) {
  return colors[id - 27]?.[variant % 5] ?? 0xffffff
}
