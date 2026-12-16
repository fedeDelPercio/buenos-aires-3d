// Damage only decreases within a trip. A new outbreak has its own garage.
// Numeric fleet IDs are shared by the local vehicle and all remote proxies.
const paseo = new Map(),
  contacts = new WeakMap(),
  recent = new Map()
let session = null,
  garage = paseo
export function iniciarGaraje(state) {
  session = state
  garage = state ? new Map() : paseo
  recent.clear()
}
export const salud = (o) => garage.get(o?.netId) ?? 100
export const destruido = (o) => salud(o) === 0
export const siniestros = () => garage.size
export function descontar(o, n, notify = true) {
  const id = o?.netId
  if (!Number.isInteger(id) || !(n > 0)) return
  const hp = Math.max(0, salud(o) - n)
  garage.set(id, hp)
  if (notify) {
    recent.delete(id)
    recent.set(id, hp)
    if (recent.size > 32) recent.delete(recent.keys().next().value)
  }
}
export function choque(o, speed) {
  if (!o || speed < 5) return
  const now = performance.now()
  if (now - (contacts.get(o) ?? -1e4) < 335) return
  contacts.set(o, now)
  descontar(o, Math.min(34, (speed - 3) * 1.42) * (o.bus ? 0.72 : 1))
}
export function estadoGaraje() {
  return Array.from(garage, ([id, hp]) => [id, Math.ceil(hp)])
}
// Guests repeatedly publish the last touched IDs; delayed replies must never
// resurrect a wreck or apply the same collision twice.
export function recientes() {
  if (!recent.size || (session && !session.leader)) return
  return Array.from(recent, ([id, hp]) => [id, Math.ceil(hp)])
}
export function aplicarDesgaste(list, mission) {
  if (!list || (mission || '') !== (session?.mission || '')) return
  for (const [id, hp] of list) {
    if (Number.isInteger(id) && hp >= 0 && hp < (garage.get(id) ?? 100)) garage.set(id, hp)
  }
}
