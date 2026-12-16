import { walkers, ease } from './mobility.js'
import { collide } from './city.js'
import { alertar, derribar, civilActivo } from './reaccion.js'

// Only actors with stable network IDs can be held by a synced horde.
const walking = (o) => o.civilId && !o.seat && civilActivo(o)
const garden = [{ x: 9, z: -81 }]

export function victimas() {
  const held = new Map()
  let frame = 0

  function targets(players = garden) {
    const people = []
    for (const o of walkers) {
      if (!walking(o)) continue
      // Keep the horde's inner loop local even if the party splits up.
      for (const p of players) {
        if ((o.x - p.x) ** 2 + (o.z - p.z) ** 2 > 50 ** 2) continue
        people.push(o)
        break
      }
    }
    return people
  }

  function release(o, escape) {
    held.delete(o.civilId)
    const g = o.grab
    if (!g) return
    o.grab = null
    if (o.down || o.fallTime != null) return
    // A rescued pedestrian breaks away. A cancelled round returns everyone
    // to their original footpath without another panic reaction.
    o.recover = o.alarmed = true
    if (escape) alarm(g, 6)
  }

  function alarm(g, radius) {
    const source = { x: g.x, z: g.z, y: 1.35 }
    alertar(source, source, radius)
  }

  function tick(dt, list, replica = false) {
    if (dt <= 0) return
    frame++
    for (const z of list) {
      if (!z.victim || z.dead || !(z.bite > 0)) continue
      let o = held.get(z.victim)
      if (!o) {
        o = walkers.find((w) => w.civilId === z.victim)
        if (!o || !walking(o) || Math.hypot(o.x - z.x, o.z - z.z) > 44) continue
        // recover suppresses route corrections in the shared city snapshot.
        o.recover = o.alarmed = true
        o.flee = null
        o.run = o.walk = o.talk = o.offset = 0
        o.grab = { by: z.id, startX: o.x, startZ: o.z, startA: o.a, phase: 0 }
        held.set(z.victim, o)
      }
      const g = o.grab
      if (!g || g.by !== z.id || !walking(o)) continue
      g.frame = frame
      g.x = z.x
      g.z = z.z
      // Follow the attacker's animation clock, including on a delayed client.
      // Plant both feet, brace against the shoulders, then get pulled closer.
      const t = (g.phase = Math.max(g.phase, Math.min(z.bite, 0.6)))
      const pull = ease((t - 0.35) / 0.25)
      const range = 0.67 - 0.19 * pull + 0.026 * Math.sin(t * 29) * (1 - pull)
      const turn = z.a + Math.PI - g.startA
      const align = ease(t / 0.145)
      const twist = 0.09 * Math.sin(t * 39) * (1 - pull)
      const x = z.x + Math.sin(z.a) * range
      const zPos = z.z + Math.cos(z.a) * range
      o.a = g.startA + (Math.atan2(Math.sin(turn), Math.cos(turn)) + twist) * align
      ;[o.x, o.z] = collide(g.startX + align * (x - g.startX), g.startZ + align * (zPos - g.startZ), 0.23)
      if (!g.called && t >= 0.18) {
        g.called = true
        alarm(g, 7)
      }
      if (t >= 0.6) {
        derribar(o, z, !replica)
        alarm(g, 13)
        release(o, false)
      }
    }
    // Handles a rescue, a lost target and a disappearing attacker alike.
    for (const o of held.values()) if (o.grab?.frame !== frame) release(o, true)
  }

  function clear() {
    for (const o of held.values()) release(o, false)
  }
  return { targets, tick, clear }
}
