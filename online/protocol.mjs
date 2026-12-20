// Keep road-vehicle model IDs shared by the validator and clients.
export const maxVehicleModel = 33
export const isBusModel = (id) => Number.isInteger(id) && ((id >= 15 && id <= 26) || (id >= 30 && id <= maxVehicleModel))

// Compact v1 is a complete snapshot, not a delta. A reconnect needs no history.
// The client restores omitted fields before interpolation so stale vehicles,
// gestures and chat cannot survive a transition back to walking.
const empty = {
  roofId: -1,
  wear: undefined,
  pulse: null,
  train: null,
  theater: null,
  flag: false,
  walk: 0,
  phase: 0,
  handMode: '',
  exchange: null,
  car: null,
  drive: false,
  bus: false,
  model: 0,
  transit: null,
  rideId: '',
  falls: undefined,
  seat: 0,
  seated: false,
  say: undefined,
  rain: 0,
  sky: 0,
  clouds: 0,
}
const pulseDefaults = { lift: 0, pitch: 0, aim: 0, reload: 0, seq: 0, civil: false, point: null, mission: '' }
const guestDefaults = { out: false, previous: '', meals: 0, rescue: '' }
const fields = [
  'uid',
  'name',
  'stamp',
  'since',
  'space',
  'x',
  'y',
  'z',
  'a',
  'speed',
  'avatar',
  'hour',
  'cycle',
  ...Object.keys(empty),
]
const encoded = new WeakMap()
function compactPulse(p) {
  const data = {}
  for (const k in p) {
    if (p[k] === pulseDefaults[k] || (p.z && !p.host && p[k] === guestDefaults[k])) continue
    data[k] = p[k]
  }
  return data
}
export function snapshot(player, compact, self) {
  // Each member publishes a new object each tick. All other clients can reuse
  // this encoding except when assignSeats adjusts one of the three seat fields.
  if (compact && !self) {
    const prev = encoded.get(player)
    if (prev && prev.seat === player.seat && prev.seated === player.seated && prev.rideId === player.rideId)
      return prev.result
  }
  const result = {}
  for (const k of fields) {
    const value = player[k]
    if (value === undefined) continue
    if (compact) {
      if (value === empty[k] || (self && (k === 'pulse' || k === 'falls' || k === 'wear'))) continue
      if (k === 'pulse' && value) {
        result.pulse = compactPulse(value)
        continue
      }
    }
    result[k] = value
  }
  if (compact && !self)
    encoded.set(player, { seat: player.seat, seated: player.seated, rideId: player.rideId, result })
  return result
}
export function expand(message) {
  if (message?.compact !== 1 || !Array.isArray(message.players)) return message
  message.players = message.players.map((p) => {
    const q = { ...empty, ...p }
    if (p.pulse)
      q.pulse =
        p.pulse.z && !p.pulse.host
          ? { ...pulseDefaults, ...guestDefaults, ...p.pulse }
          : { ...pulseDefaults, ...p.pulse }
    return q
  })
  return message
}
