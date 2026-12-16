// Track the driver's clock, not the arrival of each passenger's snapshot.
// Multiple replies can contain the same driver stamp. They must not reset
// elapsed time, or the view brakes and accelerates on every network tick.
const samples = new WeakMap()
const arc = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const limit = (x, m) => Math.min(m, Math.max(-m, x))

export function updatePose(v, q, dt) {
  const snap = v.drive !== q.drive || v.car?.netId !== q.car?.netId ||
    Math.hypot(v.x - q.x, v.z - q.z) > 9 || !!q.exchange
  let x = q.x, z = q.z, a = q.a
  if (q.drive && q.car && !snap && Number.isFinite(q.stamp)) {
    let s = samples.get(v)
    if (!s) {
      s = {stamp: q.stamp, a, age: 0, rate: 0}
      samples.set(v, s)
    } else {
      s.age += dt
      const gap = (q.stamp - s.stamp) * 0.001
      if (gap > 0) {
        s.rate = gap < 0.36 ? limit(arc(a - s.a) / gap, 1.42) : 0
        s.age = gap < 0.36 ? limit((s.age - gap) * 0.85, 0.09) : 0
        s.a = a
        s.stamp = q.stamp
      }
    }
    // Coast only briefly across a missed update, with a hard distance cap.
    // Blend toward the real stop immediately when braking or colliding.
    const t = Math.min(0.18, s.age)
    const travel = limit((q.speed || 0) * t, 2.65)
    const turn = travel ? s.rate * t : 0
    x += Math.sin(a + turn / 2) * travel
    z += Math.cos(a + turn / 2) * travel
    a += turn
  } else samples.delete(v)
  const k = snap ? 1 : 1 - Math.exp(-dt * (q.drive ? 13 : 16))
  const pose = {
    x: v.x + (x-v.x)*k,
    y: v.y + (q.y-v.y)*k,
    z: v.z + (z-v.z)*k,
    a: v.a + arc(a-v.a)*k,
  }
  Object.assign(v, q, pose)
}
