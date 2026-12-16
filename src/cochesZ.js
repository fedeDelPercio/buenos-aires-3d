import { T, scene, camera } from './engine.js'
import { vehicles } from './mobility.js'
import { halfWidth, lengthOf } from './dimensiones.js'
import { cue } from './pulsoEfectos.js'

// Durability belongs to the vehicle for the duration of the outbreak.
// One collider per driver, even if there are four people in the car.
export function garajeZ() {
  const damage = new Map()
  let crushed = 0,
    lastId,
    lastHP,
    shake = 0,
    cooldown = 0,
    fumes
  const health = (car) => damage.get(car?.netId) ?? 100
  function players(p, uid, roster) {
    const team = [
      {
        uid,
        x: p.x,
        z: p.z,
        a: p.a + (p.look || 0),
        car: p.car,
        exchange: p.change?.o,
        speed: p.speed,
        rideId: p.shared?.uid,
      },
      ...roster,
    ]
    const drivers = new Map()
    for (const q of team) {
      const car = q.exchange || q.car
      if (!car || q.bus || q.pulse?.out) continue
      const pos = q.exchange || (q.uid === uid ? car : q)
      drivers.set(q.uid, {
        driver: q.uid,
        netId: car.netId,
        id: car.id,
        x: pos.x,
        z: pos.z,
        a: pos.a,
        speed: q.exchange ? 0 : q.speed,
        length: lengthOf(car),
        width: halfWidth(car),
        hp: health(car),
      })
    }
    return team.map((q) => {
      const car = drivers.get(q.rideId || q.uid)
      return { uid: q.uid, x: car?.x ?? q.x, z: car?.z ?? q.z, a: q.a, car }
    })
  }
  function carHit(car, amount, type) {
    if (type === 'crush') crushed++
    car.hp = Math.max(0, car.hp - amount)
    damage.set(car.netId, car.hp)
  }
  function tick(dt, p, s, clock) {
    const car = p.car || p.shared?.car || p.change?.o
    const hp = car ? Math.ceil(health(car)) : null
    const id = car?.netId
    cooldown -= dt
    const loss = car && lastId === id && hp < lastHP
    if (loss && (cooldown <= 0 || !hp)) {
      shake = hp ? 0.74 : 1.55
      cue(hp ? 'damage' : 'alarm')
      cooldown = 0.38
    }
    if (shake > 0.01 && car) {
      camera.rotation.z += 0.016 * shake * Math.sin(clock * 59)
      camera.position.y += 0.023 * shake * Math.cos(clock * 46)
    }
    shake *= Math.exp(-dt * 8)
    s.carHP = hp
    s.crushed = crushed
    s.wreckTime = hp === 0 ? (id === lastId ? s.wreckTime : 0) + dt : 0
    s.carHit = loss ? 0.75 : Math.max(0, s.carHit - dt)
    if (hp === 0 && p.drive) p.speed = p.car.speed = 0
    lastId = id
    lastHP = hp
    if (!damage.size) return
    let count = 0
    for (const v of vehicles) {
      if (Math.abs(v.x - p.x) > 75 || Math.abs(v.z - p.z) > 75 || health(v) > 36) continue
      fumes ??= engineSmoke()
      fumes.draw(v, health(v), clock, count++)
      if (count === 6) break
    }
    fumes?.limit(count)
  }
  return {
    players,
    carHit,
    health,
    tick,
    snapshot: () => Array.from(damage, ([id, hp]) => [id, Math.ceil(hp)]),
    sync(r) {
      for (const [id, hp] of r.cars || []) damage.set(id, hp)
      crushed = r.crushed || 0
    },
    reset() {
      damage.clear()
      crushed = shake = cooldown = 0
      lastId = lastHP = undefined
      fumes?.limit(0)
    },
  }
}

// A single dynamic point cloud covers all nearby damaged engines.
function engineSmoke() {
  const batch = 18,
    cap = 6 * batch
  const geo = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage)
  const puff = new T.BufferAttribute(new Float32Array(cap * 2), 2).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', position)
  geo.setAttribute('puff', puff)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec2 puff; varying float opacity;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(puff.x / max(.1,-mv.z), 1., 190.);
        opacity = puff.y;
      }`,
    fragmentShader: `
      varying float opacity;
      void main(){
        vec2 p = gl_PointCoord - .5;
        float cloud=1.-smoothstep(.01,.25,dot(p,p));
        gl_FragColor=vec4(vec3(.13,.135,.14),opacity*cloud*cloud);
        #include <colorspace_fragment>
      }`,
  })
  const cloud = new T.Points(geo, mat)
  cloud.frustumCulled = false
  scene.add(cloud)
  return {
    draw(car, hp, t, n) {
      const k = 1 - hp / 48,
        a = car.a,
        s = Math.sin(a),
        c = Math.cos(a)
      for (let i = 0; i < batch; i++) {
        const age = (t * 0.58 + i / batch) % 1,
          seed = i * 2.4 + car.netId
        const u = (0.24 + age * 0.52) * Math.sin(seed + age * 3)
        const v = lengthOf(car) * 0.72 - (car.speed || 0) * age * 0.43
        const j = n * batch + i
        position.setXYZ(
          j,
          car.x + c * u + s * v + age * 0.64,
          0.86 + age * (1.6 + 2.1 * k) + 0.12 * Math.cos(seed),
          car.z - s * u + c * v,
        )
        puff.setXY(
          j,
          Math.min(1200, window.innerHeight) * (0.54 + age * 1.85),
          (0.16 + 0.42 * k) * (1 - age) ** 1.6,
        )
      }
    },
    limit(n) {
      cloud.visible = n > 0
      geo.setDrawRange(0, n * batch)
      if (n) position.needsUpdate = puff.needsUpdate = true
    },
  }
}
