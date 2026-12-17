import { alturaLanus } from './lanusPlano.js'
import { T, scene, camera, clamp } from './engine.js'
import { equipos, intersectDrone } from './pulsoSim.js'
import { cue } from './pulsoEfectos.js'
import { worldProp } from './pulsoRemoto.js'
import { terrain } from './pulsoTerreno.js'
import { cercanosAlPulso, intersectCivil, alertar, derribar } from './reaccion.js'

const v = (...xyz) => new T.Vector3(...xyz)
const radius = 5.6
// Cosmetic effects run on all clients. Only the player who launched the
// pulse submits damage, via the same cumulative reports as the other slots.
export function arcade({ z, swarm, effects, score }) {
  const pool = []
  function pulse(from, to, local) {
    let item = pool.find((q) => !q.root.visible)
    if (!item) {
      if (pool.length >= 16) return
      const root = new T.Group()
      const glow = new T.MeshBasicMaterial({
        color: 0xffca77,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
      const shell = new T.Mesh(
        new T.IcosahedronGeometry(1, 2),
        new T.MeshBasicMaterial({ color: 0xff9c4a, transparent: true, depthWrite: false }),
      )
      const circle = new T.Mesh(new T.TorusGeometry(1, 0.022, 6, 48), glow)
      const prop = worldProp('orb')
      circle.rotation.x = Math.PI / 2
      root.add(shell, circle, prop)
      root.traverse((m) => m.layers.set(1))
      scene.add(root)
      item = { root, shell, circle, prop, glow }
      pool.push(item)
    }
    item.root.visible = true
    item.root.position.copy(from)
    item.root.scale.setScalar(1)
    item.circle.visible = item.shell.visible = false
    item.prop.visible = true
    item.root.rotation.set(0, 0, 0)
    Object.assign(item, { from, to, local, t: 0, duration: 0.3 + from.distanceTo(to) * 0.024 })
    cue('launch', 0, from)
  }
  function resolve(point, dir, kind) {
    if (z.active && z.stopped) return
    const orb = kind === 'orb',
      blade = kind === 'blade'
    const reach = orb ? radius : blade ? 2.26 : 1.89
    let nearest = Infinity
    const picked = []
    for (const q of z.active ? z.list : swarm.targets) {
      if (q.dead || q.hp <= 0) continue
      const d = v(q.x, z.active ? alturaLanus(q.x,q.z)+1.24 : q.y, q.z).sub(point)
      const dist = d.length()
      if (dist > reach || dist < 0.001) continue
      d.normalize()
      if (!orb && (d.dot(dir) < 0.62 || dist >= nearest)) continue
      if (terrain(point, d, dist - 0.1).kind) continue
      if (!orb) picked.length = 0
      picked.push(q)
      nearest = dist
    }
    if (z.active && picked.length) {
      z.impact(new Map(picked.map((q) => [q.id, false])), orb ? 26 : blade ? 9 : 4)
    } else if (!z.active) {
      score(picked, orb ? 155 : blade ? 80 : 40)
    }
    if (orb) {
      for (const o of cercanosAlPulso(point, radius)) {
        const delta = v(o.x, (o.platform || 0) + 1.12 * (o.scale || 1), o.z).sub(point)
        const dist = delta.length()
        if (dist < 0.12 || !terrain(point, delta.normalize(), dist - 0.1).kind) derribar(o, point)
      }
      alertar(point, point, 15)
    } else if (picked.length) cue('bump', 0, point)
    else {
      const civil = intersectCivil(point, dir, terrain(point, dir, reach).dist)
      if (civil) {
        derribar(civil.actor, point)
        cue('bump', 0, point)
      }
    }
  }
  function use(slot) {
    const { kind } = equipos[slot]
    const origin = camera.position.clone()
    const dir = camera.getWorldDirection(v())
    if (kind !== 'orb') {
      cue(kind)
      resolve(origin, dir, kind)
      return origin.addScaledVector(dir, 1.2)
    }
    const { target, dist } = z.active
      ? z.intersect(origin, dir)
      : intersectDrone(origin, dir, swarm.targets, 15)
    const end = terrain(origin, dir, target ? Math.min(15, dist) : 15)
    const to = origin.clone().addScaledVector(dir, Math.max(0.08, end.dist - 0.13))
    if (!end.kind && !target) to.y = Math.max(0.18, to.y - 1.5)
    to.y = Math.max(0.18, to.y)
    const from = origin.add(v(0.26, -0.22, -0.36).applyQuaternion(camera.quaternion))
    pulse(from, to, true)
    return to
  }
  function tick(dt) {
    for (const q of pool) {
      if (!q.root.visible) continue
      const before = q.t - q.duration
      q.t += dt
      const t = q.t - q.duration
      if (t < 0) {
        const k = q.t / q.duration
        q.root.position.lerpVectors(q.from, q.to, k)
        q.root.position.y += Math.sin(k * Math.PI) * Math.min(1.6, q.from.distanceTo(q.to) * 0.14)
        q.root.rotation.z = q.t * 9
        continue
      }
      if (before < 0) {
        q.root.position.copy(q.to)
        q.root.rotation.z = 0
        q.prop.visible = false
        q.circle.visible = q.shell.visible = true
        effects().beam(q.to, q.to, 0xffbe6d, 'drone', null)
        cue('explode', 0, q.to)
        if (q.local) resolve(q.to, null, 'orb')
      }
      const fade = clamp(t / 0.48)
      q.glow.opacity = (1 - fade) * 0.96
      q.shell.material.opacity = 0.38 * (1 - fade) ** 2
      q.root.scale.setScalar(0.15 + radius * (1 - (1 - fade) ** 3))
      if (fade === 1) q.root.visible = false
    }
  }
  return {
    use,
    tick,
    remote(from, to, action) {
      if (action === 3) pulse(from, to, false)
      else cue(action === 1 ? 'punch' : 'blade', 0, from)
    },
    clear() {
      for (const q of pool) q.root.visible = false
    },
  }
}
